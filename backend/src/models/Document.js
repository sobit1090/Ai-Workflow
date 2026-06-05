const mongoose = require('mongoose');

const recordFieldSchema = new mongoose.Schema({
  value: {
    type: String,
    default: ''
  },
  confidence: {
    type: Number,
    default: 0
  },
  lowConfidence: {
    type: Boolean,
    default: false
  },
  originalValue: {
    type: String,
    default: ''
  }
}, { _id: false });

const recordSchema = new mongoose.Schema({
  serialNumber: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  date: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  shift: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  employeeNumber: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  operationCode: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  machineNumber: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  workOrderNumber: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  quantityProduced: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) },
  timeTakenHours: { type: recordFieldSchema, default: () => ({ value: '', confidence: 0 }) }
});

const validationErrorSchema = new mongoose.Schema({
  rowNumber: { type: Number },
  field: { type: String },
  error: { type: String }
}, { _id: false });

const documentSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  fileName: {
    type: String
  },
  originalName: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  ocrText: {
    type: String,
    default: ''
  },
  records: [recordSchema],
  validationErrors: [validationErrorSchema],
  status: {
    type: String,
    enum: ['pending_review', 'reviewed'],
    default: 'pending_review',
    index: true
  },
  reviewPriority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
    index: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  hasValidationErrors: {
    type: Boolean,
    default: false,
    index: true
  }
}, {
  timestamps: true
});

// Pre-save hook to calculate reviewPriority based on confidence and errors
documentSchema.pre('save', function(next) {
  if (!this.fileName) {
    this.fileName = this.filename;
  }

  const fields = [
    'serialNumber', 'date', 'shift', 'employeeNumber', 'operationCode',
    'machineNumber', 'workOrderNumber', 'quantityProduced', 'timeTakenHours'
  ];
  
  let totalConfidence = 0;
  let fieldCount = 0;
  
  if (this.records && this.records.length > 0) {
    for (const record of this.records) {
      for (const field of fields) {
        if (record[field] && typeof record[field].confidence === 'number') {
          totalConfidence += record[field].confidence;
          fieldCount++;
        }
      }
    }
  }
  
  const avgConfidence = fieldCount > 0 ? totalConfidence / fieldCount : 0;
  
  // High Priority: contains active errors or extremely low confidence
  if (this.hasValidationErrors || avgConfidence < 60) {
    this.reviewPriority = 'high';
  } 
  // Medium Priority: moderate confidence (e.g. 60-85%)
  else if (avgConfidence >= 60 && avgConfidence < 85) {
    this.reviewPriority = 'medium';
  } 
  // Low Priority: clean validation AND high confidence (>85%)
  else {
    this.reviewPriority = 'low';
  }
  
  next();
});

module.exports = mongoose.model('Document', documentSchema);
