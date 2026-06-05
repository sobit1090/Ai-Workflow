import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocuments } from '../context/DocumentContext';
import api from '../services/api';
import { 
  AlertOctagon, CheckSquare, Square, Trash, Eye, 
  CheckCircle, AlertTriangle, AlertCircle, RefreshCw 
} from 'lucide-react';

const ExceptionsPage = () => {
  const navigate = useNavigate();
  const { documents, fetchDocuments, loading } = useDocuments();
  
  const [selectedIds, setSelectedIds] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [errorFilter, setErrorFilter] = useState('all');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  // Fetch documents on mount
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Filter documents that are exceptions: pending_review OR have validation errors
  const exceptions = documents.filter(doc => {
    const isException = doc.status === 'pending_review' || doc.hasValidationErrors;
    if (!isException) return false;
    
    // Priority filter check
    if (priorityFilter !== 'all' && doc.reviewPriority !== priorityFilter) {
      return false;
    }
    
    return true;
  });

  const handleSelectAll = () => {
    if (selectedIds.length === exceptions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(exceptions.map(doc => doc._id));
    }
  };

  const handleSelectRow = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(rowId => rowId !== id));
    } else {
      setSelectedIds(prev => [...prev, id]);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    
    setBulkLoading(true);
    setActionMessage('');
    try {
      const response = await api.put('/documents/bulk-review', { ids: selectedIds });
      if (response.data.success) {
        setActionMessage(`Successfully verified ${selectedIds.length} operational records.`);
        setSelectedIds([]);
        // Reload list
        fetchDocuments();
      }
    } catch (error) {
      console.error('Bulk review failed:', error);
    } finally {
      setBulkLoading(false);
    }
  };

  // Helper to color priorities
  const getPriorityTag = (prio) => {
    switch (prio) {
      case 'high':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">HIGH</span>;
      case 'medium':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">MEDIUM</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">LOW</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <AlertOctagon className="w-6 h-6 text-rose-400" />
            Exceptions Queue
          </h2>
          <p className="text-sm text-gray-400">Review and resolve logs flagged with validation errors, anomalies, or low AI extraction confidence.</p>
        </div>
        
        {/* Bulk Action Trigger */}
        {selectedIds.length > 0 && (
          <button
            onClick={handleBulkApprove}
            disabled={bulkLoading}
            className="w-full sm:w-auto px-4 py-2 bg-gradient-to-tr from-emerald-500 to-teal-400 text-darkBg font-bold text-xs rounded-lg shadow-md hover:scale-[1.01] transition-all duration-200 flex items-center justify-center gap-2"
          >
            {bulkLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle className="w-3.5 h-3.5" />
            )}
            <span>BULK VERIFY SELECTED ({selectedIds.length})</span>
          </button>
        )}
      </div>

      {/* Action Alerts */}
      {actionMessage && (
        <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-emerald-400 text-xs">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="glass-panel rounded-xl p-4 border border-white/5 flex flex-wrap gap-4 items-center justify-between">
        
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2 text-xs font-mono text-gray-400">
            <span>PRIORITY:</span>
            <div className="flex gap-1">
              {['all', 'high', 'medium', 'low'].map(prio => (
                <button
                  key={prio}
                  onClick={() => setPriorityFilter(prio)}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                    priorityFilter === prio
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-transparent text-gray-500 hover:text-gray-300 border border-transparent'
                  }`}
                >
                  {prio}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => fetchDocuments()}
          className="p-1.5 rounded border border-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-colors"
          title="Reload Queue"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>

      </div>

      {/* Queue Table */}
      <div className="glass-panel rounded-xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          {loading && exceptions.length === 0 ? (
            <div className="text-center py-20 font-mono text-xs text-gray-500 flex flex-col items-center justify-center">
              <RefreshCw className="w-6 h-6 animate-spin text-emerald-500 mb-3" />
              Scanning exceptions queue...
            </div>
          ) : exceptions.length === 0 ? (
            <div className="text-center py-20 font-mono text-xs text-gray-500 flex flex-col items-center justify-center">
              <CheckCircle className="w-10 h-10 text-emerald-500 mb-3" />
              All exceptions resolved! The operational queue is clean.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01] text-gray-400 font-mono">
                  <th className="py-3.5 px-6 w-12 text-center">
                    <button onClick={handleSelectAll} className="text-gray-400 hover:text-white transition-colors">
                      {selectedIds.length === exceptions.length ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Original File</th>
                  <th className="py-3.5 px-4 text-center">Priority</th>
                  <th className="py-3.5 px-4">Log Date</th>
                  <th className="py-3.5 px-4 text-center">Shift</th>
                  <th className="py-3.5 px-4">Work Order</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center">Validation Warnings</th>
                  <th className="py-3.5 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {exceptions.map((doc) => {
                  const isChecked = selectedIds.includes(doc._id);
                  const hasErr = doc.hasValidationErrors || doc.validationErrorCount > 0;
                  const errorCount = doc.validationErrorCount !== undefined ? doc.validationErrorCount : (hasErr ? 1 : 0);
                  
                  // Calculate summary across records
                  const recordsList = doc.records || [];
                  const dates = [...new Set(recordsList.map(r => r.date?.value).filter(Boolean))];
                  const shifts = [...new Set(recordsList.map(r => r.shift?.value).filter(Boolean))];
                  const wos = [...new Set(recordsList.map(r => r.workOrderNumber?.value).filter(Boolean))];
                  
                  const summaryDate = dates.length > 1 ? `${dates[0]} (+${dates.length - 1})` : (dates[0] || 'N/A');
                  const summaryShift = shifts.join(', ') || 'N/A';
                  const summaryWorkOrder = wos.length > 1 ? `${wos[0]} (+${wos.length - 1})` : (wos[0] || 'N/A');

                  return (
                    <tr 
                      key={doc._id} 
                      className={`text-gray-300 hover:bg-white/[0.01] transition-colors duration-150 ${
                        isChecked ? 'bg-emerald-500/[0.02]' : ''
                      }`}
                    >
                      <td className="py-3.5 px-6 text-center">
                        <button onClick={() => handleSelectRow(doc._id)} className="text-gray-400 hover:text-white transition-colors">
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-white max-w-[180px] truncate" title={doc.originalName}>
                        {doc.originalName}
                        <span className="block text-[10px] text-gray-500 font-mono">
                          {recordsList.length} row{recordsList.length !== 1 ? 's' : ''} extracted
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {getPriorityTag(doc.reviewPriority)}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-gray-400">
                        {summaryDate}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-center text-gray-200">
                        {summaryShift}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-gray-300">
                        {summaryWorkOrder}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 rounded font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                          PENDING
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {hasErr ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px]">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            {errorCount} Error{errorCount > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            Awaiting Review
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-center">
                        <button
                          onClick={() => navigate(`/review/${doc._id}`)}
                          className="px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white rounded text-[11px] font-mono text-gray-400 transition-all duration-200 flex items-center justify-center gap-1.5 mx-auto"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>RESOLVE</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
};

export default ExceptionsPage;
