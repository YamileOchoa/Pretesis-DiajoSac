import logging
import os
from dotenv import load_dotenv
from fastapi import HTTPException
from sqlalchemy import create_engine, MetaData, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import sessionmaker

logger = logging.getLogger(__name__)

# Cargar las variables de entorno desde el archivo .env
load_dotenv()

# Obtener la URL de la base de datos desde las variables de entorno
DATABASE_URL = os.getenv('DATABASE_URL')

# Verificar que la variable de entorno esté configurada
if DATABASE_URL is None:
    raise HTTPException(status_code=500, detail="DATABASE_URL is not set in environment variables")

connect_args = {"connect_timeout": 5} if DATABASE_URL.startswith("postgresql") else {}

# Crear el motor de la base de datos utilizando la URL obtenida
# Agregamos configuraciones para manejar el pool de conexiones
engine = create_engine(
    DATABASE_URL,
    echo=True,  # Imprime las consultas SQL generadas
    pool_size=10,  # Número máximo de conexiones en el pool
    max_overflow=20,  # Número máximo de conexiones adicionales permitidas fuera del pool
    pool_recycle=3600,  # Recicla las conexiones después de 1 hora
    pool_timeout=30,  # Tiempo de espera para obtener una conexión del pool
    pool_pre_ping=True,  # Verifica que la conexión sea válida antes de usarla
    connect_args=connect_args,
)

# Crear una instancia de MetaData (opcional)
meta = MetaData()

# Configuración de la sesión de SQLAlchemy
# La sesión se utiliza para realizar las transacciones en la base de datos
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Función para obtener una sesión de base de datos
# El patrón de generador (yield) garantiza que la sesión se cierre correctamente
def get_session():
    session = SessionLocal()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def check_db_connection() -> bool:
    """Verifica conectividad básica con PostgreSQL sin exponer detalles."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except SQLAlchemyError:
        logger.warning("Fallo en health check de base de datos", exc_info=True)
        return False