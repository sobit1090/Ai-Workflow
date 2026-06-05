# 📑 Technical System Overview (Aetherflow)

This document provides a concise reference of the technical architecture, data flow, and code files to help you explain the system during your video recording.

---

## 🏗️ Data Flow & Architecture

```mermaid
graph TD
    A[Image/PDF Upload] --> B[Local OCR: Tesseract.js]
    B --> C[OCR Corrected Text Editor]
    C --> D[Gemini 1.5 Flash Ingestion]
    D --> E[Mongoose Model: records[] array]
    E --> F[Row-by-Row Validation Engine]
    F --> G[Real-time Stats: MongoDB $unwind]
    F --> H[Side-by-Side Table Review UI]
```

1.  **Ingestion Stage**: An uploaded document runs local OCR processing. The resulting text is visible in the **Raw OCR Text Editor** on the UI.
2.  **AI Extraction Stage**: The text (and any manual OCR corrections) is passed to Google Gemini 1.5 Flash. It returns a structured JSON payload: `{ records: [...] }`.
3.  **Database Storage**: Document metadata (like `fileName`, `mimeType`, `status`, `reviewPriority`, and `validationErrors`) is saved alongside the `records` array.
4.  **Validation Stage**: The validation engine checks each record, flagging shifts, machines, dates, duplicate work orders, and quantity anomalies.
5.  **Review Stage**: Operators can edit, update, and bulk-approve rows in the table. Changes are logged in the immutable `AuditLog` collection.
6.  **Analytics Stage**: Real-time stats unwind the nested arrays to compile shift-wise output averages and machine utilization rankings.

---

## 📂 Core Code Files to Show in Video

1.  **Document Database Model**
    *   **File Path**: [Document.js](file:///C:/Users/SOBIT/Documents/asignment/backend/src/models/Document.js)
    *   *Highlight*: The `records` sub-document array schema and the pre-save hook calculating average confidence/priority.
2.  **Validation Engine**
    *   **File Path**: [validationEngine.js](file:///C:/Users/SOBIT/Documents/asignment/backend/src/services/validationEngine.js)
    *   *Highlight*: The `runValidation` loop verifying rules row-by-row and attaching validation errors to `validationErrors`.
3.  **Structured AI Prompting**
    *   **File Path**: [geminiService.js](file:///C:/Users/SOBIT/Documents/asignment/backend/src/services/geminiService.js)
    *   *Highlight*: The prompt requesting structured JSON containing an array of records and the line-by-line fallback regex parser.
4.  **Dashboard Controller Aggregations**
    *   **File Path**: [dashboardController.js](file:///C:/Users/SOBIT/Documents/asignment/backend/src/controllers/dashboardController.js)
    *   *Highlight*: The use of MongoDB aggregate pipelines with `$unwind: "$records"` and `$convert` to sum quantity values robustly.
5.  **Side-by-Side Table UI**
    *   **File Path**: [Review.jsx](file:///C:/Users/SOBIT/Documents/asignment/frontend/src/pages/Review.jsx)
    *   *Highlight*: The layout splitting preview on the left and the editable table on the right, cell confidence classes, and raw OCR correction.
