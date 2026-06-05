const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Document = require('./models/Document');
const Validation = require('./models/Validation');
const AuditLog = require('./models/AuditLog');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/workflow_db');
    console.log('Connected to Database for seeding...');

    // Clear old data
    await User.deleteMany({});
    await Document.deleteMany({});
    await Validation.deleteMany({});
    await AuditLog.deleteMany({});
    console.log('Cleared existing collections.');

    // 1. Create Users
    const admin = await User.create({
      username: 'admin',
      password: 'admin123',
      role: 'admin'
    });

    const operator = await User.create({
      username: 'operator',
      password: 'operator123',
      role: 'operator'
    });

    console.log('Seeded Users: admin/admin123, operator/operator123');

    // 2. Create Sample Documents
    // Doc 1: Fully reviewed and correct
    const doc1 = await Document.create({
      filename: 'sample-log-01.png',
      originalName: 'operational_log_shiftA.png',
      path: 'uploads/sample-log-01.png',
      mimeType: 'image/png',
      size: 102456,
      ocrText: 'Date: 2026-06-01\nShift: A\nEmployee No: EMP-101\nOp Code: OP-100\nMachine No: MC-001\nWork Order: WO-10001\nQty Produced: 450\nTime Taken: 8.0',
      rawExtractedData: {
        date: { value: '2026-06-01', confidence: 92 },
        shift: { value: 'A', confidence: 95 },
        employeeNumber: { value: 'EMP-101', confidence: 88 },
        operationCode: { value: 'OP-100', confidence: 85 },
        machineNumber: { value: 'MC-001', confidence: 90 },
        workOrderNumber: { value: 'WO-10001', confidence: 94 },
        quantityProduced: { value: '450', confidence: 96 },
        timeTaken: { value: '8.0', confidence: 85 }
      },
      validatedData: {
        date: { value: '2026-06-01', confidence: 100 },
        shift: { value: 'A', confidence: 100 },
        employeeNumber: { value: 'EMP-101', confidence: 100 },
        operationCode: { value: 'OP-100', confidence: 100 },
        machineNumber: { value: 'MC-001', confidence: 100 },
        workOrderNumber: { value: 'WO-10001', confidence: 100 },
        quantityProduced: { value: '450', confidence: 100 },
        timeTaken: { value: '8.0', confidence: 100 }
      },
      status: 'reviewed',
      uploadedBy: operator._id,
      hasValidationErrors: false
    });

    // Doc 2: Pending review, clean data
    const doc2 = await Document.create({
      filename: 'sample-log-02.png',
      originalName: 'operational_log_shiftB.png',
      path: 'uploads/sample-log-02.png',
      mimeType: 'image/png',
      size: 98450,
      ocrText: 'Date: 2026-06-02\nShift: B\nEmployee No: EMP-102\nOp Code: OP-200\nMachine No: MC-002\nWork Order: WO-10002\nQty: 520\nHours: 7.5',
      rawExtractedData: {
        date: { value: '2026-06-02', confidence: 89 },
        shift: { value: 'B', confidence: 90 },
        employeeNumber: { value: 'EMP-102', confidence: 85 },
        operationCode: { value: 'OP-200', confidence: 78 },
        machineNumber: { value: 'MC-002', confidence: 87 },
        workOrderNumber: { value: 'WO-10002', confidence: 92 },
        quantityProduced: { value: '520', confidence: 94 },
        timeTaken: { value: '7.5', confidence: 80 }
      },
      validatedData: {
        date: { value: '2026-06-02', confidence: 89 },
        shift: { value: 'B', confidence: 90 },
        employeeNumber: { value: 'EMP-102', confidence: 85 },
        operationCode: { value: 'OP-200', confidence: 78 },
        machineNumber: { value: 'MC-002', confidence: 87 },
        workOrderNumber: { value: 'WO-10002', confidence: 92 },
        quantityProduced: { value: '520', confidence: 94 },
        timeTaken: { value: '7.5', confidence: 80 }
      },
      status: 'pending_review',
      uploadedBy: operator._id,
      hasValidationErrors: false
    });

    // Doc 3: Pending review, has invalid shift 'D', zero quantity, and invalid machine format
    const doc3 = await Document.create({
      filename: 'sample-log-03.png',
      originalName: 'operational_log_shiftC_err.png',
      path: 'uploads/sample-log-03.png',
      mimeType: 'image/png',
      size: 112040,
      ocrText: 'Date: 2026-06-03\nShift: D\nEmployee No: EMP-103\nOp Code: OP-300\nMachine No: MACHINE-3\nWork Order: WO-10003\nQty: 0\nHours: 8',
      rawExtractedData: {
        date: { value: '2026-06-03', confidence: 88 },
        shift: { value: 'D', confidence: 55 }, // Low confidence / invalid
        employeeNumber: { value: 'EMP-103', confidence: 82 },
        operationCode: { value: 'OP-300', confidence: 80 },
        machineNumber: { value: 'MACHINE-3', confidence: 45 }, // Invalid format
        workOrderNumber: { value: 'WO-10003', confidence: 90 },
        quantityProduced: { value: '0', confidence: 95 }, // zero quantity
        timeTaken: { value: '8.0', confidence: 82 }
      },
      validatedData: {
        date: { value: '2026-06-03', confidence: 88 },
        shift: { value: 'D', confidence: 55 },
        employeeNumber: { value: 'EMP-103', confidence: 82 },
        operationCode: { value: 'OP-300', confidence: 80 },
        machineNumber: { value: 'MACHINE-3', confidence: 45 },
        workOrderNumber: { value: 'WO-10003', confidence: 90 },
        quantityProduced: { value: '0', confidence: 95 },
        timeTaken: { value: '8.0', confidence: 82 }
      },
      status: 'pending_review',
      uploadedBy: operator._id,
      hasValidationErrors: true
    });

    // Seed validation errors for doc3
    await Validation.create([
      {
        documentId: doc3._id,
        field: 'shift',
        errorType: 'invalid_shift',
        message: "Shift 'D' is invalid. Allowed shifts: A, B, C."
      },
      {
        documentId: doc3._id,
        field: 'machineNumber',
        errorType: 'invalid_machine_format',
        message: "Machine number 'MACHINE-3' is invalid. Format must be MC-XXX (e.g. MC-001)."
      },
      {
        documentId: doc3._id,
        field: 'quantityProduced',
        errorType: 'zero_quantity',
        message: 'Quantity Produced cannot be zero.'
      }
    ]);

    // Doc 4: Pending review, duplicate work order
    const doc4 = await Document.create({
      filename: 'sample-log-04.png',
      originalName: 'operational_log_shiftC_dup.png',
      path: 'uploads/sample-log-04.png',
      mimeType: 'image/png',
      size: 95400,
      ocrText: 'Date: 2026-06-03\nShift: C\nEmployee No: EMP-101\nOp Code: OP-100\nMachine No: MC-003\nWork Order: WO-10001\nQty: 310\nHours: 8',
      rawExtractedData: {
        date: { value: '2026-06-03', confidence: 89 },
        shift: { value: 'C', confidence: 90 },
        employeeNumber: { value: 'EMP-101', confidence: 85 },
        operationCode: { value: 'OP-100', confidence: 78 },
        machineNumber: { value: 'MC-003', confidence: 88 },
        workOrderNumber: { value: 'WO-10001', confidence: 92 }, // Same as doc1
        quantityProduced: { value: '310', confidence: 94 },
        timeTaken: { value: '8.0', confidence: 80 }
      },
      validatedData: {
        date: { value: '2026-06-03', confidence: 89 },
        shift: { value: 'C', confidence: 90 },
        employeeNumber: { value: 'EMP-101', confidence: 85 },
        operationCode: { value: 'OP-100', confidence: 78 },
        machineNumber: { value: 'MC-003', confidence: 88 },
        workOrderNumber: { value: 'WO-10001', confidence: 92 },
        quantityProduced: { value: '310', confidence: 94 },
        timeTaken: { value: '8.0', confidence: 80 }
      },
      status: 'pending_review',
      uploadedBy: operator._id,
      hasValidationErrors: true
    });

    await Validation.create({
      documentId: doc4._id,
      field: 'workOrderNumber',
      errorType: 'duplicate_work_order',
      message: `Work Order Number 'WO-10001' is already registered in the system (Document ID: ${doc1._id}).`
    });

    console.log('Seeded 4 sample documents and validation records.');

    // Seed mock files in backend/uploads directory so previews don't error out
    const path = require('path');
    const fs = require('fs');
    const uploadsDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    // Write mock tiny transparent pixel PNGs for preview placeholders
    const tinyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const buffer = Buffer.from(tinyPngBase64, 'base64');
    fs.writeFileSync(path.join(uploadsDir, 'sample-log-01.png'), buffer);
    fs.writeFileSync(path.join(uploadsDir, 'sample-log-02.png'), buffer);
    fs.writeFileSync(path.join(uploadsDir, 'sample-log-03.png'), buffer);
    fs.writeFileSync(path.join(uploadsDir, 'sample-log-04.png'), buffer);
    console.log('Created dummy image placeholder files in uploads/.');

    await mongoose.disconnect();
    console.log('Seeding completed and DB disconnected.');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
