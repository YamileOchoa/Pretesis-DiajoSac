from __future__ import annotations

import os
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from uuid import UUID

from fastapi import HTTPException
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm, mm
from reportlab.platypus import (
    HRFlowable,
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from sqlalchemy.orm import Session

from models.models import BulkQuoteRequest
from schemas.admin_quote import CreatePdfOut
from services.quote_service import (
    IGV_RATE,
    TWO,
    _assert_editable,
    _build_item_out,
    _compute_totals,
    _get_quote_or_404,
)

# ── Colores DIAJO SAC ──────────────────────────────────────────
VERDE_500 = colors.HexColor("#01b051")
VERDE_600 = colors.HexColor("#019745")
VERDE_700 = colors.HexColor("#1E7445")
VERDE_100 = colors.HexColor("#e6f7ee")
VERDE_200 = colors.HexColor("#ccf0dd")
NEGRO = colors.HexColor("#2f2e3a")
TEXTO = colors.HexColor("#545454")
BLANCO = colors.HexColor("#ffffff")

COMPANY_NAME = "DIAJO SAC"
BASE_DIR = Path(__file__).resolve().parent.parent
PDF_DIR = BASE_DIR / "pdf" / "cotizaciones"
LOGO_PATH = BASE_DIR / "logo_white.png"

MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]


def _ensure_pdf_dir() -> None:
    PDF_DIR.mkdir(parents=True, exist_ok=True)


def _pdf_path(quote_id: UUID) -> Path:
    return PDF_DIR / f"{quote_id}.pdf"


def quote_number_for(quote_id: UUID) -> str:
    return str(quote_id)[-8:].upper()


def _esc(value) -> str:
    if value is None:
        return ""
    return (
        str(value)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\n", "<br/>")
    )


def _estilos() -> dict[str, ParagraphStyle]:
    return {
        "empresa_nombre": ParagraphStyle(
            "empresa_nombre",
            fontName="Helvetica-Bold",
            fontSize=15,
            textColor=BLANCO,
            leading=18,
            alignment=TA_LEFT,
        ),
        "empresa_sub": ParagraphStyle(
            "empresa_sub",
            fontName="Helvetica",
            fontSize=8.5,
            textColor=VERDE_200,
            leading=13,
            alignment=TA_LEFT,
        ),
        "empresa_ruc": ParagraphStyle(
            "empresa_ruc",
            fontName="Helvetica",
            fontSize=7.5,
            textColor=VERDE_200,
            leading=11,
            alignment=TA_LEFT,
        ),
        "comp_title": ParagraphStyle(
            "comp_title",
            fontName="Helvetica-Bold",
            fontSize=9,
            textColor=VERDE_200,
            leading=12,
            alignment=TA_RIGHT,
        ),
        "comp_num": ParagraphStyle(
            "comp_num",
            fontName="Helvetica-Bold",
            fontSize=20,
            textColor=BLANCO,
            leading=24,
            alignment=TA_RIGHT,
        ),
        "label": ParagraphStyle(
            "label",
            fontName="Helvetica-Bold",
            fontSize=7.5,
            textColor=TEXTO,
            leading=11,
            spaceAfter=3,
        ),
        "valor": ParagraphStyle(
            "valor",
            fontName="Helvetica",
            fontSize=9.5,
            textColor=NEGRO,
            leading=13,
        ),
        "section_title": ParagraphStyle(
            "section_title",
            fontName="Helvetica-Bold",
            fontSize=9.5,
            textColor=VERDE_700,
            leading=13,
            spaceAfter=5,
            alignment=TA_LEFT,
        ),
        "th": ParagraphStyle(
            "th",
            fontName="Helvetica-Bold",
            fontSize=8.5,
            textColor=BLANCO,
            leading=12,
        ),
        "th_r": ParagraphStyle(
            "th_r",
            fontName="Helvetica-Bold",
            fontSize=8.5,
            textColor=BLANCO,
            leading=12,
            alignment=TA_RIGHT,
        ),
        "td": ParagraphStyle(
            "td",
            fontName="Helvetica",
            fontSize=9,
            textColor=NEGRO,
            leading=13,
        ),
        "td_r": ParagraphStyle(
            "td_r",
            fontName="Helvetica",
            fontSize=9,
            textColor=NEGRO,
            leading=13,
            alignment=TA_RIGHT,
        ),
        "sub_l": ParagraphStyle(
            "sub_l",
            fontName="Helvetica",
            fontSize=9,
            textColor=TEXTO,
            leading=13,
        ),
        "sub_v": ParagraphStyle(
            "sub_v",
            fontName="Helvetica",
            fontSize=9,
            textColor=NEGRO,
            leading=13,
            alignment=TA_RIGHT,
        ),
        "total_l": ParagraphStyle(
            "total_l",
            fontName="Helvetica-Bold",
            fontSize=11,
            textColor=BLANCO,
            leading=14,
        ),
        "total_v": ParagraphStyle(
            "total_v",
            fontName="Helvetica-Bold",
            fontSize=11,
            textColor=BLANCO,
            leading=14,
            alignment=TA_RIGHT,
        ),
        "nota": ParagraphStyle(
            "nota",
            fontName="Helvetica-Oblique",
            fontSize=8.5,
            textColor=TEXTO,
            leading=12,
            alignment=TA_CENTER,
        ),
        "footer": ParagraphStyle(
            "footer",
            fontName="Helvetica",
            fontSize=8,
            textColor=VERDE_200,
            leading=12,
            alignment=TA_CENTER,
        ),
        "notas_body": ParagraphStyle(
            "notas_body",
            fontName="Helvetica",
            fontSize=9.5,
            textColor=NEGRO,
            leading=14,
        ),
    }


