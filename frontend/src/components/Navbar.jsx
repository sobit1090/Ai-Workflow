import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, FileUp, History, LogOut, Cpu, AlertOctagon } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const isActive = (path) => location.pathname === path;

  const navLinks = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/upload', label: 'Digitize', icon: FileUp },
    { path: '/exceptions', label: 'Exceptions', icon: AlertOctagon },
    { path: '/history', label: 'History', icon: History },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full bg-darkBg/60 backdrop-blur-md border-b border-white/5 py-4 px-6 md:px-12 flex justify-between items-center">
      {/* Brand Title */}
      <Link to="/" className="flex items-center gap-3 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/25 group-hover:scale-105 transition-transform duration-300">
          <Cpu className="w-5 h-5 text-darkBg" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-wide bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            AETHERFLOW
          </h1>
          <p className="text-[10px] text-emerald-400/80 uppercase font-mono tracking-wider">
            AI Operations Portal
          </p>
        </div>
      </Link>

      {/* Nav Actions */}
      <div className="flex items-center gap-2 md:gap-4">
        {navLinks.map(({ path, label, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive(path)
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        ))}

        {/* Vertical divider */}
        <div className="w-[1px] h-6 bg-white/10 hidden sm:block"></div>

        {/* User Info & Logout */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-semibold text-gray-200 capitalize">{user.username}</span>
            <span className="text-[10px] text-gray-500 font-mono capitalize">{user.role}</span>
          </div>
          
          <button
            onClick={logout}
            title="Log Out"
            className="p-2 rounded-lg border border-white/5 text-gray-400 hover:text-rose-400 hover:bg-rose-500/5 transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
