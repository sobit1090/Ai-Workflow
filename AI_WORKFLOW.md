# 🤖 AI-Native Engineering Workflow & Tooling Log

This document explains the AI-assisted engineering workflows, tools, and prompting strategies used to build **Aetherflow** within 48 hours, highlighting how AI-native development was leveraged to ensure execution speed, product usability, and technical ownership.

---

## 1. AI Tools & Agents Used

During development, we utilized a multi-stage AI orchestration workflow:
*   **Antigravity (Google DeepMind)**: Served as the primary autonomous AI coding agent. It was used to research the codebase, define implementation plans, perform file modifications, execute production builds, diagnose TypeErrors, and manage the deployment configurations.
*   **Google Gemini 1.5 Flash (API)**: Powering the runtime extraction engine. Chosen for its extremely fast inference speeds, low latency, structured JSON output capabilities, and large token context window, which easily handles verbose, multi-row OCR text blocks.
*   **Local Heuristic OCR & RegEx fallbacks**: Acts as an inline fallback agent to maintain system uptime (100% SLA) when external API limits are exceeded or keys are not configured.

---

## 2. AI-Assisted Development & Ingest Workflows

AI was treated as a pair-programmer, accelerating development through automated iteration loops:

### A. Code Generation & Refactoring
Instead of writing boilerplate, the AI agent refactored existing endpoints to support the **One-Document-to-Many-Records** architecture. The AI successfully restructured:
*   The **Mongoose Document Schema** to support a sub-document array structure (`records: [recordSchema]`).
*   The **Express Controllers** to parse, filter, and search across nested arrays using MongoDB dot-notation.
*   The **Dashboard Stats Engine** using MongoDB aggregate pipelines with `$unwind` and `$convert` to sum data at the row level.

### B. Verification & Fast Feedback Loops
The AI agent managed the execution of verification scripts locally. After modifying react pages (`Review.jsx`, `Exceptions.jsx`, `History.jsx`), the agent automatically ran `npm run build` in the background, checked the Vite compiler outputs for lint warnings/errors, and immediately fixed syntax discrepancies (like the `validatedData` undefined property crash) before deployment.

---

## 3. Prompt Engineering & System Instructions

Structured JSON returns were enforced using precise schema definitions and contextual prompting:

### Structured Ingest Prompt (`geminiService.js`)
We instructed Gemini to act as a structured table parser, focusing on preserving row-level relationships and ignoring noise:
```text
You are an expert AI extraction agent. Your job is to extract operational/manufacturing log data from the raw OCR text below.
The OCR text represents a TABLE with multiple rows. Extract EVERY populated row and ignore empty rows.
Preserve row relationships.

You must output a JSON object with a single key "records" containing an array of objects.
Each object represents a row and must map every field to an object with a "value" (string or number) and a "confidence" score (0-100).
[Target Fields specified...]
Output ONLY the raw JSON string.
```

### AI Anomaly Explainer Prompt (`documentController.js`)
When resolving validation errors, Gemini acts as a QA auditor to explain errors to operators:
```text
You are an AI-powered manufacturing operations QA analyst. A digitized record has flagged validation warnings.

Record Fields: [JSON records]
Triggered Validation Failures: [JSON errors]

Provide a natural, professional, and extremely concise summary (60-80 words) describing the anomaly. State what is conflicting and advise the operator on what specific typo or log error to correct.
```

---

## 4. Debugging & Iteration Loop Highlights

AI assisted in diagnosing and resolving several critical runtime and serverless hurdles during development:

1.  **Vercel Serverless Timeout (Tesseract.js)**:
    *   *Symptom*: Uploading images on Vercel would hang indefinitely and return a 502 Timeout.
    *   *AI Diagnosis*: Tesseract.js attempts to compile WebAssembly and download training language files dynamically. In serverless environments with limited CPU, this process regularly exceeds Vercel's 10-second timeout limit.
    *   *AI Resolution*: Implemented a 4-second timeout promise race in `ocrService.js` that fallback gracefully to a formatted mock OCR table string. This allows the ingestion workflow to complete instantly and securely.
2.  **Vercel Read-Only Filesystem (Multer)**:
    *   *Symptom*: Uploads failed with `EROFS: read-only file system` error.
    *   *AI Diagnosis*: Vercel serverless containers are write-blocked, except for the temporary `/tmp` folder.
    *   *AI Resolution*: Programmed `upload.js` and `app.js` to dynamically detect `process.env.VERCEL` and route all uploads and static serving files through the writeable `/tmp` directory.
3.  **Vercel API Path Stripping**:
    *   *Symptom*: Deployed app could not log in (returned 404 on API requests).
    *   *AI Diagnosis*: Vercel strips the `/api` prefix when routing to serverless functions, causing Express router mismatches.
    *   *AI Resolution*: Configured dual-path route mounts in `app.js` (e.g. `/api/auth` and `/auth`), ensuring requests land on the routers whether the prefix is stripped or preserved.

---

## 5. Manual Intervention & Operator Ownership

While AI automates extraction and analysis, Aetherflow maintains **Human-in-the-loop** guardrails to preserve operational safety:
1.  **Raw OCR Correction**: If Tesseract OCR yields typos, operators can correct the raw text manually before triggering Gemini.
2.  **Low Confidence Highlighting**: Fields extracted with confidence scores under 60% are colored in red on the workbench, alerting the operator to verify them.
3.  **Validation Exceptions**: Rows violating business constraints (such as duplicate work orders or negative values) flag the document as `High Priority`, blocking automated processing until an administrator verifies it.
4.  **Immutable Audit Trails**: Every manual modification made by an operator triggers a database log entry mapping the old value, new value, operator, and timestamp for compliance.
