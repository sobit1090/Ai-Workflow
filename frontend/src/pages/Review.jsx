import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDocuments } from '../context/DocumentContext';
import api from '../services/api';
import { 
  ArrowLeft, CheckCircle, AlertTriangle, AlertCircle, 
  Save, Eye, FileSpreadsheet, Cpu, Sparkles, RefreshCw, FileText
} from 'lucide-react';

const ReviewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { 
    currentDocument, 
    fetchDocumentById, 
    submitReview, 
    reopenDocument, 
    reExtractDocument,
    loading 
  } = useDocuments();

  // Local state
  const [records, setRecords] = useState([]);
  const [ocrText, setOcrText] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [aiExplanation, setAiExplanation] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [isEditingOcr, setIsEditingOcr] = useState(false);

  // Fetch document details on mount
  useEffect(() => {
    const getDocDetails = async () => {
      const result = await fetchDocumentById(id);
      if (result.success && result.data.document) {
        const doc = result.data.document;
        setRecords(doc.records || []);
        setOcrText(doc.ocrText || '');

        if (doc.hasValidationErrors) {
          fetchAIExplanation(id);
        }
      }
    };
    getDocDetails();
  }, [id, fetchDocumentById]);

  const fetchAIExplanation = async (docId) => {
    setAiLoading(true);
    try {
      const res = await api.get(`/documents/${docId}/ai-explanation`);
      if (res.data && res.data.success) {
        setAiExplanation(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching AI explanation:', err);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading && !currentDocument) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh]">
        <div className="relative w-16 h-16">
          <div className="absolute top-0 left-0 w-full h-full border-4 border-emerald-500/20 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-full border-4 border-t-emerald-500 rounded-full animate-spin"></div>
        </div>
        <p className="mt-4 text-gray-400 font-mono text-sm">Opening Review Workbench...</p>
      </div>
    );
  }

  if (!currentDocument) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-white">Document Record Not Found</h3>
        <p className="text-sm text-gray-400 mt-2">The requested operational log could not be located in the datastore.</p>
        <button onClick={() => navigate('/history')} className="mt-6 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-xs hover:bg-white/10 text-gray-300">
          Return to History
        </button>
      </div>
    );
  }

  const { document, validations, auditLogs } = currentDocument;

  // Check if a specific cell has validation warnings
  const getCellError = (rowIndex, field) => {
    const match = document.validationErrors?.find(v => v.rowNumber === rowIndex && v.field === field);
    return match ? match.error : null;
  };

  // Visually highlight uncertain fields: Green (>85%), Yellow (60%-85%), Red (<60% or error)
  const getFieldInputClass = (rowIndex, field, confidence) => {
    const errorMsg = getCellError(rowIndex, field);
    if (errorMsg) {
      return 'border-rose-500 bg-rose-950/15 focus:border-rose-500';
    }
    const score = Number(confidence || 0);
    if (score < 60) {
      return 'border-rose-500 bg-rose-950/10 focus:border-rose-500';
    } else if (score <= 85) {
      return 'border-amber-500/60 bg-amber-950/10 focus:border-amber-500';
    } else {
      return 'border-emerald-500/30 bg-black/40 focus:border-emerald-500';
    }
  };

  // Confidence text color helper
  const getConfidenceColorClass = (confidence) => {
    const score = Number(confidence || 0);
    if (score > 85) return 'text-emerald-400';
    if (score >= 60) return 'text-amber-400';
    return 'text-rose-400';
  };

  const handleInputChange = (rowIndex, field, value) => {
    setRecords(prev => {
      const copy = [...prev];
      copy[rowIndex] = {
        ...copy[rowIndex],
        [field]: {
          ...copy[rowIndex][field],
          value: value
        }
      };
      return copy;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setErrorMessage('');

    try {
      const result = await submitReview(document._id, { records });
      if (result.success) {
        setMessage('All records verified and updated successfully.');
        // Refresh details
        const refreshed = await fetchDocumentById(document._id);
        if (refreshed.success && refreshed.data.document?.hasValidationErrors) {
          fetchAIExplanation(document._id);
        } else {
          setAiExplanation('');
        }
      } else {
        setErrorMessage(result.error || 'Failed to submit review.');
      }
    } catch (err) {
      setErrorMessage('Network connection lost.');
    }
  };

  const handleReopen = async () => {
    setMessage('');
    setErrorMessage('');
    try {
      const result = await reopenDocument(document._id);
      if (result.success) {
        setMessage('Record status set back to pending review. Validations re-assessed.');
        if (result.data.document?.hasValidationErrors) {
          fetchAIExplanation(document._id);
        } else {
          setAiExplanation('');
        }
      } else {
        setErrorMessage(result.error || 'Failed to re-open document.');
      }
    } catch (err) {
      setErrorMessage('Network connection lost.');
    }
  };

  const handleOcrReExtract = async () => {
    setMessage('');
    setErrorMessage('');
    try {
      const result = await reExtractDocument(document._id, ocrText);
      if (result.success) {
        setMessage('OCR text corrected and AI extraction re-triggered.');
        setRecords(result.data.document.records || []);
        setIsEditingOcr(false);
      } else {
        setErrorMessage(result.error || 'Failed to re-extract.');
      }
    } catch (err) {
      setErrorMessage('Failed to connect to server.');
    }
  };

  const fileUrl = `/${document.path}`;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-6">
      
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <button
          onClick={() => navigate('/history')}
          className="flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-white transition-colors duration-200"
        >
          <ArrowLeft className="w-4 h-4" />
          BACK TO HISTORY
        </button>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-mono">PRIORITY:</span>
            {document.reviewPriority === 'high' ? (
              <span className="text-xs px-2.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold font-mono">HIGH PRIORITY</span>
            ) : document.reviewPriority === 'medium' ? (
              <span className="text-xs px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold font-mono">MEDIUM PRIORITY</span>
            ) : (
              <span className="text-xs px-2.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold font-mono">LOW PRIORITY</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-mono">STATUS:</span>
            {document.status === 'reviewed' ? (
              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold font-mono">
                  REVIEWED
                </span>
                <button
                  type="button"
                  onClick={handleReopen}
                  className="px-2 py-0.5 rounded border border-white/10 bg-white/5 text-[10px] font-mono text-gray-400 hover:bg-white/10 hover:text-white transition-all duration-200"
                >
                  RE-OPEN
                </button>
              </div>
            ) : (
              <span className="text-xs px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold font-mono">
                AWAITING REVIEW
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Document Preview & OCR Correction (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-panel rounded-2xl p-6 border border-white/5 flex flex-col min-h-[450px]">
            <h3 className="text-sm font-bold font-mono text-gray-400 tracking-wider mb-4 uppercase border-b border-white/5 pb-2">
              Document Preview
            </h3>
            
            <div className="flex-1 bg-black/40 rounded-xl border border-white/5 relative overflow-hidden flex items-center justify-center p-4">
              {document.mimeType.includes('pdf') ? (
                <div className="text-center space-y-4">
                  <FileSpreadsheet className="w-16 h-16 text-blue-400 mx-auto" />
                  <p className="text-sm text-gray-300 font-mono">PDF Document Record</p>
                  <a 
                    href={fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg text-xs font-mono hover:bg-blue-500/20 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    OPEN PDF IN NEW TAB
                  </a>
                </div>
              ) : (
                <img 
                  src={fileUrl} 
                  alt="Document Preview" 
                  className="max-h-[360px] object-contain rounded-lg shadow-xl"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentNode.innerHTML = '<div class="text-xs font-mono text-gray-500">Image file server path active</div>';
                  }}
                />
              )}
            </div>
          </div>

          {/* OCR Correction Area */}
          <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <h3 className="text-sm font-bold font-mono text-gray-400 tracking-wider uppercase flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                Raw OCR Text Editor
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingOcr(!isEditingOcr)}
                className="text-xs font-mono text-emerald-400 hover:underline"
              >
                {isEditingOcr ? 'Cancel' : 'Edit Raw OCR'}
              </button>
            </div>

            {isEditingOcr ? (
              <div className="space-y-3">
                <textarea
                  value={ocrText}
                  onChange={(e) => setOcrText(e.target.value)}
                  className="w-full h-48 bg-black/40 text-xs font-mono p-3 rounded-lg border border-emerald-500/30 text-gray-200 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleOcrReExtract}
                  className="w-full py-2 bg-emerald-500 text-darkBg text-xs font-bold font-mono rounded-lg hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  RE-RUN AI EXTRACTION
                </button>
              </div>
            ) : (
              <pre className="max-h-48 overflow-y-auto text-[10px] font-mono text-gray-400 bg-black/30 p-3 rounded-lg border border-white/5 whitespace-pre-wrap">
                {ocrText || '[No OCR text extracted]'}
              </pre>
            )}
          </div>

          {/* AI Diagnostics panel */}
          {aiExplanation && (
            <div className="glass-panel rounded-2xl p-6 border border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 to-transparent relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-emerald-500/5 blur-3xl"></div>
              <h4 className="text-xs font-bold font-mono text-emerald-400 tracking-wider mb-3 uppercase flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                Gemini AI Anomaly Diagnostician
              </h4>
              {aiLoading ? (
                <p className="text-xs text-gray-500 font-mono animate-pulse">Running semantic anomaly heuristics...</p>
              ) : (
                <p className="text-xs text-gray-200 leading-relaxed font-sans bg-black/30 p-3 rounded-lg border border-white/5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 inline mr-2 shrink-0" />
                  {aiExplanation}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Data Fields Workbench Table (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col justify-between glass-panel rounded-2xl p-6 border border-white/5">
          <form onSubmit={handleSubmit} className="space-y-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="border-b border-white/5 pb-3 flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold font-mono text-gray-400 tracking-wider uppercase">
                  Extraction Table Workbench
                </h3>
                <span className="text-[10px] text-gray-500 font-mono">
                  EDIT ROWS IN REAL TIME
                </span>
              </div>

              {/* Validation Banner Alert */}
              {document.validationErrors?.length > 0 && (
                <div className="bg-rose-500/10 border border-rose-500/25 p-4 rounded-xl space-y-2 text-xs text-rose-400 mb-6">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Validation Warnings ({document.validationErrors.length} Active Anomalies)</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 font-mono text-[11px] text-rose-300/90 max-h-32 overflow-y-auto">
                    {document.validationErrors.map((val, idx) => (
                      <li key={idx}>
                        <span className="font-bold uppercase text-[9px] mr-1">Row {val.rowNumber} - {val.field}:</span> {val.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Success / Error Messages */}
              {message && (
                <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg text-emerald-400 text-xs mb-4">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}
              
              {errorMessage && (
                <div className="flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 p-3 rounded-lg text-rose-400 text-xs mb-4">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Horizontal Scrollable Table of Editable Records */}
              <div className="overflow-x-auto border border-white/5 rounded-xl bg-black/20">
                <table className="w-full text-left border-collapse text-xs min-w-[1000px]">
                  <thead>
                    <tr className="border-b border-white/10 text-gray-400 font-mono uppercase text-[10px] bg-white/5">
                      <th className="p-3 w-16">S. No.</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Shift</th>
                      <th className="p-3">Employee Number</th>
                      <th className="p-3">Operation Code</th>
                      <th className="p-3">Machine Number</th>
                      <th className="p-3">Work Order Number</th>
                      <th className="p-3">Quantity Produced</th>
                      <th className="p-3">Time Taken (hrs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {records.map((rec, idx) => {
                      const rowNum = idx + 1;
                      return (
                        <tr key={idx} className="hover:bg-white/[0.01] transition-all">
                          {/* S. No. */}
                          <td className="p-2 w-16">
                            <input
                              type="text"
                              value={rec.serialNumber?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'serialNumber', e.target.value)}
                              className={`w-full px-2 py-1 text-xs text-center border rounded font-mono ${getFieldInputClass(rowNum, 'serialNumber', rec.serialNumber?.confidence)}`}
                            />
                            {getCellError(rowNum, 'serialNumber') && (
                              <p className="text-[8px] text-rose-400 font-mono mt-0.5 leading-none">{getCellError(rowNum, 'serialNumber')}</p>
                            )}
                          </td>

                          {/* Date */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={rec.date?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'date', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono ${getFieldInputClass(rowNum, 'date', rec.date?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.date?.confidence)}`}>
                                {rec.date?.confidence || 0}%
                              </span>
                              {rec.date?.lowConfidence && (
                                <span className="text-[8px] font-mono text-rose-400 font-bold">LOW</span>
                              )}
                            </div>
                          </td>

                          {/* Shift */}
                          <td className="p-2 w-20">
                            <input
                              type="text"
                              value={rec.shift?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'shift', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono text-center ${getFieldInputClass(rowNum, 'shift', rec.shift?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.shift?.confidence)}`}>
                                {rec.shift?.confidence || 0}%
                              </span>
                            </div>
                          </td>

                          {/* Employee Number */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={rec.employeeNumber?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'employeeNumber', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono ${getFieldInputClass(rowNum, 'employeeNumber', rec.employeeNumber?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.employeeNumber?.confidence)}`}>
                                {rec.employeeNumber?.confidence || 0}%
                              </span>
                            </div>
                          </td>

                          {/* Operation Code */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={rec.operationCode?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'operationCode', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono ${getFieldInputClass(rowNum, 'operationCode', rec.operationCode?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.operationCode?.confidence)}`}>
                                {rec.operationCode?.confidence || 0}%
                              </span>
                            </div>
                          </td>

                          {/* Machine Number */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={rec.machineNumber?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'machineNumber', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono ${getFieldInputClass(rowNum, 'machineNumber', rec.machineNumber?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.machineNumber?.confidence)}`}>
                                {rec.machineNumber?.confidence || 0}%
                              </span>
                            </div>
                          </td>

                          {/* Work Order Number */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={rec.workOrderNumber?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'workOrderNumber', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono ${getFieldInputClass(rowNum, 'workOrderNumber', rec.workOrderNumber?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.workOrderNumber?.confidence)}`}>
                                {rec.workOrderNumber?.confidence || 0}%
                              </span>
                            </div>
                          </td>

                          {/* Quantity Produced */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={rec.quantityProduced?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'quantityProduced', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono text-right ${getFieldInputClass(rowNum, 'quantityProduced', rec.quantityProduced?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.quantityProduced?.confidence)}`}>
                                {rec.quantityProduced?.confidence || 0}%
                              </span>
                            </div>
                          </td>

                          {/* Time Taken Hours */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={rec.timeTakenHours?.value || ''}
                              onChange={(e) => handleInputChange(idx, 'timeTakenHours', e.target.value)}
                              className={`w-full px-2 py-1 text-xs border rounded font-mono text-right ${getFieldInputClass(rowNum, 'timeTakenHours', rec.timeTakenHours?.confidence)}`}
                            />
                            <div className="flex justify-between items-center mt-0.5 px-0.5">
                              <span className={`text-[9px] font-mono ${getConfidenceColorClass(rec.timeTakenHours?.confidence)}`}>
                                {rec.timeTakenHours?.confidence || 0}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-darkBg btn-cyber flex items-center justify-center gap-2 mt-6"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'LOCKING RECORDS...' : 'SAVE ALL & VERIFY LOGS'}</span>
            </button>
          </form>
        </div>

      </div>

      {/* Audit Trail Section below */}
      <div className="glass-panel rounded-2xl p-6 border border-white/5">
        <h3 className="text-sm font-bold font-mono text-gray-400 tracking-wider mb-4 uppercase border-b border-white/5 pb-2">
          Audit Trail Log History
        </h3>

        <div className="overflow-x-auto">
          {auditLogs && auditLogs.length === 0 ? (
            <div className="text-center py-6 text-xs text-gray-500 font-mono">
              No manual edits logged. Extraction matches raw AI findings.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-white/5 text-gray-400">
                  <th className="py-2.5">Field / Row Edited</th>
                  <th className="py-2.5">Original Extracted</th>
                  <th className="py-2.5">Corrected Value</th>
                  <th className="py-2.5">Modified By</th>
                  <th className="py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {auditLogs.map((log) => (
                  <tr key={log._id} className="text-gray-300 hover:bg-white/[0.01]">
                    <td className="py-2.5 font-bold text-gray-200 capitalize">{log.field.replace(/([A-Z])/g, ' $1')}</td>
                    <td className="py-2.5 text-rose-400/90">{log.originalValue || <span className="italic text-gray-600">[Blank]</span>}</td>
                    <td className="py-2.5 text-emerald-400 font-semibold">{log.newValue}</td>
                    <td className="py-2.5 text-gray-400">{log.editedBy?.username || 'operator'}</td>
                    <td className="py-2.5 text-gray-500">{new Date(log.editedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      
    </div>
  );
};

export default ReviewPage;
