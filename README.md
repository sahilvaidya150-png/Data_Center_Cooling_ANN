# ❄️ CoolSense AI — Data Center Temperature Forecasting

An academic portfolio prototype that uses an Artificial Neural Network (ANN) to forecast data-center inlet-air temperature 30 minutes ahead.

> **Scope:** One selected sensor node (`r065c01s01`), five-minute sampling, 30-minute forecast horizon. This project is a forecasting prototype, not a live cooling-control system.

## Project at a glance

| Item | Details |
|---|---|
| Problem | Forecast future inlet-air temperature |
| Model | Artificial Neural Network |
| Framework | TensorFlow / Keras |
| Backend | FastAPI |
| Frontend | React + Vite |
| Storage | SQLite prediction history |
| Dataset | Marconi A2 Data Center sensor measurements |

## Features

- 30-minute-ahead temperature prediction
- FastAPI prediction endpoint
- React monitoring dashboard
- Prediction history and CSV export
- Model and backend health endpoints
- Model-performance analytics

## Data and methodology

The workflow combines inlet temperature, outlet temperature, and power-consumption measurements. The documented preprocessing includes five-minute resampling, rolling features, time-of-day encoding, and a chronological train/validation/test split.

The model uses 12 historical time steps and eight features per step (96 input values), followed by dense layers of 128, 64, and 32 units with dropout.

## Reported test results

| Metric | Value |
|---|---:|
| MAE | 1.2437 °C |
| RMSE | 1.5119 °C |
| R² | 0.5069 |
| Bias | -1.1096 °C |
| Test samples | 15,169 |

These are the results recorded in the repository's current evaluation documentation. Re-run the evaluation before comparing them with a different model or dataset split.

## Run locally

```bash
git clone https://github.com/sahilvaidya150-png/Data_Center_Cooling_ANN.git
cd Data_Center_Cooling_ANN
python -m pip install -r requirements.txt
npm --prefix frontend install
```

Start the API from the project root:

```bash
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8001
```

Start the frontend in another terminal:

```bash
npm --prefix frontend run dev -- --host 127.0.0.1
```

Open the Vite URL shown in the terminal (normally `http://127.0.0.1:5173`). API documentation is available at `http://127.0.0.1:8001/docs`.

To retrain, place the original dataset files in `dataset/raw/` using the filenames expected by the training script, then run:

```bash
python ml/training/train.py
```

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend/model health |
| POST | `/predict` | Generate a forecast |
| GET | `/history` | Read prediction history |
| GET | `/analytics` | Read model metrics |

## Limitations

- Academic/portfolio prototype; not validated for operational decisions.
- Forecasts one temperature value for one sensor node.
- No live sensor ingestion or physical equipment control.
- Dashboard alerts use demonstration threshold logic.
- Further temporal validation and operational testing are required.

## Next steps

- Add screenshots and a short recorded demo.
- Compare against persistence and classical forecasting baselines.
- Add time-series cross-validation and prediction intervals.
- Validate on additional nodes and time periods.
- Add reproducible environment/version details.

## Author

**Sahil Vaidya** · [GitHub](https://github.com/sahilvaidya150-png)
