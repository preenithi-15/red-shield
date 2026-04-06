# SURAKSHA AI — Crime Intelligence System

> AI-Powered Predictive Policing & Crime Intelligence Platform for Tamil Nadu Police

![Status](https://img.shields.io/badge/Status-Active-brightgreen) ![Version](https://img.shields.io/badge/Version-3.1-blue) ![License](https://img.shields.io/badge/License-Restricted-red)

## Setup

1. Clone repo
2. Get a free API key from [console.groq.com](https://console.groq.com)
3. Add your key to `.env`:
   ```
   GROQ_API_KEY=your_key_here
   ```
4. Install dependencies:
   ```bash
   npm run install-all
   ```
5. Seed the database:
   ```bash
   npm run seed
   ```
6. Start development:
   ```bash
   npm run dev
   ```
   Frontend: http://localhost:5173 | Backend: http://localhost:3001

## Test Accounts

| Role     | Username | Password  |
|----------|----------|-----------|
| Official | officer1 | pass123   |
| Official | officer2 | pass123   |
| Official | admin    | admin123  |
| Public   | public1  | pass123   |

## Key Features

### Official Portal (Dark Tactical Dashboard)
- **Live Crime Map** — Risk zones, patrol markers, hotspots (Leaflet.js)
- **ML-Powered Alerts** — 7 alert types with severity, confidence scores
- **Game Theory Patrol Optimizer** — Nash Equilibrium route assignment
- **AI Chat** — Groq AI-powered intelligence assistant
- **Strategic Analytics** — 30-day trends, IPC frequency, time-of-day heatmap (Recharts)
- **Dual Risk Zones** — Crime density × infrastructure vulnerability analysis
- **Secure FIR Entry** — Differential privacy, geolocation, auto-updates
- **AI Report Generator** — Crime analysis, patrol efficiency, women safety reports

### Public Portal (Light Theme)
- **AI Safety Chatbot** — Incident reporting, safety tips, emergency contacts
- **Feedback System** — Star rating for police station experiences
- **Safety Advisories** — Live public safety alerts

## Architecture

```
React 18 + Vite         →  Frontend SPA
Express.js + SQLite     →  Backend API
Socket.io               →  Real-time updates
Groq AI (Llama 3.3)     →  AI features
Leaflet.js              →  Interactive maps
Recharts                →  Charts & analytics
JWT                     →  Authentication
```

## Tech Stack

- **Frontend:** React 18, React Router v6, Recharts, react-leaflet, Socket.io-client
- **Backend:** Express.js, better-sqlite3, JWT, Socket.io, Groq SDK
- **AI Model:** Llama 3.3 70B via Groq (free tier)
- **Maps:** Leaflet.js with CartoDB dark tiles
- **Design:** Space Grotesk, Rajdhani, JetBrains Mono fonts

---

*Project: SURAKSHA AI | Tamil Nadu Police | Built for Smart Policing Initiative*
