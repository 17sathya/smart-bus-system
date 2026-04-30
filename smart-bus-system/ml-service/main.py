"""
Smart Bus ML Service — FastAPI
Endpoints:
  POST /predict        → crowd prediction for a route
  GET  /health         → health check
  GET  /model-info     → model metadata
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from model import train_model, predict

app = FastAPI(title="SmartBus ML Service", version="1.0.0")

# Train model on startup
model, scaler = train_model()


# ── Request / Response schemas ─────────────────────────
class HistoryPoint(BaseModel):
    occupancy: float
    timestamp: Optional[str] = None

class PredictRequest(BaseModel):
    routeId:   str
    horizon:   int = 15                   # minutes into future
    history:   List[HistoryPoint] = []
    hour:      int = -1                   # -1 = auto from server time
    dayOfWeek: int = -1                   # -1 = auto from server time

class PredictResponse(BaseModel):
    routeId:             str
    horizon:             int
    predictedOccupancy:  float
    crowdLevel:          str
    comfortScore:        int
    confidence:          float
    nextBusSuggestions:  list
    model:               str
    generatedAt:         str


# ── Routes ─────────────────────────────────────────────
@app.post("/predict", response_model=PredictResponse)
async def predict_crowd(req: PredictRequest):
    try:
        now        = datetime.now()
        hour       = req.hour      if req.hour      >= 0 else now.hour
        day_of_week= req.dayOfWeek if req.dayOfWeek >= 0 else now.weekday()
        history    = [h.occupancy for h in req.history]

        result = predict(model, scaler, hour, day_of_week, history, req.horizon)
        return PredictResponse(
            routeId=req.routeId,
            horizon=req.horizon,
            generatedAt=now.isoformat(),
            **result,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
async def health():
    return { "status": "ok", "model": "loaded", "time": datetime.now().isoformat() }


@app.get("/model-info")
async def model_info():
    return {
        "algorithm":  "Ridge Regression",
        "features":   [
            "hour", "hour_sin", "hour_cos",
            "day_of_week",
            "is_morning_peak", "is_evening_peak", "is_weekend",
            "rolling_avg", "rolling_std", "last_value", "trend",
        ],
        "upgrade_path": "Replace Ridge with LSTM (PyTorch/TensorFlow) in model.py",
        "version": "1.0.0",
    }
