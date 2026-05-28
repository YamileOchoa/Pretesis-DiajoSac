import io
import os
from decimal import Decimal
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, Image as RLImage, Indenter
)
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT

# ── Colores DIAJO SAC ──────────────────────────────────────────
VERDE_500  = colors.HexColor("#01b051")
VERDE_600  = colors.HexColor("#019745")
VERDE_700  = colors.HexColor("#1E7445")
VERDE_100  = colors.HexColor("#e6f7ee")
VERDE_200  = colors.HexColor("#ccf0dd")
NEGRO      = colors.HexColor("#2f2e3a")
HEADING    = colors.HexColor("#404742")
TEXTO      = colors.HexColor("#545454")
BLANCO     = colors.HexColor("#ffffff")
GRIS_CLARO = colors.HexColor("#f3f4f6")
GRIS_BORDE = colors.HexColor("#d1d5db")
ROJO       = colors.HexColor("#f44336")
AMARILLO   = colors.HexColor("#D97706")
AZUL       = colors.HexColor("#2563EB")

IGV_RATE = Decimal("0.18")

ESTADO_MAP = {
    "pendiente":  (AMARILLO,  "PENDIENTE"),
    "confirmado": (VERDE_500, "CONFIRMADO"),
    "listo":      (VERDE_600, "LISTO PARA RECOJO"),
    "entregado":  (VERDE_700, "ENTREGADO"),
    "cancelado":  (ROJO,      "CANCELADO"),
}
PAGO_MAP = {
    "pendiente":   (AMARILLO,  "PENDIENTE"),
    "aprobado":    (VERDE_500, "APROBADO"),
    "rechazado":   (ROJO,      "RECHAZADO"),
    "reembolsado": (AZUL,      "REEMBOLSADO"),
}

# Ruta al logo blanco — ajusta si lo mueves
LOGO_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "logo_white.png")

def _estilos():
    return {
        "empresa_sub": ParagraphStyle(
            "empresa_sub", fontName="Helvetica", fontSize=8.5,
            textColor=VERDE_200, leading=13, alignment=TA_LEFT,
        ),
        "comp_title": ParagraphStyle(
            "comp_title", fontName="Helvetica-Bold", fontSize=9,
            textColor=VERDE_200, leading=12, alignment=TA_RIGHT,
        ),
        "comp_num": ParagraphStyle(
            "comp_num", fontName="Helvetica-Bold", fontSize=20,
            textColor=BLANCO, leading=24, alignment=TA_RIGHT,
        ),
        "label": ParagraphStyle(
            "label", fontName="Helvetica-Bold", fontSize=7.5,
            textColor=TEXTO, leading=11, spaceAfter=3,
        ),
        "valor": ParagraphStyle(
            "valor", fontName="Helvetica", fontSize=10,
            textColor=NEGRO, leading=14,
        ),
        "section_title": ParagraphStyle(
            "section_title", fontName="Helvetica-Bold", fontSize=9.5,
            textColor=VERDE_700, leading=13, spaceAfter=5, alignment=TA_LEFT,
        ),
        "empresa_nombre": ParagraphStyle(
            "empresa_nombre", fontName="Helvetica-Bold", fontSize=15,
            textColor=BLANCO, leading=18, alignment=TA_LEFT,
        ),
        "empresa_ruc": ParagraphStyle(
            "empresa_ruc", fontName="Helvetica", fontSize=7.5,
            textColor=VERDE_200, leading=11, alignment=TA_LEFT,
        ),
        "th": ParagraphStyle(
            "th", fontName="Helvetica-Bold", fontSize=8.5,
            textColor=BLANCO, leading=12,
        ),
        "th_r": ParagraphStyle(
            "th_r", fontName="Helvetica-Bold", fontSize=8.5,
            textColor=BLANCO, leading=12, alignment=TA_RIGHT,
        ),
        "td": ParagraphStyle(
            "td", fontName="Helvetica", fontSize=9,
            textColor=NEGRO, leading=13,
        ),
        "td_r": ParagraphStyle(
            "td_r", fontName="Helvetica", fontSize=9,
            textColor=NEGRO, leading=13, alignment=TA_RIGHT,
        ),
        "sub_l": ParagraphStyle(
            "sub_l", fontName="Helvetica", fontSize=9,
            textColor=TEXTO, leading=13,
        ),
        "sub_v": ParagraphStyle(
            "sub_v", fontName="Helvetica", fontSize=9,
            textColor=NEGRO, leading=13, alignment=TA_RIGHT,
        ),
        "total_l": ParagraphStyle(
            "total_l", fontName="Helvetica-Bold", fontSize=11,
            textColor=BLANCO, leading=14,
        ),
        "total_v": ParagraphStyle(
            "total_v", fontName="Helvetica-Bold", fontSize=11,
            textColor=BLANCO, leading=14, alignment=TA_RIGHT,
        ),
        "nota": ParagraphStyle(
            "nota", fontName="Helvetica-Oblique", fontSize=8.5,
            textColor=TEXTO, leading=12, alignment=TA_CENTER,
        ),
        "footer": ParagraphStyle(
            "footer", fontName="Helvetica", fontSize=8,
            textColor=VERDE_200, leading=12, alignment=TA_CENTER,
        ),
        "recojo": ParagraphStyle(
            "recojo", fontName="Helvetica", fontSize=9.5,
            textColor=NEGRO, leading=14,
        ),
    }


