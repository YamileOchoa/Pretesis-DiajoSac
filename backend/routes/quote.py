from collections import OrderedDict
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from config.db import get_session
from models.models import (
    BulkQuoteItem,
    BulkQuoteRequest,
    ContactMessage,
    Notification,
    NotificationType,
    Product,
    QuoteStatus,
    User,
    UserRole,
)
from schemas.quote import QuoteCreatedOut, QuoteRequestIn

quotes = APIRouter(prefix="/quotes", tags=["Quotes B2B"])

MAX_QTY_PER_LINE = 100000


def _merge_items(items) -> "OrderedDict[int, int]":
    """Suma cantidades repetidas del mismo producto (ya no hay variantes)."""
    merged: "OrderedDict[int, int]" = OrderedDict()
    for it in items:
        merged[it.product_id] = min(
            merged.get(it.product_id, 0) + it.quantity, MAX_QTY_PER_LINE
        )
    return merged


def _resolve_items(session: Session, merged: "OrderedDict[int, int]") -> List[dict]:
    product_ids = set(merged.keys())

    products: Dict[int, Product] = {
        p.id: p
        for p in session.query(Product)
        .filter(Product.id.in_(product_ids), Product.is_active.is_(True))
        .all()
    }

    missing = product_ids - products.keys()
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Productos no disponibles: {sorted(missing)}",
        )

    lines = []
    for pid, qty in merged.items():
        product = products[pid]
        lines.append({
            "product_id":   pid,
            "product_name": product.name,
            "quantity":     qty,
        })
    return lines


def _compose_message(user_message: str, lines: List[dict]) -> str:
    if not lines:
        return user_message

    rows = []
    for i, ln in enumerate(lines, start=1):
        rows.append(f"{i}. {ln['product_name']} x {ln['quantity']}")

    block = "--- Productos solicitados ---\n" + "\n".join(rows)
    return f"{user_message}\n\n{block}" if user_message else block


@quotes.post("/request", status_code=201, response_model=QuoteCreatedOut)
async def create_quote_request(
    body:    QuoteRequestIn,
    session: Session = Depends(get_session),
):
    merged = _merge_items(body.items)
    lines  = _resolve_items(session, merged) if merged else []

    try:
        contact = ContactMessage(
            sender_first_name = body.sender_first_name,
            sender_last_name  = body.sender_last_name,
            sender_email      = body.sender_email,
            sender_phone      = body.sender_phone,
            sender_company    = body.sender_company,
            message           = _compose_message(body.message, lines),
        )
        session.add(contact)
        session.flush()

        quote = BulkQuoteRequest(
            contact_form_id = contact.id,
            status          = QuoteStatus.pendiente,
        )
        session.add(quote)
        session.flush()

        for ln in lines:
            session.add(BulkQuoteItem(quote_id=quote.id, **ln))

        admins = session.query(User).filter(
            User.role == UserRole.admin,
            User.is_active.is_(True),
        ).all()

        for admin in admins:
            session.add(Notification(
                user_id        = admin.id,
                type           = NotificationType.cotizacion_nueva,
                title          = "Nueva cotización B2B",
                message        = (
                    f"{body.sender_company} solicitó cotización de "
                    f"{len(lines)} producto(s)."
                    if lines else
                    f"{body.sender_company} envió una consulta."
                ),
                reference_id   = quote.id,
                reference_type = "bulk_quote",
            ))

        session.commit()

    except Exception:
        session.rollback()
        raise

    return QuoteCreatedOut(
        id          = quote.id,
        status      = quote.status.value,
        items_count = len(lines),
        detail      = "Tu solicitud fue enviada. Te responderemos pronto.",
    )