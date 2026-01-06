from fastapi import HTTPException
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from string import Template
import os
from dotenv import load_dotenv

# Cargar las variables de entorno desde el archivo .env
load_dotenv()

def send_email(subject: str, recipient: str, form_data: dict):
    """
    Envía un correo electrónico utilizando las credenciales y la plantilla especificada.

    Args:
        subject (str): Asunto del correo.
        recipient (str): Dirección de correo del destinatario.
        form_data (dict): Datos del formulario para incluir en el correo.

    Returns:
        str: Mensaje de éxito.

    Raises:
        HTTPException: Si ocurre un error al enviar el correo.
    """
    try:
        # Obtener las credenciales de las variables de entorno
        sender_email = os.getenv("EMAIL_ADDRESS")
        sender_password = os.getenv("EMAIL_PASSWORD")
        smtp_server = os.getenv("SMTP_SERVER")
        smtp_port = int(os.getenv("SMTP_PORT", 465))  # Valor por defecto: 465 si no se especifica

        # Comprobar si todas las variables de entorno necesarias están presentes
        if not all([sender_email, sender_password, smtp_server, smtp_port]):
            raise ValueError("Faltan variables de entorno necesarias para enviar el correo.")
        
        # Leer la plantilla HTML para el correo
        with open("templates/email.html", "r", encoding="utf-8") as f:
            html_content = f.read()

        # Reemplazar los placeholders en la plantilla por los datos del formulario
        template = Template(html_content)
        # En lugar de . usar []
        html_message = template.safe_substitute(
            sender_first_name=form_data["sender_first_name"],
            sender_last_name=form_data["sender_last_name"],
            sender_email=form_data["sender_email"],
            sender_phone=form_data["sender_phone"],
            sender_company=form_data["sender_company"],
            message=form_data["message"]
        )


        # Crear el mensaje de correo utilizando MIMEMultipart
        msg = MIMEMultipart()
        msg["From"] = sender_email  # Dirección de correo del remitente
        msg["To"] = recipient  # Dirección del destinatario
        msg["Subject"] = subject  # Asunto del correo
        msg.attach(MIMEText(html_message, "html"))  # Adjuntar el contenido HTML del mensaje
        # Conectar al servidor SMTP_SSL
        with smtplib.SMTP_SSL(smtp_server, smtp_port) as server:
            print("Successful connection")
            server.login(sender_email, sender_password)  # Iniciar sesión en el servidor SMTP
            print("Successful login")
            response = server.sendmail(sender_email, recipient, msg.as_string())  # Enviar el correo
        if response:
            print("Errores al enviar el correo:")
            print(response)  # Si hay algún error, se imprimirá el diccionario con detalles del error
        else:
            print("Email sent successfully")

        return "Email sent successfully"  # Mensaje de éxito si todo salió bien
    
    except ValueError as ve:
        # Si faltan variables de entorno, se lanza una excepción con código 400
        raise HTTPException(status_code=400, detail=str(ve))
    except smtplib.SMTPException as smtp_e:
        # Si ocurre un error al interactuar con el servidor SMTP, se lanza una excepción con código 500
        raise HTTPException(status_code=500, detail=f"Error al enviar el correo (SMTP): {str(smtp_e)}")
    except Exception as e:
        # Para cualquier otro error general, se lanza una excepción con código 500
        raise HTTPException(status_code=500, detail=f"Error al enviar el correo: {str(e)}")


# Ejemplo de uso de la función send_email
if __name__ == "__main__":
    # Formato de los datos del formulario
    example_form_data = {
        "sender_first_name": "John",
        "sender_last_name": "Doe",
        "sender_email": "john.doe@example.com",
        "sender_phone": "123456789",
        "sender_company": "Diajo sac",
        "message": "Este es un correo de prueba."
    }

    # Prueba el envío de correo con los datos de ejemplo
    try:
        print(send_email("Asunto de prueba", "example5@mail.com", example_form_data))
    except HTTPException as e:
        print(f"Error al enviar el correo: {e.detail}")
