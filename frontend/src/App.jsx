import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DocumentProvider } from './context/DocumentContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import UploadPage from './pages/Upload';
import ReviewPage from './pages/Review';
import HistoryPage from './pages/History';
import ExceptionsPage from './pages/Exceptions';

function App() {
  return (
    <Router>
      <AuthProvider>
        <DocumentProvider>
          <div className="min-h-screen bg-darkBg text-gray-100 flex flex-col">
            <Navbar />
            <main className="flex-1 pb-16">
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/upload" element={<ProtectedRoute><UploadPage /></ProtectedRoute>} />
                <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
                <Route path="/exceptions" element={<ProtectedRoute><ExceptionsPage /></ProtectedRoute>} />
                <Route path="/review/:id" element={<ProtectedRoute><ReviewPage /></ProtectedRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </DocumentProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