def generar_comprobante_pdf(order) -> bytes:
    buffer = io.BytesIO()
    W, H   = A4
    MARGIN = 14 * mm              
    CW     = W - 2 * MARGIN       

    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=0, rightMargin=0,
        topMargin=0,  bottomMargin=0,
        title="Comprobante de Pedido DIAJO SAC",
    )

    E = _estilos()
    story = []

    # ── Datos ──────────────────────────────────────────────────
    cliente        = order.client
    nombre_cliente = f"{cliente.first_name or ''} {cliente.last_name or ''}".strip() or cliente.email
    dni_cliente    = cliente.dni or "—"

    pago            = order.payments[-1] if order.payments else None
    pago_status_key = pago.status.value if pago else "pendiente"
    pago_method     = (pago.payment_method or "Mercado Pago") if pago else "—"

    orden_status_key         = order.status.value
    orden_color, orden_label = ESTADO_MAP.get(orden_status_key, (TEXTO, orden_status_key.upper()))

    order_id_short = str(order.id).upper().replace("-", "")[:8]

    MESES     = ["enero","febrero","marzo","abril","mayo","junio",
                 "julio","agosto","septiembre","octubre","noviembre","diciembre"]
    fecha_dt  = order.created_at
    fecha_str = f"{fecha_dt.day} de {MESES[fecha_dt.month-1]} de {fecha_dt.year}"

    # ─────────────────────────────────────────────────────────
    # 1. HEADER — borde a borde
    # ─────────────────────────────────────────────────────────
    HPAD = 16
    logo_col_w  = W * 0.50
    right_col_w = W * 0.50

    # Logo — ratio real: 353 × 293 px (casi cuadrado)
    logo_img_h = 26 * mm
    logo_img_w = logo_img_h * (353 / 293)

    # Celda izquierda: [ícono | nombre + subtítulo + RUC] en tabla anidada
    if os.path.exists(LOGO_PATH):
        icon_col_w = logo_img_w + 3 * mm
        text_col_w = logo_col_w - HPAD - icon_col_w - 4
        inner = Table([[
            RLImage(LOGO_PATH, width=logo_img_w, height=logo_img_h),
            [
                Paragraph("<b>DIAJO SAC</b>", E["empresa_nombre"]),
                Paragraph("Equipos de Seguridad Industrial", E["empresa_sub"]),
                Paragraph("RUC: 20612345678 · www.diajosac.com", E["empresa_ruc"]),
            ],
        ]], colWidths=[icon_col_w, text_col_w])
        inner.setStyle(TableStyle([
            ("VALIGN",        (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING",   (0, 0), (-1, -1), 0),
            ("RIGHTPADDING",  (0, 0), (-1, -1), 0),
            ("TOPPADDING",    (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        logo_cell = inner
    else:
        logo_cell = [
            Paragraph("<b>DIAJO SAC</b>", E["empresa_nombre"]),
            Paragraph("Equipos de Seguridad Industrial", E["empresa_sub"]),
            Paragraph("RUC: 20612345678 · www.diajosac.com", E["empresa_ruc"]),
        ]

    header_data = [[
        logo_cell,
        [
            Paragraph("COMPROBANTE DE PEDIDO", E["comp_title"]),
            Spacer(1, 6),
            Paragraph(f"#{order_id_short}", E["comp_num"]),
        ],
    ]]

    ht = Table(header_data, colWidths=[logo_col_w, right_col_w])
    ht.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, -1), VERDE_700),
        ("ROWPADDING",   (0, 0), (-1, -1), 14),
        ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING",  (0, 0), (0, -1),  HPAD),
        ("RIGHTPADDING", (1, 0), (1, -1),  HPAD),
        ("ALIGN",        (0, 0), (0, -1),  "LEFT"),
    ]))
    story.append(ht)

    # ─────────────────────────────────────────────────────────
    # 2. BANDA META — borde a borde
    # ─────────────────────────────────────────────────────────
    mt = Table([[
        [Paragraph("FECHA DE EMISIÓN", E["label"]),
         Paragraph(fecha_str, E["valor"])],
        [Paragraph("MÉTODO DE PAGO", E["label"]),
         Paragraph(pago_method.upper(), E["valor"])],
        [Paragraph("ESTADO DEL PEDIDO", E["label"]),
         Paragraph(f'<font color="{orden_color.hexval()}"><b>{orden_label}</b></font>', E["valor"])],
    ]], colWidths=[W / 3] * 3)
    mt.setStyle(TableStyle([
        ("BACKGROUND",  (0, 0), (-1, -1), VERDE_100),
        ("ROWPADDING",  (0, 0), (-1, -1), 12),
        ("VALIGN",      (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), MARGIN),
        ("LINEAFTER",   (0, 0), (1, -1),  0.8, VERDE_200),
    ]))
    story.append(mt)

    # Indentar el contenido interior (equivale a los márgenes)
    story.append(Indenter(MARGIN, MARGIN))
    story.append(Spacer(1, 8 * mm))

    # ─────────────────────────────────────────────────────────
    # 3. DATOS DEL CLIENTE
    # ─────────────────────────────────────────────────────────
    story.append(Paragraph("DATOS DEL CLIENTE", E["section_title"]))
    story.append(HRFlowable(width=CW, thickness=2, color=VERDE_500, spaceAfter=8))

    ct = Table([[
        [Paragraph("Nombre completo", E["label"]),
         Paragraph(nombre_cliente, E["valor"])],
        [Paragraph("Correo electrónico", E["label"]),
         Paragraph(cliente.email, E["valor"])],
        [Paragraph("Teléfono", E["label"]),
         Paragraph(cliente.phone or "—", E["valor"])],
        [Paragraph("DNI", E["label"]),
         Paragraph(dni_cliente, E["valor"])],
    ]], colWidths=[CW * 0.36, CW * 0.31, CW * 0.17, CW * 0.16])
    ct.setStyle(TableStyle([
        ("ROWPADDING",  (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("VALIGN",      (0, 0), (-1, -1), "TOP"),
        ("ALIGN",       (0, 0), (-1, -1), "LEFT"),
    ]))
    story.append(ct)
    story.append(Spacer(1, 8 * mm))

    # ─────────────────────────────────────────────────────────
    # 4. DETALLE DEL PEDIDO
    # ─────────────────────────────────────────────────────────
    story.append(Paragraph("DETALLE DEL PEDIDO", E["section_title"]))

    col_widths = [CW * 0.42, CW * 0.16, CW * 0.12, CW * 0.15, CW * 0.15]

    thead = [
        Paragraph("PRODUCTO / DESCRIPCIÓN", E["th"]),
        Paragraph("VARIANTE",               E["th"]),
        Paragraph("CANT.",                  E["th_r"]),
        Paragraph("P. UNIT.",               E["th_r"]),
        Paragraph("SUBTOTAL",               E["th_r"]),
    ]

    rows = []
    for i, item in enumerate(order.items):
        prod_name = item.product.name if item.product else "—"
        variante  = "—"
        if item.variant:
            partes = []
            if item.variant.size:  partes.append(item.variant.size)
            if item.variant.color: partes.append(item.variant.color)
            variante = " / ".join(partes) if partes else "—"

        qty   = item.quantity
        punit = Decimal(str(item.unit_price))
        sub   = qty * punit
        bg    = BLANCO if i % 2 == 0 else VERDE_100

        rows.append((
            Paragraph(prod_name,         E["td"]),
            Paragraph(variante,          E["td"]),
            Paragraph(str(qty),          E["td_r"]),
            Paragraph(f"S/ {punit:.2f}", E["td_r"]),
            Paragraph(f"S/ {sub:.2f}",   E["td_r"]),
            bg,
        ))

    det_style = [
        ("BACKGROUND",  (0, 0), (-1, 0), VERDE_600),
        ("ROWPADDING",  (0, 0), (-1, -1), 10),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("VALIGN",      (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW",   (0, 0), (-1, -1), 0.5, VERDE_200),
    ]
    for i, row in enumerate(rows):
        det_style.append(("BACKGROUND", (0, i + 1), (-1, i + 1), row[5]))

    det_table = Table([thead] + [r[:5] for r in rows], colWidths=col_widths)
    det_table.setStyle(TableStyle(det_style))
    story.append(det_table)

    # ─────────────────────────────────────────────────────────
    # 5. TOTALES
    # ─────────────────────────────────────────────────────────
    total_con_igv    = Decimal(str(order.total_amount))
    subtotal_sin_igv = (total_con_igv / (1 + IGV_RATE)).quantize(Decimal("0.01"))
    igv              = total_con_igv - subtotal_sin_igv

    sub_t = Table(
        [[Paragraph(r[0], E["sub_l"]), Paragraph(r[1], E["sub_v"])] for r in [
            ["Subtotal (sin IGV)", f"S/ {subtotal_sin_igv:.2f}"],
            ["IGV (18%)",          f"S/ {igv:.2f}"],
        ]],
        colWidths=[CW * 0.80, CW * 0.20],
    )
    sub_t.setStyle(TableStyle([
        ("ROWPADDING",  (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("ALIGN",       (1, 0), (1, -1),  "RIGHT"),
        ("BACKGROUND",  (0, 0), (-1, -1), VERDE_100),
        ("LINEBELOW",   (0, -1), (-1, -1), 1.5, VERDE_500),
    ]))
    story.append(sub_t)

    total_t = Table(
        [[Paragraph("TOTAL PAGADO", E["total_l"]),
          Paragraph(f"S/ {total_con_igv:.2f}", E["total_v"])]],
        colWidths=[CW * 0.80, CW * 0.20],
    )
    total_t.setStyle(TableStyle([
        ("BACKGROUND",  (0, 0), (-1, -1), VERDE_600),
        ("ROWPADDING",  (0, 0), (-1, -1), 12),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("ALIGN",       (1, 0), (1, -1),  "RIGHT"),
    ]))
    story.append(total_t)
    story.append(Spacer(1, 9 * mm))

    # ─────────────────────────────────────────────────────────
    # 6. PUNTO DE RECOJO
    # ─────────────────────────────────────────────────────────
    story.append(Paragraph("PUNTO DE RECOJO", E["section_title"]))
    story.append(HRFlowable(width=CW, thickness=2, color=VERDE_500, spaceAfter=8, hAlign="CENTER"))
    story.append(Paragraph(
        "Av. El Sauce 567, Surquillo, Lima, Perú<br/>Lun–Vie 8am–6pm",
        E["recojo"],
    ))
    story.append(Spacer(1, 9 * mm))

    # ─────────────────────────────────────────────────────────
    # 7. NOTA
    # ─────────────────────────────────────────────────────────
    story.append(Paragraph(
        "Este comprobante es válido como constancia de su pedido. Gracias por su compra.",
        E["nota"],
    ))
    story.append(Spacer(1, 7 * mm))
    story.append(Indenter(-MARGIN, -MARGIN))  # quitar indentación antes del footer

    # ─────────────────────────────────────────────────────────
    # 8. FOOTER — borde a borde
    # ─────────────────────────────────────────────────────────
    footer_t = Table(
        [[Paragraph("DIAJO SAC  ·  Equipos de Seguridad Industrial  ·  Lima, Perú  ·  www.diajosac.com", E["footer"])]],
        colWidths=[W],
    )
    footer_t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), VERDE_700),
        ("ROWPADDING", (0, 0), (-1, -1), 12),
        ("ALIGN",      (0, 0), (-1, -1), "CENTER"),
    ]))
    story.append(footer_t)

    doc.build(story)
    return buffer.getvalue()


# ── DEMO ──────────────────────────────────────────────────────
if __name__ == "__main__":
    from types import SimpleNamespace
    import datetime

    product  = SimpleNamespace(name="Casco de Seguridad Industrial MSA V-Gard")
    product2 = SimpleNamespace(name="Guantes de Nitrilo NEON L/O 6")
    variant  = SimpleNamespace(size="L", color="Negro")

    items = [
        SimpleNamespace(product=product,  variant=variant, quantity=2, unit_price=Decimal("89.90")),
        SimpleNamespace(product=product2, variant=None,    quantity=6, unit_price=Decimal("3.78")),
    ]
    payment = SimpleNamespace(
        status=SimpleNamespace(value="aprobado"),
        payment_method="master", amount=Decimal("202.48"),
        paid_at=datetime.datetime.now()
    )
    cliente = SimpleNamespace(
        first_name="Yamile", last_name="Ochoa",
        email="yamile.ochoa@tecsup.edu.pe",
        phone="987654321", dni="74512389"
    )
    order = SimpleNamespace(
        id="9f0e3403-21c5-4d21-b24c-7750d1e4c529",
        client=cliente, items=items, payments=[payment],
        status=SimpleNamespace(value="listo"),
        total_amount=Decimal("202.48"),
        created_at=datetime.datetime(2026, 5, 28, 20, 41, 35),
    )

    pdf = generar_comprobante_pdf(order)
    out = "/mnt/user-data/outputs/comprobante_demo.pdf"
    with open(out, "wb") as f:
        f.write(pdf)
    print(f"PDF: {len(pdf):,} bytes → {out}")