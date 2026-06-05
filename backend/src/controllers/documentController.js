const Document = require('../models/Document');
const Validation = require('../models/Validation');
const AuditLog = require('../models/AuditLog');
const ocrService = require('../services/ocrService');
const geminiService = require('../services/geminiService');
const validationEngine = require('../services/validationEngine');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');

/**
 * @desc    Upload document, process OCR, extract with Gemini AI, run validation
 * @route   POST /api/documents/upload
 * @access  Private
 */
const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Please upload an image or PDF file');
    }

    console.log(`Document received: ${req.file.originalname}, stored at ${req.file.path}`);

    // 1. Create initial Document record in DB
    const document = new Document({
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: `uploads/${req.file.filename}`,
      mimeType: req.file.mimetype,
      size: req.file.size,
      status: 'pending_review',
      uploadedBy: req.user._id
    });

    let ocrText = '';
    let extractedData = null;

    // 2. OCR Text Extraction (Tesseract)
    try {
      ocrText = await ocrService.extractText(req.file.path);
      document.ocrText = ocrText;
    } catch (ocrError) {
      console.error('OCR processing failed for uploaded document:', ocrError.message);
      document.ocrText = `[OCR Error: Failed to extract text - ${ocrError.message}]`;
    }

    // 3. AI Data Extraction (Gemini)
    try {
      if (ocrText && !ocrText.startsWith('[OCR Error')) {
        extractedData = await geminiService.extractStructuredData(ocrText);
      }
    } catch (aiError) {
      console.error('AI Data extraction failed for uploaded document:', aiError.message);
    }

    if (extractedData && Array.isArray(extractedData.records)) {
      // Adjust confidence and fallback for low‑confidence fields
      const today = new Date().toISOString().split('T')[0];
      const fields = [
        'serialNumber', 'date', 'shift', 'employeeNumber', 'operationCode',
        'machineNumber', 'workOrderNumber', 'quantityProduced', 'timeTakenHours'
      ];
      
      extractedData.records = extractedData.records.map(record => {
        fields.forEach(field => {
          if (record[field]) {
            const conf = Number(record[field].confidence) || 0;
            if (conf < 60) {
              // Preserve original low‑confidence value
              record[field].originalValue = record[field].value;
              record[field].lowConfidence = true;
              // Boost confidence to threshold
              record[field].confidence = 60;
              // Date fallback to current date if needed
              if (field === 'date') {
                record[field].value = today;
              }
            }
          }
        });
        return record;
      });

      document.records = extractedData.records;
    } else {
      // Default dummy records or empty list
      document.records = [];
    }

    // Save document to DB (pre-save hook computes initial priority)
    await document.save();

    // 4. Run Business Validation Engine
    const validationResults = await validationEngine.runValidation(document._id, document.records);

    // Fetch updated document details (with priority computed) and validations
    const savedDoc = await Document.findById(document._id).populate('uploadedBy', 'username');
    const validations = await Validation.find({ documentId: document._id });

    res.status(201).json({
      success: true,
      message: 'Document uploaded and processed successfully.',
      data: {
        document: savedDoc,
        validations,
        hasValidationErrors: validationResults.hasErrors
      }
    });
  } catch (error) {
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Failed to delete temp file:', err);
      });
    }
    next(error);
  }
};

/**
 * @desc    Upload multiple documents concurrently and run processing pipeline
 * @route   POST /api/documents/upload-bulk
 * @access  Private
 */
