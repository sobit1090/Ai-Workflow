// Seed script for Aetherflow assignment
// Run with: `node seed.js` (ensure .env with MONGO_URI is loaded)

const path = require('path');
const fs = require('fs');
let envPath = path.resolve(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  envPath = path.resolve(__dirname, '..', '.env');
}
if (!fs.existsSync(envPath)) {
  envPath = path.resolve(process.cwd(), '.env');
}
if (fs.existsSync(envPath)) {
  console.log('🌱 Loading .env from:', envPath);
  require('dotenv').config({ path: envPath });
} else {
  console.log('⚠️ Could not locate .env file');
}
const mongoose = require('mongoose');
const Document = require('./src/models/Document');
const User = require('./src/models/User');

async function main() {
  try {
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('🌱 Connected to MongoDB');

    // 1. Ensure Admin User exists
    let adminUser = await User.findOne({ username: 'admin' });
    if (!adminUser) {
      adminUser = await User.create({
        username: 'admin',
        password: 'admin123', // will be hashed by pre-save hook
        role: 'admin',
      });
      console.log('👤 Created Admin User: admin / admin123');
    } else {
      console.log('👤 Admin User already exists');
    }

    // 2. Ensure Operator User exists
    let operatorUser = await User.findOne({ username: 'operator' });
    if (!operatorUser) {
      operatorUser = await User.create({
        username: 'operator',
        password: 'operator123', // will be hashed by pre-save hook
        role: 'operator',
      });
      console.log('👤 Created Operator User: operator / operator123');
    } else {
      console.log('👤 Operator User already exists');
    }

    // Use the operator user for seeded documents
    const uploaderId = operatorUser._id;

    // Sample documents (with multiple records)
    const sampleDocs = [
      {
        filename: 'sheet1.png',
        originalName: 'sheet1.png',
        path: 'uploads/sheet1.png',
        mimeType: 'image/png',
        size: 123456,
        uploadedBy: uploaderId,
        records: [
          {
            serialNumber: { value: '1', confidence: 95 },
            date: { value: '2026-04-20', confidence: 92 },
            shift: { value: 'I', confidence: 88 },
            employeeNumber: { value: 'BT4710', confidence: 95 },
            operationCode: { value: '856430', confidence: 90 },
            machineNumber: { value: 'MC-730', confidence: 92 },
            workOrderNumber: { value: '165460', confidence: 93 },
            quantityProduced: { value: '25', confidence: 95 },
            timeTakenHours: { value: '4', confidence: 90 }
          },
          {
            serialNumber: { value: '2', confidence: 94 },
            date: { value: '2026-04-20', confidence: 91 },
            shift: { value: 'II', confidence: 87 },
            employeeNumber: { value: 'BT4720', confidence: 94 },
            operationCode: { value: '856440', confidence: 89 },
            machineNumber: { value: 'MC-780', confidence: 91 },
            workOrderNumber: { value: '165470', confidence: 92 },
            quantityProduced: { value: '37', confidence: 94 },
            timeTakenHours: { value: '8', confidence: 89 }
          }
        ],
        status: 'pending_review',
        hasValidationErrors: false,
      },
      {
        filename: 'sheet2.pdf',
        originalName: 'sheet2.pdf',
        path: 'uploads/sheet2.pdf',
        mimeType: 'application/pdf',
        size: 234567,
        uploadedBy: uploaderId,
        records: [
          {
            serialNumber: { value: '1', confidence: 55 }, // Low confidence triggers high priority
            date: { value: '2026-04-21', confidence: 60 },
            shift: { value: 'III', confidence: 58 },
            employeeNumber: { value: 'BT4730', confidence: 70 },
            operationCode: { value: '856450', confidence: 65 },
            machineNumber: { value: 'MC-770', confidence: 58 },
            workOrderNumber: { value: '165480', confidence: 62 },
            quantityProduced: { value: '150', confidence: 50 },
            timeTakenHours: { value: '6', confidence: 55 }
          }
        ],
        status: 'pending_review',
        hasValidationErrors: true, // triggers warning
        validationErrors: [
          {
            rowNumber: 1,
            field: 'quantityProduced',
            error: 'Quantity produced deviates from standard operating thresholds (10-1000).'
          }
        ]
      },
    ];

    // Insert documents (remove existing ones for a clean seed)
    await Document.deleteMany({});
    await Document.insertMany(sampleDocs);
    console.log('📦 Seeded', sampleDocs.length, 'documents with multi-record tables');
  } catch (err) {
    console.error('❌ Seed error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected');
  }
}

main();
