from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from models.models import Webinar, WebinarRegistration
from schemas.webinar_registration import (
    WebinarRegistrationCreate,
    WebinarRegistrationResponse
)
from config.db import get_session
from config.filter import analyze_text
import requests
from datetime import datetime

# ✅ Función para formatear fechas en español sin locale
def format_spanish_date(date_obj):
    """Formatea fecha en español sin depender de locale del sistema"""
    meses = [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
    ]
    return f"{date_obj.day} de {meses[date_obj.month - 1]} de {date_obj.year}"

webinar_registrations = APIRouter(
    prefix="/webinar-registrations",
    tags=["webinar-registrations"]
)


@webinar_registrations.post(
    "/",
    response_model=WebinarRegistrationResponse
)
async def register_to_webinar(
    registration: WebinarRegistrationCreate,
    background_tasks: BackgroundTasks,
    session: Session = Depends(get_session)
):
    """
    Registra a un usuario en un webinar con validaciones anti-spam.

    Protecciones:
    - Verifica que el webinar exista y esté activo
    - Evita registros duplicados por email
    - Analiza contenido para evitar spam o lenguaje inapropiado
    """

    # 1️⃣ Verificar que el webinar exista y esté activo
    webinar = (
        session.query(Webinar)
        .filter(
            Webinar.id == registration.webinar_id,
            Webinar.is_active == 1
        )
        .first()
    )

    if webinar is None:
        raise HTTPException(
            status_code=404,
            detail="Webinar not found or inactive"
        )

    # 2️⃣ Evitar registros duplicados por email
    existing_registration = (
        session.query(WebinarRegistration)
        .filter(
            WebinarRegistration.webinar_id == registration.webinar_id,
            WebinarRegistration.email == registration.email
        )
        .first()
    )

    if existing_registration:
        raise HTTPException(
            status_code=400,
            detail="This email is already registered for this webinar"
        )

    # 3️⃣ Validar contenido (anti-spam)
    campos_a_validar = [
        registration.first_name,
        registration.last_name,
        registration.company,
        registration.message
    ]

    for valor in campos_a_validar:
        if valor:
            try:
                score = analyze_text(valor)
                if score is not None and score > 0.6:
                    raise HTTPException(
                        status_code=400,
                        detail="Inappropriate content detected"
                    )
            except requests.exceptions.RequestException:
                raise HTTPException(
                    status_code=503,
                    detail="Text analysis service unavailable"
                )

    # 4️⃣ Crear registro en la base de datos
    new_registration = WebinarRegistration(
        **registration.model_dump()
    )

    session.add(new_registration)
    session.commit()
    session.refresh(new_registration)

    # 5️⃣ Formatear fecha y hora para el email (✅ SIN LOCALE)
    event_date_formatted = format_spanish_date(webinar.event_date)
    start_end_time_formatted = f"{webinar.start_time} – {webinar.end_time} (hora Perú)"

    # Agregamos atributos temporales para usar en el template
    new_registration._event_date_formatted = event_date_formatted
    new_registration._start_end_time_formatted = start_end_time_formatted
    new_registration._webinar_title = webinar.title

    # 6️⃣ (Opcional) Enviar email con BackgroundTasks
    # background_tasks.add_task(send_webinar_email, new_registration)  
    # Aquí enviarías el email usando tu template HTML

    return new_registration