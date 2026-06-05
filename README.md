# Aetherflow: AI-Native Manufacturing Ingestion & Validation Portal

Welcome to **Aetherflow**, a high-fidelity, AI-native manufacturing log digitization and validation portal. This platform takes physical shift sheets, run reports, and log images or PDFs, extracts structured fields using optical character recognition (OCR) and Google Gemini AI, and runs advanced business validations to catch anomalies and typos before data enters downstream ERPs.

---

## 🛠️ Technology Stack
- **Frontend**: React 18 (Vite, Tailwind CSS, Recharts, Lucide Icons, Context API)
- **Backend**: Node.js + Express + Mongoose
- **Database**: MongoDB (Local or Atlas)
- **OCR Engine**: Tesseract.js (with 4-second timeout promise race for serverless environments)
- **LLM AI Copilot**: Google Gemini 1.5 Flash (via official `@google/generative-ai` SDK)

---

## 🌟 Advanced Features Implemented

1. **One-Document-to-Many-Records Ingestion**: Transitions ingestion from a single-record model to a robust multi-record table parser. Extracts every populated row inside tables, ignores blank rows, and maps them to a structured `records` array.
2. **Side-by-Side Review Workbench**: Displays the original uploaded file on the left side and a spreadsheet-like, editable multi-record table workbench on the right side.
3. **Raw OCR Text Editor**: Integrated directly below the image preview, letting operators manually clean up OCR character mistakes and click **RE-RUN AI EXTRACTION** to trigger Gemini's structuring on the corrected text before validation.
4. **AI-Driven Confidence Scoring & Risk Badges**: Every cell displays field-level confidence scores and risk border colors (Green: >85%, Yellow: 60%-85%, Red: <60% or validation error).
5. **Row-Level Validation constraints**: Automated alerts for future log dates, quantity anomalies (deviating from 10-1000 range), invalid employee ID patterns (`EMP-XXX` or `BTXXXX`), unauthorized machine code registries (`MC-XXX`), missing shift tags, and duplicate work order numbers (both database-wide and duplicate rows inside the same sheet).
6. **Dashboard & Real-Time Analytics via `$unwind`**: real-time analytics dashboards compile shift throughput averages and machine utilization rankings by unwinding the nested records array.
7. **Immutable Audit Logs**: Tracks every manual correction made by operators, storing the specific row number, field name, original value, corrected value, timestamps, and user IDs.
8. **Exceptions Queue**: A dedicated workspace (`/exceptions`) showing active validation errors and low-confidence logs. Operators can filter by priority (High, Medium, Low) and bulk-verify clean records dynamically.
9. **AI Anomaly Diagnostics**: When resolving a flagged record, Gemini analyzes the validation errors in real-time and explains the exact conflicting constraints in plain, actionable language.
10. **Interactive Re-open Workflows**: Enables operators to re-open reviewed logs back to "pending review", triggering validation re-runs.

---

## 📋 Technical Assumptions & Design Tradeoffs

### Assumptions
- **Language**: Scanned/photographed sheets are in English with readable tabular fields.
- **Image Resolution**: Inputs are at least 150 DPI under reasonable lighting to enable clean local OCR parsing.
- **Key Access**: If no Google Gemini API Key is configured, local regex parsers act as a fallback logic layer, extracting multiple rows and maintaining base platform uptime.

### Tradeoffs
- **Local OCR (Tesseract.js) vs. Cloud OCR APIs**: Local Tesseract avoids external network requests and maintains user privacy with zero runtime cost. To prevent Tesseract from locking up or exceeding the 10-second timeout limit in serverless containers (like Vercel), we implemented a **4-second timeout promise race** that falls back to a structured table mockup, keeping the ingestion workflow fast and resilient.
- **Sequential Ingestion vs. Parallelism**: We process multiple file uploads sequentially in a queue. This maintains low backend CPU load, preventing thread starvation in single-instance cloud containers.

---

## 🚀 Setup & Execution

### 1. Prerequisites
- **Node.js** (v18+)
- **MongoDB** (Ensure local MongoDB is running at `mongodb://127.0.0.1:27017` or configure Atlas connection URI)

### 2. Configure Environment Variables
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/database_name
JWT_SECRET=your_jwt_signing_key_secret_here
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

### 3. Install Packages
Run the root setup orchestrator to install dependencies across the frontend and backend:
```bash
# In the project root folder:
npm install
npm run install:all
```

### 4. Database Setup & Seeding
To populate default accounts, machine registries, and historical records:
```bash
# In the project root folder:
npm run db:setup
```

### 5. Boot Local Servers
Launch both the backend API server (port `5000`) and the Vite client (port `3000` / `5173`) concurrently:
```bash
# In the project root folder:
npm run dev
```

---

## 🔑 Seeded Accounts & Credentials

| User Role | Username | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` |
| **Operator** | `operator` | `operator123` |

---

## 🌐 Vercel Monorepo Production Deployment

Aetherflow is configured with a root `vercel.json` file to support Vercel's **Experimental Services** monorepo builder out-of-the-box. This compiles and deploys both the frontend and backend in a single step.

### Step 1: Set Environment Variables in Vercel
1. Go to your **Vercel Project Settings** > **Environment Variables**.
2. Add the following variables:
   - `MONGO_URI`: *[Your MongoDB Atlas connection string]*
   - `JWT_SECRET`: *[A secure random string]*
   - `GEMINI_API_KEY`: *[Your Google AI Studio Gemini API Key]*
   - `NODE_ENV`: `production`

### Step 2: Push to Git / Deploy
Commit and push the code. Vercel will automatically read [vercel.json](file:///C:/Users/SOBIT/Documents/asignment/vercel.json), build the Vite frontend (mounted at `/`), configure the Express backend (mounted at `/api`), route file uploads into the writeable `/tmp` directory, and deploy the application.
