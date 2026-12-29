from pydantic import BaseModel, Field, field_validator

from app.modules.blog.models import BLOG_CATEGORIES, BlogStatus


def _check_safe_url(value: str | None) -> str:
    if value is None:
        return ""
    cleaned = value.strip()
    if not cleaned:
        return ""
    if not (
        cleaned.startswith("/uploads/")
        or cleaned.startswith("https://")
        or cleaned.startswith("http://")
    ):
        raise ValueError("Image URL must start with /uploads/, https://, or http://.")
    return cleaned


class CreateBlogPostRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    slug: str | None = Field(default=None, max_length=200)
    summary: str = Field(..., min_length=5, max_length=600)
    content_html: str = Field(default="", max_length=150000)
    cover_image: str | None = Field(default="", max_length=500)
    category: str
    tags: list[str] = Field(default_factory=list)
    author: str = Field(default="DorReach Editorial Desk", min_length=2, max_length=120)
    author_role: str = Field(default="", max_length=120)
    read_time: str = Field(default="4 min read", max_length=40)
    featured: bool = False
    published_at: str | None = None
    seo_title: str | None = Field(default=None, max_length=160)
    seo_description: str | None = Field(default=None, max_length=320)
    status: BlogStatus = BlogStatus.DRAFT

    @field_validator("category")
    @classmethod
    def check_category(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned not in BLOG_CATEGORIES:
            raise ValueError("Please select a valid blog category.")
        return cleaned

    @field_validator("cover_image")
    @classmethod
    def check_cover(cls, v: str | None) -> str:
        return _check_safe_url(v)


class UpdateBlogPostRequest(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    slug: str | None = Field(default=None, max_length=200)
    summary: str | None = Field(default=None, min_length=5, max_length=600)
    content_html: str | None = Field(default=None, max_length=150000)
    cover_image: str | None = Field(default=None, max_length=500)
    category: str | None = None
    tags: list[str] | None = None
    author: str | None = Field(default=None, min_length=2, max_length=120)
    author_role: str | None = Field(default=None, max_length=120)
    read_time: str | None = Field(default=None, max_length=40)
    featured: bool | None = None
    published_at: str | None = None
    seo_title: str | None = Field(default=None, max_length=160)
    seo_description: str | None = Field(default=None, max_length=320)
    status: BlogStatus | None = None

    @field_validator("category")
    @classmethod
    def check_category(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if cleaned not in BLOG_CATEGORIES:
            raise ValueError("Please select a valid blog category.")
        return cleaned

    @field_validator("cover_image")
    @classmethod
    def check_cover(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return _check_safe_url(v)