def _build_quote_pdf(
    quote: BulkQuoteRequest,
    subtotal: Decimal,
    igv: Decimal,
    total: Decimal,
    dest: Path,
) -> None:
    try:
        W, _ = A4
        MARGIN = 2 * cm
        CW = W - 2 * MARGIN

        doc = SimpleDocTemplate(
            str(dest),
            pagesize=A4,
            leftMargin=MARGIN,
            rightMargin=MARGIN,
            topMargin=MARGIN,
            bottomMargin=MARGIN,
            title=f"Cotización {quote_number_for(quote.id)} - {COMPANY_NAME}",
        )

        E = _estilos()
        story = []

        cf = quote.contact_form
        nombre_cliente = (
            f"{getattr(cf, 'sender_first_name', '') or ''} {getattr(cf, 'sender_last_name', '') or ''}".strip()
            or getattr(cf, "sender_email", "")
            or "—"
        )
        empresa_cliente = getattr(cf, "sender_company", None) or "—"
        correo_cliente = getattr(cf, "sender_email", None) or "—"
        telefono_cliente = getattr(cf, "sender_phone", None) or "—"

        quote_num = quote_number_for(quote.id)
        igv_pct = (Decimal(str(IGV_RATE)) * 100).quantize(Decimal("1"), ROUND_HALF_UP)

        fecha_dt = getattr(quote, "created_at", None)
        if fecha_dt:
            fecha_str = f"{fecha_dt.day} de {MESES[fecha_dt.month - 1]} de {fecha_dt.year}"
        else:
            fecha_str = "—"

        estado_raw = getattr(getattr(quote, "status", None), "value", None) or str(
            getattr(quote, "status", "pendiente")
        )
        estado_label = estado_raw.replace("_", " ").upper()

        # 1. HEADER dentro del ancho útil (CW) con márgenes conservados
        HPAD = 12
        logo_col_w = CW * 0.56
        right_col_w = CW * 0.44

        logo_img_h = 22 * mm
        logo_img_w = logo_img_h * (353 / 293)

        if LOGO_PATH.exists():
            icon_col_w = logo_img_w + 3 * mm
            text_col_w = max(logo_col_w - HPAD - icon_col_w - 4, 40)
            inner = Table(
                [[
                    RLImage(str(LOGO_PATH), width=logo_img_w, height=logo_img_h),
                    [
                        Paragraph(f"<b>{_esc(COMPANY_NAME)}</b>", E["empresa_nombre"]),
                        Paragraph("Equipos de Seguridad Industrial", E["empresa_sub"]),
                        Paragraph("RUC: 20612345678 · www.diajosac.com", E["empresa_ruc"]),
                    ],
                ]],
                colWidths=[icon_col_w, text_col_w],
            )
            inner.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]))
            logo_cell = inner
        else:
            logo_cell = [
                Paragraph(f"<b>{_esc(COMPANY_NAME)}</b>", E["empresa_nombre"]),
                Paragraph("Equipos de Seguridad Industrial", E["empresa_sub"]),
                Paragraph("RUC: 20612345678 · www.diajosac.com", E["empresa_ruc"]),
            ]

        ht = Table(
            [[
                logo_cell,
                [
                    Paragraph("COTIZACIÓN COMERCIAL", E["comp_title"]),
                    Spacer(1, 4),
                    Paragraph(f"#{_esc(quote_num)}", E["comp_num"]),
                ],
            ]],
            colWidths=[logo_col_w, right_col_w],
        )
        ht.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), VERDE_700),
            ("ROWPADDING", (0, 0), (-1, -1), 12),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (0, -1), HPAD),
            ("RIGHTPADDING", (1, 0), (1, -1), HPAD),
            ("ALIGN", (0, 0), (0, -1), "LEFT"),
        ]))
        story.append(ht)

        # 2. BANDA META
        mt = Table(
            [[
                [Paragraph("FECHA DE EMISIÓN", E["label"]), Paragraph(_esc(fecha_str), E["valor"])],
                [Paragraph("MONEDA / IGV", E["label"]), Paragraph(f"PEN (S/) · IGV {igv_pct}%", E["valor"])],
                [Paragraph("ESTADO", E["label"]), Paragraph(f"<b>{_esc(estado_label)}</b>", E["valor"])],
            ]],
            colWidths=[CW / 3] * 3,
        )
        mt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), VERDE_100),
            ("ROWPADDING", (0, 0), (-1, -1), 10),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("LINEAFTER", (0, 0), (1, -1), 0.8, VERDE_200),
        ]))
        story.append(mt)
        story.append(Spacer(1, 7 * mm))

        # 3. DATOS DEL CLIENTE
        story.append(Paragraph("DATOS DEL CLIENTE", E["section_title"]))
        story.append(HRFlowable(width=CW, thickness=2, color=VERDE_500, spaceAfter=7))

        ct = Table(
            [
                [
                    [Paragraph("Cliente", E["label"]), Paragraph(_esc(nombre_cliente), E["valor"])],
                    [Paragraph("Empresa", E["label"]), Paragraph(_esc(empresa_cliente), E["valor"])],
                ],
                [
                    [Paragraph("Correo electrónico", E["label"]), Paragraph(_esc(correo_cliente), E["valor"])],
                    [Paragraph("Teléfono", E["label"]), Paragraph(_esc(telefono_cliente), E["valor"])],
                ],
            ],
            colWidths=[CW * 0.50, CW * 0.50],
        )
        ct.setStyle(TableStyle([
            ("ROWPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
        ]))
        story.append(ct)
        story.append(Spacer(1, 7 * mm))

        # 4. DETALLE DE ÍTEMS
        story.append(Paragraph("DETALLE DE COTIZACIÓN", E["section_title"]))

        col_widths = [CW * 0.07, CW * 0.45, CW * 0.10, CW * 0.19, CW * 0.19]
        thead = [
            Paragraph("#", E["th"]),
            Paragraph("PRODUCTO / DESCRIPCIÓN", E["th"]),
            Paragraph("CANT.", E["th_r"]),
            Paragraph("P. UNIT. (S/)", E["th_r"]),
            Paragraph("IMPORTE (S/)", E["th_r"]),
        ]

        rows = []
        for idx, it in enumerate(quote.items):
            up = Decimal(str(it.unit_price))
            qty = Decimal(str(it.quantity))
            line = (up * qty).quantize(TWO, ROUND_HALF_UP)
            bg = BLANCO if idx % 2 == 0 else VERDE_100

            rows.append((
                Paragraph(str(idx + 1), E["td"]),
                Paragraph(_esc(it.product_name), E["td"]),
                Paragraph(_esc(it.quantity), E["td_r"]),
                Paragraph(f"S/ {up:,.2f}", E["td_r"]),
                Paragraph(f"S/ {line:,.2f}", E["td_r"]),
                bg,
            ))

        det_style = [
            ("BACKGROUND", (0, 0), (-1, 0), VERDE_600),
            ("ROWPADDING", (0, 0), (-1, -1), 9),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LINEBELOW", (0, 0), (-1, -1), 0.5, VERDE_200),
        ]
        for i, row in enumerate(rows):
            det_style.append(("BACKGROUND", (0, i + 1), (-1, i + 1), row[5]))

        det_table = Table([thead] + [r[:5] for r in rows], colWidths=col_widths, repeatRows=1)
        det_table.setStyle(TableStyle(det_style))
        story.append(det_table)

        story.append(Spacer(1, 2 * mm))
        story.append(
            Paragraph(
                f"Los precios unitarios e importes por ítem incluyen IGV ({igv_pct}%).",
                E["nota"],
            )
        )
        story.append(Spacer(1, 4 * mm))

        # 5. TOTALES
        sub_t = Table(
            [
                [Paragraph("Subtotal (sin IGV)", E["sub_l"]), Paragraph(f"S/ {subtotal:,.2f}", E["sub_v"])],
                [Paragraph(f"IGV ({igv_pct}%)", E["sub_l"]), Paragraph(f"S/ {igv:,.2f}", E["sub_v"])],
            ],
            colWidths=[CW * 0.78, CW * 0.22],
        )
        sub_t.setStyle(TableStyle([
            ("ROWPADDING", (0, 0), (-1, -1), 7),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("ALIGN", (1, 0), (1, -1), "RIGHT"),
            ("BACKGROUND", (0, 0), (-1, -1), VERDE_100),
            ("LINEBELOW", (0, -1), (-1, -1), 1.5, VERDE_500),
        ]))
        story.append(sub_t)

        total_t = Table(
            [[
                Paragraph("TOTAL COTIZADO (INCL. IGV)", E["total_l"]),
                Paragraph(f"S/ {total:,.2f}", E["total_v"]),
            ]],
            colWidths=[CW * 0.78, CW * 0.22],
        )
        total_t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), VERDE_600),
            ("ROWPADDING", (0, 0), (-1, -1), 11),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ]))
        story.append(total_t)

        # 6. NOTAS ADICIONALES (si existen)
        if quote.admin_notes:
            story.append(Spacer(1, 7 * mm))
            story.append(Paragraph("NOTAS Y CONDICIONES", E["section_title"]))
            story.append(HRFlowable(width=CW, thickness=2, color=VERDE_500, spaceAfter=6))
            story.append(Paragraph(_esc(quote.admin_notes), E["notas_body"]))

        story.append(Spacer(1, 7 * mm))
        story.append(
            Paragraph(
                f"Cotización referencial emitida por {_esc(COMPANY_NAME)}. Gracias por su preferencia.",
                E["nota"],
            )
        )
        story.append(Spacer(1, 6 * mm))

        # 7. FOOTER
        footer_t = Table(
            [[
                Paragraph(
                    f"{_esc(COMPANY_NAME)}  ·  Equipos de Seguridad Industrial  ·  Lima, Perú  ·  www.diajosac.com",
                    E["footer"],
                )
            ]],
            colWidths=[CW],
        )
        footer_t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), VERDE_700),
            ("ROWPADDING", (0, 0), (-1, -1), 10),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ]))
        story.append(footer_t)

        doc.build(story)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Error al generar el PDF de cotización: {exc}",
        ) from exc


