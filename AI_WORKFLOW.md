# AI-Powered Workflow Ingestion & LLM Prompting Documentation

This document logs the tools, engineering patterns, prompt instructions, and workflows applied to build Aetherflow's multi-stage AI extraction engine.

---

## 1. AI Tools & Models Used

Aetherflow leverages a hybrid AI configuration:
- **Google Gemini 1.5 Flash**: Serving as the core LLM co-pilot. Chosen for its fast inference speed, structured JSON response capability, and large token context window.
- **Tesseract.js OCR**: Executes locally within Node worker threads to extract unstructured text strings from image uploads, passing clean text to the Gemini model.
- **Gemini Anomaly Diagnostics**: Runs on demand when logs flag constraints, reasoning over active validation errors to output plain text diagnostic summaries.

---

## 2. Prompt Engineering Workflow

We enforce structured outputs from Gemini using precise schemas and system role instructions.

### Structured Extraction Prompt
The system configures Gemini's output using the following system context:
```text
You are an expert OCR parser and data entry agent for manufacturing operations.
Analyze the following raw OCR text extracted from a handwritten shift log sheet:

[OCR INPUT TEXT]

Convert this unstructured text into a valid JSON object matching this schema:
{
  "records": [
    {
      "serialNumber": { "value": "string/number", "confidence": number },
      "date": { "value": "YYYY-MM-DD", "confidence": number },
      "shift": { "value": "I, II, or III", "confidence": number },
      "employeeNumber": { "value": "BT4710", "confidence": number },
      "operationCode": { "value": "856430", "confidence": number },
      "machineNumber": { "value": "MC-730", "confidence": number },
      "workOrderNumber": { "value": "165460", "confidence": number },
      "quantityProduced": { "value": "number", "confidence": number },
      "timeTakenHours": { "value": "number", "confidence": number }
    }
  ]
}

Provide only the JSON object. Do not wrap it in markdown code blocks or add notes.
```

### Anomaly Diagnostic Prompt
When validating log sheets, we prompt the model to generate helpful descriptions of business rule violations:
```text
You are an AI manufacturing auditor. The following record contains business anomalies:

Record: [JSON DATA]
Errors: [VALIDATION ERROR LIST]

Explain in a brief, professional paragraph (60-80 words) why this log is flagged. Direct the operator to the specific field typo or database conflict that requires correction.
```

---

## 3. Debugging Workflow & Iteration

During development, several extraction and parsing challenges were debugged:
1. **Gemini Markdown Code Blocks**: Initially, Gemini wrapped JSON in ```json ... ``` blocks, which caused JSON parser crashes. We implemented regex filters on the backend to strip markdown tags (`/^\s*```(json)?|```\s*$/g`) before invoking `JSON.parse`.
2. **Local Fallback Heuristics**: To prevent ingestion crashes when the API key is not configured or rate limits are reached, we wrote regular expression parsers that extract fields (such as dates, quantities, and employee patterns) locally from the OCR text stream.

---

## 4. AI-Assisted Development Process

- **Mocking Strategy**: A local developer fallback simulator was designed to mock Gemini's structure mapping, allowing developers to code and test frontend rendering without an internet connection or billing keys.
- **Audit Trails**: Created a background audit controller logging changes in state, allowing the operator to verify how the model's output deviates from manual corrections.

---

## 5. Manual Intervention Areas

AI is never treated as the single source of truth. Human-in-the-loop validation is enforced in three areas:
1. **Low Confidence Scores**: Any field extracted with a confidence score under 85% is visually highlighted in yellow/red on the operator's workbench, requiring manual review.
2. **Exceptions Center**: Ingestion records containing duplicate work orders or anomalous production quantities block automatic system lock-in and wait in the Exceptions Queue.
3. **Audit Trails**: Every manual change made by the operator is logged in an immutable collection (`AuditLog`), recording the original AI extraction value, the updated value, and the operator's ID.
