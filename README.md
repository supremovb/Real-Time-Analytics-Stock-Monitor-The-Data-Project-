# CryptoStream — Real-Time Analytics Stock Monitor

A production-style portfolio project that demonstrates how to build a fast, real-time analytics system with high-frequency updates, interactive visualization, and infrastructure as code.

Built with SolidJS on the frontend, Go on the backend, WebSockets for live streaming, Upstash Redis for persistence, and Terraform for cloud setup.

![Frontend](https://img.shields.io/badge/Frontend-SolidJS-2c4f7c)
![Backend](https://img.shields.io/badge/Backend-Go-00ADD8)
![Transport](https://img.shields.io/badge/Transport-WebSockets-0f172a)
![Database](https://img.shields.io/badge/Database-Upstash%20Redis-dc2626)
![IaC](https://img.shields.io/badge/IaC-Terraform-7c3aed)

---

## Project Overview

This project simulates a live crypto analytics platform where multiple assets stream updated price data in real time. The application is designed to showcase performance, concurrency, and UI responsiveness under continuous updates.

It focuses on the exact kind of engineering problems common in dashboards, fintech tools, sensor monitoring, and live observability systems:

- handling rapid incoming updates efficiently
- keeping visualizations smooth and readable
- broadcasting data to connected clients with low latency
- maintaining a clean deployment story with containerization and IaC

---

## Key Highlights

### Real-time streaming dashboard
- Live WebSocket feed with continuous market updates
- Interactive asset cards with intraday metrics
- Click-to-focus chart view for each tracked symbol
- Search, sorting, watchlist, and live activity panel
- Pause and resume controls for the stream on the frontend

### High-performance backend design
- Go concurrency model with lightweight goroutines
- central WebSocket hub for broadcasting to many clients
- realistic price simulation using Geometric Brownian Motion
- REST endpoints for latest values and historical data

### Scalable storage layer
- Upstash Redis support for serverless persistence
- in-memory fallback for local development and demos
- recent history storage per asset for chart rendering

### DevOps and deployment touch
- Docker support for frontend and backend
- Docker Compose for local orchestration
- Terraform configuration for provisioning Upstash Redis
- Fly.io ready backend deployment setup

---

## Why This Project Stands Out

This is not just a static dashboard. It demonstrates:

- real-time systems thinking
- frontend optimization for frequent state changes
- backend concurrency and networking in Go
- cloud-ready architecture with infrastructure defined as code
- a polished presentation suitable for internship, freelance, or portfolio review

---

## Architecture

```text
┌────────────────────┐      WebSocket / REST      ┌────────────────────┐
│  SolidJS Frontend  │◄──────────────────────────►│     Go Backend     │
│  Chart.js UI Layer │                            │  API + WS Hub      │
└────────────────────┘                            │  Data Simulator    │
                                                  └─────────┬──────────┘
                                                            │
                                                            │
                                                  ┌─────────▼──────────┐
                                                  │   Upstash Redis    │
                                                  │ Serverless Storage │
                                                  └────────────────────┘
```

### Data flow
1. The Go backend simulates market ticks every second for BTC, ETH, SOL, ADA, and DOT.
2. Each update is transformed into OHLCV-style market data.
3. The backend stores the latest state and recent history.
4. WebSocket clients receive a snapshot on connection and live updates afterward.
5. The SolidJS dashboard updates only the UI fragments that changed, keeping the interface fast.

---

## Feature Set

- Live crypto-style market dashboard
- Real-time price cards with change indicators
- Interactive chart range switching
- Search and sort controls
- Watchlist section for tracked assets
- Recent activity feed
- Responsive dark theme UI
- WebSocket auto-reconnect logic
- REST API for latest and historical data
- Redis-backed or memory-backed persistence
- Dockerized development and deployment setup
- Terraform-based infrastructure provisioning

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | SolidJS | Fine-grained reactivity for high-frequency updates |
| Visualization | Chart.js | Smooth line chart rendering for live data |
| Backend | Go | Fast networking, concurrency, and low overhead |
| Realtime Transport | WebSockets | Push updates instantly to connected clients |
| Database | Upstash Redis | Serverless storage for latest values and history |
| Infrastructure | Terraform | Reproducible cloud resource provisioning |
| Containers | Docker | Consistent local and deployment environments |

---

## Local Setup

### Prerequisites

- Go 1.22 or newer
- Node.js 20 or newer
- npm
- optional Docker and Terraform for deployment workflows

### 1. Start the backend

```bash
cd backend
go mod tidy
go run .
```

The backend runs on port 8080.

### 2. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open:

- http://127.0.0.1:3000/

---

## Environment Configuration

The backend works without any external service by default.

If you want Redis persistence, set the following environment variable before starting the backend:

```bash
REDIS_URL=rediss://default:YOUR_PASSWORD@YOUR_ENDPOINT:6379
```

---

## API Endpoints

### REST

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/prices | returns the latest prices for all tracked assets |
| GET | /api/history/{symbol}?limit=300 | returns recent history for a symbol |

### WebSocket

Endpoint:

```text
/ws
```

Message types:

- snapshot
- update

Example update payload:

```json
{
  "type": "update",
  "symbol": "BTC",
  "data": {
    "symbol": "BTC",
    "name": "Bitcoin",
    "price": 95123.45,
    "changePct": 0.13,
    "volume": 1203400,
    "timestamp": 1713379200000
  }
}
```

---

## Docker Usage

Run the full stack locally with:

```bash
docker compose up --build
```

This starts:

- the Go backend on port 8080
- the frontend on port 3000

---

## Terraform Usage

The project includes Terraform for provisioning an Upstash Redis database.

### Steps

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```

Fill in your Upstash credentials inside the variables file before applying.

---

## Deployment Notes

The backend includes configuration for Fly.io and the frontend can be deployed behind Nginx or any static hosting provider.

A practical deployment approach is:

- deploy the Go backend to Fly.io or Koyeb
- provision Upstash Redis with Terraform
- host the frontend as a static app or container
- set the frontend WebSocket URL through environment configuration

---

## Folder Structure

```text
backend/
  internal/
    handlers/
    hub/
    models/
    simulator/
    store/
frontend/
  src/
    components/
    hooks/
terraform/
README.md
docker-compose.yml
```

---

## Performance Notes

This project intentionally uses tools chosen for responsiveness:

- SolidJS minimizes unnecessary rerenders
- Chart.js is configured for real-time style updates
- Go handles concurrent connections efficiently
- the server broadcasts a compact message envelope over WebSockets

---

## Portfolio Value

This project is a strong fit for showcasing skills in:

- full-stack development
- real-time apps
- cloud infrastructure
- backend concurrency
- frontend state management
- production-style project organization

---

## License

MIT
