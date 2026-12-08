import asyncio
from urllib.parse import unquote

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import SessionLocal
from app.models import BlogPost, Program, Testimonial, Trainer

CLOUDINARY_URLS = {
    "F&F Neon Fitness Emblem.png": "https://res.cloudinary.com/jdemi462/image/upload/v1796240818/F_F_Neon_Fitness_Emblem.png",
    "Stronger, Healthier, Happier Workout.png": "https://res.cloudinary.com/jdemi462/image/upload/v1796240608/Stronger_Healthier_Happier_Workout.png",
    "a1.jpg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240513/a1.jpg",
    "a2.jpg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240515/a2.jpg",
    "a3.jpg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240514/a3.jpg",
    "a4.jpg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240515/a4.jpg",
    "b1.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240521/b1.jpg",
    "b2.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240521/b2.jpg",
    "b3.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240519/b3.jpg",
    "fitness assesment.jpg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240531/fitness_assesment.jpg",
    "h1.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240520/h1.jpg",
    "h10.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240549/h10.jpg",
    "h2.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240520/h2.jpg",
    "h3.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240526/h3.jpg",
    "h4.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240535/h4.jpg",
    "h5.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240532/h5.jpg",
    "h6.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240533/h6.jpg",
    "h7.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240533/h7.jpg",
    "h8.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240535/h8.jpg",
    "h9.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240536/h9.jpg",
    "nutrition guidance.jpg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240603/nutrition_guidance.jpg",
    "personal tranning.jpg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240705/personal_tranning.jpg",
    "t1.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240563/t1.jpg",
    "t2.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240551/t2.jpg",
    "t3.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240565/t3.jpg",
    "t4.jpeg": "https://res.cloudinary.com/jdemi462/image/upload/v1796240695/t4.jpg",
}


async def update_image_urls(session: AsyncSession, model: type, field_name: str) -> int:
    rows = (await session.scalars(select(model))).all()
    updated = 0
    for row in rows:
        current_url = getattr(row, field_name)
        if not isinstance(current_url, str) or not current_url.startswith("/images/"):
            continue
        filename = unquote(current_url[len("/images/"):]).rsplit("/", 1)[-1]
        cloudinary_url = CLOUDINARY_URLS.get(filename)
        if cloudinary_url:
            setattr(row, field_name, cloudinary_url)
            updated += 1
    return updated


async def main() -> None:
    async with SessionLocal() as session:
        async with session.begin():
            counts = {
                "programs": await update_image_urls(session, Program, "image_url"),
                "trainers": await update_image_urls(session, Trainer, "profile_image"),
                "testimonials": await update_image_urls(session, Testimonial, "customer_image"),
                "blog_posts": await update_image_urls(session, BlogPost, "featured_image"),
            }
    for table, count in counts.items():
        print(f"{table}: {count} rows updated")


if __name__ == "__main__":
    asyncio.run(main())
