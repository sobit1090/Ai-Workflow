# Aetherflow: AI-Native Manufacturing Ingestion & Validation Portal

Welcome to **Aetherflow** (formerly HAQMS), a high-fidelity, AI-native manufacturing log digitization and validation portal. This platform takes physical shift sheets, run reports, and log images or PDFs, extracts structured fields using optical character recognition (OCR) and Google Gemini AI, and runs advanced business validations to catch anomalies and typos before data enters downstream ERPs.

---

## 🛠️ Technology Stack
- **Frontend**: React 18 (Vite, Tailwind CSS, Recharts, Lucide Icons, Context API)
- **Backend**: Node.js + Express + Mongoose
- **Database**: MongoDB (Local or Atlas)
- **OCR Engine**: Tesseract.js
- **LLM AI Copilot**: Google Gemini 1.5 Flash (via official `@google/generative-ai` SDK)

---

## 🌟 Advanced Features Implemented

1. **Multi-Stage Ingestion Pipeline**: Auto-detects PDFs to bypass memory-intensive OCR processes; runs image logs through Tesseract.js, structures data with Gemini AI, and routes fields to the validation engine.
2. **AI-Driven Confidence Scoring & Risk Badges**: Every field lists an individual extraction confidence score and risk badge (High, Medium, Low Risk) based on validation results and LLM confidence.
3. **Advanced Validation Constraints**: Automated alerts for future log dates, quantity anomalies (> 100 units/hour), invalid employee ID patterns (`EMP-XX-XXXX`), unauthorized machine code patterns (`MC-XXX`), missing shift tags, and duplicate work order numbers.
4. **Exceptions Queue**: A dedicated workspace (`/exceptions`) showing active validation errors and low-confidence logs. Operators can filter by priority (High, Medium, Low) and bulk-verify clean records dynamically.
5. **AI Anomaly Diagnostics**: When resolving a flagged record, Gemini analyzes the validation errors in real-time and explains the exact conflicting constraints to the operator in plain, actionable language.
6. **Operational Command Center**: An analytics dashboard featuring total throughput, active anomaly count, daily upload trends with error rates, shift averages, machine utilization rankings, and an audit trail activity feed.
7. **Immutable Audit Logs**: Tracks every manual correction made by operators, storing the original value, the corrected value, timestamps, and user IDs.
8. **Interactive Re-open Workflows**: Enables operators to re-open reviewed logs back to "pending review", triggering validation re-runs.

---

## 📋 Technical Assumptions & Design Tradeoffs

### Assumptions
- **Language**: Scanned/photographed sheets are in English with readable tabular fields.
- **Image Resolution**: Inputs are at least 150 DPI under reasonable lighting to enable clean local OCR parsing.
- **Key Access**: If no Google Gemini API Key is configured, local regex parsers act as a fallback logic layer, maintaining base platform uptime.

### Tradeoffs
- **Local OCR (Tesseract.js) vs. Cloud OCR APIs**: Local Tesseract avoids external network requests and maintains user privacy with zero runtime cost, though cloud engines (like Google Cloud Vision) would offer higher handwritten character precision.
- **Sequential Ingestion vs. Parallelism**: We process multiple file uploads sequentially in a queue. This maintains low backend CPU load, preventing thread starvation in single-instance cloud containers (like Render's free tier).

---

## 🚀 Setup & Execution

### 1. Prerequisites
- **Node.js** (v18+)
- **MongoDB** (Ensure local MongoDB is running at `mongodb://127.0.0.1:27017` or configure connection URI)

### 2. Configure Environment Variables
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/aetherflow
JWT_SECRET=your_jwt_signing_key_secret_here
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

### 3. Install Packages
Run the root setup orchestrator to install dependencies across the frontend and backend:
```bash
npm run install:all
```

### 4. Database Setup & Seeding
To populate default accounts, machine registries, and historical records:
```bash
npm run db:setup
```

### 5. Boot Local Servers
Launch both the backend API server (port `5000`) and the Vite client (port `5173`) concurrently:
```bash
npm run dev
```

---

## 🔑 Default Accounts (Password is `password123`)

- **Administrator**: `admin`
- **Operator**: `operator`

---

## 🌐 Production Deployment Guide

Aetherflow is configured for simple cloud deployments. Follow this checklist to deploy:

### Step 1: MongoDB Database (MongoDB Atlas)
1. Sign up for a free shared cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and copy the connection string.
3. In Network Access, allow access from anywhere (`0.0.0.0/0`) or configure specific server IP addresses.

### Step 2: Backend API (Render / Fly.io / Heroku)
1. Link your GitHub repository to [Render](https://render.com).
2. Create a new **Web Service** pointing to the `backend/` subfolder.
3. Configure build and start commands:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Set Environment Variables in Render:
   - `MONGO_URI`: *[Your MongoDB Atlas connection string]*
   - `JWT_SECRET`: *[A secure random string]*
   - `GEMINI_API_KEY`: *[Your Gemini API Key]*
   - `PORT`: `10000` (Render defaults to this)

### Step 3: Frontend Client (Vercel)
1. Sign up/log in to [Vercel](https://vercel.com).
2. Click **Add New** > **Project** and import your GitHub repository.
3. In the project settings configuration panel:
   - Set the **Root Directory** to `frontend`.
   - Set **Build Command** to `npm run build`.
   - Set **Output Directory** to `dist`.
4. Add the following **Environment Variable**:
   - `VITE_API_URL`: *[Your deployed Render backend URL, e.g. `https://aetherflow-api.onrender.com/api`]*
5. Click **Deploy**. Vercel will build, optimize, and serve your React client on a global CDN edge.
