import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocuments } from '../context/DocumentContext';
import { Search, Eye, FilterX, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';

const HistoryPage = () => {
  const navigate = useNavigate();
  const { documents, fetchDocuments, loading } = useDocuments();

  // Search parameters
  const [filters, setFilters] = useState({
    employeeNumber: '',
    workOrderNumber: '',
    machineNumber: '',
    date: '',
    status: ''
  });

  // Fetch initial document log history
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleInputChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDocuments(filters);
  };

  const handleClearFilters = () => {
    const cleared = {
      employeeNumber: '',
      workOrderNumber: '',
      machineNumber: '',
      date: '',
      status: ''
    };
    setFilters(cleared);
    fetchDocuments(cleared);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Document History Database</h2>
          <p className="text-sm text-gray-400">Search and browse digitized records, view validation audits, and run corrections.</p>
        </div>
        <button
          onClick={() => fetchDocuments(filters)}
          disabled={loading}
          className="p-2 rounded-lg border border-white/5 bg-white/5 hover:bg-white/10 text-gray-300 transition-colors duration-200"
          title="Refresh table"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filter panel */}
      <div className="glass-panel rounded-2xl p-5 border border-white/5">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-end">
          
          <div className="space-y-1">
            <label className="text-[10px] font-bold font-mono text-gray-400 tracking-wider">EMPLOYEE NUMBER</label>
            <input
              type="text"
              placeholder="e.g. EMP-101"
              value={filters.employeeNumber}
              onChange={(e) => handleInputChange('employeeNumber', e.target.value)}
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-gray-200 focus:outline-none focus:border-emerald-500 transition-all duration-200"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold font-mono text-gray-400 tracking-wider">WORK ORDER</label>
            <input
              type="text"
              placeholder="e.g. WO-10001"
              value={filters.workOrderNumber}
              onChange={(e) => handleInputChange('workOrderNumber', e.target.value)}
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-gray-200 focus:outline-none focus:border-emerald-500 transition-all duration-200"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold font-mono text-gray-400 tracking-wider">MACHINE NUMBER</label>
            <input
              type="text"
              placeholder="e.g. MC-001"
              value={filters.machineNumber}
              onChange={(e) => handleInputChange('machineNumber', e.target.value)}
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-gray-200 focus:outline-none focus:border-emerald-500 transition-all duration-200"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold font-mono text-gray-400 tracking-wider">LOG DATE</label>
            <input
              type="text"
              placeholder="e.g. 2026-06-01"
              value={filters.date}
              onChange={(e) => handleInputChange('date', e.target.value)}
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-gray-200 focus:outline-none focus:border-emerald-500 transition-all duration-200"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold font-mono text-gray-400 tracking-wider">REVIEW STATUS</label>
            <select
              value={filters.status}
              onChange={(e) => handleInputChange('status', e.target.value)}
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-gray-200 focus:outline-none focus:border-emerald-500 transition-all duration-200"
            >
              <option value="" className="bg-slate-900">All Statuses</option>
              <option value="pending_review" className="bg-slate-900">Pending Review</option>
              <option value="reviewed" className="bg-slate-900">Reviewed</option>
            </select>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 bg-gradient-to-tr from-emerald-500 to-teal-400 text-darkBg font-semibold text-xs rounded-lg shadow-md hover:shadow-emerald-500/25 hover:scale-[1.01] transition-all duration-200 flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>SEARCH</span>
            </button>
            
            <button
              type="button"
              onClick={handleClearFilters}
              className="p-2 bg-white/5 border border-white/10 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors duration-200"
              title="Clear Filter"
            >
              <FilterX className="w-4 h-4" />
            </button>
          </div>

        </form>
      </div>

      {/* History Table */}
      <div className="glass-panel rounded-2xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-20 font-mono text-xs text-gray-500 flex flex-col items-center justify-center">
              <RefreshCw className="w-6 h-6 animate-spin text-emerald-500 mb-3" />
              Loading database records...
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-20 font-mono text-xs text-gray-500">
              No matching records cataloged in the database.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01] text-gray-400 font-mono">
                  <th className="py-3.5 px-6">Original File</th>
                  <th className="py-3.5 px-4">Log Date</th>
                  <th className="py-3.5 px-4 text-center">Shift</th>
                  <th className="py-3.5 px-4">Machine</th>
                  <th className="py-3.5 px-4">Work Order</th>
                  <th className="py-3.5 px-4">Operator</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center">Validation Errors</th>
                  <th className="py-3.5 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {documents.map((doc) => {
                  const hasErr = doc.hasValidationErrors || doc.validationErrorCount > 0;
                  const errorCount = doc.validationErrorCount !== undefined ? doc.validationErrorCount : (hasErr ? 1 : 0);
                  
                  // Calculate summary across records
                  const recordsList = doc.records || [];
                  const dates = [...new Set(recordsList.map(r => r.date?.value).filter(Boolean))];
                  const shifts = [...new Set(recordsList.map(r => r.shift?.value).filter(Boolean))];
                  const machines = [...new Set(recordsList.map(r => r.machineNumber?.value).filter(Boolean))];
                  const wos = [...new Set(recordsList.map(r => r.workOrderNumber?.value).filter(Boolean))];
                  
                  const summaryDate = dates.length > 1 ? `${dates[0]} (+${dates.length - 1})` : (dates[0] || 'N/A');
                  const summaryShift = shifts.join(', ') || 'N/A';
                  const summaryMachine = machines.length > 1 ? `${machines[0]} (+${machines.length - 1})` : (machines[0] || 'N/A');
                  const summaryWorkOrder = wos.length > 1 ? `${wos[0]} (+${wos.length - 1})` : (wos[0] || 'N/A');
                  
                  return (
                    <tr key={doc._id} className="text-gray-300 hover:bg-white/[0.01] transition-colors duration-150">
                      
                      <td className="py-3.5 px-6 font-medium text-white max-w-[180px] truncate" title={doc.originalName}>
                        {doc.originalName}
                        <span className="block text-[10px] text-gray-500 font-mono">
                          {recordsList.length} row{recordsList.length !== 1 ? 's' : ''} extracted
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-gray-400">
                        {summaryDate}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-center text-gray-200">
                        {summaryShift}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-gray-300">
                        {summaryMachine}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-gray-300">
                        {summaryWorkOrder}
                      </td>

                      <td className="py-3.5 px-4 text-gray-400 capitalize">
                        {doc.uploadedBy?.username || 'operator'}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {doc.status === 'reviewed' ? (
                          <span className="inline-block px-2 py-0.5 rounded font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                            REVIEWED
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                            PENDING
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {hasErr ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px]">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            {errorCount} Error{errorCount > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                            <CheckCircle className="w-3 h-3 shrink-0" />
                            Clean
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-center">
                        <button
                          onClick={() => navigate(`/review/${doc._id}`)}
                          className="px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white rounded text-[11px] font-mono text-gray-400 transition-all duration-200 flex items-center justify-center gap-1.5 mx-auto"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>OPEN</span>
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

export default HistoryPage;
