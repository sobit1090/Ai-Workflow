import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, User, Cpu, AlertTriangle, ArrowRight } from 'lucide-react';

const Login = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleAutofill = (user, pass) => {
    setIsRegister(false);
    setUsername(user);
    setPassword(pass);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!username.trim() || !password.trim()) {
      setError('Please fill out all fields.');
      return;
    }
    setLoading(true);
    let result;
    
    if (isRegister) {
      result = await register(username, password);
    } else {
      result = await login(username, password);
    }

    setLoading(false);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-emerald-500/10 blur-[120px] animate-pulse-glow"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-teal-500/10 blur-[120px] animate-pulse-glow" style={{ animationDelay: '2s' }}></div>

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
        
        {/* Left Side: Login Form Card */}
        <div className="glass-panel rounded-2xl p-8 border border-white/10 shadow-2xl">
          
          {/* Logo Header */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 mb-4">
              <Cpu className="w-7 h-7 text-darkBg" />
            </div>
            <h2 className="text-2xl font-bold tracking-wide bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              {isRegister ? 'Create Operator Account' : 'AI Operations Portal'}
            </h2>
            <p className="text-xs text-gray-400 mt-2 text-center">
              Digitize handwritten operational records using Tesseract OCR & Gemini AI.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 p-3 rounded-lg text-rose-400 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-300 font-mono">USERNAME</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="e.g. operator1"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all duration-200"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-300 font-mono">PASSWORD</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all duration-200"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg font-semibold text-sm text-darkBg btn-cyber flex items-center justify-center gap-2 mt-4"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-darkBg border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{isRegister ? 'REGISTER & SIGN IN' : 'CONNECT TO GATEWAY'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Toggle */}
          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
                setUsername('');
                setPassword('');
              }}
              className="text-xs text-gray-400 hover:text-emerald-400 transition-colors duration-200"
            >
              {isRegister 
                ? 'Already registered? Authenticate here' 
                : "Don't have an operator credentials? Register now"
              }
            </button>
          </div>
        </div>

        {/* Right Side: Demo Credentials Helper Panel */}
        <div className="glass-panel rounded-2xl p-8 border border-white/10 shadow-2xl bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex flex-col justify-center space-y-6">
          <div className="border-b border-white/10 pb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 animate-pulse">🔑</span>
              Seeded Test Credentials
            </h3>
            <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
              Use these pre-configured database accounts to test different roles and workflow permissions. Click any box to autofill.
            </p>
          </div>

          <div className="space-y-4">
            {/* Admin Box */}
            <div 
              onClick={() => handleAutofill('admin', 'admin123')}
              className="p-4 bg-black/40 rounded-xl border border-white/5 hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:shadow-[0_0_15px_rgba(16,185,129,0.1)] transition-all duration-300 cursor-pointer group space-y-2"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-all duration-300">
                  ADMINISTRATOR
                </span>
                <span className="text-[10px] text-gray-500 font-mono group-hover:text-emerald-400 transition-colors duration-300">
                  Click to Autofill ⚡
                </span>
              </div>
              <div className="text-xs font-mono space-y-1 pt-1">
                <div className="flex justify-between">
                  <span className="text-gray-500 group-hover:text-gray-400 transition-colors duration-300">Username:</span>
                  <span className="text-gray-200 font-bold group-hover:text-white transition-colors duration-300">admin</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 group-hover:text-gray-400 transition-colors duration-300">Password:</span>
                  <span className="text-gray-200 font-bold group-hover:text-white transition-colors duration-300">admin123</span>
                </div>
              </div>
            </div>

            {/* Operator Box */}
            <div 
              onClick={() => handleAutofill('operator', 'operator123')}
              className="p-4 bg-black/40 rounded-xl border border-white/5 hover:border-teal-500/40 hover:bg-teal-500/5 hover:shadow-[0_0_15px_rgba(20,184,166,0.1)] transition-all duration-300 cursor-pointer group space-y-2"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono font-bold text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20 group-hover:bg-teal-500/20 transition-all duration-300">
                  OPERATOR
                </span>
                <span className="text-[10px] text-gray-500 font-mono group-hover:text-teal-400 transition-colors duration-300">
                  Click to Autofill ⚡
                </span>
              </div>
              <div className="text-xs font-mono space-y-1 pt-1">
                <div className="flex justify-between">
                  <span className="text-gray-500 group-hover:text-gray-400 transition-colors duration-300">Username:</span>
                  <span className="text-gray-200 font-bold group-hover:text-white transition-colors duration-300">operator</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 group-hover:text-gray-400 transition-colors duration-300">Password:</span>
                  <span className="text-gray-200 font-bold group-hover:text-white transition-colors duration-300">operator123</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-[10px] text-gray-500 font-mono leading-normal pt-2">
            * Admin users can re-open reviewed logs and perform bulk reviews in the Exceptions Queue. Operators focus on document uploads, raw OCR edits, and cell corrections.
          </div>
        </div>
      </div>
      
      {/* Portal Footer */}
      <div className="mt-8 text-center text-[10px] text-gray-600 font-mono absolute bottom-4">
        SECURE PROTOCOL SHA-256 // JWT VALIDATED // GEOMODE AT-1
      </div>
    </div>
  );
};

export default Login;
