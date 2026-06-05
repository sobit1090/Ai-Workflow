const Tesseract = require('tesseract.js');
const path = require('path');

/**
 * Extracts raw text from an image file using Tesseract.js.
 * @param {string} filePath - Absolute path to the uploaded image.
 * @returns {Promise<string>} - Extracted raw text.
 */
const extractText = async (filePath) => {
  try {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.pdf') {
      console.log('PDF document detected. Skipping Tesseract.js image-based OCR...');
      return '[PDF Document - Raw text extraction skipped. Awaiting AI field analysis or manual record review.]';
    }

    console.log(`Starting OCR processing for file: ${filePath}`);
    const result = await Tesseract.recognize(
      filePath,
      'eng',
      {
        logger: info => {
          if (info.status === 'recognizing') {
            console.log(`OCR Progress: ${(info.progress * 100).toFixed(1)}%`);
          }
        }
      }
    );
    
    console.log('OCR processing completed successfully.');
    return result.data.text || '';
  } catch (error) {
    console.error('OCR extraction service error:', error);
    throw new Error(`OCR processing failed: ${error.message}`);
  }
};

module.exports = {
  extractText
};
