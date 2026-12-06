from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from config.auth import get_current_admin
from config.db import get_session
from models.models import BulkQuoteRequest, QuoteStatus, User
from schemas.admin_quote import (
    AdminQuoteDetailOut,
    AdminQuoteListOut,
    AdminQuoteUpdateIn,
    AdminQuoteUpdateOut,
    CreatePdfOut,
    GenerateQuoteOut,
    SendQuoteOut,
    UpdateStatusIn,
    UpdateStatusOut,
)
from services.quote_mail_service import send_quote_email
from services.quote_pdf_service import (
    create_quote_pdf,
    get_pdf_path,
    quote_number_for,
)
from services.quote_service import (
    generate_quote_with_ai,   # unificado en quote_service (quote_ai_service.py fue eliminado)
    get_quote_detail,
    list_quotes,
    update_quote_draft,
    update_quote_status,
    _get_quote_or_404,
)

admin_quotes = APIRouter(prefix="/quotes", tags=["Admin – Cotizaciones B2B"])


@admin_quotes.get("", response_model=AdminQuoteListOut)
def get_quotes(
    status:    Optional[str] = Query(None, description="Filtrar por estado"),
    page:      int           = Query(1, ge=1),
    page_size: int           = Query(20, ge=1, le=100),
    session:   Session       = Depends(get_session),
    _admin:    User          = Depends(get_current_admin),
):
    return list_quotes(session, status=status, page=page, page_size=page_size)

@admin_quotes.get("/{quote_id}", response_model=AdminQuoteDetailOut)
def get_quote(
    quote_id: UUID,
    session:  Session = Depends(get_session),
    _admin:   User    = Depends(get_current_admin),
):
    return get_quote_detail(session, quote_id)

@admin_quotes.post("/{quote_id}/generate", response_model=GenerateQuoteOut)
async def generate_quote(
    quote_id: UUID,
    session:  Session = Depends(get_session),
    admin:    User    = Depends(get_current_admin),
):
    return await generate_quote_with_ai(session, quote_id, admin.id)

@admin_quotes.put("/{quote_id}", response_model=AdminQuoteUpdateOut)
def edit_quote(
    quote_id: UUID,
    body:     AdminQuoteUpdateIn,
    session:  Session = Depends(get_session),
    admin:    User    = Depends(get_current_admin),
):
    return update_quote_draft(session, quote_id, body, admin.id)

@admin_quotes.post("/{quote_id}/pdf", response_model=CreatePdfOut)
def create_pdf(
    quote_id: UUID,
    session:  Session = Depends(get_session),
    _admin:   User    = Depends(get_current_admin),
):
    return create_quote_pdf(session, quote_id)

@admin_quotes.get("/{quote_id}/pdf")
def download_pdf(
    quote_id: UUID,
    session:  Session = Depends(get_session),
    _admin:   User    = Depends(get_current_admin),
):
    path = get_pdf_path(session, quote_id)
    return FileResponse(
        path=str(path),
        media_type="application/pdf",
        filename=path.name,
        headers={"Content-Disposition": f"inline; filename={path.name}"},
    )

@admin_quotes.post("/{quote_id}/send", response_model=SendQuoteOut)
def send_quote(
    quote_id: UUID,
    session:  Session = Depends(get_session),
    _admin:   User    = Depends(get_current_admin),
):
    quote = _get_quote_or_404(session, quote_id)

    if quote.status == QuoteStatus.enviada:
        raise HTTPException(
            status_code=409,
            detail="Esta cotización ya fue enviada.",
        )
    if quote.status in {QuoteStatus.aceptada, QuoteStatus.rechazada}:
        raise HTTPException(
            status_code=409,
            detail=f"La cotización está en estado '{quote.status.value}' y no puede enviarse.",
        )
    if not quote.ai_generated_pdf:
        raise HTTPException(
            status_code=400,
            detail="No hay PDF generado. Usa POST /pdf antes de enviar.",
        )
    pdf_path = Path(quote.ai_generated_pdf)
    if not pdf_path.exists():
        raise HTTPException(
            status_code=404,
            detail="El archivo PDF no se encontró en el servidor.",
        )

    cf            = quote.contact_form
    quote_number  = quote_number_for(quote.id)   # mismo número que muestra el PDF

    send_quote_email(
        recipient=cf.sender_email,
        quote_number=quote_number,
        pdf_path=pdf_path,
    )

    quote.status  = QuoteStatus.enviada
    quote.sent_at = datetime.now(timezone.utc)
    session.commit()

    return SendQuoteOut(
        id=quote.id,
        status=quote.status.value,
        sent_at=quote.sent_at.isoformat(),
    )

@admin_quotes.patch("/{quote_id}/status", response_model=UpdateStatusOut)
def patch_quote_status(
    quote_id: UUID,
    body:     UpdateStatusIn,
    session:  Session = Depends(get_session),
    _admin:   User    = Depends(get_current_admin),
):
    result = update_quote_status(session, quote_id, body.status)
    return UpdateStatusOut(id=result["id"], status=result["status"])