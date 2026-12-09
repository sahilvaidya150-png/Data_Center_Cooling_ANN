
import os
from pathlib import Path

from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parents[1]
DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    f"sqlite:///{(BASE_DIR / 'coolingsense.db').as_posix()}"
)

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

with engine.begin() as connection:
    connection.execute(text("""
        CREATE TABLE IF NOT EXISTS prediction_history (
            id INTEGER PRIMARY KEY,
            predicted_temperature FLOAT,
            actual_temperature FLOAT,
            absolute_error FLOAT,
            unit VARCHAR(20) DEFAULT 'Celsius',
            forecast_minutes INTEGER DEFAULT 30,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """))

def save_prediction(
    predicted_temperature,
    actual_temperature=None,
    absolute_error=None,
    forecast_minutes=30
):
    query = text("""
        INSERT INTO prediction_history (
            predicted_temperature,
            actual_temperature,
            absolute_error,
            forecast_minutes
        )
        VALUES (
            :predicted_temperature,
            :actual_temperature,
            :absolute_error,
            :forecast_minutes
        )
        RETURNING id
    """)

    with engine.begin() as connection:
        result = connection.execute(query, {
            "predicted_temperature": predicted_temperature,
            "actual_temperature": actual_temperature,
            "absolute_error": absolute_error,
            "forecast_minutes": forecast_minutes
        })

        return result.scalar()
