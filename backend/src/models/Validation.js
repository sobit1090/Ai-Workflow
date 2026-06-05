const mongoose = require('mongoose');

const validationSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true,
    index: true
  },
  field: {
    type: String,
    required: true
  },
  errorType: {
    type: String,
    enum: [
      'missing_field', 
      'invalid_shift', 
      'invalid_machine_format', 
      'negative_quantity', 
      'zero_quantity', 
      'duplicate_work_order',
      // Advanced validation types
      'future_date',
      'quantity_anomaly',
      'machine_mismatch',
      'employee_pattern_mismatch'
    ],
    required: true
  },
  message: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Validation', validationSchema);
