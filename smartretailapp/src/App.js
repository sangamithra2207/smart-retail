import React, { useState, useEffect, useRef, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { 
  LayoutDashboard, Store, Users, Brain, FileText, ShoppingCart, Award, Gift, LogOut, Search, Plus, Check, RefreshCw, AlertTriangle, ArrowRightLeft, User, Printer, Trash2, Key, Calendar, Clock, Sparkles, Camera, MessageSquare, Mic
} from 'lucide-react';

import DateTimeWidget from './components/Shared/DateTimeWidget';
import ProtectedRoute from './components/Shared/ProtectedRoute';
import { ThemeProvider } from './contexts/ThemeContext';
import Login from './components/Shared/Login';
import Layout from './components/Shared/Layout';
import CashierPOS from './components/Dashboards/CashierPOS';
import OwnerDashboard from './components/Dashboards/OwnerDashboard';
import ManagerDashboard from './components/Dashboards/ManagerDashboard';
import CustomerPortal from './components/Dashboards/CustomerPortal';
import SupplierPortal from './components/Dashboards/SupplierPortal';


const API_BASE = "http://localhost:8080/api";
const AppContext = createContext();

// ==========================================
// TOAST NOTIFICATIONS MANAGER
// ==========================================
const ToastContext = React.createContext();

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  
  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };
  
  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map(t => (
          <div 
            key={t.id} 
            className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium fade-in ${
              t.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
              t.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' :
              t.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
              'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            {t.type === 'warning' && <AlertTriangle className="h-4 w-4 text-amber-600" />}
            {t.type === 'error' && <AlertTriangle className="h-4 w-4 text-rose-600" />}
            {t.type === 'success' && <Check className="h-4 w-4 text-emerald-600" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return React.useContext(ToastContext);
}

// ==========================================
// REAL-TIME CLOCK WIDGET
// ==========================================

// ==========================================
// MOCK AUTH & APP WRAPPER
export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/pos" element={<ProtectedRoute allowedRoles={['CASHIER']}><CashierPOS /></ProtectedRoute>} />
            <Route path="/owner/*" element={<ProtectedRoute allowedRoles={['OWNER']}><OwnerDashboard /></ProtectedRoute>} />
            <Route path="/manager/*" element={<ProtectedRoute allowedRoles={['MANAGER']}><ManagerDashboard /></ProtectedRoute>} />
            <Route path="/customer/*" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerPortal /></ProtectedRoute>} />
            <Route path="/supplier/*" element={<ProtectedRoute allowedRoles={['SUPPLIER']}><SupplierPortal /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}


// ==========================================
// 1. LOGIN SCREEN
// ==========================================

// ==========================================
// SHARED NAVIGATION LAYOUT
// ==========================================

// ==========================================
// 2. CASHIER POS SCREEN
// ==========================================

// ==========================================
// 3. OWNER / SUPER ADMIN DASHBOARD
// ==========================================
// ==========================================
// 3. OWNER / SUPER ADMIN DASHBOARD
// ==========================================

// ==========================================
// 4. BRANCH MANAGER DASHBOARD
// ==========================================

// ==========================================
// 5. CUSTOMER PORTAL
// ==========================================

// ==========================================
// 6. SUPPLIER / VENDOR PORTAL
// ==========================================