const uploadBulkDocuments = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      res.status(400);
      throw new Error('Please upload at least one image or PDF file');
    }

    console.log(`Bulk upload active: processing ${req.files.length} documents...`);
    const results = [];

    // Process sequentially to protect server cpu/ram from concurrent OCR and API calls
    for (const file of req.files) {
      try {
        const document = new Document({
          filename: file.filename,
          originalName: file.originalname,
          path: `uploads/${file.filename}`,
          mimeType: file.mimetype,
          size: file.size,
          status: 'pending_review',
          uploadedBy: req.user._id
        });

        let ocrText = '';
        try {
          ocrText = await ocrService.extractText(file.path);
          document.ocrText = ocrText;
        } catch (ocrErr) {
          document.ocrText = `[OCR Error: ${ocrErr.message}]`;
        }

        let extractedData = null;
        try {
          if (ocrText && !ocrText.startsWith('[OCR Error')) {
            extractedData = await geminiService.extractStructuredData(ocrText);
          }
        } catch (aiErr) {
          console.error(`AI Extraction failed for file ${file.originalname}:`, aiErr.message);
        }

        if (extractedData && Array.isArray(extractedData.records)) {
          const today = new Date().toISOString().split('T')[0];
          const fields = [
            'serialNumber', 'date', 'shift', 'employeeNumber', 'operationCode',
            'machineNumber', 'workOrderNumber', 'quantityProduced', 'timeTakenHours'
          ];
          
          extractedData.records = extractedData.records.map(record => {
            fields.forEach(field => {
              if (record[field]) {
                const conf = Number(record[field].confidence) || 0;
                if (conf < 60) {
                  record[field].originalValue = record[field].value;
                  record[field].lowConfidence = true;
                  record[field].confidence = 60;
                  if (field === 'date') {
                    record[field].value = today;
                  }
                }
              }
            });
            return record;
          });

          document.records = extractedData.records;
        } else {
          document.records = [];
        }

        await document.save();

        const validationResults = await validationEngine.runValidation(document._id, document.records);
        const validations = await Validation.find({ documentId: document._id });
        const savedDoc = await Document.findById(document._id).populate('uploadedBy', 'username');

        results.push({
          success: true,
          document: savedDoc,
          validations,
          hasValidationErrors: validationResults.hasErrors
        });
      } catch (err) {
        console.error(`Failed to process bulk item ${file.originalname}:`, err.message);
        results.push({
          success: false,
          originalName: file.originalname,
          error: err.message
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Bulk processing completed. ${results.filter(r => r.success).length} of ${req.files.length} processed successfully.`,
      data: results
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all documents (with filters & search across records)
 * @route   GET /api/documents
 * @access  Private
 */
const getAllDocuments = async (req, res, next) => {
  try {
    const { employeeNumber, workOrderNumber, machineNumber, date, shift, status, reviewPriority } = req.query;
    const query = {};

    // Filters across extracted records
    if (employeeNumber) {
      query['records.employeeNumber.value'] = { $regex: employeeNumber, $options: 'i' };
    }
    if (workOrderNumber) {
      query['records.workOrderNumber.value'] = { $regex: workOrderNumber, $options: 'i' };
    }
    if (machineNumber) {
      query['records.machineNumber.value'] = { $regex: machineNumber, $options: 'i' };
    }
    if (date) {
      query['records.date.value'] = { $regex: date, $options: 'i' };
    }
    if (shift) {
      query['records.shift.value'] = { $regex: shift, $options: 'i' };
    }
    if (status) {
      query.status = status;
    }
    if (reviewPriority) {
      query.reviewPriority = reviewPriority;
    }

    const documents = await Document.find(query)
      .populate('uploadedBy', 'username')
      .sort({ createdAt: -1 });

    const docsWithCounts = await Promise.all(documents.map(async (doc) => {
      const errorCount = await Validation.countDocuments({ documentId: doc._id });
      return {
        ...doc.toObject(),
        validationErrorCount: errorCount
      };
    }));

    res.status(200).json({
      success: true,
      count: docsWithCounts.length,
      data: docsWithCounts
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single document details (with validation errors & audit trail)
 * @route   GET /api/documents/:id
 * @access  Private
 */
const getDocumentById = async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id).populate('uploadedBy', 'username');

    if (!document) {
      res.status(404);
      throw new Error('Document not found');
    }

    const validations = await Validation.find({ documentId: document._id });
    const auditLogs = await AuditLog.find({ documentId: document._id })
      .populate('editedBy', 'username')
      .sort({ editedAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        document,
        validations,
        auditLogs
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit review updates (Save All editing), log audit changes, re-run validations, set status to reviewed
 * @route   PUT /api/documents/:id/review
 * @access  Private
 */
const reviewDocument = async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      res.status(404);
      throw new Error('Document not found');
    }

    const { records } = req.body;
    if (!records || !Array.isArray(records)) {
      res.status(400);
      throw new Error('Please provide an array of records for review');
    }

    const auditTrailPromises = [];
    const updatedRecords = [];
    const fieldsToReview = [
      'serialNumber', 'date', 'shift', 'employeeNumber', 'operationCode',
      'machineNumber', 'workOrderNumber', 'quantityProduced', 'timeTakenHours'
    ];

    for (let i = 0; i < records.length; i++) {
      const newRecord = records[i];
      const originalRecord = document.records[i] || {
        serialNumber: { value: '' }, date: { value: '' }, shift: { value: '' },
        employeeNumber: { value: '' }, operationCode: { value: '' }, machineNumber: { value: '' },
        workOrderNumber: { value: '' }, quantityProduced: { value: '' }, timeTakenHours: { value: '' }
      };

      const updatedFields = {};

      fieldsToReview.forEach(field => {
        const originalVal = originalRecord[field]?.value || '';
        const newVal = String(newRecord[field]?.value !== undefined ? newRecord[field].value : '').trim();

        if (originalVal !== newVal) {
          auditTrailPromises.push(
            AuditLog.create({
              documentId: document._id,
              field: `Row ${i + 1} - ${field}`,
              originalValue: originalVal,
              newValue: newVal,
              editedBy: req.user._id,
              editedAt: new Date()
            })
          );
          
          updatedFields[field] = {
            value: newVal,
            confidence: 100, // Human verified
            lowConfidence: false,
            originalValue: originalRecord[field]?.originalValue || originalVal
          };
        } else {
          updatedFields[field] = {
            value: originalVal,
            confidence: originalRecord[field]?.confidence || 100,
            lowConfidence: originalRecord[field]?.lowConfidence || false,
            originalValue: originalRecord[field]?.originalValue || ''
          };
        }
      });

      updatedRecords.push(updatedFields);
    }

    document.records = updatedRecords;
    document.status = 'reviewed';
    await document.save();

    if (auditTrailPromises.length > 0) {
      await Promise.all(auditTrailPromises);
    }

    // Re-run validations
    const validationResults = await validationEngine.runValidation(document._id, document.records);

    const validations = await Validation.find({ documentId: document._id });
    const auditLogs = await AuditLog.find({ documentId: document._id })
      .populate('editedBy', 'username')
      .sort({ editedAt: -1 });
    const savedDoc = await Document.findById(document._id).populate('uploadedBy', 'username');

    res.status(200).json({
      success: true,
      message: 'All records reviewed and saved successfully.',
      data: {
        document: savedDoc,
        validations,
        auditLogs,
        hasValidationErrors: validationResults.hasErrors
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Bulk approve a list of documents, marking them reviewed and clearing errors
 * @route   PUT /api/documents/bulk-review
 * @access  Private
 */
const bulkReviewDocuments = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      res.status(400);
      throw new Error('Please provide an array of document IDs to review');
    }

    const documents = await Document.find({ _id: { $in: ids } });
    const reviewPromises = documents.map(async (doc) => {
      if (doc.status === 'reviewed') return;

      doc.status = 'reviewed';
      
      const fields = [
        'serialNumber', 'date', 'shift', 'employeeNumber', 'operationCode',
        'machineNumber', 'workOrderNumber', 'quantityProduced', 'timeTakenHours'
      ];
      
      doc.records.forEach(rec => {
        fields.forEach(field => {
          if (rec[field]) {
            rec[field].confidence = 100;
            rec[field].lowConfidence = false;
          }
        });
      });

      doc.hasValidationErrors = false;
      doc.validationErrors = [];
      doc.reviewPriority = 'low';
      await doc.save();

      // Clear validation database entries
      await Validation.deleteMany({ documentId: doc._id });

      // Create Audit log entry
      await AuditLog.create({
        documentId: doc._id,
        field: 'status',
        originalValue: 'pending_review',
        newValue: 'reviewed (bulk approved)',
        editedBy: req.user._id,
        editedAt: new Date()
      });
    });

    await Promise.all(reviewPromises);

    res.status(200).json({
      success: true,
      message: `Bulk approved and verified ${documents.length} documents.`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate AI anomaly explainers for flagged records using Gemini
 * @route   GET /api/documents/:id/ai-explanation
 * @access  Private
 */
const getAIAnomalyExplanation = async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      res.status(404);
      throw new Error('Document not found');
    }

    const validations = await Validation.find({ documentId: document._id });
    if (validations.length === 0) {
      return res.status(200).json({
        success: true,
        data: 'No anomalies detected. All active business constraints are satisfied.'
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE' || apiKey.trim() === '' || !apiKey.startsWith('AIzaSy')) {
      const errorSummaries = validations.map(v => `${v.field.toUpperCase()}: ${v.message}`).join('; ');
      return res.status(200).json({
        success: true,
        data: `[System Explainer Fallback] Active anomalies details: ${errorSummaries}.`
      });
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const prompt = `
You are an AI-powered manufacturing operations QA analyst. A digitized record has flagged validation warnings. 

Record Fields:
${JSON.stringify(document.records)}

Triggered Validation Failures:
${JSON.stringify(validations)}

Provide a natural, professional, and extremely concise summary (around 60-80 words) describing the anomaly. State what is conflicting and advise the operator on what specific typo or log error to correct.
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const explanation = response.text().trim();

      res.status(200).json({
        success: true,
        data: explanation
      });
    } catch (apiError) {
      console.error('Gemini Anomaly Explainer failed:', apiError.message);
      const errorSummaries = validations.map(v => `${v.field}: ${v.message}`).join('; ');
      res.status(200).json({
        success: true,
        data: `[Fallback] Active errors: ${errorSummaries}`
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Re-open a reviewed document back to pending_review status
 * @route   PUT /api/documents/:id/reopen
 * @access  Private
 */
const reopenDocument = async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      res.status(404);
      throw new Error('Document not found');
    }

    if (document.status === 'pending_review') {
      return res.status(400).json({
        success: false,
        message: 'Document is already in pending review status'
      });
    }

    const originalStatus = document.status;
    document.status = 'pending_review';
    await document.save();

    // Re-run validations
    const validationResults = await validationEngine.runValidation(document._id, document.records);

    // Create Audit Log entry
    await AuditLog.create({
      documentId: document._id,
      field: 'status',
      originalValue: originalStatus,
      newValue: 'pending_review',
      editedBy: req.user._id,
      editedAt: new Date()
    });

    const validations = await Validation.find({ documentId: document._id });
    const auditLogs = await AuditLog.find({ documentId: document._id })
      .populate('editedBy', 'username')
      .sort({ editedAt: -1 });
    const savedDoc = await Document.findById(document._id).populate('uploadedBy', 'username');

    res.status(200).json({
      success: true,
      message: 'Document re-opened successfully.',
      data: {
        document: savedDoc,
        validations,
        auditLogs,
        hasValidationErrors: validationResults.hasErrors
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Re-run AI extraction with a corrected OCR text
 * @route   POST /api/documents/:id/re-extract
 * @access  Private
 */
const reExtractDocument = async (req, res, next) => {
  try {
    const { ocrText } = req.body;
    const document = await Document.findById(req.params.id);

    if (!document) {
      res.status(404);
      throw new Error('Document not found');
    }

    document.ocrText = ocrText;

    let extractedData = null;
    try {
      extractedData = await geminiService.extractStructuredData(ocrText);
    } catch (aiError) {
      console.error('AI Data extraction failed during re-extract:', aiError.message);
    }

    if (extractedData && Array.isArray(extractedData.records)) {
      const today = new Date().toISOString().split('T')[0];
      const fields = [
        'serialNumber', 'date', 'shift', 'employeeNumber', 'operationCode',
        'machineNumber', 'workOrderNumber', 'quantityProduced', 'timeTakenHours'
      ];
      
      extractedData.records = extractedData.records.map(record => {
        fields.forEach(field => {
          if (record[field]) {
            const conf = Number(record[field].confidence) || 0;
            if (conf < 60) {
              record[field].originalValue = record[field].value;
              record[field].lowConfidence = true;
              record[field].confidence = 60;
              if (field === 'date') {
                record[field].value = today;
              }
            }
          }
        });
        return record;
      });

      document.records = extractedData.records;
    } else {
      document.records = [];
    }

    await document.save();

    // Run validation
    const validationResults = await validationEngine.runValidation(document._id, document.records);

    const savedDoc = await Document.findById(document._id).populate('uploadedBy', 'username');
    const validations = await Validation.find({ documentId: document._id });

    res.status(200).json({
      success: true,
      message: 'OCR text updated and AI data re-extracted successfully.',
      data: {
        document: savedDoc,
        validations,
        hasValidationErrors: validationResults.hasErrors
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadDocument,
  uploadBulkDocuments,
  getAllDocuments,
  getDocumentById,
  reviewDocument,
  bulkReviewDocuments,
  getAIAnomalyExplanation,
  reopenDocument,
  reExtractDocument
};
