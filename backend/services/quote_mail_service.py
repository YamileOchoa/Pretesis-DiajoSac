from __future__ import annotations

import html
import os
import smtplib
import ssl
from email.header import Header
from email.mime.application import MIMEApplication
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path

from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv()

SMTP_TIMEOUT = 30   


def _company_name() -> str:
    from backend.utils.cotizacion_generator import COMPANY_NAME
    return COMPANY_NAME


def send_quote_email(recipient: str, quote_number: str, pdf_path: Path) -> None:

    if not recipient:
        raise HTTPException(status_code=400, detail="La cotización no tiene correo de destino.")

    pdf_path = Path(pdf_path)
    if not pdf_path.is_file():
        raise HTTPException(status_code=404, detail="El archivo PDF no se encontró en el servidor.")

    sender_email    = os.getenv("EMAIL_ADDRESS")
    sender_password = os.getenv("EMAIL_PASSWORD")
    smtp_server     = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    try:
        smtp_port = int(os.getenv("EMAIL_SMTP_PORT", "465"))
    except ValueError:
        raise HTTPException(status_code=500, detail="EMAIL_SMTP_PORT no es un número válido.")

    if not all([sender_email, sender_password, smtp_server]):
        raise HTTPException(
            status_code=500,
            detail="Faltan variables de entorno de correo (EMAIL_ADDRESS, EMAIL_PASSWORD, SMTP_SERVER).",
        )

    company  = html.escape(_company_name())
    number   = html.escape(quote_number)
    subject  = f"Cotización B2B N° {quote_number} – {_company_name()}"
    html_body = f"""\
<html>
<body>
<p>Estimado/a cliente,</p>
<p>Adjunto encontrará la cotización B2B solicitada (N° <strong>{number}</strong>).
Los precios consignados incluyen IGV.</p>
<p>Si tiene alguna consulta, no dude en contactarnos.</p>
<br>
<p>Atentamente,</p>
<p><strong>{company}</strong></p>
</body>
</html>"""

    msg = MIMEMultipart()
    msg["From"]    = sender_email
    msg["To"]      = recipient
    msg["Subject"] = Header(subject, "utf-8")
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    attachment = MIMEApplication(pdf_path.read_bytes(), _subtype="pdf")
    attachment.add_header(
        "Content-Disposition", "attachment",
        filename=f"cotizacion_{quote_number}.pdf",
    )
    msg.attach(attachment)

    context = ssl.create_default_context()
    try:
        if smtp_port == 465:
            server = smtplib.SMTP_SSL(smtp_server, smtp_port, timeout=SMTP_TIMEOUT, context=context)
        else:
            server = smtplib.SMTP(smtp_server, smtp_port, timeout=SMTP_TIMEOUT)
        with server:
            if smtp_port != 465:
                server.starttls(context=context)
            server.login(sender_email, sender_password)
            refused = server.sendmail(sender_email, [recipient], msg.as_string())
    except smtplib.SMTPException as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Error SMTP al enviar la cotización: {exc}",
        )
    except (OSError, ssl.SSLError) as exc:      # timeout, DNS, conexión rechazada
        raise HTTPException(
            status_code=502,
            detail=f"No se pudo conectar con el servidor de correo: {exc}",
        )

    if refused:
        raise HTTPException(
            status_code=502,
            detail=f"El servidor de correo rechazó al destinatario: {refused}",
        )