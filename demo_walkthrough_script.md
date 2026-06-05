# Aetherflow: Product Demonstration Walkthrough Script

This script is designed for product engineering reviews, client pitches, or technical evaluations. It demonstrates the SaaS-ready capabilities of **Aetherflow**, focusing on product thinking, operational excellence, and AI-native design.

---

## Part 1: Introduction & Operational Dashboard

### Visual Stage
The evaluator is looking at the **Aetherflow Dashboard** (`/`). It is a sleek, dark-mode command center with high-fidelity glassmorphism elements, vibrant gradients, and dynamic charts (Recharts).

### Speaker Narrative
> "Welcome to Aetherflow, an AI-native operations portal designed to bridge physical paper logs and digital enterprise execution. Instead of traditional static data tables, Aetherflow opens directly to the **Operational Command Center**."
> 
> *"Here, operators get real-time visibility. Notice our five core KPI cards showing total uploads, processed logs, active validation failures, and total throughput metrics. If you look at the **AI Operational Insights** panel on the right, Google Gemini has analyzed the day's metrics and generated logical operations reports automatically—pointing out bottlenecks like shift disparities and machine utilization spikes. Below, you can see our **Shift Production Trends** and **Machine Utilization Rankings**, showing you exactly which assets are under-performing."*

---

## Part 2: Intelligent Digitization (OCR + AI LLM Pipeline)

### Action Steps
1. Navigate to the **Digitize** page (`/upload`) from the navigation bar.
2. Select a sample log image or PDF sheet.
3. Click **Digitize & Extract Record**.
4. Observe the step-by-step pipeline indicator:
   - *Uploading Document Payload*
   - *Extracting Raw Text (Tesseract.js)*
   - *Structuring Fields via Gemini AI*
   - *Analyzing Core Business Rules*

### Speaker Narrative
> *"Now, let's walk through the ingestion flow. An operator snaps a picture of a handwritten shift log sheet on the factory floor or uploads an operational PDF document."*
> 
> *(Click Upload / Digitize)*
> 
> *"Aetherflow processes this file through a multi-stage pipeline. We run local OCR text extraction, pass the raw text to Google Gemini 1.5 Flash to synthesize unstructured text into clean structured JSON fields, and immediately pass the structured data into our advanced Business Validation Engine. If the Gemini API is offline, our local regex fallback heuristics handle the extraction gracefully, ensuring zero operational downtime."*

---

## Part 3: The Exceptions Queue (Operational Resolution)

### Action Steps
1. Navigate to the **Exceptions** page (`/exceptions`).
2. Show the prioritized exception queue. Note the **High**, **Medium**, and **Low** Priority badges and active error counts.
3. Check the checkbox on two or more records.
4. Point out the **Bulk Verify Selected** button appearing dynamically at the top.

### Speaker Narrative
> *"A key requirement for any enterprise operations system is handling exceptions efficiently. In the real world, 95% of documents are extracted perfectly, but 5% have handwriting issues, typos, or anomalies. In legacy systems, operators have to search through folders to find them. In Aetherflow, we have the **Exceptions Queue**."*
> 
> *"Here, any log that violates business constraints or has low extraction confidence is flagged with a Priority Score. High priority records (like future dates or duplicate work orders) float to the top. For low-risk, verified logs, the operator can select multiple rows and perform a **Bulk Verify** in a single click, instantly updating the database and logging it in the audit history."*

---

## Part 4: Single Document Workbench & AI Anomaly Diagnostician

### Action Steps
1. In the Exceptions Table, click **Resolve** on a record with validation errors.
2. The user is taken to the **Review** workbench (`/review/:id`).
3. Show the split view: Left side displays the document image; Right side shows the editable fields.
4. Point out the **Confidence Badges**, **Field Risk Levels**, and the **Gemini AI Anomaly Diagnostician** box.
5. Edit an invalid field (e.g., correct a duplicate work order or adjust an anomalous quantity), and click **Save & Verify Log**.
6. Observe the validation banner disappearing and the AI diagnostics box updating.
7. Scroll down to show the **Audit Trail Log History** displaying the before/after values and the editor's username.

### Speaker Narrative
> *"When we enter the single-record workbench, we see our split-screen layout. The operator has the original log sheet on the left and the extracted editable form on the right. Every input field displays its individual extraction confidence score and risk level (High, Medium, or Low Risk)."*
> 
> *"Additionally, our **Gemini AI Anomaly Diagnostician** reasons about the validation errors and prints a natural-language description of why this log is flagged and how to resolve it. In this case, Gemini explains that the quantity produced is physically impossible given the shift hours, indicating a typo."*
> 
> *"Let's correct the quantity from 5,000 to 500."*
> 
> *(Make the correction and click Save & Verify)*
> 
> *"Immediately, the system updates the record, re-evaluates the validation constraints, and records the change in our immutable **Audit Trail Log History** at the bottom, documenting the original extracted value, the corrected value, and the operator's identity. This ensures complete regulatory compliance and data ownership."*

---

## Part 5: History & Closing

### Action Steps
1. Navigate to the **History** page (`/history`).
2. Demonstrate search/filters (by Employee ID, Machine ID, status).
3. Search for the edited record to verify it shows the `Reviewed` status.

### Speaker Narrative
> *"Finally, the **History** page acts as our central search archive. We can query logs by log date, employee, machine, or review status. Our corrected log is now officially saved and verified, and will be included in the production dashboard analytics."*
> 
> *"Aetherflow delivers high speed, advanced business validations, AI-native diagnostics, and complete data visibility, proving how modern AI and product design can elevate manufacturing operations."*
