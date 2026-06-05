# Autonomous Agent Architectures & Persona Reference

This document describes the agent roles, tasks, and system constraints that govern Aetherflow's multi-agent manufacturing log validation system.

---

## 1. OCR Agent (Optical Character Recognition)
- **Role**: Extract raw text segments from scanned document images, photos, and digital uploads.
- **Tools**: `Tesseract.js` worker threads, local buffer file system access.
- **Capabilities**:
  - Automatically identifies document formats (image vs PDF).
  - Skips image parsing for PDF formats, passing clean metadata streams directly to the Extraction Agent to prevent worker crashes.
  - Cleans raw character outputs, filtering out scanner lines, boundaries, and noise artifacts.

---

## 2. Extraction Agent (Structured Field Parsing)
- **Role**: Translate raw, unstructured OCR string outputs into structured JSON objects matching the database schema.
- **Tools**: Google Gemini 1.5 Flash API, Local Regex Heuristic fallbacks.
- **Capabilities**:
  - Classifies dates, employee codes, machine codes, and quantities.
  - Computes a confidence percentage score (0-100%) for each field based on extraction quality and clarity.
  - Invokes local regular expression matchers if external LLM API gateways are offline, guaranteeing system uptime.

---

## 3. Validation Agent (Business Rules Enforcement)
- **Role**: Assess parsed logs against active manufacturing guidelines and operational rules.
- **Tools**: Mongoose validation schema, validation controllers.
- **Capabilities**:
  - Flags future date settings, duplicate work orders, empty quantities, and invalid shifts.
  - Calculates the overall document **Review Priority** (High, Medium, Low) based on errors and average extraction confidence.
  - Inserts active violations into the `Validation` datastore collection.

---

## 4. Analytics Agent (Operational Performance Metrics)
- **Role**: Aggregate log sheets into dashboard charts and generate real-time performance insights.
- **Tools**: MongoDB Facet Aggregations, Recharts datasets, Gemini summarization model.
- **Capabilities**:
  - Compiles total units produced, daily log count, shift throughputs, and machine utilization rankings.
  - Reads aggregated metrics through a summary prompt, using Gemini to write text operational recommendations.

---

## 5. Review Agent (Human-in-the-Loop Workbench)
- **Role**: Mediate manual operator edits, ensure compliance, and preserve data integrity.
- **Tools**: Workbench UI, Audit Trail logger.
- **Capabilities**:
  - Highlights low-confidence and flagged fields visually in the review forms.
  - Logs audit trail events, capturing uploader credentials, updated values, original values, and timestamps.
  - Supports re-opening reviewed records, updating priorities, and moving items in/out of the Exceptions Queue.
