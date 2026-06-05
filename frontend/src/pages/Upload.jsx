import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocuments } from '../context/DocumentContext';
import { UploadCloud, File, Image, Check, AlertCircle, Play, Eye } from 'lucide-react';

const UploadPage = () => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);
  
  // Processing States: 'idle', 'uploading', 'ocr', 'ai', 'validation', 'done', 'error'
  const [processState, setProcessState] = useState('idle');

  const { uploadDocument } = useDocuments();
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // Handle file selection
  const selectFile = (selectedFile) => {
    setError('');
    setSuccessData(null);
    setProcessState('idle');
    
    if (!selectedFile) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(selectedFile.type)) {
      setError('Invalid file type. Please upload a PNG, JPEG, WebP image or a PDF document.');
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    // Max size 10MB
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size too large. Limit is 10MB.');
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    setFile(selectedFile);

    // Create preview URL (images only)
    if (selectedFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(selectedFile);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null); // No preview for PDF
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      selectFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      selectFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async () => {
    if (!file) return;

    setError('');
    setProcessState('uploading');

    // Simulate stepping of pipeline processing
    // 1. Uploading
    setTimeout(async () => {
      setProcessState('ocr');
      
      // 2. OCR text extraction
      setTimeout(async () => {
        setProcessState('ai');
        
        // 3. AI Gemini Extraction & Validation (Backend runs these concurrently on upload)
        try {
          const result = await uploadDocument(file);
          if (result.success) {
            setProcessState('validation');
            
            setTimeout(() => {
              setProcessState('done');
              setSuccessData(result.data);
            }, 800);

          } else {
            setProcessState('error');
            setError(result.error || 'Processing failed.');
          }
        } catch (err) {
          setProcessState('error');
          setError('An unexpected error occurred during processing.');
        }
      }, 1200);
    }, 800);
  };

  // Rendering standard list of processing steps
  const steps = [
    { key: 'uploading', label: 'Uploading Document Payload', states: ['uploading', 'ocr', 'ai', 'validation', 'done'] },
    { key: 'ocr', label: 'Extracting Raw Text (Tesseract.js)', states: ['ocr', 'ai', 'validation', 'done'] },
    { key: 'ai', label: 'Structuring Fields via Gemini AI', states: ['ai', 'validation', 'done'] },
    { key: 'validation', label: 'Analyzing Core Business Rules', states: ['validation', 'done'] }
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Digitize Operational Records</h2>
        <p className="text-sm text-gray-400">Upload a photograph or PDF log sheet to process OCR text and generate structured data.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Upload Column */}
        <div className="space-y-6">
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`glass-panel border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
              isDragActive 
                ? 'border-emerald-500 bg-emerald-500/5' 
                : 'border-white/10 hover:border-white/20'
            }`}
            onClick={() => fileInputRef.current.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInput}
              className="hidden"
              accept=".png,.jpg,.jpeg,.webp,.pdf"
            />
            
            <UploadCloud className="w-12 h-12 text-gray-500 mb-4 animate-bounce" />
            <p className="text-sm text-gray-300 font-semibold text-center">Drag & drop your document here</p>
            <p className="text-xs text-gray-500 mt-2 text-center">PNG, JPEG, WebP or PDF (Max 10MB)</p>
            
            <button
              type="button"
              className="mt-6 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-semibold hover:bg-white/10 text-gray-300 transition-colors duration-200"
            >
              Browse Files
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Selected File Details & Preview */}
          {file && processState === 'idle' && (
            <div className="glass-panel rounded-2xl p-5 border border-white/5 space-y-4">
              <h4 className="text-xs font-mono font-bold text-gray-400 tracking-wider">SELECTED FILE</h4>
              <div className="flex items-center gap-4 bg-black/30 p-3 rounded-lg border border-white/5">
                {file.type.startsWith('image/') ? (
                  <Image className="w-8 h-8 text-emerald-400 shrink-0" />
                ) : (
                  <File className="w-8 h-8 text-blue-400 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-200 truncate">{file.name}</p>
                  <p className="text-xs text-gray-500 font-mono">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>

              {previewUrl && (
                <div className="relative rounded-lg overflow-hidden border border-white/5 max-h-60 bg-black/40 flex items-center justify-center p-2">
                  <img src={previewUrl} alt="Preview" className="max-h-56 object-contain rounded" />
                </div>
              )}

              <button
                onClick={handleUploadSubmit}
                className="w-full py-2.5 rounded-lg text-sm font-semibold text-darkBg btn-cyber flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-darkBg" />
                <span>DIGITIZE & EXTRACT RECORD</span>
              </button>
            </div>
          )}
        </div>

        {/* Progress Column */}
        <div className="glass-panel rounded-2xl p-6 border border-white/5 flex flex-col justify-between min-h-[350px]">
          
          <div>
            <h3 className="text-sm font-bold font-mono tracking-wider text-gray-400 mb-6 uppercase border-b border-white/5 pb-2">
              Processing Pipeline
            </h3>

            {processState === 'idle' && (
              <div className="flex flex-col items-center justify-center py-12 text-center text-gray-500 font-mono text-xs">
                <File className="w-10 h-10 text-gray-600 mb-3" />
                Select and process a file to trigger the digitizer.
              </div>
            )}

            {/* Stepper view */}
            {processState !== 'idle' && (
              <div className="space-y-6">
                {steps.map((step, idx) => {
                  const isActive = processState === step.key;
                  const isSuccess = step.states.includes(processState) && processState !== step.key;
                  const isFuture = !step.states.includes(processState);

                  return (
                    <div key={step.key} className="flex items-center gap-4 transition-all duration-300">
                      {/* Circle Status icon */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border transition-all duration-300 ${
                        isSuccess 
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' 
                          : isActive
                            ? 'border-blue-500 bg-blue-500/5 text-blue-400 ring-2 ring-blue-500/20'
                            : 'border-white/10 bg-black/20 text-gray-500'
                      }`}>
                        {isSuccess ? (
                          <Check className="w-4 h-4 stroke-[3]" />
                        ) : isActive ? (
                          <div className="w-2.5 h-2.5 bg-blue-400 rounded-full animate-ping"></div>
                        ) : (
                          <span className="text-xs font-mono">{idx + 1}</span>
                        )}
                      </div>

                      {/* Text */}
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium transition-colors duration-200 ${
                          isSuccess 
                            ? 'text-gray-300' 
                            : isActive
                              ? 'text-white font-semibold'
                              : 'text-gray-600'
                        }`}>
                          {step.label}
                        </p>
                        {isActive && (
                          <span className="text-[10px] text-blue-400 font-mono animate-pulse">Running process...</span>
                        )}
                        {isSuccess && (
                          <span className="text-[10px] text-emerald-400 font-mono">Completed</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Done State Panel */}
          {processState === 'done' && successData && (
            <div className="mt-8 pt-6 border-t border-white/5 space-y-4">
              <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                successData.hasValidationErrors
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                  : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              }`}>
                <AlertCircle className="w-5 h-5 shrink-0" />
                <div className="text-xs">
                  <p className="font-semibold">
                    {successData.hasValidationErrors 
                      ? 'Extraction Complete with validation errors' 
                      : 'Record fully validated'
                    }
                  </p>
                  <p className="text-gray-400 mt-0.5">
                    {successData.validations.length} business rules violated. Manual review recommended.
                  </p>
                </div>
              </div>

              <button
                onClick={() => navigate(`/review/${successData.document._id}`)}
                className="w-full py-2.5 rounded-lg text-sm font-semibold text-darkBg btn-cyber flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4" />
                <span>REVIEW EXTRACTED RECORD</span>
              </button>
            </div>
          )}

          {/* Processing Error State */}
          {processState === 'error' && (
            <div className="mt-8 pt-6 border-t border-white/5 text-center">
              <p className="text-xs text-rose-400 font-mono mb-4">Pipeline crashed during execution.</p>
              <button
                onClick={() => setProcessState('idle')}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-semibold hover:bg-white/10 text-gray-300 transition-colors duration-200"
              >
                Reset upload parameters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadPage;
