const express = require('express');
const router = express.Router();
const {
  uploadDocument,
  uploadBulkDocuments,
  getAllDocuments,
  getDocumentById,
  reviewDocument,
  bulkReviewDocuments,
  getAIAnomalyExplanation,
  reopenDocument,
  reExtractDocument
} = require('../controllers/documentController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { authUploadLimiter } = require('../middleware/rateLimiter');

// File Upload endpoint
router.post('/upload', protect, authUploadLimiter, upload.single('file'), uploadDocument);

// Bulk Files Upload endpoint
router.post('/upload-bulk', protect, authUploadLimiter, upload.array('files', 10), uploadBulkDocuments);

// Get history list
router.get('/', protect, getAllDocuments);

// Bulk Approve endpoint
router.put('/bulk-review', protect, bulkReviewDocuments);

// Get single document details
router.get('/:id', protect, getDocumentById);

// Submit review
router.put('/:id/review', protect, reviewDocument);

// AI Anomaly Explainer
router.get('/:id/ai-explanation', protect, getAIAnomalyExplanation);

// Re-open document for review
router.put('/:id/reopen', protect, reopenDocument);

// Re-run AI extraction with corrected OCR
router.post('/:id/re-extract', protect, reExtractDocument);

module.exports = router;
