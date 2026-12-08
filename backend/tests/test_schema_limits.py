import pytest
from pydantic import ValidationError

from app.schemas import BlogWrite, MarketingEventCreate, ProgramWrite, TestimonialWrite as ReviewSchema, TrainerWrite


@pytest.mark.parametrize(
    ("schema", "field", "limit"),
    [
        (ProgramWrite, "image_url", 500),
        (ReviewSchema, "customer_image", 500),
        (BlogWrite, "featured_image", 500),
        (TrainerWrite, "designation", 120),
        (TrainerWrite, "profile_image", 500),
    ],
)
def test_admin_write_fields_enforce_storage_lengths(schema, field, limit):
    with pytest.raises(ValidationError):
        schema(**{field: "x" * (limit + 1)})


def test_admin_write_field_empty_string_defaults_are_preserved():
    assert ProgramWrite(name="Program", slug="program", category="Category").image_url == ""
    trainer = TrainerWrite(full_name="Trainer", slug="trainer")
    assert trainer.designation == ""
    assert trainer.profile_image == ""


@pytest.mark.parametrize(
    ("schema", "field", "required"),
    [
        (ProgramWrite, "image_url", {"name": "Program", "slug": "program", "category": "Category"}),
        (TrainerWrite, "profile_image", {"full_name": "Trainer", "slug": "trainer"}),
        (ReviewSchema, "customer_image", {"customer_name": "Customer", "content": "Story", "rating": 5}),
        (BlogWrite, "featured_image", {
            "title": "Article", "slug": "article", "excerpt": "Summary", "content": ["Content"],
            "category_id": "d0e3c292-7f10-4789-a1af-a49e691ed624",
        }),
    ],
)
def test_image_fields_accept_empty_local_and_https_values(schema, field, required):
    for value in ("", "/images/sample image.jpg", "https://res.cloudinary.com/example/image/upload/photo.jpg"):
        assert schema(**required, **{field: value})


@pytest.mark.parametrize(
    ("schema", "field", "required"),
    [
        (ProgramWrite, "image_url", {"name": "Program", "slug": "program", "category": "Category"}),
        (TrainerWrite, "profile_image", {"full_name": "Trainer", "slug": "trainer"}),
        (ReviewSchema, "customer_image", {"customer_name": "Customer", "content": "Story", "rating": 5}),
        (BlogWrite, "featured_image", {
            "title": "Article", "slug": "article", "excerpt": "Summary", "content": ["Content"],
            "category_id": "d0e3c292-7f10-4789-a1af-a49e691ed624",
        }),
    ],
)
def test_image_fields_reject_unsupported_urls(schema, field, required):
    with pytest.raises(ValidationError):
        schema(**required, **{field: "http://example.com/image.jpg"})


def test_marketing_metadata_is_limited_to_8_kib():
    with pytest.raises(ValidationError, match="8 KiB"):
        MarketingEventCreate(event_type="PAGE_VIEW", metadata={"value": "x" * 8192})


def test_marketing_metadata_within_limit_is_accepted():
    event = MarketingEventCreate(event_type="PAGE_VIEW", metadata={"page": "/home"})
    assert event.metadata == {"page": "/home"}
