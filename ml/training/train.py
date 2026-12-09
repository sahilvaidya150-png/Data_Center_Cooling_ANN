
# =====================================================
# DATA CENTER COOLING PREDICTION - ANN TRAINING
# Existing HazardNet datasets - No downloading
# =====================================================

import numpy as np
import pandas as pd
import tensorflow as tf
import matplotlib.pyplot as plt
import joblib

from pathlib import Path
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout, Input
from tensorflow.keras.callbacks import EarlyStopping

# =====================================================
# 1. CONFIGURATION
# =====================================================

tf.random.set_seed(42)
np.random.seed(42)

BASE_DIR = Path(__file__).resolve().parents[2]

DATA_DIR = BASE_DIR / "dataset" / "raw"

MODEL_DIR = BASE_DIR / "models"

REPORT_DIR = BASE_DIR / "reports"

FIGURE_DIR = REPORT_DIR / "figures"

MODEL_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)
FIGURE_DIR.mkdir(parents=True, exist_ok=True)

FILES = {
    "inlet": "Marconi_A2_Inlet_Air_Temp.csv.gz",
    "outlet": "Marconi_A2_Outlet_Air_Temp.csv.gz",
    "power": "Marconi_A2_Power_Consumption.csv.gz"
}

# 5-minute aggregation
INTERVAL = "5min"

# 60-minute historical observations
LOOKBACK = 12

# 30-minute future prediction
HORIZON = 6


# =====================================================
# 2. VERIFY EXISTING FILES
# =====================================================

for filename in FILES.values():

    path = DATA_DIR / filename

    if not path.exists():
        raise FileNotFoundError(
            f"Dataset not found: {path}"
        )

    print("Found:", filename)


# =====================================================
# 3. INSPECT CSV STRUCTURE
# =====================================================

headers = {}

for name, filename in FILES.items():

    df_header = pd.read_csv(
        DATA_DIR / filename,
        compression="gzip",
        nrows=0
    )

    headers[name] = df_header.columns.tolist()

    print(f"\n{name.upper()} columns:")
    print(headers[name][:15])


# =====================================================
# 4. IDENTIFY COMMON NODE
# =====================================================

node_sets = {
    name: set(columns[1:])
    for name, columns in headers.items()
}

common_nodes = sorted(
    node_sets["inlet"]
    & node_sets["outlet"]
    & node_sets["power"]
)

if not common_nodes:

    raise ValueError(
        "No common node columns. "
        "Inspect the CSV structure before merging."
    )

NODE = "r065c01s01" if "r065c01s01" in common_nodes else common_nodes[0]

print("\nSelected node:", NODE)
print("Available common nodes:", len(common_nodes))


# =====================================================
# 5. LOAD SELECTED SENSOR NODE
# =====================================================

def load_sensor(name):

    filename = FILES[name]

    timestamp_column = headers[name][0]

    df = pd.read_csv(
        DATA_DIR / filename,
        compression="gzip",
        usecols=[timestamp_column, NODE]
    )

    df.columns = ["timestamp", name]

    df["timestamp"] = pd.to_datetime(
        df["timestamp"],
        errors="coerce"
    )

    df[name] = pd.to_numeric(
        df[name],
        errors="coerce"
    )

    df = df.dropna(subset=["timestamp"])

    df = (
        df.groupby("timestamp")[name]
        .mean()
        .sort_index()
    )

    return df


inlet = load_sensor("inlet")
outlet = load_sensor("outlet")
power = load_sensor("power")


# =====================================================
# 6. MERGE THREE SENSOR DATASETS
# =====================================================

data = pd.concat(
    [inlet, outlet, power],
    axis=1,
    join="inner"
)

data = data.sort_index()

# Aggregate to five-minute intervals
data = data.resample(INTERVAL).mean()

# Fill only small internal gaps
data = data.interpolate(
    method="time",
    limit=2,
    limit_area="inside"
)

data = data.dropna()

data = data[
    (data["inlet"] > 0) &
    (data["outlet"] > 0) &
    (data["power"] >= 0)
]

print("\nMerged data:", data.shape)

print(data.head())


# =====================================================
# 7. FEATURE ENGINEERING
# =====================================================

data["temp_difference"] = (
    data["outlet"] - data["inlet"]
)

data["inlet_avg"] = (
    data["inlet"].rolling(3).mean()
)

data["power_avg"] = (
    data["power"].rolling(3).mean()
)

data["hour_sin"] = np.sin(
    2 * np.pi * data.index.hour / 24
)

data["hour_cos"] = np.cos(
    2 * np.pi * data.index.hour / 24
)

data = data.dropna()

FEATURES = [
    "inlet",
    "outlet",
    "power",
    "temp_difference",
    "inlet_avg",
    "power_avg",
    "hour_sin",
    "hour_cos"
]

TARGET = "inlet"


# =====================================================
# 8. CREATE TIME SERIES WINDOWS
# =====================================================

X_raw = data[FEATURES].values.astype(np.float32)

