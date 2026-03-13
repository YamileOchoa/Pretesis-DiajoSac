from fastapi import APIRouter, HTTPException, Depends, Query, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import func
from config.db import get_session
from models.models import Guide as GuideModel
from schemas.guide import Guide as GuideSchema, GuideCreate
from math import ceil
import subprocess
import shutil
from pathlib import Path


import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv
import os


admin_guides = APIRouter(
    prefix="/guides",
    tags=["Admin - Guides"]
)

# ── Paths del pipeline ──────────────────────────
BASE_DIR   = Path(__file__).resolve().parents[2]   # → backend/
WORD_DIR   = BASE_DIR / "word"                      # → backend/word/
DATA_DIR   = BASE_DIR / "pdf" / "data"              # → backend/pdf/data/
OUTPUT_DIR = BASE_DIR / "pdf" / "output"            # → backend/pdf/output/
WORD_TO_JSON_SCRIPT = BASE_DIR / "scripts" / "word-to-json-structured.js"
GEN_PDF_SCRIPT = BASE_DIR / "pdf" / "generate_pdf.js"

for d in (WORD_DIR, DATA_DIR, OUTPUT_DIR):
    d.mkdir(parents=True, exist_ok=True)

def _run_node(script: Path, *args: str):
    cmd = ["node", str(script), *args]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(result.stderr or result.stdout)
    return result.stdout
# ------------------------------------------------
load_dotenv()

cloudinary.config(
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key    = os.getenv("CLOUDINARY_API_KEY"),
    api_secret = os.getenv("CLOUDINARY_API_SECRET"),
)

@admin_guides.post("/upload-image")
async def upload_image(
    image: UploadFile = File(...),
    session: Session = Depends(get_session)
):
    try:
        result = cloudinary.uploader.upload(
            await image.read(),
            folder="diajosac/guide-image"
        )
        return { "url": result["secure_url"] }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

# ── UPLOAD (debe ir ANTES de /{id}) ─────────────
@admin_guides.post("/upload", response_model=GuideSchema)
async def create_guide_with_docx(
    title:       str        = Form(...),
    description: str        = Form(...),
    image_url:   str        = Form(...),
    docx_file:   UploadFile = File(...),
    session:     Session    = Depends(get_session)
):
    max_id    = session.query(func.max(GuideModel.id)).scalar()
    guide_id  = (max_id or 0) + 1
    padded_id = str(guide_id).zfill(2)

    docx_path = WORD_DIR   / f"guia-{padded_id}.docx"
    json_path = DATA_DIR   / f"guia-{padded_id}.json"
    pdf_path  = OUTPUT_DIR / f"guia-{padded_id}.pdf"

    try:
        with open(docx_path, "wb") as f:
            shutil.copyfileobj(docx_file.file, f)

        _run_node(WORD_TO_JSON_SCRIPT, padded_id)
        if not json_path.exists():
            raise RuntimeError(f"No se generó guia-{padded_id}.json")

        _run_node(GEN_PDF_SCRIPT, str(guide_id))
        if not pdf_path.exists():
            raise RuntimeError(f"No se generó guia-{padded_id}.pdf")

        pdf_url = f"guia-{padded_id}.pdf"
        new_guide = GuideModel(
            id          = guide_id,  # ← agregar esto
            title       = title,
            description = description,
            image_url   = image_url,
            file_name   = pdf_url,
        )
        session.add(new_guide)
        session.commit()
        session.refresh(new_guide)
        # Resetear AUTO_INCREMENT en MySQL/MariaDB
        from sqlalchemy import text
        session.execute(text(
            f"ALTER TABLE guides AUTO_INCREMENT = {guide_id + 1}"
        ))
        session.commit()

        return new_guide

    except Exception as exc:
        for p in (docx_path, json_path, pdf_path):
            if p.exists():
                p.unlink(missing_ok=True)
        session.rollback()
        raise HTTPException(status_code=500, detail=str(exc))

# ── GET lista ────────────────────────────────────
@admin_guides.get("/")
async def get_guides(
    page: int = Query(1, ge=1),
    limit: int = Query(6, ge=1, le=100),
    search: str = Query(""),
    session: Session = Depends(get_session)
):
    query = session.query(GuideModel)
    if search:
        query = query.filter(GuideModel.title.ilike(f"%{search}%"))
    total  = query.count()
    guides = query.offset((page - 1) * limit).limit(limit).all()
    return {"data": guides, "total": total, "pages": ceil(total / limit), "page": page}

# ── GET por ID ───────────────────────────────────
@admin_guides.get("/{id}", response_model=GuideSchema)
async def get_guide(id: int, session: Session = Depends(get_session)):
    guide = session.query(GuideModel).filter(GuideModel.id == id).first()
    if not guide:
        raise HTTPException(status_code=404, detail="Guía no encontrada")
    return guide

# ── POST crear (JSON body) ───────────────────────
@admin_guides.post("/", response_model=GuideSchema)
async def create_guide(guide_data: GuideCreate, session: Session = Depends(get_session)):
    new_guide = GuideModel(**guide_data.model_dump())
    session.add(new_guide)
    session.commit()
    session.refresh(new_guide)
    return new_guide

# ── PUT editar ───────────────────────────────────
@admin_guides.put("/{id}", response_model=GuideSchema)
async def update_guide(id: int, guide_data: GuideCreate, session: Session = Depends(get_session)):
    guide = session.query(GuideModel).filter(GuideModel.id == id).first()
    if not guide:
        raise HTTPException(status_code=404, detail="Guía no encontrada")
    for key, value in guide_data.model_dump().items():
        setattr(guide, key, value)
    session.commit()
    session.refresh(guide)
    return guide

# ── DELETE ───────────────────────────────────────
@admin_guides.delete("/{id}")
async def delete_guide(id: int, session: Session = Depends(get_session)):
    guide = session.query(GuideModel).filter(GuideModel.id == id).first()
    if not guide:
        raise HTTPException(status_code=404, detail="Guía no encontrada")
    session.delete(guide)
    session.commit()
    return {"message": "Guía eliminada exitosamente"}