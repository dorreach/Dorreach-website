from pydantic import BaseModel, Field, field_validator

from app.core.language_config import DEFAULT_LANGUAGE_CODE, LANGUAGE_BY_CODE


class TranslateTextRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000)
    target_lang: str = Field(..., min_length=2, max_length=10)
    source_lang: str = Field(default=DEFAULT_LANGUAGE_CODE, min_length=2, max_length=10)

    @field_validator("target_lang", "source_lang")
    @classmethod
    def validate_lang_code(cls, value: str) -> str:
        cleaned = value.strip().lower().split("-")[0]
        if cleaned not in LANGUAGE_BY_CODE:
            raise ValueError(
                f"Unsupported language '{value}'. Supported: {', '.join(LANGUAGE_BY_CODE.keys())}."
            )
        return cleaned


class TranslateBatchRequest(BaseModel):
    texts: list[str] = Field(..., min_length=1, max_length=100)
    target_lang: str = Field(..., min_length=2, max_length=10)
    source_lang: str = Field(default=DEFAULT_LANGUAGE_CODE, min_length=2, max_length=10)

    @field_validator("target_lang", "source_lang")
    @classmethod
    def validate_lang_code(cls, value: str) -> str:
        cleaned = value.strip().lower().split("-")[0]
        if cleaned not in LANGUAGE_BY_CODE:
            raise ValueError(
                f"Unsupported language '{value}'. Supported: {', '.join(LANGUAGE_BY_CODE.keys())}."
            )
        return cleaned

    @field_validator("texts")
    @classmethod
    def trim_items(cls, value: list[str]) -> list[str]:
        return [item[:4000] for item in value]


class UpdateLanguageSettingsRequest(BaseModel):
    default_language: str | None = Field(default=None, min_length=2, max_length=10)
    enabled_languages: list[str] | None = Field(default=None, min_length=1)

    @field_validator("default_language")
    @classmethod
    def validate_default(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().lower().split("-")[0]
        if cleaned not in LANGUAGE_BY_CODE:
            raise ValueError(f"Unsupported language '{value}'.")
        return cleaned

    @field_validator("enabled_languages")
    @classmethod
    def validate_enabled(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        cleaned: list[str] = []
        for code in value:
            norm = code.strip().lower().split("-")[0]
            if norm not in LANGUAGE_BY_CODE:
                raise ValueError(f"Unsupported language '{code}'.")
            if norm not in cleaned:
                cleaned.append(norm)
        if not cleaned:
            raise ValueError("At least one language must remain enabled.")
        return cleaned


class ClearTranslationCacheRequest(BaseModel):
    target_lang: str | None = Field(default=None, min_length=2, max_length=10)

    @field_validator("target_lang")
    @classmethod
    def validate_target(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().lower().split("-")[0]
        if cleaned not in LANGUAGE_BY_CODE:
            raise ValueError(f"Unsupported language '{value}'.")
        return cleaned
