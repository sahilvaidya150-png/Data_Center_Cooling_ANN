
from pathlib import Path
import joblib
import numpy as np
import tensorflow as tf

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text

try:
    from .database import save_prediction, engine
except ImportError:
    from database import save_prediction, engine

BASE_DIR = Path(__file__).resolve().parents[1]
MODEL_DIR = BASE_DIR / "models"

app = FastAPI(
    title="Data Center Cooling Prediction API",
    description="ANN-based 30-minute temperature forecasting",
    version="1.2.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = tf.keras.models.load_model(
    MODEL_DIR / "cooling_ann.keras"
)

scaler_X = joblib.load(MODEL_DIR / "scaler_X.pkl")
scaler_y = joblib.load(MODEL_DIR / "scaler_y.pkl")


class PredictionRequest(BaseModel):
    features: list[float] = Field(
        ...,
        min_length=96,
        max_length=96,
        description="96 raw historical input features"
    )


@app.get("/")
def home():
    return {
        "message": "Data Center Cooling Prediction API is running",
        "status": "success"
    }


@app.get("/health")
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        database_enabled = True
    except Exception:
        database_enabled = False

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "database_enabled": database_enabled
    }


@app.get("/history")
def get_prediction_history(limit: int = 20):
    try:
        limit = max(1, min(limit, 100))

        query = text("""
            SELECT
                id,
                predicted_temperature,
                actual_temperature,
                absolute_error,
                unit,
                forecast_minutes,
                created_at
            FROM prediction_history
            ORDER BY created_at DESC
            LIMIT :limit
        """)

        with engine.connect() as connection:
            result = connection.execute(
                query,
                {"limit": limit}
            )

            records = [
                dict(row._mapping)
                for row in result.fetchall()
            ]

        return {
            "status": "success",
            "total_records": len(records),
            "history": [
                {
                    **record,
                    "created_at": (
                        record["created_at"].isoformat()
                        if hasattr(record["created_at"], "isoformat")
                        else str(record["created_at"])
                        if record["created_at"]
                        else None
                    )
                }
                for record in records
            ]
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


@app.post("/predict")
def predict(request: PredictionRequest):
    try:
        features = np.array(
            request.features,
            dtype=np.float32
        ).reshape(1, 96)

        scaled_features = scaler_X.transform(features)

        prediction_scaled = model.predict(
            scaled_features,
            verbose=0
        )

        prediction = scaler_y.inverse_transform(
            prediction_scaled
        )

        predicted_temperature = round(
            float(prediction[0][0]), 3
        )

        record_id = save_prediction(
            predicted_temperature=predicted_temperature,
            forecast_minutes=30
        )

        return {
            "predicted_temperature": predicted_temperature,
            "unit": "Celsius",
            "forecast_minutes": 30,
            "database_saved": True,
            "record_id": record_id
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


@app.get("/analytics")
def get_analytics():
    try:
        import pandas as pd
        from sklearn.metrics import (
            mean_absolute_error,
            mean_squared_error,
            r2_score
        )

        predictions_file = (
            MODEL_DIR / "test_predictions.csv"
        )

        if not predictions_file.exists():
            raise HTTPException(
                status_code=404,
                detail="Test predictions file not found"
            )

        df = pd.read_csv(predictions_file)

        actual = df["actual_temperature"]
        predicted = df["predicted_temperature"]

        return {
            "status": "success",
            "mae": round(float(mean_absolute_error(actual, predicted)), 4),
            "rmse": round(float(np.sqrt(mean_squared_error(actual, predicted))), 4),
            "r2": round(float(r2_score(actual, predicted)), 4),
            "bias": round(float((predicted - actual).mean()), 4),
            "test_samples": int(len(df)),
            "forecast_minutes": 30,
            "unit": "Celsius"
        }

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
