const Validation = require('../models/Validation');
const Document = require('../models/Document');

/**
 * Validates multiple records against business rules, updates the Validation collection,
 * and sets the document's validationErrors and hasValidationErrors status.
 * 
 * @param {string} documentId - The ID of the document.
 * @param {Array} records - The array of records to validate.
 * @returns {Promise<{ hasErrors: boolean, errors: Array }>}
 */
const runValidation = async (documentId, records) => {
  const errors = [];
  const dbValidationRecords = [];

  // To check duplicates within the document
  const seenWorkOrdersInDoc = new Set();

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const rowNumber = i + 1; // row number is 1-based index

    // Helper to extract value safely
    const val = (field) => (record[field] && record[field].value !== undefined ? String(record[field].value).trim() : '');

    const date = val('date');
    const shift = val('shift');
    const employeeNumber = val('employeeNumber');
    const operationCode = val('operationCode');
    const machineNumber = val('machineNumber');
    const workOrderNumber = val('workOrderNumber');
    const quantityProducedStr = val('quantityProduced');
    const timeTakenStr = val('timeTakenHours');

    // 1. Mandatory Fields Check
    if (!date) {
      errors.push({ rowNumber, field: 'date', error: 'Date is a required field.' });
      dbValidationRecords.push({ documentId, field: 'date', errorType: 'missing_field', message: `Row ${rowNumber}: Date is required.` });
    }

    if (!shift) {
      errors.push({ rowNumber, field: 'shift', error: 'Shift is a required field.' });
      dbValidationRecords.push({ documentId, field: 'shift', errorType: 'missing_field', message: `Row ${rowNumber}: Shift is required.` });
    }

    if (!employeeNumber) {
      errors.push({ rowNumber, field: 'employeeNumber', error: 'Employee Number is a required field.' });
      dbValidationRecords.push({ documentId, field: 'employeeNumber', errorType: 'missing_field', message: `Row ${rowNumber}: Employee Number is required.` });
    }

    if (!workOrderNumber) {
      errors.push({ rowNumber, field: 'workOrderNumber', error: 'Work Order Number is a required field.' });
      dbValidationRecords.push({ documentId, field: 'workOrderNumber', errorType: 'missing_field', message: `Row ${rowNumber}: Work Order Number is required.` });
    }

    if (!quantityProducedStr) {
      errors.push({ rowNumber, field: 'quantityProduced', error: 'Quantity Produced is a required field.' });
      dbValidationRecords.push({ documentId, field: 'quantityProduced', errorType: 'missing_field', message: `Row ${rowNumber}: Quantity Produced is required.` });
    }

    // 2. Shift Value Check (A, B, C, Roman I/II/III, Arabic 1/2/3)
    const allowedShifts = ['A', 'B', 'C', 'I', 'II', 'III', '1', '2', '3'];
    if (shift && !allowedShifts.includes(shift.toUpperCase())) {
      errors.push({ rowNumber, field: 'shift', error: `Shift '${shift}' is invalid. Allowed shifts: A, B, C or I, II, III or 1, 2, 3.` });
      dbValidationRecords.push({ documentId, field: 'shift', errorType: 'invalid_shift', message: `Row ${rowNumber}: Shift '${shift}' is invalid.` });
    }

    // 3. Machine Format & Registry Check
    if (machineNumber) {
      const machineRegex = /^MC-\d{3}$/;
      if (!machineRegex.test(machineNumber.toUpperCase())) {
        errors.push({ rowNumber, field: 'machineNumber', error: `Machine number '${machineNumber}' is invalid. Format must be MC-XXX.` });
        dbValidationRecords.push({ documentId, field: 'machineNumber', errorType: 'invalid_machine_format', message: `Row ${rowNumber}: Machine format must be MC-XXX.` });
      } else {
        const registeredMachines = [
          'MC-001', 'MC-002', 'MC-003', 'MC-004', 'MC-005',
          'MC-720', 'MC-730', 'MC-760', 'MC-770', 'MC-780',
          'MC-800', 'MC-810', 'MC-830', 'MC-840', 'MC-850'
        ];
        if (!registeredMachines.includes(machineNumber.toUpperCase())) {
          errors.push({ rowNumber, field: 'machineNumber', error: `Machine number '${machineNumber}' is not in the active registry.` });
          dbValidationRecords.push({ documentId, field: 'machineNumber', errorType: 'machine_mismatch', message: `Row ${rowNumber}: Machine '${machineNumber}' not in registry.` });
        }
      }
    }

    // 4. Quantity Checks
    if (quantityProducedStr) {
      const qty = Number(quantityProducedStr);
      if (isNaN(qty)) {
        errors.push({ rowNumber, field: 'quantityProduced', error: 'Quantity Produced must be a valid number.' });
        dbValidationRecords.push({ documentId, field: 'quantityProduced', errorType: 'negative_quantity', message: `Row ${rowNumber}: Quantity Produced must be numeric.` });
      } else if (qty < 0) {
        errors.push({ rowNumber, field: 'quantityProduced', error: 'Quantity Produced cannot be negative.' });
        dbValidationRecords.push({ documentId, field: 'quantityProduced', errorType: 'negative_quantity', message: `Row ${rowNumber}: Quantity cannot be negative.` });
      } else if (qty === 0) {
        errors.push({ rowNumber, field: 'quantityProduced', error: 'Quantity Produced cannot be zero.' });
        dbValidationRecords.push({ documentId, field: 'quantityProduced', errorType: 'zero_quantity', message: `Row ${rowNumber}: Quantity cannot be zero.` });
      } else if (qty > 1000 || qty < 10) {
        errors.push({ rowNumber, field: 'quantityProduced', error: `Quantity produced (${qty}) deviates from standard operating thresholds (10-1000).` });
        dbValidationRecords.push({ documentId, field: 'quantityProduced', errorType: 'quantity_anomaly', message: `Row ${rowNumber}: Quantity anomaly (${qty}).` });
      }
    }

    // 5. Future Date Check
    if (date) {
      let parsedDate = null;
      const cleanStr = date.trim();
      const match = cleanStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
      if (match) {
        let day = parseInt(match[1], 10);
        let month = parseInt(match[2], 10) - 1;
        let year = parseInt(match[3], 10);
        if (year < 100) year += 2000;
        parsedDate = new Date(year, month, day);
      } else {
        parsedDate = new Date(cleanStr);
      }

      if (parsedDate && !isNaN(parsedDate.getTime())) {
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        if (parsedDate > today) {
          errors.push({ rowNumber, field: 'date', error: 'Log date cannot be set in the future.' });
          dbValidationRecords.push({ documentId, field: 'date', errorType: 'future_date', message: `Row ${rowNumber}: Date cannot be in the future.` });
        }
      }
    }

    // 6. Employee ID Check
    if (employeeNumber) {
      const empRegex = /^(EMP-\d{3,4}|BT\d{4})$/i;
      if (!empRegex.test(employeeNumber.trim())) {
        errors.push({ rowNumber, field: 'employeeNumber', error: `Employee number '${employeeNumber}' must match standard corporate format.` });
        dbValidationRecords.push({ documentId, field: 'employeeNumber', errorType: 'employee_pattern_mismatch', message: `Row ${rowNumber}: Invalid Employee ID format.` });
      }
    }

    // 7. Duplicate Work Order Check
    if (workOrderNumber) {
      // Check within the document
      if (seenWorkOrdersInDoc.has(workOrderNumber)) {
        errors.push({ rowNumber, field: 'workOrderNumber', error: `Duplicate Work Order Number '${workOrderNumber}' within this document.` });
        dbValidationRecords.push({ documentId, field: 'workOrderNumber', errorType: 'duplicate_work_order', message: `Row ${rowNumber}: Duplicate Work Order '${workOrderNumber}' in sheet.` });
      } else {
        seenWorkOrdersInDoc.add(workOrderNumber);
        
        // Check in DB (other documents)
        const duplicateDoc = await Document.findOne({
          _id: { $ne: documentId },
          'records.workOrderNumber.value': workOrderNumber
        });

        if (duplicateDoc) {
          errors.push({ rowNumber, field: 'workOrderNumber', error: `Work Order Number '${workOrderNumber}' is already registered (Doc ID: ${duplicateDoc._id}).` });
          dbValidationRecords.push({ documentId, field: 'workOrderNumber', errorType: 'duplicate_work_order', message: `Row ${rowNumber}: Work Order '${workOrderNumber}' already registered in DB.` });
        }
      }
    }
  }

  // Clear previous validation errors for this document
  await Validation.deleteMany({ documentId });

  // Store new errors if any in database
  if (dbValidationRecords.length > 0) {
    await Validation.insertMany(dbValidationRecords);
  }

  // Update the Document's validation flag and errors array in DB
  const hasErrors = errors.length > 0;
  
  const document = await Document.findById(documentId);
  if (document) {
    document.validationErrors = errors;
    document.hasValidationErrors = hasErrors;
    await document.save();
  }

  return {
    hasErrors,
    errors
  };
};

module.exports = {
  runValidation
};
