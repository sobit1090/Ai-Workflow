import React, { createContext, useState, useContext, useCallback } from 'react';
import api from '../services/api';

const DocumentContext = createContext();

export const useDocuments = () => useContext(DocumentContext);

export const DocumentProvider = ({ children }) => {
  const [documents, setDocuments] = useState([]);
  const [currentDocument, setCurrentDocument] = useState(null);
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState('');
  const [loading, setLoading] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);

  // Fetch all documents with filters
  const fetchDocuments = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const response = await api.get('/documents', { params: filters });
      if (response.data.success) {
        setDocuments(response.data.data);
      }
      return { success: true };
    } catch (error) {
      console.error('Fetch documents error:', error);
      const message = error.response?.data?.message || 'Failed to fetch document history.';
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch single document details
  const fetchDocumentById = useCallback(async (id) => {
    setLoading(true);
    try {
      const response = await api.get(`/documents/${id}`);
      if (response.data.success) {
        setCurrentDocument(response.data.data);
        return { success: true, data: response.data.data };
      }
      return { success: false, error: 'Document not found' };
    } catch (error) {
      console.error('Fetch document by ID error:', error);
      const message = error.response?.data?.message || 'Failed to retrieve document details.';
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Upload file (Image/PDF)
  const uploadDocument = async (file) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await api.post('/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        const newDoc = response.data.data.document;
        setDocuments(prev => [newDoc, ...prev]);
        return { success: true, data: response.data.data };
      }
      return { success: false, error: 'Upload failed' };
    } catch (error) {
      console.error('Upload document error:', error);
      const message = error.response?.data?.message || 'Failed to process and upload document.';
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  // Submit manual review
  const submitReview = async (id, updatedFields) => {
    setLoading(true);
    try {
      const response = await api.put(`/documents/${id}/review`, updatedFields);
      if (response.data.success) {
        // Update current doc
        setCurrentDocument(response.data.data);
        
        // Update in history list
        setDocuments(prev => prev.map(doc => 
          doc._id === id ? { ...doc, ...response.data.data.document } : doc
        ));
        
        return { success: true, data: response.data.data };
      }
      return { success: false, error: 'Review submission failed.' };
    } catch (error) {
      console.error('Review document error:', error);
      const message = error.response?.data?.message || 'Failed to save reviewed record.';
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  // Re-open reviewed document
  const reopenDocument = async (id) => {
    setLoading(true);
    try {
      const response = await api.put(`/documents/${id}/reopen`);
      if (response.data.success) {
        // Update current doc
        setCurrentDocument(response.data.data);
        
        // Update in history list
        setDocuments(prev => prev.map(doc => 
          doc._id === id ? { ...doc, ...response.data.data.document } : doc
        ));
        
        return { success: true, data: response.data.data };
      }
      return { success: false, error: 'Re-open request failed.' };
    } catch (error) {
      console.error('Re-open document error:', error);
      const message = error.response?.data?.message || 'Failed to re-open record.';
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  // Fetch Dashboard aggregate stats
  const fetchDashboardStats = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/dashboard/stats');
      if (response.data.success) {
        setStats(response.data.data);
      }
      return { success: true };
    } catch (error) {
      console.error('Fetch dashboard stats error:', error);
      return { success: false };
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch AI summary insights
  const fetchOperationalInsights = useCallback(async () => {
    setInsightsLoading(true);
    try {
      const response = await api.get('/dashboard/insights');
      if (response.data.success) {
        setInsights(response.data.data);
      }
      return { success: true };
    } catch (error) {
      console.error('Fetch insights error:', error);
      return { success: false };
    } finally {
      setInsightsLoading(false);
    }
  }, []);

  // Re-run AI extraction with corrected OCR
  const reExtractDocument = async (id, ocrText) => {
    setLoading(true);
    try {
      const response = await api.post(`/documents/${id}/re-extract`, { ocrText });
      if (response.data.success) {
        // Update current doc
        setCurrentDocument(response.data.data);
        
        // Update in history list
        setDocuments(prev => prev.map(doc => 
          doc._id === id ? { ...doc, ...response.data.data.document } : doc
        ));
        
        return { success: true, data: response.data.data };
      }
      return { success: false, error: 'Re-extract failed' };
    } catch (error) {
      console.error('Re-extract document error:', error);
      const message = error.response?.data?.message || 'Failed to re-extract document records.';
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const value = {
    documents,
    currentDocument,
    stats,
    insights,
    loading,
    insightsLoading,
    fetchDocuments,
    fetchDocumentById,
    uploadDocument,
    submitReview,
    reopenDocument,
    reExtractDocument,
    fetchDashboardStats,
    fetchOperationalInsights,
    setCurrentDocument
  };

  return <DocumentContext.Provider value={value}>{children}</DocumentContext.Provider>;
};
