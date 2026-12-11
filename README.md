# ❄️ CoolSense AI

### Intelligent Data Center Temperature Forecasting Using ANN

**Predict. Monitor. Understand.**

**Maintainer:** Sahil Vaidya · **GitHub:** [sahilvaidya150-png](https://github.com/sahilvaidya150-png) · **Repository:** [Data_Center_Cooling_ANN](https://github.com/sahilvaidya150-png/Data_Center_Cooling_ANN)

---

## 📌 About the Project

CoolSense AI is an Artificial Neural Network (ANN) based prototype that forecasts data center inlet air temperature 30 minutes ahead.

It integrates machine learning, a FastAPI backend, local SQLite prediction history, and a React dashboard.

- **Selected node:** `r065c01s01`
- **Sampling interval:** 5 minutes
- **Forecast horizon:** 30 minutes

## ✨ Key Features

- 🌡️ 30-minute ahead temperature forecasting
- 🧠 ANN model using TensorFlow and Keras
- 📊 Interactive React dashboard
- ⚙️ FastAPI prediction backend
- 🗄️ Local SQLite prediction history
- 📈 Model performance analytics
- 📁 Prediction history CSV export
- 🔍 Backend and model health monitoring

## 📂 Dataset

**Dataset:** Marconi A2 Data Center

Sensor measurements:
- Inlet air temperature
- Outlet air temperature
- Power consumption

Raw dataset files are excluded from GitHub because of their large size.

Place the three original files inside `dataset/raw/`:

- `Marconi_A2_Inlet_Air_Temp.csv.gz`
- `Marconi_A2_Outlet_Air_Temp.csv.gz`
- `Marconi_A2_Power_Consumption.csv.gz`

## 🔬 Data Processing

- Data cleaning and merging
- 5-minute resampling
- Feature engineering and rolling averages
- Time-of-day encoding
- 12 historical time steps
- 8 features per time step
- 96 input features
- Chronological train, validation and test split

## 🧠 ANN Architecture

| Layer | Configuration |
|---|---|
| Input | 96 features |
| Dense 1 | 128 neurons, ReLU |
| Dropout | 0.20 |
| Dense 2 | 64 neurons, ReLU |
| Dropout | 0.15 |
| Dense 3 | 32 neurons, ReLU |
| Output | 1 neuron, Linear |

**Target:** Inlet air temperature after 30 minutes.

## 📊 Model Performance

Results from the saved test prediction dataset:

| Metric | Result |
|---|---:|
| MAE | 1.2437 °C |
| RMSE | 1.5119 °C |
| R² Score | 0.5069 |
| Bias | -1.1096 °C |
| Test samples | 15,169 |

## 🖥️ Technology Stack

| Category | Technologies |
|---|---|
| Language | Python, JavaScript |
| Machine Learning | TensorFlow, Keras, Scikit-learn |
| Data Processing | NumPy, Pandas |
| Backend | FastAPI, SQLAlchemy |
| Database | SQLite |
| Frontend | React, Vite |
| Visualization | Recharts, Matplotlib |

## 🗂️ Project Structure

- `backend/` — FastAPI and database integration
- `dataset/raw/` — Raw sensor files (stored separately)
- `frontend/` — React dashboard
- `ml/training/` — ANN training script
- `models/` — Trained model, scalers and predictions
- `reports/` — Evaluation report and figures

## 🚀 Installation

### 1. Clone the repository

```bash
git clone https://github.com/sahilvaidya150-png/Data_Center_Cooling_ANN.git
cd Data_Center_Cooling_ANN
```

### 2. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 3. Install frontend dependencies

```bash
npm --prefix frontend install
```

The backend uses `coolingsense.db` (SQLite) in the project root by default. No database server or credentials are required.

### 4. Start the backend

From the project root, run:

```bash
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8001
```

API documentation: `http://127.0.0.1:8001/docs`

### 5. Start the frontend

In a second terminal, from the project root:

```bash
npm --prefix frontend run dev -- --host 127.0.0.1
```

Open the frontend URL printed by Vite (normally `http://127.0.0.1:5173`). The Vite development server proxies `/api` requests to the backend on port `8001`.

### Optional: Retrain the model

The included model can be used without retraining. To train it again, place all three dataset files in `dataset/raw/` as listed above, install the Python dependencies, then run:

```bash
python ml/training/train.py
```

## 🔗 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend and model health |
| POST | `/predict` | Generate temperature forecast |
| GET | `/history` | Retrieve prediction history |
| GET | `/analytics` | Retrieve model metrics |

The prediction endpoint expects 96 raw historical input features.

## 📉 Evaluation Visualizations

- `reports/figures/actual_vs_predicted.png`
- `reports/figures/error_distribution.png`

## ⚠️ Limitations

- This is an academic and portfolio prototype.
- The model forecasts one inlet temperature value for one node.
- It is not a validated cooling-failure classification system.
- Dashboard alerts use demonstration threshold logic.
- No physical cooling equipment is connected or controlled.
- Live sensor ingestion is not currently implemented.
- Further validation is required before operational use.

## 🔮 Future Improvements

- Multi-node temperature forecasting
- Validated cooling-failure classification
- Real-time sensor ingestion
- Improved model accuracy
- Production monitoring and deployment

## 👨‍💻 Project Status

**Academic / Portfolio Prototype**

Built to explore ANN-based data center temperature forecasting and full-stack dashboard integration.

---

**❄️ CoolSense AI | Smarter Temperature Forecasting**
