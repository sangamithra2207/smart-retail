import { useToast } from '../../App';
import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import { 
  LayoutDashboard, Store, Users, Brain, FileText, ShoppingCart, Award, Gift, LogOut, Search, Plus, Check, RefreshCw, AlertTriangle, ArrowRightLeft, User, Printer, Trash2, Key, Calendar, Clock, Sparkles, Camera, MessageSquare, Mic, Moon, Sun, Send, MessageCircle, Bell, X, XCircle, Minimize2,
  Activity, ShieldAlert, TrendingUp, ArrowRight, Package, Truck, ScanLine, ListChecks, PackagePlus, Download
} from 'lucide-react';

export default function NotificationsBell({ branchId }) {
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!branchId) return;
    
    // Connect to FastAPI WebSocket for Redis pub/sub streams
    const ws = new WebSocket(`ws://localhost:8000/ws/notifications/${branchId}`);
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'ANOMALY') {
          showToast(`Critical: ${data.anomaly_type} detected!`, 'error');
          setNotifications(prev => [{
            id: Date.now(),
            title: 'Anomaly Detected',
            message: data.message,
            time: 'Just now',
            type: 'error'
          }, ...prev].slice(0, 5));
        } else if (data.message && data.message !== 'Redis offline. Notifications disabled.') {
           setNotifications(prev => [{
            id: Date.now(),
            title: 'Update',
            message: data.message,
            time: 'Just now',
            type: 'info'
          }, ...prev].slice(0, 5));
        }
      } catch(e) {
        console.error("WS error:", e);
      }
    };
    
    return () => ws.close();
  }, [branchId, showToast]);

  const unreadCount = notifications.length;

  return (
    <div className="relative">
      <button 
        onClick={() => setShowDropdown(!showDropdown)}
        className="p-2 text-slate-400 hover:text-pastel-blue-dark dark:hover:text-pastel-blue bg-slate-50 dark:bg-slate-800 rounded-xl transition-all relative"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
        )}
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 transition-colors duration-200 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="p-3 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">Notifications</h3>
            {unreadCount > 0 && (
              <span className="text-xs bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full font-bold">{unreadCount} New</span>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-slate-400 text-sm">No new notifications</div>
            ) : (
              notifications.map(n => (
                <div key={n.id} className="p-3 mb-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors border-l-4 border-rose-400 cursor-pointer">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-xs text-slate-700 dark:text-slate-200">{n.title}</span>
                    <span className="text-[10px] text-slate-400">{n.time}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">{n.message}</p>
                </div>
              ))
            )}
          </div>
          {notifications.length > 0 && (
            <div 
              className="p-2 border-t border-slate-100 dark:border-slate-700 text-center text-xs font-bold text-pastel-blue hover:text-pastel-blue-dark cursor-pointer transition-colors"
              onClick={() => setNotifications([])}
            >
              Clear All
            </div>
          )}
        </div>
      )}
    </div>
  );
}
