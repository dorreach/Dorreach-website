import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  Quote,
  Link2,
  Unlink,
  ImagePlus,
  Minus,
  RemoveFormatting,
  Code2,
  Loader2,
} from 'lucide-react';
import { blogApi } from '../api';
import { API_ORIGIN, resolveMediaUrl } from '../../../shared/api/http';
import { ApiClientError } from '../../../shared/types/api';

function expandUploadSrcs(html: string): string {
  if (!html || !html.includes('/uploads/')) return html;
  return html.replace(/(<img\b[^>]*\bsrc=["'])(\/uploads\/[^"']+)(["'])/gi, (_m, pre, path, post) => {
    return `${pre}${resolveMediaUrl(path)}${post}`;
  });
}

function collapseUploadSrcs(html: string): string {
  if (!html || !API_ORIGIN) return html;
  const escapedOrigin = API_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp(`(<img\\b[^>]*\\bsrc=["'])${escapedOrigin}(\\/uploads\\/[^"']+)(["'])`, 'gi');
  return html.replace(rx, '$1$2$3');
}

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const lastEmittedRef = useRef<string>(value);

  const [sourceMode, setSourceMode] = useState(false);
  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  useEffect(() => {
    if (sourceMode) return;
    if (editorRef.current && value !== lastEmittedRef.current) {
      editorRef.current.innerHTML = expandUploadSrcs(value || '');
      lastEmittedRef.current = value || '';
    }
  }, [value, sourceMode]);

  useEffect(() => {
    if (!sourceMode && editorRef.current) {
      editorRef.current.innerHTML = expandUploadSrcs(value || '');
      lastEmittedRef.current = value || '';
    }
    // Only sync when toggling back from source mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceMode]);

  const emitChange = () => {
    if (!editorRef.current) return;
    const html = collapseUploadSrcs(editorRef.current.innerHTML);
    lastEmittedRef.current = html;
    onChange(html);
  };

  const exec = (command: string, commandValue?: string) => {
    if (disabled || sourceMode) return;
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
  };

  const restoreSelection = () => {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const handleOpenLinkBar = () => {
    saveSelection();
    setEditorError(null);
    setLinkUrl('');
    setLinkBarOpen((prev) => !prev);
  };

  const handleInsertLink = () => {
    const cleaned = linkUrl.trim();
    if (!cleaned) {
      setEditorError('Enter a link URL (https://..., http://..., mailto:..., or /path).');
      return;
    }
    if (
      !(
        cleaned.startsWith('https://') ||
        cleaned.startsWith('http://') ||
        cleaned.startsWith('mailto:') ||
        (cleaned.startsWith('/') && !cleaned.startsWith('//'))
      )
    ) {
      setEditorError('Invalid link scheme. Use https://, http://, mailto:, or a relative /path.');
      return;
    }
    setEditorError(null);
    restoreSelection();
    document.execCommand('createLink', false, cleaned);
    emitChange();
    setLinkBarOpen(false);
    setLinkUrl('');
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingImage(true);
    setEditorError(null);
    try {
      const relativeUrl = await blogApi.uploadCover(file);
      const src = resolveMediaUrl(relativeUrl);
      restoreSelection();
      document.execCommand('insertImage', false, src);
      if (editorRef.current) {
        const imgs = editorRef.current.querySelectorAll('img');
        imgs.forEach((img) => {
          if (img.getAttribute('src') === src && !img.getAttribute('alt')) {
            img.setAttribute('alt', file.name.replace(/\.[^.]+$/, ''));
          }
        });
      }
      emitChange();
    } catch (err) {
      setEditorError(err instanceof ApiClientError ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const toolbarBtnClass =
    'p-1.5 rounded-lg text-[#123F27] hover:bg-[#EAF3DF] disabled:opacity-40 transition-colors cursor-pointer';

  return (
    <div className="rounded-2xl border border-[#123F27]/15 bg-white overflow-hidden">
      {/* Toolbar */}
      <div className="px-2.5 py-2 bg-[#FAF8EF] border-b border-[#123F27]/10 flex flex-wrap items-center gap-1">
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('formatBlock', 'P')}
          title="Paragraph"
          aria-label="Paragraph"
          disabled={disabled || sourceMode}
        >
          <Pilcrow className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('formatBlock', 'H2')}
          title="Heading 2"
          aria-label="Heading 2"
          disabled={disabled || sourceMode}
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('formatBlock', 'H3')}
          title="Heading 3"
          aria-label="Heading 3"
          disabled={disabled || sourceMode}
        >
          <Heading3 className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-[#123F27]/12 mx-1" />

        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('bold')}
          title="Bold"
          aria-label="Bold"
          disabled={disabled || sourceMode}
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('italic')}
          title="Italic"
          aria-label="Italic"
          disabled={disabled || sourceMode}
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('underline')}
          title="Underline"
          aria-label="Underline"
          disabled={disabled || sourceMode}
        >
          <Underline className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-[#123F27]/12 mx-1" />

        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('insertUnorderedList')}
          title="Bullet list"
          aria-label="Bullet list"
          disabled={disabled || sourceMode}
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('insertOrderedList')}
          title="Numbered list"
          aria-label="Numbered list"
          disabled={disabled || sourceMode}
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('formatBlock', 'BLOCKQUOTE')}
          title="Quote"
          aria-label="Quote"
          disabled={disabled || sourceMode}
        >
          <Quote className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('insertHorizontalRule')}
          title="Divider"
          aria-label="Divider"
          disabled={disabled || sourceMode}
        >
          <Minus className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-[#123F27]/12 mx-1" />

        <button
          type="button"
          className={toolbarBtnClass}
          onClick={handleOpenLinkBar}
          title="Insert link"
          aria-label="Insert link"
          disabled={disabled || sourceMode}
        >
          <Link2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('unlink')}
          title="Remove link"
          aria-label="Remove link"
          disabled={disabled || sourceMode}
        >
          <Unlink className="w-4 h-4" />
        </button>
        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => {
            saveSelection();
            fileInputRef.current?.click();
          }}
          title="Insert inline image"
          aria-label="Insert inline image"
          disabled={disabled || sourceMode || uploadingImage}
        >
          {uploadingImage ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ImagePlus className="w-4 h-4" />
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void handleImagePick(e)}
        />

        <button
          type="button"
          className={toolbarBtnClass}
          onClick={() => exec('removeFormat')}
          title="Clear formatting"
          aria-label="Clear formatting"
          disabled={disabled || sourceMode}
        >
          <RemoveFormatting className="w-4 h-4" />
        </button>

        <div className="ml-auto flex items-center">
          <button
            type="button"
            onClick={() => {
              setLinkBarOpen(false);
              setSourceMode((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              sourceMode
                ? 'bg-[#123F27] text-white'
                : 'text-[#123F27] hover:bg-[#EAF3DF]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{sourceMode ? 'Visual' : 'HTML'}</span>
          </button>
        </div>
      </div>

      {/* Inline Link Input */}
      {linkBarOpen && !sourceMode && (
        <div className="px-3 py-2 bg-[#EAF3DF]/60 border-b border-[#123F27]/10 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleInsertLink();
              }
            }}
            placeholder="https://example.com or /services/live-catalog"
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="px-3 py-1.5 rounded-lg bg-[#123F27] text-white text-xs font-bold cursor-pointer"
          >
            Apply Link
          </button>
          <button
            type="button"
            onClick={() => setLinkBarOpen(false)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#687269] hover:text-[#123F27] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {editorError && (
        <div className="px-3 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-700 font-medium">
          {editorError}
        </div>
      )}

      {/* Content Area */}
      {sourceMode ? (
        <textarea
          value={value}
          onChange={(e) => {
            lastEmittedRef.current = e.target.value;
            onChange(e.target.value);
          }}
          disabled={disabled}
          rows={18}
          spellCheck={false}
          placeholder="<h2>Section Heading</h2><p>Write article content...</p>"
          className="w-full p-4 font-mono text-xs text-[#202820] bg-[#FAF8EF]/40 focus:outline-none resize-y min-h-[340px]"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          className="blog-content p-4 sm:p-5 min-h-[340px] max-h-[620px] overflow-y-auto focus:outline-none"
          aria-label="Article content editor"
        />
      )}

      <div className="px-3 py-1.5 bg-[#FAF8EF] border-t border-[#123F27]/10 text-[11px] text-[#687269] flex items-center justify-between gap-2">
        <span>HTML is sanitized automatically on save (scripts, inline events, and unsafe URLs are stripped).</span>
        <span className="font-mono">{value.length.toLocaleString()} chars</span>
      </div>
    </div>
  );
};