y_raw = data[TARGET].values.astype(np.float32)

n = len(data) - LOOKBACK - HORIZON + 1

if n <= 0:
    raise ValueError("Not enough observations for time windows.")

X = np.empty(
    (n, LOOKBACK * len(FEATURES)),
    dtype=np.float32
)

y = np.empty(n, dtype=np.float32)

for i in range(n):

    X[i] = X_raw[
        i:i + LOOKBACK
    ].reshape(-1)

    y[i] = y_raw[
        i + LOOKBACK - 1 + HORIZON
    ]

print("\nX shape:", X.shape)
print("y shape:", y.shape)


# =====================================================
# 9. CHRONOLOGICAL DATA SPLIT
# =====================================================

N = len(X)

train_end = int(N * 0.70)

val_end = int(N * 0.85)

X_train = X[:train_end]
y_train = y[:train_end]

X_val = X[train_end:val_end]
y_val = y[train_end:val_end]

X_test = X[val_end:]
y_test = y[val_end:]

print("Train:", X_train.shape)
print("Validation:", X_val.shape)
print("Test:", X_test.shape)


# =====================================================
# 10. STANDARDIZATION
# =====================================================

scaler_X = StandardScaler()
scaler_y = StandardScaler()

X_train = scaler_X.fit_transform(X_train)
X_val = scaler_X.transform(X_val)
X_test = scaler_X.transform(X_test)

y_train_scaled = scaler_y.fit_transform(
    y_train.reshape(-1, 1)
)

y_val_scaled = scaler_y.transform(
    y_val.reshape(-1, 1)
)


# =====================================================
# 11. BUILD ANN
# =====================================================

model = Sequential([

    Input(shape=(X_train.shape[1],)),

    Dense(128, activation="relu"),

    Dropout(0.20),

    Dense(64, activation="relu"),

    Dropout(0.15),

    Dense(32, activation="relu"),

    Dense(1, activation="linear")

])

model.compile(

    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.001
    ),

    loss="mse",

    metrics=["mae"]

)

model.summary()


# =====================================================
# 12. TRAIN ANN
# =====================================================

early_stop = EarlyStopping(

    monitor="val_loss",

    patience=8,

    restore_best_weights=True

)

history = model.fit(

    X_train,

    y_train_scaled,

    validation_data=(
        X_val,
        y_val_scaled
    ),

    epochs=50,

    batch_size=256,

    callbacks=[early_stop],

    shuffle=False,

    verbose=1

)


# =====================================================
# 13. MODEL PREDICTION
# =====================================================

pred_scaled = model.predict(
    X_test,
    verbose=0
)

predictions = scaler_y.inverse_transform(
    pred_scaled
).flatten()


# =====================================================
# 14. EVALUATION
# =====================================================

mae = mean_absolute_error(
    y_test,
    predictions
)

rmse = np.sqrt(
    mean_squared_error(
        y_test,
        predictions
    )
)

r2 = r2_score(
    y_test,
    predictions
)

print("\n========== MODEL RESULTS ==========")

print("MAE :", mae, "°C")
print("RMSE:", rmse, "°C")
print("R2  :", r2)

print("===================================")


# =====================================================
# 15. TRAINING LOSS
# =====================================================

plt.figure(figsize=(10, 5))

plt.plot(
    history.history["loss"],
    label="Training Loss"
)

plt.plot(
    history.history["val_loss"],
    label="Validation Loss"
)

plt.xlabel("Epoch")
plt.ylabel("MSE")
plt.title("ANN Training and Validation Loss")

plt.legend()
plt.grid()
plt.tight_layout()
plt.savefig(FIGURE_DIR / "training_loss.png", dpi=150)
plt.close()


# =====================================================
# 16. ACTUAL VS PREDICTED
# =====================================================

plt.figure(figsize=(14, 5))

plt.plot(
    y_test[:500],
    label="Actual"
)

plt.plot(
    predictions[:500],
    label="Predicted"
)

plt.xlabel("Test Samples")
plt.ylabel("Inlet Temperature (°C)")

plt.title("30-Minute Future Temperature Prediction")

plt.legend()
plt.grid()
plt.tight_layout()
plt.savefig(FIGURE_DIR / "actual_vs_predicted.png", dpi=150)
plt.close()


# =====================================================
# 17. SAVE MODEL AND SCALERS
# =====================================================

model.save(
    MODEL_DIR / "cooling_ann.keras"
)

joblib.dump(
    scaler_X,
    MODEL_DIR / "scaler_X.pkl"
)

joblib.dump(
    scaler_y,
    MODEL_DIR / "scaler_y.pkl"
)

print("\nModel and scalers saved successfully.")


# =====================================================
# 18. SAVE TEST RESULTS
# =====================================================

results = pd.DataFrame({

    "actual_temperature": y_test,

    "predicted_temperature": predictions,

    "error": y_test - predictions

})

results.to_csv(
    MODEL_DIR / "test_predictions.csv",
    index=False
)

print("\nANN TRAINING COMPLETED!")
