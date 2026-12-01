
import os
from sqlalchemy import create_engine, text

DATABASE_URL = os.environ.get("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is missing")

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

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
