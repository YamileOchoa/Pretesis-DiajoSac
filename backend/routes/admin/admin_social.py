import logging
import os
import uuid
from datetime import datetime, timezone

import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session, selectinload

from config.auth import get_current_admin
from config.db import get_session
from models.models import PostStatus, Product, SocialPost, User
from schemas.social_post import (
    GeneratePostRequest,
    MetaStatusOut,
    PublishRequest,
    SocialPostOut,
    SocialPostUpdate,
)
from services import meta_service
from services.meta_service import MetaPublishError
from services.social_ai_service import generate_social_content
from services.social_image_service import SocialImageError, render_and_upload_post_image

logger = logging.getLogger(__name__)

load_dotenv()
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
)

admin_social = APIRouter(
    prefix="/social",
    tags=["Admin - Redes sociales"],
)


def _get_post_or_404(post_id: uuid.UUID, session: Session) -> SocialPost:
    post = session.query(SocialPost).filter(SocialPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Publicación no encontrada")
    return post


def _merge_meta_ids(current: str | None, network: str, new_id: str) -> str:
    """Guarda ambos ids en una sola columna: 'fb:123;ig:456'."""
    ids = {}
    for chunk in (current or "").split(";"):
        if ":" in chunk:
            key, value = chunk.split(":", 1)
            ids[key] = value
    ids[network] = new_id
    return ";".join(f"{k}:{v}" for k, v in ids.items())


@admin_social.get("/status", response_model=MetaStatusOut)
async def get_meta_status():
    return meta_service.get_status()


@admin_social.post("/upload-image")
async def upload_social_image(image: UploadFile = File(...)):
    try:
        result = cloudinary.uploader.upload(
            image.file,
            folder="diajosac/Social",
            resource_type="image",
        )
        return {"url": result["secure_url"]}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Error al subir imagen: {str(exc)}")


@admin_social.post("/generate", response_model=SocialPostOut)
async def generate_post(
    body: GeneratePostRequest,
    session: Session = Depends(get_session),
    admin: User = Depends(get_current_admin),
):
    product = (
        session.query(Product)
        .options(selectinload(Product.brand), selectinload(Product.category))
        .filter(Product.id == body.product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    try:
        content = await generate_social_content(product, session, body.tone, body.extra_instructions)
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    # Afiche con los datos del producto. Si falla, se usa la foto del producto.
    image_url = product.image_url
    try:
        image_url = await render_and_upload_post_image(product)
    except SocialImageError as exc:
        logger.warning("No se generó el afiche del anuncio, se usa la foto del producto: %s", exc)

    post = SocialPost(
        product_id=product.id,
        created_by=admin.id,
        ai_title=content["title"],
        ai_description=content["description"],
        ai_hashtags=content["hashtags"],
        image_url=image_url,
        status=PostStatus.borrador,
    )
    session.add(post)
    session.commit()
    session.refresh(post)
    return post


@admin_social.get("/posts", response_model=list[SocialPostOut])
async def list_posts(session: Session = Depends(get_session)):
    return session.query(SocialPost).order_by(SocialPost.created_at.desc()).limit(100).all()


@admin_social.get("/posts/{post_id}", response_model=SocialPostOut)
async def get_post(post_id: uuid.UUID, session: Session = Depends(get_session)):
    return _get_post_or_404(post_id, session)


@admin_social.put("/posts/{post_id}", response_model=SocialPostOut)
async def update_post(
    post_id: uuid.UUID,
    body: SocialPostUpdate,
    session: Session = Depends(get_session),
):
    post = _get_post_or_404(post_id, session)
    if post.facebook_published or post.instagram_published:
        raise HTTPException(status_code=400, detail="No se puede editar una publicación ya publicada")

    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(post, field, value)
    session.commit()
    session.refresh(post)
    return post


@admin_social.post("/posts/{post_id}/render-image", response_model=SocialPostOut)
async def render_post_image(
    post_id: uuid.UUID,
    session: Session = Depends(get_session),
):
    """Regenera el afiche con los datos actuales del producto (nombre, marca, características y foto)."""
    post = _get_post_or_404(post_id, session)
    if post.facebook_published or post.instagram_published:
        raise HTTPException(status_code=400, detail="No se puede cambiar la imagen de una publicación ya publicada")
    if not post.product_id:
        raise HTTPException(status_code=400, detail="La publicación no está vinculada a un producto")

    product = (
        session.query(Product)
        .options(selectinload(Product.brand), selectinload(Product.category))
        .filter(Product.id == post.product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    try:
        post.image_url = await render_and_upload_post_image(product)
    except SocialImageError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    session.commit()
    session.refresh(post)
    return post


@admin_social.post("/posts/{post_id}/publish", response_model=SocialPostOut)
async def publish_post(
    post_id: uuid.UUID,
    body: PublishRequest,
    session: Session = Depends(get_session),
):
    post = _get_post_or_404(post_id, session)

    if not body.facebook and not body.instagram:
        raise HTTPException(status_code=400, detail="Selecciona al menos una red social")
    if not post.ai_title and not post.ai_description:
        raise HTTPException(status_code=400, detail="La publicación no tiene contenido")

    caption = meta_service.build_caption(post.ai_title, post.ai_description, post.ai_hashtags)
    errors: list[str] = []

    if body.facebook and not post.facebook_published:
        try:
            fb_id = await meta_service.publish_to_facebook(caption, post.image_url)
            post.facebook_published = True
            post.meta_post_id = _merge_meta_ids(post.meta_post_id, "fb", fb_id)
        except MetaPublishError as exc:
            errors.append(f"Facebook: {exc.message}")

    if body.instagram and not post.instagram_published:
        try:
            ig_caption = meta_service.build_caption(
                post.ai_title, post.ai_description, post.ai_hashtags,
                limit=meta_service.INSTAGRAM_CAPTION_LIMIT,
            )
            ig_id = await meta_service.publish_to_instagram(ig_caption, post.image_url)
            post.instagram_published = True
            post.meta_post_id = _merge_meta_ids(post.meta_post_id, "ig", ig_id)
        except MetaPublishError as exc:
            errors.append(f"Instagram: {exc.message}")

    if post.facebook_published or post.instagram_published:
        post.status = PostStatus.publicado
        if post.published_at is None:
            post.published_at = datetime.now(timezone.utc)
    else:
        post.status = PostStatus.error
    post.error_message = " | ".join(errors) if errors else None

    session.commit()
    session.refresh(post)
    return post


@admin_social.delete("/posts/{post_id}")
async def delete_post(post_id: uuid.UUID, session: Session = Depends(get_session)):
    post = _get_post_or_404(post_id, session)
    session.delete(post)
    session.commit()
    return {"message": "Publicación eliminada (no se borra de Facebook ni Instagram)"}