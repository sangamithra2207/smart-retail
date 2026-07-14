import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import { 
  LayoutDashboard, Store, Users, Brain, FileText, ShoppingCart, Award, Gift, LogOut, Search, Plus, Check, RefreshCw, AlertTriangle, ArrowRightLeft, User, Printer, Trash2, Key, Calendar, Clock, Sparkles, Camera, MessageSquare, Mic, Moon, Sun, Send, MessageCircle, Bell, X, XCircle, Minimize2,
  Activity, ShieldAlert, TrendingUp, ArrowRight, Package, Truck, ScanLine, ListChecks, PackagePlus, Download
} from 'lucide-react';
import { useToast } from '../../App';
import { useTheme } from '../../contexts/ThemeContext';
import DateTimeWidget from './DateTimeWidget';

import AIChatAssistant from './AIChatAssistant';
import NotificationsBell from './NotificationsBell';

const API_BASE = '/api';

function Layout({ role, name, children }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col transition-colors duration-200">
      {/* Top Header Navigation */}
      <header className="bg-white dark:bg-slate-900 border-b border-pastel-slate-DEFAULT dark:border-slate-800 py-3 px-6 sticky top-0 z-40 shadow-sm flex items-center justify-between transition-colors duration-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-pastel-blue rounded-xl">
            <Store className="h-5 w-5 text-pastel-blue-dark" />
          </div>
          <div>
            <h1 className="text-md font-bold text-slate-800 dark:text-slate-100">Smart Retail Console</h1>
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400">{role} PORTAL</span>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <button 
            onClick={toggleTheme}
            className="p-2 text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-all"
            title="Toggle Theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          
          <DateTimeWidget />
          
          <div className="flex items-center gap-3 border-l border-slate-200 dark:border-slate-800 pl-6">
            <div className="flex flex-col items-end">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{name}</span>
              <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full mt-0.5">{role}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-500 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-xl transition-all"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
      
      <main className="flex-1 p-6">
        {children}
      </main>
      <AIChatAssistant role={role} />\n    </div>
  );
}

export default Layout;
