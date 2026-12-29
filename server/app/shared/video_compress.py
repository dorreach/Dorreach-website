"""Video probing and H.264/AAC MP4 compression helpers using ffmpeg."""

import re
import shutil
import subprocess
from pathlib import Path

from app.core.exceptions import BadRequestError

_DURATION_RE = re.compile(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)")
_AUDIO_STREAM_RE = re.compile(r"Stream #\d+:\d+.*:\s*Audio:")


def resolve_ffmpeg_exe() -> str | None:
    """Return system ffmpeg path if available, otherwise the bundled imageio-ffmpeg binary."""
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    try:
        import imageio_ffmpeg  # type: ignore[import-untyped]

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def probe_video_info(ffmpeg_exe: str, input_path: Path) -> tuple[float, bool]:
    """Extract (duration_seconds, has_audio) by inspecting ffmpeg stderr."""
    result = subprocess.run(
        [ffmpeg_exe, "-hide_banner", "-nostdin", "-i", str(input_path)],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    stderr = result.stderr or ""
    match = _DURATION_RE.search(stderr)
    if not match:
        raise BadRequestError(
            "Unable to read video metadata for compression. Please upload a valid MP4, WebM, or MOV file.",
            code="VIDEO_PROBE_FAILED",
        )
    hours, minutes, seconds = int(match.group(1)), int(match.group(2)), float(match.group(3))
    duration_s = hours * 3600 + minutes * 60 + seconds
    if duration_s <= 0:
        raise BadRequestError(
            "Uploaded video has an invalid duration.",
            code="VIDEO_PROBE_FAILED",
        )
    has_audio = bool(_AUDIO_STREAM_RE.search(stderr))
    return duration_s, has_audio


def _choose_audio_kbps(total_kbps: int, has_audio: bool, strict_cap: int | None = None) -> int:
    if not has_audio:
        return 0
    if strict_cap is not None:
        return min(strict_cap, max(48, total_kbps // 4))
    if total_kbps >= 900:
        return 128
    if total_kbps >= 450:
        return 96
    return 64


def _choose_max_width(video_kbps: int) -> int:
    if video_kbps < 700:
        return 640
    if video_kbps < 1200:
        return 854
    if video_kbps < 2800:
        return 1280
    return 1920


def _run_encode_pass(
    ffmpeg_exe: str,
    input_path: Path,
    output_path: Path,
    video_kbps: int,
    audio_kbps: int,
    max_width: int,
    preset: str,
) -> None:
    cmd = [
        ffmpeg_exe,
        "-hide_banner",
        "-nostdin",
        "-y",
        "-i",
        str(input_path),
        "-vf",
        f"scale='min({max_width},iw)':-2",
        "-c:v",
        "libx264",
        "-preset",
        preset,
        "-pix_fmt",
        "yuv420p",
        "-b:v",
        f"{video_kbps}k",
        "-maxrate",
        f"{max(video_kbps + 20, int(video_kbps * 1.15))}k",
        "-bufsize",
        f"{max(video_kbps * 2, 200)}k",
        "-movflags",
        "+faststart",
    ]
    if audio_kbps > 0:
        cmd.extend(["-c:a", "aac", "-b:a", f"{audio_kbps}k", "-ac", "2"])
    else:
        cmd.append("-an")
    cmd.append(str(output_path))

    proc = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        timeout=600,
        check=False,
    )
    if proc.returncode != 0 or not output_path.is_file() or output_path.stat().st_size == 0:
        raise BadRequestError(
            "Failed to compress the uploaded video. Please try another MP4, WebM, or MOV file.",
            code="VIDEO_COMPRESSION_FAILED",
        )


def compress_video_to_target(
    input_path: Path,
    output_path: Path,
    target_max_bytes: int,
) -> int:
    """Compress input_path into an H.264/AAC MP4 at output_path <= target_max_bytes.

    Returns the final compressed size in bytes.
    """
    ffmpeg_exe = resolve_ffmpeg_exe()
    if not ffmpeg_exe:
        raise BadRequestError(
            "Video exceeds 50 MB and ffmpeg is not installed on the server to auto-compress it.",
            code="COMPRESSION_UNAVAILABLE",
        )

    duration_s, has_audio = probe_video_info(ffmpeg_exe, input_path)

    # Target ~88% of target_max_bytes on first pass to leave room for container/VBR overhead.
    safe_bytes = max(16 * 1024, int(target_max_bytes * 0.88))
    total_kbps = max(120, int((safe_bytes * 8) / duration_s / 1000))
    audio_kbps = _choose_audio_kbps(total_kbps, has_audio)
    video_kbps = max(80, total_kbps - audio_kbps)
    max_width = _choose_max_width(video_kbps)

    try:
        _run_encode_pass(
            ffmpeg_exe=ffmpeg_exe,
            input_path=input_path,
            output_path=output_path,
            video_kbps=video_kbps,
            audio_kbps=audio_kbps,
            max_width=max_width,
            preset="fast",
        )
        final_size = output_path.stat().st_size

        # Retry with tightened bitrates if VBR or container overhead kept the file above target.
        for attempt, (scale_factor, width_cap, audio_cap) in enumerate(
            [(0.80, 854, 64), (0.65, 640, 48)],
            start=1,
        ):
            if final_size <= target_max_bytes:
                break
            ratio = (safe_bytes / max(final_size, 1)) * scale_factor
            new_total_kbps = max(80, int(total_kbps * ratio))
            new_audio_kbps = _choose_audio_kbps(new_total_kbps, has_audio, strict_cap=audio_cap)
            new_video_kbps = max(48, new_total_kbps - new_audio_kbps)
            new_width = min(max_width, width_cap)
            _run_encode_pass(
                ffmpeg_exe=ffmpeg_exe,
                input_path=input_path,
                output_path=output_path,
                video_kbps=new_video_kbps,
                audio_kbps=new_audio_kbps,
                max_width=new_width,
                preset="veryfast",
            )
            total_kbps = new_total_kbps
            final_size = output_path.stat().st_size

        if final_size > target_max_bytes:
            target_mb = round(target_max_bytes / (1024 * 1024), 1)
            raise BadRequestError(
                f"Video could not be compressed below {target_mb} MB. Please trim the video or upload a shorter clip.",
                code="VIDEO_COMPRESSION_LIMIT",
            )
        return final_size
    except Exception:
        output_path.unlink(missing_ok=True)
        raise
