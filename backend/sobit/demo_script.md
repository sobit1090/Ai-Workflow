# 📹 Video Demo Walkthrough Script (Aetherflow Ingestion & Validation Portal)

This guide provides a professional, step-by-step presentation script you can follow to record your Loom/YouTube submission video. It highlights the product thinking, technical decisions, and AI-native engineering workflows that the reviewers care about most.

---

## Part 1: Introduction (Duration: ~1 Min)
**Goal: Hook the viewer, explain the problem, and present the high-level solution.**

*   **Action**: Share your screen showing the **Operational Command Center (Dashboard)**.
*   **What to Say**:
    > "Hi, my name is Sobit. Today, I am excited to demonstrate **Aetherflow**, an AI-powered workflow automation system designed to digitize semi-structured manufacturing log sheets into structured database records.
    >
    > In real manufacturing environments, operators log shifts using handwritten tables containing multiple rows. The biggest challenge with traditional digitization systems is that they treat a sheet as a single document record. Aetherflow is built with a **One-Document-to-Many-Records** architecture, mapping table rows to individual database entries, running row-level validations, and aggregating metrics in real-time."

---

## Part 2: Feature Walkthrough (Duration: ~3 Mins)
**Goal: Demonstrate core requirements (Upload, OCR, Table Workbench, Validation, Dashboard, and Search).**

### 1. Document Upload & Ingestion
*   **Action**: Click on **Upload** (or go to upload page) and select a sample manufacturing sheet. Upload the file.
*   **What to Say**:
    > "Here, an operator can upload an image or PDF. Our system initiates a local OCR thread using Tesseract to extract raw character streams, and then forwards the OCR text to our Gemini 1.5 Flash service to map the values into structured records."

### 2. Side-by-Side Review Workbench & OCR Editor
*   **Action**: Go to the **History** tab, find the uploaded document, and click **Open**.
*   **What to Say**:
    > "This is our side-by-side Review Workbench. On the left, we display the original document upload so the operator has a clear visual reference. On the right, instead of a generic form, we have an **Extraction Table Workbench** showing all extracted rows.
    >
    > If the OCR contains scanner lines or errors, operators can expand the **Raw OCR Text Editor** on the left, make manual corrections, and click **Re-run AI Extraction**. This ensures we correct data quality at the source before running Gemini's structure mapping."

### 3. Cell-level Highlighting & Fallback Logic
*   **Action**: Point to cell colors (Green, Yellow, Red) and low-confidence markers.
*   **What to Say**:
    > "To guarantee data integrity, the system scores the confidence of each field. Fields with confidence under 60% are flagged as **Low Confidence**, their borders highlight in red, and the system automatically falls back to current-date logic for dates. Operators can edit any cell directly in the table. Once verified, clicking **Save All & Verify Logs** commits all rows at once, sets field confidence to 100%, and re-runs validations."

### 4. Row-Level Business Rules Validation
*   **Action**: Scroll to the **Validation Warnings** card.
*   **What to Say**:
    > "We run strict business rules on every single record. We check for missing mandatory values, validate shift codes (A, B, C or Roman I, II, III), enforce machine identifiers (MC-XXX), verify quantity boundaries, block future log dates, and detect duplicate work order IDs—both database-wide and duplicate rows inside the same document."

### 5. Search, History & Exceptions Queue
*   **Action**: Navigate to the **Exceptions Queue** page, then the **History** page.
*   **What to Say**:
    > "Flagged documents are routed to our **Exceptions Queue** for bulk resolution. The **History Database** allows operators to filter and search across extracted rows by Employee Number, Work Order Number, Machine ID, or Log Date."

---

## Part 3: Architecture & Code Highlight (Duration: ~1.5 Mins)
**Goal: Show off code quality and highlight advanced engineering details.**

*   **Action**: Open your code editor and show the following files:

### 1. Document Schema
*   **Show File**: [Document.js](file:///C:/Users/SOBIT/Documents/asignment/backend/src/models/Document.js)
*   **What to Say**:
    > "Our Mongoose schema represents the table structure as a nested array of `records`. We also track `validationErrors` per row and use a pre-save hook to calculate the average confidence across all rows to set the document's review priority."

### 2. Dashboard Aggregation via `$unwind`
*   **Show File**: [dashboardController.js](file:///C:/Users/SOBIT/Documents/asignment/backend/src/controllers/dashboardController.js#L11-L67)
*   **What to Say**:
    > "For our real-time analytics, we use MongoDB aggregation pipelines with `$unwind` across the nested `records` array. This allows us to calculate total production, shift averages, and machine utilization rankings at the row level rather than aggregating document-level files."

---

## Part 4: Conclusion (Duration: ~30 Secs)
**Goal: Summarize, mention hosted URL, and end on a high note.**

*   **What to Say**:
    > "By combining local OCR, LLM structured extraction, a side-by-side table workbench, and real-time MongoDB aggregations, Aetherflow delivers a highly practical, user-centric automation portal built for the factory floor. The code is fully structured, verified, and ready for review. Thank you for your time!"
