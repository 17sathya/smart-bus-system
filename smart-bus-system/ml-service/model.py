"""
Smart Bus Crowd Prediction — ML Model
======================================
Stage 1 (current): Linear Regression + feature engineering
Stage 2 (upgrade):  LSTM time-series (swap model.predict below)

Features used:
  - hour of day          (peak pattern)
  - day of week          (Mon-Fri vs weekend)
  - rolling avg occupancy (recent trend)
  - occupancy variance    (stability)
"""

import numpy as np
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
import joblib
import os

MODEL_PATH  = "bus_model.pkl"
SCALER_PATH = "bus_scaler.pkl"


def build_features(hour: int, day_of_week: int, history: list[float]) -> np.ndarray:
    """
    Convert raw inputs into ML feature vector.
    history = list of recent occupancy percentages (latest first)
    """
    h = history if history else [50.0]

    # Time features
    is_morning_peak = 1 if 7  <= hour <= 9  else 0
    is_evening_peak = 1 if 17 <= hour <= 20 else 0
    is_weekend      = 1 if day_of_week >= 5  else 0
    hour_sin        = np.sin(2 * np.pi * hour / 24)
    hour_cos        = np.cos(2 * np.pi * hour / 24)

    # Trend features
    rolling_avg  = float(np.mean(h[:5]))   # 5-event moving average
    rolling_std  = float(np.std(h[:5]))    if len(h) >= 2 else 0.0
    last_val     = float(h[0])
    trend        = float(h[0] - h[-1])     if len(h) > 1 else 0.0

    return np.array([[
        hour, hour_sin, hour_cos,
        day_of_week,
        is_morning_peak, is_evening_peak, is_weekend,
        rolling_avg, rolling_std, last_val, trend,
    ]])


def generate_training_data():
    """
    Generate synthetic training data representing realistic Chennai bus patterns.
    In production: replace with real historical BusEvent data from MongoDB.
    """
    X, y = [], []
    for day in range(7):
        is_weekend = 1 if day >= 5 else 0
        for hour in range(24):
            for _ in range(20):          # 20 samples per hour
                # Simulate occupancy
                if hour in range(7, 10):
                    base = 85 if not is_weekend else 45
                elif hour in range(17, 21):
                    base = 90 if not is_weekend else 65
                elif hour in range(11, 15):
                    base = 50
                else:
                    base = 25

                occ = max(0, min(110, base + np.random.normal(0, 10)))
                history = [max(0, occ + np.random.normal(0, 5)) for _ in range(5)]
                features = build_features(hour, day, history)
                X.append(features[0])
                y.append(occ)
    return np.array(X), np.array(y)


def train_model():
    """Train or load a saved model."""
    if os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH):
        model  = joblib.load(MODEL_PATH)
        scaler = joblib.load(SCALER_PATH)
        print("[ML] Loaded saved model")
        return model, scaler

    print("[ML] Training new model...")
    X, y = generate_training_data()

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    model = Ridge(alpha=1.0)
    model.fit(X_scaled, y)

    joblib.dump(model,  MODEL_PATH)
    joblib.dump(scaler, SCALER_PATH)
    print(f"[ML] Model trained. Features: {X.shape[1]}, Samples: {X.shape[0]}")
    return model, scaler


def predict(model, scaler, hour: int, day_of_week: int,
            history: list[float], horizon_minutes: int) -> dict:
    """
    Predict occupancy 'horizon_minutes' into the future.
    Simple approach: adjust features by horizon offset.
    LSTM upgrade: feed history sequence into LSTM instead.
    """
    future_hour = (hour + horizon_minutes // 60) % 24

    features = build_features(future_hour, day_of_week, history)
    X_scaled = scaler.transform(features)
    raw_pred = float(model.predict(X_scaled)[0])

    # Clamp to realistic range
    predicted_occ = max(0, min(110, round(raw_pred, 1)))

    # Confidence: higher confidence when more history is available
    confidence = min(0.95, 0.60 + len(history) * 0.02)

    crowd_level = (
        "LOW"         if predicted_occ <= 50  else
        "MEDIUM"      if predicted_occ <= 80  else
        "HIGH"        if predicted_occ <= 100 else
        "OVERCROWDED"
    )

    comfort_score = { "LOW": 5, "MEDIUM": 3, "HIGH": 2, "OVERCROWDED": 1 }[crowd_level]

    # Generate next-bus suggestions
    suggestions = []
    for offset in [15, 30, 45]:
        f_hour = (hour + (horizon_minutes + offset) // 60) % 24
        f_feat = build_features(f_hour, day_of_week, history)
        f_pred = float(model.predict(scaler.transform(f_feat))[0])
        f_occ  = max(0, min(110, round(f_pred, 1)))
        f_level= "LOW" if f_occ<=50 else "MEDIUM" if f_occ<=80 else "HIGH"
        suggestions.append({ "offsetMinutes": offset, "predictedOccupancy": f_occ, "crowdLevel": f_level })

    return {
        "predictedOccupancy": predicted_occ,
        "crowdLevel":         crowd_level,
        "comfortScore":       comfort_score,
        "confidence":         round(confidence, 2),
        "nextBusSuggestions": suggestions,
        "model":              "ridge-regression-v1",
        # "model": "lstm-v1"  ← swap here when upgrading to LSTM
    }
