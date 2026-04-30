# 🚌 Smart Bus Crowd Prediction System — Chennai

A production-level full-stack application that predicts bus crowd density
in real-time using Kafka streaming, ML predictions, Redis caching, and
a React dashboard.

---

## 🏗️ Architecture

```
GPS Simulator (Kafka Producer)
        │
        ▼
   Kafka Topic: bus-events
        │
        ▼
  Kafka Consumer
   ├── Save to MongoDB  (time-series)
   ├── Cache in Redis   (fast reads, TTL 30s)
   ├── Anomaly Check    (crowd level change)
   └── WebSocket Push   (real-time to frontend)
        │
        ▼
  Express REST API   ◄──── Redis Cache (fast reads)
        │
        ▼
   React Frontend    ◄──── WebSocket (live updates)
        │
        ▼
  Python ML Service  ◄──── called by backend /predictions
```

---

## 🧱 Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React.js + Chart.js + WebSocket   |
| Backend    | Node.js + Express + WebSocket     |
| Streaming  | Apache Kafka + Zookeeper          |
| Database   | MongoDB (time-series events)      |
| Cache      | Redis (30s TTL for bus state)     |
| ML Service | Python FastAPI + scikit-learn     |
| DevOps     | Docker + Docker Compose           |

---

## 🚀 How to Run

### Option 1 — Docker (Recommended, runs everything)

```bash
# 1. Clone / open project folder
cd smart-bus-system

# 2. Start all services
docker-compose up --build

# 3. Open browser
# Frontend  → http://localhost:3000
# Backend   → http://localhost:5000/api/health
# ML Service→ http://localhost:8001/health
```

### Option 2 — Manual (Run each service separately)

**Prerequisites:** Node.js 20+, Python 3.11+, MongoDB, Redis, Kafka

#### Step 1 — Start MongoDB & Redis
```bash
# MongoDB
mongod --dbpath ./data/db

# Redis
redis-server
```

#### Step 2 — Start Kafka
```bash
# Start Zookeeper
bin/zookeeper-server-start.sh config/zookeeper.properties

# Start Kafka
bin/kafka-server-start.sh config/server.properties
```

#### Step 3 — ML Service
```bash
cd ml-service
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001
```

#### Step 4 — Backend
```bash
cd backend
npm install
npm run seed        # seed routes into MongoDB
npm start           # starts server + Kafka producer + consumer
```

#### Step 5 — Frontend
```bash
cd frontend
npm install
npm start           # opens http://localhost:3000
```

---

## 📁 Project Structure

```
smart-bus-system/
│
├── docker-compose.yml          ← runs entire stack
│
├── backend/                    ← Node.js + Express
│   ├── server.js               ← entry point, WebSocket server
│   ├── models/
│   │   ├── Bus.js              ← BusEvent + Route schemas
│   │   ├── Notification.js     ← Alert schema
│   │   └── User.js             ← JWT auth schema
│   ├── routes/
│   │   ├── auth.js             ← register / login / me
│   │   ├── buses.js            ← live bus data (Redis → MongoDB)
│   │   ├── predictions.js      ← calls ML service
│   │   ├── alerts.js           ← notifications CRUD
│   │   └── analytics.js        ← MongoDB aggregation queries
│   ├── kafka/
│   │   ├── producer.js         ← simulates 12 buses every 5s
│   │   └── consumer.js         ← processes events, caches, alerts
│   ├── middleware/
│   │   └── auth.js             ← JWT protect + adminOnly
│   └── config/
│       ├── redis.js            ← Redis client
│       └── seed.js             ← seed route data
│
├── ml-service/                 ← Python FastAPI
│   ├── main.py                 ← FastAPI routes
│   ├── model.py                ← Ridge Regression (→ LSTM upgrade path)
│   └── requirements.txt
│
└── frontend/                   ← React.js
    └── src/
        ├── App.js              ← routing + WebSocket + context
        ├── App.css             ← all styles (dark gold theme)
        ├── context/
        │   └── BusContext.js   ← global bus + notification state
        ├── components/
        │   ├── BusCard.js      ← reusable bus card
        │   └── BusDetail.js    ← selected bus panel
        └── pages/
            ├── Dashboard.js    ← live feed + stats + chart
            ├── AllBuses.js     ← full bus grid + filter
            ├── Predictions.js  ← ML prediction + best time chart
            ├── Analytics.js    ← charts + route ranking
            └── Alerts.js       ← real-time notifications
```

---

## 🔑 API Endpoints

### Auth
| Method | Endpoint             | Description     |
|--------|----------------------|-----------------|
| POST   | /api/auth/register   | Register user   |
| POST   | /api/auth/login      | Login → JWT     |
| GET    | /api/auth/me         | Current user    |

### Buses
| Method | Endpoint                    | Description              |
|--------|-----------------------------|--------------------------|
| GET    | /api/buses                  | All live buses (Redis)   |
| GET    | /api/buses/:busId           | Single bus detail        |
| GET    | /api/buses/:busId/history   | Last N events for a bus  |
| GET    | /api/buses/route/:routeId   | Buses on a route         |

### Predictions
| Method | Endpoint                           | Description              |
|--------|------------------------------------|--------------------------|
| GET    | /api/predictions/:routeId?horizon=15 | ML crowd prediction    |
| GET    | /api/predictions/:routeId/best-time  | Best hours to travel   |

### Analytics
| Method | Endpoint                        | Description              |
|--------|---------------------------------|--------------------------|
| GET    | /api/analytics/summary          | Overall network stats    |
| GET    | /api/analytics/hourly/:routeId  | Hourly load pattern      |
| GET    | /api/analytics/routes           | Congestion ranking       |
| GET    | /api/analytics/crowd-distribution | LOW/MED/HIGH counts    |

### Alerts
| Method | Endpoint                  | Description         |
|--------|---------------------------|---------------------|
| GET    | /api/alerts               | Latest 50 alerts    |
| PATCH  | /api/alerts/:id/resolve   | Mark resolved       |

---

## 🧠 How Crowd is Calculated

```
Total Capacity = Seat Capacity + Standing Capacity

Occupancy %   = (Total Passengers / Total Capacity) × 100

Crowd Level:
  0%  – 50%  → LOW         (seats available)
  51% – 80%  → MEDIUM      (some standing)
  81% – 100% → HIGH        (crowded)
  100%+      → OVERCROWDED (beyond limit)

Comfort Score:
  LOW=5  MEDIUM=3  HIGH=2  OVERCROWDED=1
```

---

## 🤖 ML Model

- **Current:** Ridge Regression with 11 features (hour, peak flags, rolling avg, trend)
- **Upgrade path:** Replace `model.predict()` in `ml-service/model.py` with LSTM
- **Confidence:** 0.60 base + 0.02 per history point (max 0.95)
- **Fallback:** If ML service is down, backend uses 5-event moving average

---

## ⚡ Key Engineering Decisions

| Decision | Reason |
|---|---|
| Kafka | Decouples producers & consumers, handles high throughput |
| Redis (TTL 30s) | Millisecond reads, avoids DB hit on every API call |
| WebSocket | Push updates to frontend without polling |
| Partition by routeId | Each route processed independently, enables horizontal scaling |
| Fallback to moving avg | System still works even if ML service is down |
| Separate ML microservice | Can upgrade algorithm without touching backend |

---

## 🎤 Interview One-Liner

> "I designed a real-time distributed system that predicts bus crowd density
> using Kafka for streaming ingestion, Redis for sub-millisecond caching,
> and a Python ML microservice for time-series predictions — with automatic
> fallback to moving averages if the ML service goes down."