def create_quote_pdf(session: Session, quote_id: UUID) -> CreatePdfOut:
    quote = _get_quote_or_404(session, quote_id)
    _assert_editable(quote)

    if not quote.items:
        raise HTTPException(
            status_code=400,
            detail="La cotización no tiene ítems. Genere o edite el borrador primero.",
        )

    items_sin_precio = [it for it in quote.items if it.unit_price is None]
    if items_sin_precio:
        nombres = ", ".join(it.product_name for it in items_sin_precio)
        raise HTTPException(
            status_code=400,
            detail=(
                f"Los siguientes productos no tienen precio: {nombres}. "
                "Edite la cotización antes de generar el PDF."
            ),
        )

    subtotal, igv, total = _compute_totals([_build_item_out(it) for it in quote.items])

    _ensure_pdf_dir()
    path = _pdf_path(quote_id)
    tmp = path.with_suffix(".pdf.tmp")

    try:
        _build_quote_pdf(quote, subtotal, igv, total, tmp)
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)

    quote.ai_generated_pdf = str(path)
    quote.total_estimated = total
    session.commit()

    return CreatePdfOut(
        id=quote.id,
        has_pdf=True,
        pdf_path=str(path),
    )


def get_pdf_path(session: Session, quote_id: UUID) -> Path:
    quote = _get_quote_or_404(session, quote_id)
    if not quote.ai_generated_pdf:
        raise HTTPException(
            status_code=404,
            detail="Esta cotización no tiene PDF generado aún.",
        )
    p = Path(quote.ai_generated_pdf)
    if not p.exists():
        raise HTTPException(
            status_code=404,
            detail="El archivo PDF no se encontró en el servidor.",
        )
    return p