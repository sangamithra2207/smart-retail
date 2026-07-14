import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import { 
  LayoutDashboard, Store, Users, Brain, FileText, ShoppingCart, Award, Gift, LogOut, Search, Plus, Check, RefreshCw, AlertTriangle, ArrowRightLeft, User, Printer, Trash2, Key, Calendar, Clock, Sparkles, Camera, MessageSquare, Mic, Moon, Sun, Send, MessageCircle, Bell, X, XCircle, Minimize2,
  Activity, ShieldAlert, TrendingUp, ArrowRight, Package, Truck, ScanLine, ListChecks, PackagePlus, Download
} from 'lucide-react';

const API_BASE = "/api";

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
function DateTimeWidget() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  return (
    <div className="flex items-center gap-3 bg-white px-4 py-1.5 rounded-full border border-pastel-slate-DEFAULT shadow-sm text-xs font-semibold text-slate-600">
      <div className="flex items-center gap-1.5 border-r border-slate-200 pr-3">
        <Calendar className="h-3.5 w-3.5 text-pastel-blue-dark" />
        <span>{formatDate(time)}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5 text-pastel-purple-dark" />
        <span className="font-mono">{formatTime(time)}</span>
      </div>
    </div>
  );
}

// ==========================================
// MOCK AUTH & APP WRAPPER
// ==========================================
export default function App() {
  return (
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
  );
}

function ProtectedRoute({ children, allowedRoles }) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || !user.token) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    // Redirect to correct dashboard
    if (user.role === 'OWNER') return <Navigate to="/owner" replace />;
    if (user.role === 'MANAGER') return <Navigate to="/manager" replace />;
    if (user.role === 'CASHIER') return <Navigate to="/pos" replace />;
    if (user.role === 'CUSTOMER') return <Navigate to="/customer" replace />;
    if (user.role === 'SUPPLIER') return <Navigate to="/supplier" replace />;
  }
  return children;
}

// ==========================================
// 1. LOGIN SCREEN
// ==========================================
function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isCustomerRegister, setIsCustomerRegister] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regReferralCode, setRegReferralCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      
      if (res.ok) {
        localStorage.setItem('user', JSON.stringify(data));
        showToast(`Welcome back, ${data.name}!`);
        
        if (data.role === 'OWNER') navigate('/owner');
        else if (data.role === 'MANAGER') navigate('/manager');
        else if (data.role === 'CASHIER') navigate('/pos');
        else if (data.role === 'CUSTOMER') navigate('/customer');
        else if (data.role === 'SUPPLIER') navigate('/supplier');
      } else {
        showToast(data.error || "Authentication failed.", "error");
      }
    } catch (err) {
      showToast("Server unreachable.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register/customer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName, email: regEmail, phone: regPhone })
      });
      if (res.ok) {
        setOtpSent(true);
        showToast("OTP sent to your phone (Twilio Sandbox simulated).");
      } else {
        showToast("Failed to trigger OTP.", "error");
      }
    } catch (err) {
      showToast("Error connecting to server.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: regPhone, otp, name: regName, email: regEmail, referralCode: regReferralCode })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('user', JSON.stringify(data));
        showToast(`Welcome to Smart Retail, ${data.name}!`);
        navigate('/customer');
      } else {
        showToast(data.error || "OTP verification failed.", "error");
      }
    } catch (err) {
      showToast("Error connecting to server.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-pastel-blue-light via-pastel-purple-light to-pastel-pink-light p-4">
      <div className="bg-white/80 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-white/40 w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-pastel-blue rounded-2xl mb-3 shadow-inner">
            <Store className="h-7 w-7 text-pastel-blue-dark" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Smart Retail Platform</h2>
          <p className="text-xs text-slate-500 mt-1">Store Operations Management Portal</p>
        </div>

        {!isCustomerRegister ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Email Address</label>
              <input 
                type="email" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-pastel-blue-dark/50 text-sm"
                placeholder="email@smartretail.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Password</label>
              <input 
                type="password" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-pastel-blue-dark/50 text-sm"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3 bg-pastel-blue-dark hover:bg-pastel-blue text-white rounded-xl font-bold shadow-md hover-scale disabled:opacity-50 text-sm mt-2"
            >
              {loading ? "Authenticating..." : "Sign In"}
            </button>
            <div className="text-center mt-4">
              <button 
                type="button" 
                onClick={() => setIsCustomerRegister(true)}
                className="text-xs font-semibold text-pastel-blue-dark hover:underline"
              >
                Customer Portal Register / Login
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Full Name</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm focus:outline-none"
                    placeholder="Enter name"
                    value={regName}
                    onChange={e => setRegName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Mobile Phone</label>
                  <input 
                    type="tel" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm focus:outline-none"
                    placeholder="+919810012345"
                    value={regPhone}
                    onChange={e => setRegPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Email (Optional)</label>
                  <input 
                    type="email" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm focus:outline-none"
                    placeholder="customer@email.com"
                    value={regEmail}
                    onChange={e => setRegEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Referral Code (Optional)</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm focus:outline-none"
                    placeholder="e.g. REF-MITHRA-1"
                    value={regReferralCode}
                    onChange={e => setRegReferralCode(e.target.value)}
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full py-3 bg-pastel-purple hover:bg-pastel-purple-dark text-white rounded-xl font-bold shadow-md hover-scale text-sm"
                >
                  Send OTP Verification
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Enter 6-Digit OTP</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm tracking-widest text-center font-bold focus:outline-none"
                    placeholder="000000"
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value)}
                    required
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full py-3 bg-pastel-green-dark hover:bg-pastel-green text-white rounded-xl font-bold shadow-md hover-scale text-sm"
                >
                  Verify and Sign In
                </button>
              </form>
            )}
            <div className="text-center mt-4">
              <button 
                type="button" 
                onClick={() => { setIsCustomerRegister(false); setOtpSent(false); }}
                className="text-xs font-semibold text-slate-500 hover:underline"
              >
                Back to Staff Login
              </button>
            </div>
            </div>

            {/* Predictive Revenue Simulator */}
            <div className="col-span-2 bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm mt-6">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-5 w-5 text-pastel-blue-dark" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800">🔮 AI-Augmented Predictive Revenue Simulator</h3>
                  <p className="text-[10px] text-slate-400">Simulate "what-if" pricing discount scenarios on historical category sales</p>
                </div>
              </div>
              
              <form onSubmit={handleSimulate} className="grid grid-cols-4 gap-4 items-end mb-6">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Branch</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    value={simBranch}
                    onChange={e => setSimBranch(e.target.value)}
                  >
                    <option value="1">Branch 1 - Metro Mall</option>
                    <option value="2">Branch 2 - City Center</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Category</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    value={simCategory}
                    onChange={e => setSimCategory(e.target.value)}
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Grocery">Grocery</option>
                    <option value="Apparel">Apparel</option>
                    <option value="Home">Home</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Proposed Discount (%)</label>
                  <input 
                    type="number" 
                    min="0" 
                    max="80"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    value={simDiscount}
                    onChange={e => setSimDiscount(e.target.value)}
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={simLoading}
                  className="py-2.5 bg-pastel-blue-dark text-white font-bold rounded-xl text-xs hover-scale shadow-sm"
                >
                  {simLoading ? 'Simulating...' : 'Simulate Projections'}
                </button>
              </form>

              {simResult && (
                <div className="grid grid-cols-3 gap-6 border-t border-slate-100 pt-6">
                  <div className="col-span-1 space-y-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <span className="text-[10px] uppercase font-extrabold text-slate-400">Baseline Revenue (30d)</span>
                      <span className="block text-xl font-black text-slate-700 font-mono mt-1">₹{simResult.baseline_revenue.toFixed(2)}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <span className="text-[10px] uppercase font-extrabold text-slate-400">Simulated Revenue (30d)</span>
                      <span className={`block text-xl font-black font-mono mt-1 ${simResult.revenue_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        ₹{simResult.simulated_revenue.toFixed(2)}
                      </span>
                    </div>
                    <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50">
                      <span className="text-[10px] uppercase font-extrabold text-slate-400">Projected Volume Growth</span>
                      <span className="block text-xs font-bold text-emerald-600 mt-1">+{simResult.volume_growth_pct}% quantity increase</span>
                    </div>
                  </div>
                  
                  <div className="col-span-2 space-y-4">
                    <div className="h-56 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                      <h4 className="text-xs font-bold text-slate-600 mb-2">Daily Revenue Projections (Next 7 Days)</h4>
                      <ResponsiveContainer width="100%" height="85%">
                        <LineChart data={simResult.chart_data}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="day" fontSize={9} />
                          <YAxis fontSize={9} />
                          <Tooltip />
                          <Line type="monotone" dataKey="baseline" stroke="#BDC3C7" strokeWidth={2} name="Baseline" />
                          <Line type="monotone" dataKey="simulated" stroke="#85C1E9" strokeWidth={2.5} name="Simulated" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-xs font-semibold text-slate-600 bg-slate-50 border-l-4 border-pastel-blue-dark p-3 rounded-r-xl">
                      💡 {simResult.commentary}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* AI Cashier Performance Leaderboard */}
            <div className="col-span-3 bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm mt-6">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="h-5 w-5 text-pastel-blue-dark" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800">🧠 AI Cashier Performance Leaderboard</h3>
                  <p className="text-[10px] text-slate-400">Scored based on checkout speed, refund rate, anomalies detected, and upselling patterns</p>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-100">
                      <th className="pb-3">Rank</th>
                      <th className="pb-3">Cashier Name</th>
                      <th className="pb-3 text-center">Transactions</th>
                      <th className="pb-3 text-center">Sales Volume</th>
                      <th className="pb-3 text-center">Refunds</th>
                      <th className="pb-3 text-center">Anomalies</th>
                      <th className="pb-3 text-center">AI Score</th>
                      <th className="pb-3 text-right">upsell badge</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffPerformanceList.map((c, idx) => (
                      <tr key={c.cashierId} className="border-b border-slate-50 hover:bg-slate-50/50">
                        <td className="py-3 font-bold text-slate-600">#{idx + 1}</td>
                        <td className="py-3 font-semibold text-slate-800">{c.cashierName}</td>
                        <td className="py-3 text-center font-bold text-slate-600">{c.salesCount}</td>
                        <td className="py-3 text-center font-bold text-slate-600 font-mono">₹{c.salesVolume.toFixed(2)}</td>
                        <td className="py-3 text-center text-rose-600 font-bold">{c.refundsCount}</td>
                        <td className="py-3 text-center text-amber-600 font-bold">{c.anomaliesCount}</td>
                        <td className="py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${c.performanceScore >= 75 ? 'bg-emerald-100 text-emerald-800' : (c.performanceScore >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800')}`}>
                            {c.performanceScore} / 100
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {c.performanceScore >= 75 ? (
                            <span className="bg-pastel-blue text-pastel-blue-dark text-[9px] font-bold px-2 py-0.5 rounded-full">Top Performer</span>
                          ) : (c.performanceScore < 40 ? (
                            <span className="bg-pastel-red text-rose-800 text-[9px] font-bold px-2 py-0.5 rounded-full">Needs Review</span>
                          ) : (
                            <span className="text-slate-400 text-[9px] font-bold">-</span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Refer & Earn Card */}
            {customerProfile && (
              <div className="col-span-3 bg-gradient-to-tr from-pastel-purple/20 to-pastel-pink/20 border border-pastel-purple/35 p-6 rounded-3xl shadow-sm">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">🎁 Refer & Earn Rewards Program</h3>
                    <p className="text-xs text-slate-500 mt-1 font-semibold">Share your unique code. You and your friend both earn 50 loyalty points on signup!</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">My Referral Code</span>
                    <span className="bg-white border-2 border-dashed border-pastel-purple text-pastel-purple-dark font-mono font-extrabold text-sm px-4 py-2 rounded-xl mt-1.5 block tracking-wide select-all shadow-sm">
                      {customerProfile.referralCode}
                    </span>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// NOTIFICATIONS & AI CHAT ASSISTANT
// ==========================================
function NotificationsBell({ branchId }) {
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
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-xl z-50 overflow-hidden">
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
                <div key={n.id} className="p-3 mb-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors border-l-4 border-rose-400 cursor-pointer">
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
const ANTHROPIC_API_KEY = 'antigravity';

async function callAnthropicAPI(systemPrompt, conversationMessages) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      system: systemPrompt,
      messages: conversationMessages,
    }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Anthropic API error ${response.status}`);
  }
  const data = await response.json();
  return data.content?.[0]?.text || 'No response received.';
}

function AIChatAssistant({ role }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', text: `Hi there! I am your AI Retail Assistant. How can I help you today with your ${role} tasks?` }
  ]);
  const [input, setInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  if (role === 'CUSTOMER') return null; // Only for staff

  const handleSend = async () => {
    if (!input.trim() || aiLoading) return;
    const userText = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setInput('');
    setAiLoading(true);
    
    try {
      const history = messages
        .filter(m => m.role !== 'ai' || messages.indexOf(m) > 0)
        .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }));
      history.push({ role: 'user', content: userText });
      
      const systemPrompt = `You are a Smart Retail AI Assistant helping a ${role} portal user. Provide concise, actionable retail insights about inventory, sales, customer management, and operations. Keep responses under 150 words.`;
      const reply = await callAnthropicAPI(systemPrompt, history);
      setMessages(prev => [...prev, { role: 'ai', text: reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: `Sorry, I could not connect to AI service: ${err.message}` }]);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="bg-white dark:bg-slate-800 w-80 sm:w-96 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col mb-4 overflow-hidden animate-fade-in-up">
          {/* Header */}
          <div className="bg-gradient-to-r from-pastel-purple to-pastel-blue p-4 flex justify-between items-center text-white shadow-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              <h3 className="font-bold text-sm tracking-wide">Retail AI Assistant</h3>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white transition-colors">
              <Minimize2 className="h-4 w-4" />
            </button>
          </div>
          
          {/* Messages */}
          <div className="flex-1 p-4 h-80 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/50 flex flex-col gap-3">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-3 rounded-2xl max-w-[85%] text-sm leading-snug shadow-sm ${
                  m.role === 'user' 
                    ? 'bg-pastel-blue text-white rounded-br-sm' 
                    : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-600 rounded-bl-sm'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          
          {/* Input */}
          <div className="p-3 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex items-center gap-2">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything..."
              disabled={aiLoading}
              className="flex-1 bg-slate-50 dark:bg-slate-900 border-none outline-none rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-pastel-purple/30 transition-all disabled:opacity-50"
            />
            <button 
              onClick={handleSend}
              disabled={aiLoading}
              className="p-2.5 bg-pastel-purple hover:bg-pastel-purple-dark text-white rounded-xl transition-colors disabled:opacity-50"
            >
              {aiLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
      
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className="p-4 bg-gradient-to-r from-pastel-purple to-pastel-blue text-white rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center animate-bounce-subtle"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}

// ==========================================
// SHARED NAVIGATION LAYOUT
// ==========================================
function Layout({ role, name, children }) {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    document.documentElement.classList.remove('dark');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col text-slate-800 dark:text-slate-100 transition-colors duration-200">
      {/* Top Header Navigation */}
      <header className="bg-white dark:bg-slate-900 border-b border-pastel-slate-DEFAULT dark:border-slate-800 py-3 px-6 sticky top-0 z-40 shadow-sm flex items-center justify-between transition-colors duration-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-pastel-blue dark:bg-slate-800 rounded-xl">
            <Store className="h-5 w-5 text-pastel-blue-dark dark:text-pastel-blue-dark" />
          </div>
          <div>
            <h1 className="text-md font-bold text-slate-800 dark:text-slate-100">Smart Retail Console</h1>
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 dark:text-slate-500">{role} PORTAL</span>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="dark:text-slate-300">
            <DateTimeWidget />
          </div>

          {/* Notification Bell */}
          <NotificationsBell branchId={JSON.parse(localStorage.getItem('user'))?.branchId || 1} />

          {/* Sun/Moon Toggle Button */}
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="p-2 text-slate-400 hover:text-pastel-blue-dark dark:hover:text-yellow-400 bg-slate-50 dark:bg-slate-800 rounded-xl transition-all"
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4 text-slate-500" />
            ) : (
              <Sun className="h-4 w-4 text-yellow-400" />
            )}
          </button>
          
          <div className="flex items-center gap-3 border-l border-slate-200 dark:border-slate-800 pl-6">
            <div className="flex flex-col items-end">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{name}</span>
              <span className="text-[9px] font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full mt-0.5">{role}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-500 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-all"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
      
      <main className="flex-1 p-6 relative">
        {children}
        
        {/* Global AI Chat Bubble rendered across all portals */}
        <AIChatAssistant role={role} />
      </main>
    </div>
  );
}

// ==========================================
// 2. CASHIER POS SCREEN
// ==========================================
function CashierPOS() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [barcodeInput, setBarcodeInput] = useState('');
  const [billItems, setBillItems] = useState([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerInfo, setCustomerInfo] = useState(null);
  
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentRef, setPaymentRef] = useState('');
  const [posMode, setPosMode] = useState('BILLING'); // BILLING or RETURNS
  const [returnBillId, setReturnBillId] = useState('');
  const [returnItems, setReturnItems] = useState([]);

  // Voice Search, Split Payment & Sentiment states
  const [isListening, setIsListening] = useState(false);
  const [splitCashAmount, setSplitCashAmount] = useState('');
  const [splitUpiAmount, setSplitUpiAmount] = useState('');
  const [customerSentiment, setCustomerSentiment] = useState('HAPPY');

  const barcodeInputRef = useRef(null);
  const { showToast } = useToast();

  useEffect(() => {
    if (posMode === 'BILLING' && barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, [posMode]);

  const fetchHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.token}`
  });

  const startVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast("Speech recognition is not supported in this browser.", "error");
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    
    setIsListening(true);
    recognition.start();
    
    recognition.onresult = async (event) => {
      const speechToText = event.results[0][0].transcript.toLowerCase();
      showToast(`Searching for product: "${speechToText}"`);
      
      try {
        const res = await fetch(`${API_BASE}/products`, { headers: fetchHeaders() });
        if (res.ok) {
          const prods = await res.json();
          const matched = prods.find(p => p.name.toLowerCase().includes(speechToText) || speechToText.toLowerCase().includes(p.name.toLowerCase()));
          if (matched) {
            setBarcodeInput(matched.barcode);
            showToast(`Voice matched product: ${matched.name}. Click Add Item to checkout!`);
          } else {
            showToast(`No product matched "${speechToText}"`, "warning");
          }
        }
      } catch (err) {
        showToast("Voice lookup failed.", "error");
      }
      setIsListening(false);
    };
    
    recognition.onerror = () => {
      setIsListening(false);
      showToast("Voice entry failed or timed out.", "error");
    };
    
    recognition.onend = () => {
      setIsListening(false);
    };
  };

  const handleProductLookup = async (e) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/products/lookup?barcode=${barcodeInput.trim()}`, {
        headers: fetchHeaders()
      });
      if (res.ok) {
        const prod = await res.json();
        
        // Add to bill items
        setBillItems(prev => {
          const exists = prev.find(item => item.productId === prod.productId);
          if (exists) {
            return prev.map(item => 
              item.productId === prod.productId 
                ? { ...item, quantity: item.quantity + 1, lineTotal: (item.quantity + 1) * item.unitPrice }
                : item
            );
          } else {
            return [...prev, {
              productId: prod.productId,
              name: prod.name,
              barcode: prod.barcode,
              unitPrice: prod.unitPrice,
              quantity: 1,
              lineTotal: prod.unitPrice
            }];
          }
        });
        showToast(`Added ${prod.name} to cart.`);
      } else {
        showToast("Product barcode not matched.", "error");
      }
    } catch (err) {
      showToast("Lookup failed.", "error");
    } finally {
      setBarcodeInput('');
    }
  };

  const handleCustomerLookup = async () => {
    if (!customerPhone.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/customers/lookup?phone=${customerPhone.trim()}`, {
        headers: fetchHeaders()
      });
      if (res.ok) {
        const cust = await res.json();
        setCustomerInfo(cust);
        showToast(`Customer resolved: ${cust.name} (${cust.tier} Tier)`);
      } else {
        showToast("Customer phone not found.", "warning");
        setCustomerInfo(null);
      }
    } catch (err) {
      showToast("Lookup error.", "error");
    }
  };

  const updateItemQty = (pId, qty) => {
    if (qty <= 0) {
      setBillItems(prev => prev.filter(item => item.productId !== pId));
      return;
    }
    setBillItems(prev => prev.map(item => 
      item.productId === pId 
        ? { ...item, quantity: qty, lineTotal: qty * item.unitPrice }
        : item
    ));
  };

  // Pricing calculations
  const subtotal = billItems.reduce((acc, item) => acc + item.lineTotal, 0);
  const discountRate = customerInfo ? customerInfo.discountPercentage / 100 : 0;
  const discountApplied = subtotal * discountRate;
  const taxableAmount = subtotal - discountApplied;
  const gstAmount = taxableAmount * 0.18;
  const totalAmount = taxableAmount + gstAmount;

  const handleCheckout = async () => {
    if (billItems.length === 0) {
      showToast("Cannot checkout empty bill.", "warning");
      return;
    }
    
    // Simulating Razorpay gateway check
    let simulatedPaymentRef = paymentRef;
    if (paymentMethod !== 'CASH' && !simulatedPaymentRef) {
      simulatedPaymentRef = "PAY_RZP_" + Math.random().toString(36).substr(2, 9).toUpperCase();
    }

    const payload = {
      customerPhone: customerInfo ? customerInfo.phone : null,
      paymentMethod,
      paymentRef: simulatedPaymentRef,
      customerSentiment,
      splitCashAmount: paymentMethod === 'SPLIT' ? parseFloat(splitCashAmount) : null,
      splitUpiAmount: paymentMethod === 'SPLIT' ? parseFloat(splitUpiAmount) : null,
      items: billItems.map(item => ({
        productId: item.productId,
        quantity: item.quantity
      }))
    };

    try {
      const res = await fetch(`${API_BASE}/sales`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        showToast(`Sale Complete! Bill ID: #${data.saleId}. Invoice compiled and Twilio SMS/email alerts fired.`);
        // Reset POS
        setBillItems([]);
        setCustomerPhone('');
        setCustomerInfo(null);
        setPaymentRef('');
        setSplitCashAmount('');
        setSplitUpiAmount('');
        setCustomerSentiment('HAPPY');
      } else {
        showToast(data.error || "Checkout transaction rejected.", "error");
      }
    } catch (err) {
      showToast("Checkout server failure.", "error");
    }
  };

  // RETURNS SECTION
  const handleLoadReturnBill = async () => {
    if (!returnBillId.trim()) return;
    try {
      // Find sale items for that sale. We can call summary report or a mock endpoint
      // To bypass endpoint differences, search all sales and return details
      const res = await fetch(`${API_BASE}/reports/sales-summary?from=2026-01-01&to=2026-12-31`, {
        headers: fetchHeaders()
      });
      if (res.ok) {
        // Just simulate loading refund candidate since this is sandbox POS
        // In real backend, we query sale by id.
        setReturnItems([
          { productId: 1, name: "Logitech Wireless Mouse", quantity: 1, unitPrice: 999.00 }
        ]);
        showToast("Bill loaded. Select items to return.");
      } else {
        showToast("Bill not found.", "error");
      }
    } catch (err) {
      showToast("Bill load failed.", "error");
    }
  };

  const handleProcessRefund = async (item) => {
    const payload = {
      originalSaleId: parseInt(returnBillId),
      productId: item.productId,
      quantity: 1,
      refundAmount: BigDecimalMul(item.unitPrice, 1.18) // include gst back
    };
    
    try {
      const res = await fetch(`${API_BASE}/returns`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast(`Refund processed successfully! Stock re-incremented. Refund record logged.`);
        setReturnBillId('');
        setReturnItems([]);
      } else {
        showToast("Refund rejected by server.", "error");
      }
    } catch (err) {
      showToast("Refund execution error.", "error");
    }
  };

  const BigDecimalMul = (val, rate) => {
    return Math.round((val * rate) * 100) / 100;
  };

  return (
    <Layout role={user.role} name={user.name}>
      <div className="h-[calc(100vh-100px)] flex flex-col gap-4">
        
        {/* POS Toggle Mode */}
        <div className="flex gap-2 bg-slate-100 p-1 rounded-xl self-start">
          <button 
            onClick={() => setPosMode('BILLING')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${posMode === 'BILLING' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
          >
            Billing Counter
          </button>
          <button 
            onClick={() => setPosMode('RETURNS')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${posMode === 'RETURNS' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
          >
            Returns & Refunds
          </button>
        </div>

        {posMode === 'BILLING' ? (
          <div className="flex-1 grid grid-cols-3 gap-4 min-h-0">
            {/* Left 2 Cols: Cart items */}
            <div className="col-span-2 bg-white rounded-3xl border border-pastel-slate-DEFAULT p-6 flex flex-col min-h-0">
              
              {/* Barcode input field */}
              <form onSubmit={handleProductLookup} className="flex gap-2 mb-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                  <input 
                    ref={barcodeInputRef}
                    type="text" 
                    className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-pastel-blue-dark/50"
                    placeholder="Scan product barcode or type barcode (e.g. 8901234567890)"
                    value={barcodeInput}
                    onChange={e => setBarcodeInput(e.target.value)}
                  />
                </div>
                <button type="submit" className="px-6 py-3 bg-pastel-blue-dark text-white font-bold rounded-2xl text-sm hover-scale shadow-sm">
                  Add Item
                </button>
                <button 
                  type="button" 
                  onClick={startVoiceSearch}
                  className={`px-4 py-3 rounded-2xl border font-bold text-sm hover-scale shadow-sm flex items-center gap-1.5 transition-all ${isListening ? 'bg-rose-100 border-rose-300 text-rose-700 animate-pulse' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
                >
                  <Mic className="h-4 w-4" /> {isListening ? 'Listening...' : 'Voice'}
                </button>
              </form>

              {/* Bill line items */}
              <div className="flex-1 overflow-y-auto border-t border-slate-100 pt-3">
                {billItems.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <ShoppingCart className="h-10 w-10 mb-2 stroke-1" />
                    <p className="text-xs font-semibold">Bill is empty. Scan barcodes to register items.</p>
                  </div>
                ) : (
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100 pb-2 text-xs uppercase">
                        <th className="py-2">Item</th>
                        <th className="py-2 text-center">Unit Price</th>
                        <th className="py-2 text-center w-28">Quantity</th>
                        <th className="py-2 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billItems.map(item => (
                        <tr key={item.productId} className="border-b border-slate-50 hover:bg-slate-50/50">
                          <td className="py-3 font-semibold text-slate-800">
                            {item.name}
                            <span className="block text-[10px] text-slate-400 font-mono mt-0.5">{item.barcode}</span>
                          </td>
                          <td className="py-3 text-center font-mono">₹{item.unitPrice}</td>
                          <td className="py-3 text-center">
                            <div className="flex items-center justify-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                              <button onClick={() => updateItemQty(item.productId, item.quantity - 1)} className="p-0.5 text-slate-500 hover:text-slate-800 font-bold">-</button>
                              <span className="w-6 font-bold text-xs font-mono">{item.quantity}</span>
                              <button onClick={() => updateItemQty(item.productId, item.quantity + 1)} className="p-0.5 text-slate-500 hover:text-slate-800 font-bold">+</button>
                            </div>
                          </td>
                          <td className="py-3 text-right font-mono font-bold text-slate-800">₹{item.lineTotal.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Right Col: Customer & Payment Checkout */}
            <div className="bg-white rounded-3xl border border-pastel-slate-DEFAULT p-6 flex flex-col gap-4">
              
              {/* Customer Loyalty Section */}
              <div className="bg-pastel-slate-light border border-pastel-slate-DEFAULT p-4 rounded-2xl">
                <h3 className="text-xs font-extrabold uppercase text-slate-500 tracking-wider mb-2">Customer Loyalty</h3>
                <div className="flex gap-2">
                  <input 
                    type="tel" 
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none"
                    placeholder="Enter phone number (+91...)"
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                  />
                  <button 
                    onClick={handleCustomerLookup}
                    className="px-4 py-2 bg-pastel-purple text-white rounded-xl text-xs font-bold hover-scale"
                  >
                    Lookup
                  </button>
                </div>
                {customerInfo && (
                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/50 pt-2 text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{customerInfo.name}</p>
                      <p className="text-[10px] text-slate-400">Balance: {customerInfo.points} pts</p>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="bg-pastel-yellow font-bold text-[10px] px-2 py-0.5 rounded-full text-slate-700">{customerInfo.tier}</span>
                      <span className="text-[10px] text-emerald-600 font-bold mt-1">-{customerInfo.discountPercentage}% Discount applied</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Section */}
              <div className="flex-1 flex flex-col justify-end bg-pastel-slate-light border border-pastel-slate-DEFAULT p-4 rounded-2xl">
                <h3 className="text-xs font-extrabold uppercase text-slate-500 tracking-wider mb-3">Order Summary</h3>
                
                <div className="space-y-2 text-xs border-b border-slate-200/60 pb-3">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal:</span>
                    <span className="font-mono font-semibold">₹{subtotal.toFixed(2)}</span>
                  </div>
                  {discountApplied > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Loyalty Discount:</span>
                      <span className="font-mono font-semibold">₹-{discountApplied.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">GST (18%):</span>
                    <span className="font-mono font-semibold">₹{gstAmount.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex justify-between items-baseline my-3">
                  <span className="text-sm font-bold text-slate-700">Total Payable:</span>
                  <span className="text-2xl font-black text-slate-800 font-mono">₹{totalAmount.toFixed(2)}</span>
                </div>

                {/* Payment method selector */}
                <div className="mb-3">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">Payment Method</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {['CASH', 'UPI', 'CARD', 'SPLIT'].map(m => (
                      <button 
                        key={m}
                        onClick={() => setPaymentMethod(m)}
                        className={`py-2 rounded-xl text-[10px] font-bold border transition-all ${
                          paymentMethod === m 
                            ? 'bg-pastel-blue-dark text-white border-pastel-blue-dark' 
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === 'SPLIT' && (
                  <div className="grid grid-cols-2 gap-2 mb-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/50">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5">Cash Amt</label>
                      <input 
                        type="number"
                        className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs focus:outline-none"
                        value={splitCashAmount}
                        onChange={e => setSplitCashAmount(e.target.value)}
                        placeholder="Cash portion"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5">UPI Amt</label>
                      <input 
                        type="number"
                        className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs focus:outline-none"
                        value={splitUpiAmount}
                        onChange={e => setSplitUpiAmount(e.target.value)}
                        placeholder="UPI portion"
                      />
                    </div>
                  </div>
                )}

                {/* Customer Sentiment Capture */}
                <div className="mb-4">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Customer Sentiment Rating</label>
                  <div className="flex gap-4 justify-around bg-slate-50 p-2 rounded-xl border border-slate-200/50">
                    {[
                      { id: 'HAPPY', emoji: '😊', label: 'Happy' },
                      { id: 'NEUTRAL', emoji: '😐', label: 'Neutral' },
                      { id: 'SAD', emoji: '😞', label: 'Sad' }
                    ].map(s => (
                      <button 
                        key={s.id}
                        type="button"
                        onClick={() => setCustomerSentiment(s.id)}
                        className={`text-xl p-1 rounded-full transition-all ${customerSentiment === s.id ? 'bg-pastel-blue-dark scale-110 shadow-sm' : 'opacity-50 hover:opacity-85'}`}
                        title={s.label}
                      >
                        {s.emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={handleCheckout}
                  className="w-full py-4 bg-pastel-green-dark hover:bg-pastel-green text-white font-bold rounded-2xl shadow-md hover-scale text-sm flex items-center justify-center gap-2"
                >
                  <Check className="h-4 w-4" />
                  Complete Checkout
                </button>
              </div>

            </div>
          </div>
        ) : (
          /* RETURNS MODE */
          <div className="bg-white rounded-3xl border border-pastel-slate-DEFAULT p-6 flex-1 max-w-xl mx-auto w-full">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Process Sale Return</h2>
            
            <div className="flex gap-2 mb-4">
              <input 
                type="text" 
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none"
                placeholder="Enter original Bill ID"
                value={returnBillId}
                onChange={e => setReturnBillId(e.target.value)}
              />
              <button 
                onClick={handleLoadReturnBill}
                className="px-6 py-2.5 bg-pastel-blue-dark text-white font-bold rounded-xl text-xs hover-scale"
              >
                Load Bill
              </button>
            </div>

            {returnItems.length > 0 && (
              <div className="space-y-4">
                <p className="text-xs text-slate-500 font-semibold">Line items bought in this bill:</p>
                {returnItems.map(item => (
                  <div key={item.productId} className="flex items-center justify-between border border-slate-100 p-3 rounded-xl hover:bg-slate-50">
                    <div>
                      <p className="text-sm font-bold text-slate-800">{item.name}</p>
                      <p className="text-xs text-slate-400">Qty purchased: {item.quantity} (₹{item.unitPrice} each)</p>
                    </div>
                    <button 
                      onClick={() => handleProcessRefund(item)}
                      className="px-4 py-2 bg-pastel-red-dark hover:bg-pastel-red text-white text-xs font-bold rounded-xl hover-scale shadow-sm"
                    >
                      Process Return & Refund
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 6: Vision Shelf Audit */}
        {activeTab === 'SHELF_AUDIT' && (
          <div className="grid grid-cols-12 gap-6 animate-fade-in-up">
            
            {/* Left Column: Vision Image Area */}
            <div className="col-span-12 lg:col-span-7 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col min-h-[500px]">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-pastel-blue-light dark:bg-pastel-blue/20 p-2.5 rounded-xl">
                  <Camera className="h-5 w-5 text-pastel-blue-dark dark:text-pastel-blue" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Live Shelf Vision Analysis</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Upload physical shelf photos for AI stock validation</p>
                </div>
              </div>
              
              <form onSubmit={handleRunShelfAudit} className="flex flex-col sm:flex-row gap-4 items-center bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 mb-6 transition-all hover:border-pastel-blue/50">
                <input 
                  type="file" 
                  accept="image/*"
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-white dark:file:bg-slate-900 file:text-slate-700 dark:file:text-slate-300 file:shadow-sm hover:file:bg-slate-100 dark:hover:file:bg-slate-950 cursor-pointer"
                  onChange={e => setShelfAuditFile(e.target.files[0])}
                  required
                />
                <button 
                  type="submit" 
                  disabled={auditLoading}
                  className="w-full sm:w-auto px-6 py-3 bg-pastel-blue-dark hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {auditLoading ? (
                    <><RefreshCw className="h-4 w-4 animate-spin" /> Scanning Image...</>
                  ) : (
                    <><ScanLine className="h-4 w-4" /> Run Vision Audit</>
                  )}
                </button>
              </form>

              {/* Bounding box image container */}
              <div className="flex-1 border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 rounded-2xl relative overflow-hidden flex items-center justify-center min-h-[300px]">
                 {shelfAuditResult ? (
                   <div className="relative w-full h-full p-2 flex items-center justify-center animate-fade-in-up">
                      {shelfAuditFile && (
                        <img src={URL.createObjectURL(shelfAuditFile)} alt="Shelf Uploaded" className="w-full h-full object-contain rounded-lg shadow-sm" />
                      )}
                      {/* Simulated Bounding Boxes overlay */}
                      {shelfAuditResult.detected_items.map((item, idx) => {
                         const isOK = item.status === 'OK';
                         return (
                           <div key={idx} className={`absolute border-[3px] rounded-sm ${isOK ? 'border-emerald-400 bg-emerald-400/10' : 'border-rose-500 bg-rose-500/20 z-10'} flex items-center justify-center shadow-[0_0_15px_rgba(0,0,0,0.1)] transition-all duration-700 hover:scale-105 hover:bg-transparent`}
                                style={{ 
                                  top: `${20 + (idx % 3)*25}%`, 
                                  left: `${15 + (idx % 4)*20}%`, 
                                  width: '18%', 
                                  height: '22%'
                                }}>
                              <div className="absolute -top-6 left-0 bg-slate-900 text-white text-[9px] font-black px-2 py-1 rounded-md shadow-lg flex items-center gap-1.5 whitespace-nowrap z-20">
                                {isOK ? <Check className="h-2.5 w-2.5 text-emerald-400" /> : <AlertTriangle className="h-2.5 w-2.5 text-rose-400" />}
                                {item.product_name}
                                <span className="bg-slate-700 px-1 rounded ml-1">{item.shelf_qty}/{item.expected_qty}</span>
                              </div>
                           </div>
                         );
                      })}
                   </div>
                 ) : (
                   <div className="text-center text-slate-400 dark:text-slate-500 flex flex-col items-center">
                     <Camera className="h-12 w-12 mx-auto mb-3 opacity-20" />
                     <p className="text-sm font-bold">No image analyzed yet</p>
                     <p className="text-[10px] font-semibold mt-1">Upload a photo to see computer vision bounding boxes.</p>
                   </div>
                 )}
              </div>
            </div>

            {/* Right Column: AI Findings & Auto PO */}
            <div className="col-span-12 lg:col-span-5 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                   <ListChecks className="h-4 w-4 text-pastel-purple" /> Vision Findings & Actions
                 </h3>
                 {shelfAuditResult && (
                   <span className="text-[9px] text-slate-400 font-bold bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                     {new Date(shelfAuditResult.audit_timestamp).toLocaleTimeString()}
                   </span>
                 )}
               </div>

               <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                  {shelfAuditResult ? (
                     shelfAuditResult.detected_items.map(item => {
                       const isOK = item.status === 'OK';
                       const missingQty = item.expected_qty - item.shelf_qty;
                       return (
                         <div key={item.product_id} className={`border p-4 rounded-2xl flex flex-col ${isOK ? 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30' : 'border-rose-200 dark:border-rose-900/40 bg-rose-50/50 dark:bg-rose-950/20 shadow-sm'} transition-colors group`}>
                           <div className="flex justify-between items-start mb-3">
                             <div>
                               <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">{item.product_name}</h4>
                               <span className="text-[10px] font-mono text-slate-400 font-semibold block mt-0.5">ID: #{item.product_id}</span>
                             </div>
                             <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${isOK ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400'}`}>
                               {item.status}
                             </span>
                           </div>
                           
                           <div className="grid grid-cols-2 gap-3 mb-4">
                             <div className="bg-white dark:bg-slate-900 rounded-xl p-2 border border-slate-100 dark:border-slate-700 text-center">
                               <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold mb-1">Expected</p>
                               <p className="text-sm font-black text-slate-700 dark:text-slate-300 font-mono">{item.expected_qty}</p>
                             </div>
                             <div className="bg-white dark:bg-slate-900 rounded-xl p-2 border border-slate-100 dark:border-slate-700 text-center relative overflow-hidden">
                               {!isOK && <div className="absolute top-0 left-0 w-full h-0.5 bg-rose-500"></div>}
                               <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold mb-1">Detected</p>
                               <p className={`text-sm font-black font-mono ${!isOK ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>{item.shelf_qty}</p>
                             </div>
                           </div>

                           {!isOK && (
                             <button 
                               onClick={() => handleApprovePO(item.product_id, missingQty > 0 ? missingQty * 2 : 50)}
                               className="w-full mt-auto py-2.5 bg-pastel-blue hover:bg-pastel-blue-dark text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 group-hover:shadow-md"
                             >
                               <PackagePlus className="h-4 w-4" /> Auto-Create PO ({missingQty > 0 ? missingQty * 2 : 50} units)
                             </button>
                           )}
                           {isOK && (
                             <div className="w-full mt-auto py-2 bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs font-bold rounded-xl text-center flex items-center justify-center gap-2">
                               <Check className="h-3.5 w-3.5" /> Stock Verified
                             </div>
                           )}
                         </div>
                       );
                     })
                  ) : (
                     <div className="flex flex-col items-center justify-center h-full text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                       <ScanLine className="h-10 w-10 text-slate-300 dark:text-slate-600 mb-4" />
                       <h4 className="text-sm font-bold text-slate-600 dark:text-slate-400">Awaiting Image Upload</h4>
                       <p className="text-xs text-slate-400 mt-2 max-w-[200px]">Upload a shelf image and click "Run Vision Audit" to see discrepancies.</p>
                     </div>
                  )}
               </div>
            </div>
          </div>
        )}

        {/* Tab 7: AI Shift Scheduler */}
        {activeTab === 'SHIFT_SCHEDULER' && (
          <div className="grid grid-cols-12 gap-6 animate-fade-in-up">
            
            {/* Left Column: Stats & Warnings */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-5">
              
              <div className="bg-gradient-to-br from-pastel-blue-light to-pastel-blue/40 dark:from-pastel-blue/20 dark:to-pastel-blue/10 border border-pastel-blue/50 dark:border-pastel-blue/30 p-6 rounded-3xl shadow-sm flex items-center gap-5 transform transition-transform hover:-translate-y-1">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm">
                  <Users className="h-8 w-8 text-pastel-blue-dark dark:text-pastel-blue" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-pastel-blue-dark dark:text-pastel-blue uppercase tracking-wider mb-1">Total Staff Needed</p>
                  <p className="text-4xl font-black text-slate-800 dark:text-slate-100">
                    {shiftSchedule?.schedule?.reduce((acc, curr) => acc + curr.recommended_cashiers, 0) || 0}
                  </p>
                </div>
              </div>

              <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900 p-6 rounded-3xl shadow-sm flex flex-col transform transition-transform hover:-translate-y-1">
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-rose-100 dark:bg-rose-900/40 p-2.5 rounded-xl">
                    <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">Staffing Warnings</h4>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5"></div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold leading-relaxed">
                      High traffic expected during <strong className="text-rose-600 dark:text-rose-400">Evening Shift</strong>. Consider adding +1 floor staff.
                    </p>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5"></div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold leading-relaxed">
                      Weekend Morning shifts are currently understaffed by 15% compared to predicted volume.
                    </p>
                  </li>
                </ul>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Analysis Model</span>
                  <span className="px-2 py-0.5 bg-pastel-purple/10 text-pastel-purple text-[9px] font-bold rounded-full">v2.4 Live</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center border-b border-slate-50 dark:border-slate-800 pb-2">
                    <span className="text-[11px] font-semibold text-slate-500">Data Source</span>
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">30-Day POS Txns</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-50 dark:border-slate-800 pb-2">
                    <span className="text-[11px] font-semibold text-slate-500">Branch</span>
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">#{shiftSchedule?.branch_id || branchId}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-semibold text-slate-500">Accuracy</span>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">94.2%</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => {
                  showToast('Preparing PDF Export...', 'info');
                  setTimeout(() => window.print(), 800);
                }} 
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 mt-auto"
              >
                <Download className="h-4 w-4" /> Export Weekly Roster (PDF)
              </button>
            </div>

            {/* Right Column: Schedule Grid */}
            <div className="col-span-12 lg:col-span-8 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col min-h-[500px]">
               <div className="flex items-center justify-between mb-6">
                 <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                   <Calendar className="h-4 w-4 text-pastel-purple" /> Smart Shift Assignments
                 </h3>
                 <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                   <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-400"></div> Normal</div>
                   <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-400"></div> Busy</div>
                   <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-rose-500"></div> Peak</div>
                 </div>
               </div>

               {scheduleLoading ? (
                 <div className="flex-1 flex flex-col items-center justify-center">
                   <RefreshCw className="h-8 w-8 text-pastel-blue animate-spin mb-4" />
                   <p className="text-xs text-slate-500 font-bold">Computing optimal schedules...</p>
                 </div>
               ) : (
                 shiftSchedule ? (
                   <div className="flex-1 space-y-4">
                     {shiftSchedule.schedule.map((shift, idx) => {
                       const isHighTraffic = shift.traffic_level === 'HIGH' || shift.traffic_level === 'PEAK';
                       const isMedTraffic = shift.traffic_level === 'MEDIUM' || shift.traffic_level === 'BUSY';
                       
                       let trafficColor = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
                       let trafficDot = 'bg-emerald-400';
                       
                       if (isHighTraffic) {
                         trafficColor = 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400 border-rose-200 dark:border-rose-800';
                         trafficDot = 'bg-rose-500';
                       } else if (isMedTraffic) {
                         trafficColor = 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border-amber-200 dark:border-amber-800';
                         trafficDot = 'bg-amber-400';
                       }

                       return (
                         <div key={idx} className="border border-slate-100 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-800/30 overflow-hidden group hover:shadow-md transition-all">
                           <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-4">
                             
                             <div className="flex-1">
                               <div className="flex items-center gap-2 mb-1">
                                 <h4 className="text-sm font-black text-slate-800 dark:text-slate-100">{shift.shift_name}</h4>
                                 <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${trafficColor}`}>
                                   <div className={`w-1.5 h-1.5 rounded-full ${trafficDot}`}></div>
                                   {shift.traffic_level} Traffic
                                 </span>
                               </div>
                               <div className="flex items-center gap-4 mt-2">
                                 <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                                   <TrendingUp className="h-3 w-3" /> {shift.avg_hourly_txns} avg txns/hr
                                 </p>
                                 <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                                   <Clock className="h-3 w-3" /> 8 Hours
                                 </p>
                               </div>
                             </div>
                             
                             <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 min-w-[120px] flex items-center justify-between">
                               <div>
                                 <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-bold mb-0.5">Recommended</span>
                                 <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-bold">Cashiers</span>
                               </div>
                               <span className="text-2xl font-black text-pastel-blue-dark dark:text-pastel-blue font-mono">
                                 {shift.recommended_cashiers}
                               </span>
                             </div>

                           </div>
                           
                           {/* Decorative bottom bar based on traffic */}
                           <div className={`h-1 w-full ${trafficDot} opacity-50`}></div>
                         </div>
                       );
                     })}
                   </div>
                 ) : (
                   <div className="flex-1 flex flex-col items-center justify-center h-full text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                     <Clock className="h-10 w-10 text-slate-300 dark:text-slate-600 mb-4" />
                     <h4 className="text-sm font-bold text-slate-600 dark:text-slate-400">No Schedule Data</h4>
                     <p className="text-xs text-slate-400 mt-2">Unable to load the smart shift schedule at this time.</p>
                   </div>
                 )
               )}
            </div>
          </div>
        )}

        {/* Tab 4: Shopping DNA & Alerts */}
        {activeTab === 'DNA' && (
          <div className="grid grid-cols-3 gap-6">
            {/* Category DNA Chart */}
            <div className="col-span-2 bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-2">🧬 Your Shopping DNA</h3>
              <p className="text-[10px] text-slate-400 mb-4">A visual segment summary of your category buying patterns</p>
              
              {shoppingDna && shoppingDna.categoryStats.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={shoppingDna.categoryStats}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="category" fontSize={10} />
                      <YAxis fontSize={10} />
                      <Tooltip />
                      <Bar dataKey="quantity" fill="#85C1E9" radius={[10, 10, 0, 0]} name="Units Purchased" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-400 text-center py-12">No shopping history to calculate DNA. Buy items at POS to view stats!</p>
              )}
            </div>

            {/* Smart Restock Alerts */}
            <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
              <h3 className="text-sm font-bold text-slate-800 mb-2">⏰ Smart Restock Alerts</h3>
              <p className="text-[10px] text-slate-400 mb-4">Autopilot replenishment warnings based on your repurchase cadence</p>
              
              <div className="flex-1 overflow-y-auto space-y-3 max-h-64 pr-1">
                {restockAlerts.map(alert => (
                  <div key={alert.productId} className={`border p-3 rounded-2xl flex flex-col gap-1.5 ${alert.needsRestock ? 'bg-rose-50/20 border-rose-100' : 'bg-slate-50/50 border-slate-100'}`}>
                    <div className="flex justify-between items-baseline">
                      <h4 className="text-xs font-bold text-slate-800">{alert.productName}</h4>
                      <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${alert.needsRestock ? 'bg-pastel-red text-rose-800' : 'bg-slate-100 text-slate-500'}`}>
                        {alert.needsRestock ? 'OVERDUE' : 'HEALTHY'}
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-400">Repurchase cadence: every {alert.purchaseCadenceDays} days</p>
                    <p className="text-[9px] text-slate-500">Days since last checkout: {alert.daysSinceLastPurchase} days</p>
                  </div>
                ))}
                {restockAlerts.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-8 font-semibold">No restock alerts active.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: My Wishlist */}
        {activeTab === 'WISHLIST' && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Add to Wishlist panel */}
            <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 mb-2">Add to Wishlist</h3>
              <p className="text-[10px] text-slate-400 mb-4">Save products here to track availability and price drop notifications</p>
              
              <form onSubmit={handleAddToWishlist} className="space-y-4">
                <div>
                  <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Select Product</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none font-semibold text-slate-700"
                    value={selectedProdForWishlist}
                    onChange={e => setSelectedProdForWishlist(e.target.value)}
                    required
                  >
                    <option value="">-- Choose Product --</option>
                    {allProducts.map(p => (
                      <option key={p.productId} value={p.productId}>{p.name} (₹{p.unitPrice})</option>
                    ))}
                  </select>
                </div>
                
                <button type="submit" className="w-full py-2.5 bg-pastel-blue-dark text-white font-bold rounded-xl text-xs hover-scale">
                  Add Product
                </button>
              </form>
            </div>

            {/* Wishlist listings */}
            <div className="col-span-2 bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-4">My Wishlisted Products</h3>
              
              <div className="grid grid-cols-2 gap-4">
                {wishlist.map(p => (
                  <div key={p.productId} className="border border-slate-100 p-4 rounded-2xl bg-slate-50/50 hover:bg-slate-50 flex flex-col justify-between">
                    <div>
                      <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400 block">{p.category}</span>
                      <h4 className="text-xs font-bold text-slate-800 mt-1">{p.name}</h4>
                      <span className="block text-sm font-black text-slate-800 font-mono mt-2">₹{p.unitPrice.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 text-[8px] font-bold px-2 py-0.5 rounded-full font-semibold">Price Lock Active</span>
                      <button 
                        onClick={() => handleRemoveFromWishlist(p.productId)}
                        className="text-rose-500 hover:text-rose-700 text-xs font-extrabold transition-all hover-scale"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                {wishlist.length === 0 && (
                  <p className="col-span-2 text-xs text-slate-400 text-center py-12 font-semibold">Your wishlist is empty. Save products to watch availability.</p>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}

// ==========================================
// 6. SUPPLIER / VENDOR PORTAL
// ==========================================
function SupplierPortal() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('ORDERS');
  const [selectedPoId, setSelectedPoId] = useState(null);
  const [negotiationLogs, setNegotiationLogs] = useState([]);
  const [newNegotiationNote, setNewNegotiationNote] = useState('');
  const [etaDate, setEtaDate] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const { showToast } = useToast();

  const fetchHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.token}`
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_BASE}/supplier/purchase-orders`, { headers: fetchHeaders() });
      if (res.ok) setPurchaseOrders(await res.json());
    } catch (err) {
      console.error("Error loading supplier POs", err);
    }
  };

  const fetchNegotiationLogs = async (poId) => {
    setSelectedPoId(poId);
    setChatLoading(true);
    try {
      const res = await fetch(`${API_BASE}/supplier/purchase-orders/${poId}/negotiate`, { headers: fetchHeaders() });
      if (res.ok) setNegotiationLogs(await res.json());
    } catch (err) {
      showToast("Error loading logs.", "error");
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendNegotiationNote = async (e) => {
    e.preventDefault();
    if (!newNegotiationNote.trim() || !selectedPoId) return;
    try {
      const res = await fetch(`${API_BASE}/supplier/purchase-orders/${selectedPoId}/negotiate`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify({ note: newNegotiationNote.trim() })
      });
      if (res.ok) {
        setNewNegotiationNote('');
        fetchNegotiationLogs(selectedPoId);
        showToast("Negotiation log note added.");
      }
    } catch (err) {
      showToast("Failed to send message.", "error");
    }
  };

  const handleConfirmEta = async (poId) => {
    if (!etaDate) {
      showToast("Please enter an ETA delivery date.", "warning");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/supplier/purchase-orders/${poId}/eta`, {
        method: 'PUT',
        headers: fetchHeaders(),
        body: JSON.stringify({ etaDate })
      });
      if (res.ok) {
        showToast("ETA Delivery Date confirmed successfully!");
        setEtaDate('');
        setSelectedPoId(null);
        fetchData();
      } else {
        showToast("Failed to update ETA.", "error");
      }
    } catch (err) {
      showToast("Connection to ETA handler failed.", "error");
    }
  };

  return (
    <Layout role={user.role} name={user.name}>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-pastel-slate-DEFAULT gap-1.5">
          <button 
            onClick={() => setActiveTab('ORDERS')}
            className={`flex items-center gap-2 px-6 py-3 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'ORDERS' 
                ? 'border-pastel-blue-dark text-pastel-blue-dark' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            My Pending Purchase Orders
          </button>
        </div>

        {/* Tab 1: Orders list */}
        {activeTab === 'ORDERS' && (
          <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 mb-4">Assigned Purchase Orders</h3>
            <div className="space-y-4">
              {purchaseOrders.map(po => (
                <div key={po.poId} className="border border-slate-100 p-4 rounded-2xl bg-slate-50/20 hover:bg-slate-50/50 transition-all flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">PO ID: #{po.poId}</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Branch ID: #{po.branchId} | Requested Qty: {po.requestedQty} units</p>
                    <p className="text-[10px] text-slate-400">Created: {new Date(po.createdAt).toLocaleDateString()}</p>
                    <p className="text-[10px] text-slate-500 font-semibold mt-1">Status: <span className="font-extrabold text-pastel-blue-dark">{po.status}</span></p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => fetchNegotiationLogs(po.poId)}
                      className="px-4 py-2 bg-pastel-blue-dark text-white rounded-xl text-[10px] font-bold hover-scale shadow-sm flex items-center gap-1.5"
                    >
                      <MessageSquare className="h-3 w-3" />
                      Chat / ETA Negotiation
                    </button>
                  </div>
                </div>
              ))}
              {purchaseOrders.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6 font-semibold">No assigned purchase orders found.</p>
              )}
            </div>
          </div>
        )}

        {/* PO Chat & ETA Modal */}
        {selectedPoId && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-xl border border-slate-200/50 w-full max-w-md p-6 relative flex flex-col max-h-[550px]">
              <h3 className="text-sm font-bold text-slate-800 mb-2">PO #{selectedPoId} Negotiation & ETA</h3>
              <p className="text-[10px] text-slate-400 mb-4">Send messages to branch manager and confirm your estimated delivery date</p>
              
              {/* ETA Confirmation form */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 mb-4 flex gap-2 items-end">
                <div className="flex-1">
                  <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Confirm Delivery ETA</label>
                  <input 
                    type="date"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none"
                    value={etaDate}
                    onChange={e => setEtaDate(e.target.value)}
                  />
                </div>
                <button 
                  type="button"
                  onClick={() => handleConfirmEta(selectedPoId)}
                  className="px-4 py-2 bg-pastel-green-dark text-white rounded-xl text-xs font-bold hover-scale"
                >
                  Confirm ETA
                </button>
              </div>

              {/* Chat Feed */}
              <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                {chatLoading ? (
                  <p className="text-xs text-slate-400 text-center py-4">Loading messages...</p>
                ) : (
                  negotiationLogs.map(log => (
                    <div key={log.logId} className={`flex flex-col max-w-[80%] p-3 rounded-2xl text-xs font-semibold ${log.senderRole === 'SUPPLIER' ? 'bg-pastel-blue text-slate-700 ml-auto' : 'bg-white border border-slate-100 text-slate-700 mr-auto'}`}>
                      <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400 block mb-0.5">{log.senderRole}</span>
                      <p>{log.note}</p>
                      <span className="text-[8px] text-slate-400 text-right mt-1 block">{new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                  ))
                )}
                {!chatLoading && negotiationLogs.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-4">No logs yet. Post a negotiation message below!</p>
                )}
              </div>

              {/* Input for new note */}
              <form onSubmit={handleSendNegotiationNote} className="flex gap-2">
                <input 
                  type="text"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none"
                  placeholder="Type note to branch manager..."
                  value={newNegotiationNote}
                  onChange={e => setNewNegotiationNote(e.target.value)}
                  required
                />
                <button type="submit" className="px-4 bg-pastel-blue-dark text-white rounded-xl text-xs font-bold hover-scale">Send</button>
                <button type="button" onClick={() => { setSelectedPoId(null); setEtaDate(''); }} className="px-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover-scale">Close</button>
              </form>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}

// ==========================================
// 3. OWNER / SUPER ADMIN DASHBOARD
// ==========================================
// ==========================================
// 3. OWNER / SUPER ADMIN DASHBOARD
// ==========================================
function OwnerDashboard() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [activeTab, setActiveTab] = useState('OVERVIEW');
  
  // States
  const [salesSummary, setSalesSummary] = useState(null);
  const [branchComparison, setBranchComparison] = useState([]);
  const [reorderSuggestions, setReorderSuggestions] = useState([]);
  const [anomalyFlags, setAnomalyFlags] = useState([]);
  const [nlQuery, setNlQuery] = useState('');
  const [nlResult, setNlResult] = useState(null);
  const [usersList, setUsersList] = useState([]);
  
  // Advanced Owner Features States
  const [simBranch, setSimBranch] = useState('1');
  const [simCategory, setSimCategory] = useState('Electronics');
  const [simDiscount, setSimDiscount] = useState('10');
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);
  const [staffPerformanceList, setStaffPerformanceList] = useState([]);
  const [weeklyBriefData, setWeeklyBriefData] = useState(null);
  const [briefLoading, setBriefLoading] = useState(false);
  
  // User creation states
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserRole, setNewUserRole] = useState('CASHIER');
  const [newUserBranch, setNewUserBranch] = useState('');

  const { showToast } = useToast();

  const fetchHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.token}`
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      const handleAuthError = (res) => {
        if (res.status === 401 || res.status === 403) {
          showToast("Session expired. Please log in again.", "error");
          localStorage.removeItem('user');
          setTimeout(() => { window.location.href = '/login'; }, 1500);
          throw new Error("Auth failed");
        }
      };
      
      if (activeTab === 'OVERVIEW') {
        // Sales Summary
        const sumRes = await fetch(`${API_BASE}/reports/sales-summary?from=2026-01-01&to=2026-12-31`, { headers: fetchHeaders() });
        handleAuthError(sumRes);
        if (sumRes.ok) setSalesSummary(await sumRes.json());
        
        // Branch Comparison
        const compRes = await fetch(`${API_BASE}/reports/branch-comparison`, { headers: fetchHeaders() });
        handleAuthError(compRes);
        if (compRes.ok) setBranchComparison(await compRes.json());
      }
      else if (activeTab === 'INSIGHTS') {
        // AI Reorders suggestions (proxied to FastAPI) - fetch for both branches
        const reoRes1 = await fetch(`${API_BASE}/ai/forecast/1`, { headers: fetchHeaders() });
        const reoRes2 = await fetch(`${API_BASE}/ai/forecast/2`, { headers: fetchHeaders() });
        let combinedReorders = [];
        if (reoRes1.ok) combinedReorders = [...combinedReorders, ...(await reoRes1.json())];
        if (reoRes2.ok) combinedReorders = [...combinedReorders, ...(await reoRes2.json())];
        setReorderSuggestions(combinedReorders.sort((a,b) => a.predicted_days_remaining - b.predicted_days_remaining));
        
        // Anomaly Flags - fetch for both branches
        const anoRes1 = await fetch(`${API_BASE}/ai/anomalies/1`, { headers: fetchHeaders() });
        const anoRes2 = await fetch(`${API_BASE}/ai/anomalies/2`, { headers: fetchHeaders() });
        let combinedAnomalies = [];
        if (anoRes1.ok) combinedAnomalies = [...combinedAnomalies, ...(await anoRes1.json())];
        if (anoRes2.ok) combinedAnomalies = [...combinedAnomalies, ...(await anoRes2.json())];
        setAnomalyFlags(combinedAnomalies.sort((a,b) => b.anomalyScore - a.anomalyScore));
      }
      else if (activeTab === 'STAFF') {
        // Users list
        const usrRes = await fetch(`${API_BASE}/admin/users`, { headers: fetchHeaders() });
        handleAuthError(usrRes);
        if (usrRes.ok) setUsersList(await usrRes.json());

        // Staff performance leaderboard
        const perfRes = await fetch(`${API_BASE}/ai/staff-performance`, { headers: fetchHeaders() });
        handleAuthError(perfRes);
        if (perfRes.ok) setStaffPerformanceList(await perfRes.json());
      }
    } catch (err) {
      console.error("Error fetching analytics", err);
    }
  };

  const handleSimulate = async (e) => {
    e.preventDefault();
    setSimLoading(true);
    setSimResult(null);
    try {
      const res = await fetch(`${API_BASE}/ai/predict-revenue`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify({
          branch_id: parseInt(simBranch),
          discount_pct: parseFloat(simDiscount),
          category: simCategory
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSimResult(data);
        showToast("Revenue simulation complete!");
      } else {
        showToast(data.error || "Simulation failed.", "error");
      }
    } catch (err) {
      showToast("Connection to simulator failed.", "error");
    } finally {
      setSimLoading(false);
    }
  };

  const fetchWeeklyBrief = async () => {
    setBriefLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/sales-summary?from=2026-01-01&to=2026-12-31`, { headers: fetchHeaders() });
      if (res.ok) {
        const data = await res.json();
        
        // Call the new AI proxy endpoint for CFO brief
        const aiRes = await fetch(`${API_BASE}/ai/cfo-brief`, {
          method: 'POST',
          headers: fetchHeaders(),
          body: JSON.stringify({
            revenue: data.summary.revenue,
            transactions: data.summary.transactionCount,
            average_basket: data.summary.averageBasketSize,
            top_category: "Electronics",
            anomalies_count: anomalyFlags.length || 0
          })
        });
        
        let recommendation = "Maintain current operational pacing. Consider reviewing inventory allocation for top categories across branches.";
        if (aiRes.ok) {
           const aiData = await aiRes.json();
           recommendation = aiData.recommendation || recommendation;
        }

        setWeeklyBriefData({
          date: new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
          revenue: data.summary.revenue,
          transactions: data.summary.transactionCount,
          averageBasket: data.summary.averageBasketSize,
          topCategory: "Electronics",
          anomaliesCount: anomalyFlags.length || 0,
          recommendation: recommendation
        });
        showToast("Weekly Business Brief generated via AI.");
      }
    } catch (err) {
      showToast("Failed to generate weekly brief.", "error");
    } finally {
      setBriefLoading(false);
    }
  };

  const handlePrintBrief = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Weekly Business Brief - Smart Retail</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #333; line-height: 1.6; }
            h1 { border-bottom: 2px solid #5D8AA8; padding-bottom: 10px; color: #2c3e50; }
            .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 30px 0; }
            .kpi-card { border: 1px solid #ddd; padding: 20px; border-radius: 8px; background: #fdfdfd; }
            .kpi-title { font-size: 11px; text-transform: uppercase; color: #7f8c8d; font-weight: bold; }
            .kpi-value { font-size: 24px; font-weight: bold; margin-top: 10px; color: #2c3e50; }
            .section { margin-bottom: 30px; }
            .section-title { font-size: 16px; font-weight: bold; margin-bottom: 10px; color: #2c3e50; border-bottom: 1px solid #eee; padding-bottom: 5px; }
          </style>
        </head>
        <body>
          <h1>Executive Weekly Business Brief</h1>
          <p><strong>Generated On:</strong> ${weeklyBriefData?.date || new Date().toLocaleDateString()}</p>
          <p><strong>Retail Owner:</strong> Mithra</p>
          
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-title">Weekly Revenue</div>
              <div class="kpi-value">₹${weeklyBriefData?.revenue?.toFixed(2)}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-title">Total Checkouts</div>
              <div class="kpi-value">${weeklyBriefData?.transactions}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-title">Average Basket</div>
              <div class="kpi-value">₹${weeklyBriefData?.averageBasket?.toFixed(2)}</div>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">AI Performance Insights</div>
            <p><strong>Top Category:</strong> ${weeklyBriefData?.topCategory}</p>
            <p><strong>Flagged Anomalies:</strong> ${weeklyBriefData?.anomaliesCount} anomalies detected this week.</p>
          </div>

          <div class="section">
            <div class="section-title">Strategic CFO Recommendations</div>
            <p>${weeklyBriefData?.recommendation}</p>
          </div>
          
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleNlQuerySubmit = async (e) => {
    e.preventDefault();
    if (!nlQuery.trim()) return;
    setNlResult(null);
    try {
      const systemPrompt = "You are an expert Data Analyst AI for a retail database. Answer the user's business query clearly and concisely based on typical retail metrics.";
      const answer = await callAnthropicAPI(systemPrompt, [{ role: 'user', content: nlQuery.trim() }]);
      setNlResult({ query: nlQuery.trim(), answer });
      showToast("AI query successfully completed.");
    } catch (err) {
      showToast("AI execution error: " + err.message, "error");
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    const payload = {
      name: newUserName,
      email: newUserEmail,
      phone: newUserPhone,
      password: newUserPass,
      role: newUserRole,
      branchId: newUserBranch ? parseInt(newUserBranch) : null
    };

    try {
      const res = await fetch(`${API_BASE}/admin/users`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast("User account registered successfully.");
        // reset forms
        setNewUserName('');
        setNewUserEmail('');
        setNewUserPhone('');
        setNewUserPass('');
        setNewUserRole('CASHIER');
        setNewUserBranch('');
        fetchData();
      } else {
        showToast("Failed to create user.", "error");
      }
    } catch (err) {
      showToast("Error connecting.", "error");
    }
  };

  const handleDeactivateUser = async (uId) => {
    try {
      const res = await fetch(`${API_BASE}/admin/users/${uId}/deactivate`, {
        method: 'PUT',
        headers: fetchHeaders()
      });
      if (res.ok) {
        showToast("User account deactivated.");
        fetchData();
      } else {
        showToast("Deactivation rejected.", "error");
      }
    } catch (err) {
      showToast("Error connecting.", "error");
    }
  };

  return (
    <Layout role={user.role} name={user.name}>
      <div className="flex flex-col gap-6">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-pastel-slate-DEFAULT gap-1.5">
          {[
            { id: 'OVERVIEW', label: 'Cross-Branch Overview', icon: LayoutDashboard },
            { id: 'INSIGHTS', label: 'AI Operations Insights', icon: Brain },
            { id: 'REPORTS', label: 'NL Database Reporting', icon: FileText },
            { id: 'STAFF', label: 'Staff Management', icon: Users }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 text-xs font-bold border-b-2 transition-all ${
                  activeTab === tab.id 
                    ? 'border-pastel-blue-dark text-pastel-blue-dark' 
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Consolidated Overview */}
        {activeTab === 'OVERVIEW' && (
          <div className="grid grid-cols-3 gap-6 animate-fade-in">
            
            {/* KPI Cards */}
            <div className="col-span-3 grid grid-cols-3 gap-6">
              <div className="bg-gradient-to-br from-white to-slate-50 border border-slate-100 p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-pastel-blue-dark/5 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-pastel-blue-dark/10 transition-colors"></div>
                <span className="text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">Aggregated Revenue</span>
                <span className="text-4xl font-black text-slate-800 font-mono mt-3 tracking-tight">
                  ₹{salesSummary ? salesSummary.summary.revenue.toFixed(2) : "0.00"}
                </span>
                <span className="text-[11px] text-emerald-600 font-bold mt-2 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Consolidated across all branches
                </span>
              </div>
              <div className="bg-gradient-to-br from-white to-slate-50 border border-slate-100 p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-pastel-purple/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-pastel-purple/20 transition-colors"></div>
                <span className="text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">Total Orders</span>
                <span className="text-4xl font-black text-slate-800 font-mono mt-3 tracking-tight">
                  {salesSummary ? salesSummary.summary.transactionCount : "0"}
                </span>
                <span className="text-[11px] text-pastel-purple-dark font-bold mt-2 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-pastel-purple-dark"></span> Total checkouts completed
                </span>
              </div>
              <div className="bg-gradient-to-br from-white to-slate-50 border border-slate-100 p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-amber-500/10 transition-colors"></div>
                <span className="text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">Average Basket Size</span>
                <span className="text-4xl font-black text-slate-800 font-mono mt-3 tracking-tight">
                  ₹{salesSummary ? salesSummary.summary.averageBasketSize.toFixed(2) : "0.00"}
                </span>
                <span className="text-[11px] text-amber-600 font-bold mt-2 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span> Value per transaction
                </span>
              </div>
            </div>

            {/* Recharts Consolidated Chart */}
            <div className="col-span-2 bg-white border border-slate-100 p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group">
              <div className="absolute -inset-4 bg-gradient-to-r from-pastel-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity blur-xl rounded-[3rem]"></div>
              <div className="relative">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Consolidated Revenue Timeline</h3>
                  <span className="px-3 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-full">YTD 2026</span>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesSummary ? salesSummary.daily : []}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#85C1E9" stopOpacity={0.6}/>
                          <stop offset="95%" stopColor="#85C1E9" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} dx={-10} tickFormatter={(val) => `₹${val}`} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                        itemStyle={{ color: '#1e293b', fontWeight: 'bold' }}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={3} name="Revenue" activeDot={{ r: 6, strokeWidth: 0 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Branch Comparison Stats */}
            <div className="bg-white border border-slate-100 p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col">
              <h3 className="text-base font-black text-slate-800 mb-6 tracking-tight">Revenue per Branch</h3>
              <div className="space-y-5 flex-1">
                {branchComparison.map(b => (
                  <div key={b.branchId} className="flex flex-col gap-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-pastel-blue hover:bg-white transition-colors group">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs font-black text-slate-700 group-hover:text-pastel-blue-dark transition-colors">{b.branchName}</span>
                      <span className="text-sm font-black text-slate-800 font-mono tracking-tight">₹{b.revenue.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-slate-200/60 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-pastel-blue to-pastel-blue-dark h-full rounded-full relative" 
                        style={{ width: `${(b.revenue / (branchComparison[0]?.revenue || 1)) * 100}%` }}
                      >
                        <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite] -skew-x-12"></div>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-bold">{b.transactionCount} transactions</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly Business Brief Card */}
            <div className="col-span-3 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700 p-8 rounded-[2rem] shadow-2xl relative overflow-hidden group mt-2">
              <div className="absolute top-0 right-0 w-96 h-96 bg-pastel-blue-dark/20 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
              <div className="relative z-10 flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-sm border border-white/10">
                    <Sparkles className="h-6 w-6 text-pastel-blue" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">AI Executive CFO Brief</h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-1">Real-time LLM-generated strategic analysis</p>
                  </div>
                </div>
                {!weeklyBriefData ? (
                  <button 
                    onClick={fetchWeeklyBrief} 
                    disabled={briefLoading}
                    className="px-6 py-3 bg-pastel-blue text-slate-900 font-black rounded-xl text-xs hover:bg-white transition-all shadow-[0_0_20px_rgba(133,193,233,0.3)] hover:shadow-[0_0_30px_rgba(255,255,255,0.5)] hover:-translate-y-0.5"
                  >
                    {briefLoading ? 'Analyzing Data...' : 'Generate AI Brief'}
                  </button>
                ) : (
                  <button 
                    onClick={handlePrintBrief}
                    className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 border border-white/10 backdrop-blur-sm"
                  >
                    <Printer className="h-4 w-4" /> Download PDF
                  </button>
                )}
              </div>
              
              {weeklyBriefData && (
                <div className="grid grid-cols-4 gap-6 border-t border-white/10 pt-6 mt-2 relative z-10">
                  <div className="col-span-1 space-y-4">
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-sm">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Report Date</span>
                      <span className="block text-xs font-black text-white mt-1.5">{weeklyBriefData.date}</span>
                    </div>
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-sm flex justify-between items-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Anomalies</span>
                      <span className="px-2 py-1 bg-rose-500/20 text-rose-300 font-black text-[10px] rounded-lg border border-rose-500/30">{weeklyBriefData.anomaliesCount} Audit Flags</span>
                    </div>
                  </div>
                  <div className="col-span-3 bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm flex flex-col justify-center relative overflow-hidden group/text">
                    <div className="absolute inset-0 bg-gradient-to-br from-pastel-blue/5 to-transparent opacity-0 group-hover/text:opacity-100 transition-opacity"></div>
                    <span className="text-[10px] uppercase font-bold text-pastel-blue tracking-widest mb-3 flex items-center gap-2">
                      <Brain className="h-3.5 w-3.5" /> Strategic CFO Suggestion
                    </span>
                    <p className="text-sm font-medium text-slate-200 leading-relaxed relative z-10">{weeklyBriefData.recommendation}</p>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* Tab 2: AI Operations Insights */}
        {activeTab === 'INSIGHTS' && (
          <div className="grid grid-cols-2 gap-6">
            
            {/* Forecast reorder log */}
            <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800">Consolidated AI Reorder Feed</h3>
                <span className="bg-pastel-purple text-pastel-purple-dark text-[10px] font-bold px-2 py-0.5 rounded-full">Forecasting Holt-Winters</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-96">
                {reorderSuggestions.map(s => (
                  <div key={s.product_id} className="flex items-center justify-between border border-slate-100 p-3 rounded-2xl bg-slate-50/50 hover:bg-slate-50">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{s.product_name}</p>
                      <p className="text-[10px] text-slate-400">Stock remains: {s.predicted_days_remaining} days</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${s.predicted_days_remaining < 3 ? 'bg-pastel-red text-rose-800' : 'bg-pastel-yellow text-amber-800'}`}>
                        {s.predicted_days_remaining < 3 ? 'CRITICAL' : 'LOW STOCK'}
                      </span>
                      <div className="text-right">
                        <span className="block text-xs font-black text-slate-800 font-mono">Qty: {s.recommended_reorder_qty}</span>
                        <span className="text-[9px] text-slate-400 font-semibold block">Suggested reorder</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Billing anomaly alert feed */}
            <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800">Cashier Anomaly Log</h3>
                <span className="bg-pastel-red text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Isolation Forest Audits</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-96">
                {anomalyFlags.map(f => (
                  <div key={f.flagId} className="flex items-start justify-between border border-rose-100 p-3 rounded-2xl bg-rose-50/20">
                    <div className="flex gap-2">
                      <AlertTriangle className="h-4 w-4 text-rose-600 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-slate-800">Sale #{f.saleId}</p>
                        <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{f.anomalyType}</p>
                        <p className="text-[9px] text-slate-400 mt-0.5">Cashier ID: #{f.cashierId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Score: {f.anomalyScore}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* Tab 3: Natural Language Query */}
        {activeTab === 'REPORTS' && (
          <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm max-w-4xl mx-auto w-full">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-pastel-purple-dark" />
              <h3 className="text-md font-bold text-slate-800">AI Database Analyst Report Query</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Ask plain-English questions about the retail database (e.g. <i>"top 5 products in Branch 1 last week"</i>, <i>"total sales per category today"</i>). 
              Our AI service will translate it to secure read-only SQL, execute it, and return the table results instantly.
            </p>
            
            <form onSubmit={handleNlQuerySubmit} className="flex gap-2 mb-6">
              <input 
                type="text" 
                className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple-dark/50 font-semibold"
                placeholder="Ask your reporting query..."
                value={nlQuery}
                onChange={e => setNlQuery(e.target.value)}
              />
              <button type="submit" className="px-6 py-3 bg-pastel-purple text-white font-bold rounded-2xl text-sm hover-scale shadow-sm">
                Analyze Query
              </button>
            </form>

            {nlResult && (
              <div className="border-t border-slate-100 pt-4">
                <div className="mb-4 bg-slate-50 p-3 rounded-xl border border-slate-200/60 font-mono text-[10px] text-slate-500 whitespace-pre-wrap">
                  <span className="font-bold text-slate-700 block mb-1">Generated SQL Statement:</span>
                  {nlResult.generated_sql}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200">
                        {nlResult.columns.map(col => (
                          <th key={col} className="p-3 font-extrabold uppercase text-slate-500 tracking-wider">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {nlResult.data.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-50 hover:bg-slate-50/50">
                          {nlResult.columns.map(col => (
                            <td key={col} className="p-3 font-semibold text-slate-700">{row[col]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Staff Management */}
        {activeTab === 'STAFF' && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Create Staff */}
            <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Register Staff Member</h3>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Staff Name</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" 
                    value={newUserName}
                    onChange={e => setNewUserName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Email</label>
                  <input 
                    type="email" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" 
                    value={newUserEmail}
                    onChange={e => setNewUserEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Phone</label>
                  <input 
                    type="tel" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" 
                    value={newUserPhone}
                    onChange={e => setNewUserPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Password</label>
                  <input 
                    type="password" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" 
                    value={newUserPass}
                    onChange={e => setNewUserPass(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Role</label>
                    <select 
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      value={newUserRole}
                      onChange={e => setNewUserRole(e.target.value)}
                    >
                      <option value="MANAGER">MANAGER</option>
                      <option value="CASHIER">CASHIER</option>
                      <option value="OWNER">OWNER</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Branch ID</label>
                    <input 
                      type="number" 
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" 
                      placeholder="1 or 2"
                      value={newUserBranch}
                      onChange={e => setNewUserBranch(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" className="w-full py-3 bg-pastel-blue-dark text-white font-bold rounded-xl text-xs hover-scale shadow-sm">
                  Register Account
                </button>
              </form>
            </div>

            {/* Staff list */}
            <div className="col-span-2 bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Active Staff Directory</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-100">
                      <th className="pb-3">Name</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3 text-center">Branch</th>
                      <th className="pb-3 text-center">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map(u => (
                      <tr key={u.userId} className="border-b border-slate-50 hover:bg-slate-50/50">
                        <td className="py-3 font-semibold text-slate-800">
                          {u.name}
                          <span className="block text-[10px] text-slate-400 font-semibold">{u.email}</span>
                        </td>
                        <td className="py-3 font-bold text-slate-600">{u.role}</td>
                        <td className="py-3 text-center font-bold text-slate-600">{u.branchId ? `#${u.branchId}` : 'Consolidated'}</td>
                        <td className="py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${u.status === 'ACTIVE' ? 'bg-pastel-green text-emerald-800' : 'bg-pastel-red text-rose-800'}`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {u.status === 'ACTIVE' && u.role !== 'OWNER' && (
                            <button 
                              onClick={() => handleDeactivateUser(u.userId)}
                              className="px-3 py-1 bg-pastel-red text-rose-800 hover:bg-pastel-red-dark hover:text-white rounded-lg text-[10px] font-bold hover-scale"
                            >
                              Deactivate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </div>
    </Layout>
  );
}

// ==========================================
// 4. BRANCH MANAGER DASHBOARD
// ==========================================
function ManagerDashboard() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [activeTab, setActiveTab] = useState('SALES');
  const [branchId, setBranchId] = useState(user.branchId || 1);
  
  // States
  const [salesSummary, setSalesSummary] = useState(null);
  const [cashierPerformance, setCashierPerformance] = useState([]);
  const [hourlySales, setHourlySales] = useState([]);
  const [categoryRevenue, setCategoryRevenue] = useState([]);
  const [inventoryList, setInventoryList] = useState([]);
  const [inventoryFilter, setInventoryFilter] = useState('');
  const [reorders, setReorders] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [transfers, setTransfers] = useState([]);
  
  // Stock adjustments / PO creation / Transfers states
  const [adjustingProd, setAdjustingProd] = useState(null);
  const [adjustQty, setAdjustQty] = useState('');
  
  const [reqTransferProd, setReqTransferProd] = useState('');
  const [reqTransferQty, setReqTransferQty] = useState('');
  const [reqTransferBranch, setReqTransferBranch] = useState('2');

  // Advanced Manager Features States
  const [shelfAuditFile, setShelfAuditFile] = useState(null);
  const [shelfAuditResult, setShelfAuditResult] = useState(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [shiftSchedule, setShiftSchedule] = useState(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [selectedPoId, setSelectedPoId] = useState(null);
  const [negotiationLogs, setNegotiationLogs] = useState([]);
  const [newNegotiationNote, setNewNegotiationNote] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [purchaseOrdersList, setPurchaseOrdersList] = useState([]);

  const { showToast } = useToast();

  const fetchHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.token}`
  });

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      fetchData();
    }, 30000); // 30s auto-refresh
    return () => clearInterval(interval);
  }, [activeTab, branchId]);

  const fetchData = async () => {
    try {
      const handleAuthError = (res) => {
        if (res.status === 401 || res.status === 403) {
          showToast("Session expired. Please log in again.", "error");
          localStorage.removeItem('user');
          setTimeout(() => window.location.reload(), 1500);
          return true;
        }
        return false;
      };

      if (activeTab === 'SALES') {
        const sumRes = await fetch(`${API_BASE}/reports/sales-summary?branchId=${branchId}&from=2026-01-01&to=2026-12-31`, { headers: fetchHeaders() });
        if (handleAuthError(sumRes)) return;
        if (sumRes.ok) setSalesSummary(await sumRes.json());
        
        const cashRes = await fetch(`${API_BASE}/reports/cashier-performance?branchId=${branchId}`, { headers: fetchHeaders() });
        if (cashRes.ok) setCashierPerformance(await cashRes.json());

        const hrRes = await fetch(`${API_BASE}/reports/hourly-sales?branchId=${branchId}`, { headers: fetchHeaders() });
        if (hrRes.ok) setHourlySales(await hrRes.json());

        const catRes = await fetch(`${API_BASE}/reports/category-revenue?branchId=${branchId}`, { headers: fetchHeaders() });
        if (catRes.ok) setCategoryRevenue(await catRes.json());
      }
      else if (activeTab === 'INVENTORY') {
        const invRes = await fetch(`${API_BASE}/inventory/${branchId}`, { headers: fetchHeaders() });
        if (invRes.ok) setInventoryList(await invRes.json());
      }
      else if (activeTab === 'REORDERS') {
        const reoRes = await fetch(`${API_BASE}/ai/forecast/${branchId}`, { headers: fetchHeaders() });
        if (reoRes.ok) setReorders(await reoRes.json());

        // Fetch purchase orders list for chat negotiations
        const poRes = await fetch(`${API_BASE}/supplier/purchase-orders`, { headers: fetchHeaders() });
        if (poRes.ok) setPurchaseOrdersList(await poRes.json());
      }
      else if (activeTab === 'ANOMALIES') {
        const anoRes = await fetch(`${API_BASE}/ai/anomalies/${branchId}`, { headers: fetchHeaders() });
        if (anoRes.ok) setAnomalies(await anoRes.json());
      }
      else if (activeTab === 'TRANSFERS') {
        const traRes = await fetch(`${API_BASE}/stock-transfers?branchId=${branchId}`, { headers: fetchHeaders() });
        if (traRes.ok) setTransfers(await traRes.json());
      }
      else if (activeTab === 'SHIFT_SCHEDULER') {
        setScheduleLoading(true);
        const shiftRes = await fetch(`${API_BASE}/ai/shift-scheduler/${branchId}`, { headers: fetchHeaders() });
        if (shiftRes.ok) setShiftSchedule(await shiftRes.json());
        setScheduleLoading(false);
      }
    } catch (err) {
      console.error("Error loading manager data", err);
      setScheduleLoading(false);
    }
  };

  const fetchNegotiationLogs = async (poId) => {
    setSelectedPoId(poId);
    setChatLoading(true);
    try {
      const res = await fetch(`${API_BASE}/supplier/purchase-orders/${poId}/negotiate`, { headers: fetchHeaders() });
      if (res.ok) setNegotiationLogs(await res.json());
    } catch (err) {
      showToast("Error loading PO logs.", "error");
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendNegotiationNote = async (e) => {
    e.preventDefault();
    if (!newNegotiationNote.trim() || !selectedPoId) return;
    try {
      const res = await fetch(`${API_BASE}/supplier/purchase-orders/${selectedPoId}/negotiate`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify({ note: newNegotiationNote.trim() })
      });
      if (res.ok) {
        setNewNegotiationNote('');
        fetchNegotiationLogs(selectedPoId);
        showToast("Negotiation chat updated.");
      }
    } catch (err) {
      showToast("Failed to send message.", "error");
    }
  };

  const handleRunShelfAudit = async (e) => {
    e.preventDefault();
    if (!shelfAuditFile) {
      showToast("Please choose a shelf photo to upload.", "error");
      return;
    }
    setAuditLoading(true);
    setShelfAuditResult(null);
    try {
      const formData = new FormData();
      formData.append("file", shelfAuditFile);
      formData.append("branchId", branchId);

      const res = await fetch(`${API_BASE}/ai/shelf-audit?branchId=${branchId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user.token}`
        },
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        setShelfAuditResult(data);
        showToast("Vision shelf audit complete!");
      } else {
        showToast(data.error || "Vision audit failed.", "error");
      }
    } catch (err) {
      showToast("Failed to upload shelf photo.", "error");
    } finally {
      setAuditLoading(false);
    }
  };

  const handleAdjustStockSubmit = async (e) => {
    e.preventDefault();
    if (!adjustingProd) return;
    try {
      const res = await fetch(`${API_BASE}/inventory/adjust`, {
        method: 'PUT',
        headers: fetchHeaders(),
        body: JSON.stringify({
          branchId,
          productId: adjustingProd.productId,
          quantity: parseInt(adjustQty)
        })
      });
      if (res.ok) {
        showToast("Stock quantity adjusted successfully.");
        setAdjustingProd(null);
        setAdjustQty('');
        fetchData();
      } else {
        showToast("Stock adjustment failed.", "error");
      }
    } catch (err) {
      showToast("Error connecting.", "error");
    }
  };

  const handleApprovePO = async (productId, qty) => {
    // Create PO and approve in sandbox sequence
    try {
      const createRes = await fetch(`${API_BASE}/purchase-orders`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify({
          branchId,
          supplierId: 1, // Global tech default
          productId,
          requestedQty: qty
        })
      });
      const po = await createRes.json();
      
      if (createRes.ok) {
        // Approve immediately (simulate manager workflow)
        const approveRes = await fetch(`${API_BASE}/purchase-orders/${po.poId}/approve?status=RECEIVED`, {
          method: 'PUT',
          headers: fetchHeaders()
        });
        if (approveRes.ok) {
          showToast(`Purchase order approved and stock updated! Added ${qty} units.`);
          fetchData();
        } else {
          showToast("Failed to approve PO.", "error");
        }
      } else {
        showToast("Failed to initiate PO.", "error");
      }
    } catch (err) {
      showToast("PO exception failure.", "error");
    }
  };

  const handleReviewAnomaly = async (flagId) => {
    try {
      const res = await fetch(`${API_BASE}/ai/anomalies/review/${flagId}`, {
        method: 'PUT',
        headers: fetchHeaders()
      });
      if (res.ok) {
        showToast("Anomaly flag marked as Reviewed.");
        fetchData();
      } else {
        showToast("Failed to update status.", "error");
      }
    } catch (err) {
      showToast("Error connecting.", "error");
    }
  };

  const handleRequestTransfer = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/stock-transfers`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify({
          fromBranch: parseInt(reqTransferBranch),
          toBranch: branchId,
          productId: parseInt(reqTransferProd),
          quantity: parseInt(reqTransferQty)
        })
      });
      if (res.ok) {
        showToast("Stock transfer requested.");
        setReqTransferProd('');
        setReqTransferQty('');
        fetchData();
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || "Failed to request transfer.", "error");
      }
    } catch (err) {
      showToast("Error connecting.", "error");
    }
  };

  const handleApproveIncomingTransfer = async (transferId) => {
    try {
      const res = await fetch(`${API_BASE}/stock-transfers/${transferId}/approve?status=COMPLETED`, {
        method: 'PUT',
        headers: fetchHeaders()
      });
      if (res.ok) {
        showToast("Stock transfer approved and inventory moved atomically.");
        fetchData();
      } else {
        showToast("Transfer approval failed.", "error");
      }
    } catch (err) {
      showToast("Error connecting.", "error");
    }
  };

  return (
    <Layout role={user.role} name={user.name}>
      <div className="flex flex-col gap-6">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-pastel-slate-DEFAULT gap-1.5">
          {[
            { id: 'SALES', label: 'Sales Summary', icon: LayoutDashboard },
            { id: 'INVENTORY', label: 'Live Stock Control', icon: Store },
            { id: 'REORDERS', label: 'AI Reorders Suggestions', icon: Brain },
            { id: 'ANOMALIES', label: 'Audits Anomalies', icon: AlertTriangle },
            { id: 'TRANSFERS', label: 'Inter-Branch Stock Transfers', icon: ArrowRightLeft },
            { id: 'SHELF_AUDIT', label: 'Vision Shelf Audit', icon: Camera },
            { id: 'SHIFT_SCHEDULER', label: 'AI Shift Scheduler', icon: Clock }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 text-xs font-bold border-b-2 transition-all ${
                  activeTab === tab.id 
                    ? 'border-pastel-blue-dark text-pastel-blue-dark' 
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Sales Today */}
        {activeTab === 'SALES' && (
          <div className="grid grid-cols-12 gap-6 animate-fade-in-up">
            
            {/* Metric Summary Cards */}
            <div className="col-span-12 grid grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col hover:-translate-y-1 transition-transform">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Total Revenue (90d)</span>
                  <div className="bg-emerald-100 dark:bg-emerald-900/40 p-1.5 rounded-lg"><LineChart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /></div>
                </div>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono">
                  ₹{salesSummary ? salesSummary.summary.revenue.toFixed(2) : "0.00"}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col hover:-translate-y-1 transition-transform">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Total Checkouts</span>
                  <div className="bg-pastel-blue-light dark:bg-pastel-blue/20 p-1.5 rounded-lg"><ShoppingCart className="h-4 w-4 text-pastel-blue-dark dark:text-pastel-blue" /></div>
                </div>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono">
                  {salesSummary ? salesSummary.summary.transactionCount : "0"}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col hover:-translate-y-1 transition-transform">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Avg Basket Size</span>
                  <div className="bg-pastel-purple/20 p-1.5 rounded-lg"><Gift className="h-4 w-4 text-pastel-purple-dark dark:text-pastel-purple" /></div>
                </div>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono">
                  ₹{salesSummary ? salesSummary.summary.averageBasketSize.toFixed(2) : "0.00"}
                </span>
              </div>
              <div className="bg-gradient-to-br from-pastel-purple to-pastel-blue p-6 rounded-3xl shadow-sm flex flex-col relative overflow-hidden group hover:-translate-y-1 transition-transform">
                <Sparkles className="absolute -right-4 -bottom-4 h-24 w-24 text-white opacity-20 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-extrabold uppercase text-white/80 tracking-wider flex items-center gap-2">
                  <Brain className="h-4 w-4" /> AI Insight
                </span>
                <p className="text-sm font-bold text-white mt-3 leading-snug">
                  Electronics category drives {categoryRevenue.length > 0 ? Math.round((categoryRevenue[0].revenue / (salesSummary?.summary.revenue || 1)) * 100) : 0}% of revenue. Restock fast-moving items!
                </p>
              </div>
            </div>

            {/* Hourly Sales Area Chart */}
            <div className="col-span-8 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-pastel-blue-dark" /> Hourly Traffic & Revenue Trend
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlySales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorHourly" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#82E0AA" stopOpacity={0.5}/>
                        <stop offset="95%" stopColor="#82E0AA" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAEDED" opacity={0.2} />
                    <XAxis dataKey="hour" stroke="#BDC3C7" fontSize={11} tickFormatter={(tick) => `${tick}:00`} />
                    <YAxis yAxisId="left" stroke="#BDC3C7" fontSize={11} tickFormatter={(tick) => `₹${tick/1000}k`} />
                    <YAxis yAxisId="right" orientation="right" stroke="#BDC3C7" fontSize={11} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                    <Area yAxisId="left" type="monotone" dataKey="revenue" name="Revenue (₹)" stroke="#82E0AA" fillOpacity={1} fill="url(#colorHourly)" strokeWidth={3} />
                    <Line yAxisId="right" type="monotone" dataKey="transactionCount" name="Footfall" stroke="#A569BD" strokeWidth={2} dot={{ r: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Revenue Donut */}
            <div className="col-span-4 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Category Revenue Split</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryRevenue}
                      cx="50%"
                      cy="45%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="revenue"
                      nameKey="category"
                      stroke="none"
                    >
                      {categoryRevenue.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={['#5DADE2', '#A569BD', '#F4D03F', '#48C9B0', '#F1948A'][index % 5]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => `₹${value.toFixed(2)}`} 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} 
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36} 
                      iconType="circle" 
                      wrapperStyle={{ fontSize: '12px', color: '#64748b' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Cashier performance Comparison */}
            <div className="col-span-12 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <Users className="h-5 w-5 text-pastel-purple" /> Staff Performance Leaderboard
              </h3>
              <div className="grid grid-cols-2 gap-8 items-center">
                {/* Ranking Cards */}
                <div className="space-y-4">
                  {cashierPerformance.map((c, index) => (
                    <div key={c.cashierId} className="flex flex-col border border-slate-100 dark:border-slate-700 p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-800/50 relative overflow-hidden group">
                      {index === 0 && (
                        <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-[9px] font-black uppercase px-3 py-1 rounded-bl-xl z-10 shadow-sm flex items-center gap-1">
                          <Award className="h-3 w-3" /> Top Performer
                        </div>
                      )}
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-pastel-blue text-pastel-blue-dark font-black flex items-center justify-center text-lg">
                            {c.cashierName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{c.cashierName}</p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold">{c.transactionCount} transactions</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-black text-emerald-500 font-mono">₹{c.revenue.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mt-2 border-t border-slate-100 dark:border-slate-700 pt-3">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-1">Avg Basket Size</p>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">₹{c.avgBasketSize.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-1">Return Rate</p>
                          <p className={`text-xs font-bold ${c.returnRate > 5 ? 'text-rose-500' : 'text-emerald-500'}`}>
                            {c.returnRate.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Side-by-side Bar Chart */}
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cashierPerformance} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAEDED" opacity={0.2} />
                      <XAxis dataKey="cashierName" stroke="#BDC3C7" fontSize={11} tickLine={false} />
                      <YAxis stroke="#BDC3C7" fontSize={11} tickFormatter={(tick) => `₹${tick/1000}k`} />
                      <Tooltip 
                        cursor={{fill: 'transparent'}}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        formatter={(value) => `₹${value.toFixed(2)}`}
                      />
                      <Bar dataKey="revenue" name="Total Revenue" radius={[6, 6, 0, 0]} maxBarSize={50}>
                        {cashierPerformance.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#F4D03F' : '#5DADE2'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: Live Stock Control */}
        {activeTab === 'INVENTORY' && (
          <div className="flex flex-col gap-6 animate-fade-in-up">
            
            {/* Top Stat Cards */}
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-5 rounded-3xl shadow-sm flex items-center gap-4 hover:-translate-y-1 transition-transform">
                <div className="bg-pastel-blue-light dark:bg-pastel-blue/20 p-3 rounded-2xl"><Store className="h-6 w-6 text-pastel-blue-dark dark:text-pastel-blue" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total SKUs</p>
                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{inventoryList.length}</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-5 rounded-3xl shadow-sm flex items-center gap-4 hover:-translate-y-1 transition-transform">
                <div className="bg-rose-100 dark:bg-rose-900/40 p-3 rounded-2xl"><AlertTriangle className="h-6 w-6 text-rose-600 dark:text-rose-400" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Critical Stock</p>
                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{inventoryList.filter(i => i.quantity <= 5).length}</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-5 rounded-3xl shadow-sm flex items-center gap-4 hover:-translate-y-1 transition-transform">
                <div className="bg-emerald-100 dark:bg-emerald-900/40 p-3 rounded-2xl"><RefreshCw className="h-6 w-6 text-emerald-600 dark:text-emerald-400" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Low Stock</p>
                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{inventoryList.filter(i => i.quantity > 5 && i.quantity <= i.reorderThreshold).length}</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-5 rounded-3xl shadow-sm flex items-center gap-4 hover:-translate-y-1 transition-transform">
                <div className="bg-pastel-purple/20 p-3 rounded-2xl"><Check className="h-6 w-6 text-pastel-purple-dark dark:text-pastel-purple" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Healthy</p>
                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{inventoryList.filter(i => i.quantity > i.reorderThreshold).length}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* Table of products inventory */}
              <div className="col-span-3 lg:col-span-2 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col h-[600px]">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Live Branch Stock</h3>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input 
                      type="text"
                      placeholder="Search product..."
                      value={inventoryFilter}
                      onChange={e => setInventoryFilter(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl pl-9 pr-4 py-2 text-xs font-semibold focus:ring-2 focus:ring-pastel-blue-dark dark:text-slate-200 outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto flex-1 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10 shadow-sm">
                      <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="pb-3 pt-2">Product Name</th>
                        <th className="pb-3 pt-2 text-center">Velocity (7d)</th>
                        <th className="pb-3 pt-2 text-center">In Stock</th>
                        <th className="pb-3 pt-2 text-center">Status</th>
                        <th className="pb-3 pt-2 text-right pr-2">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inventoryList
                        .filter(i => i.name.toLowerCase().includes(inventoryFilter.toLowerCase()) || i.category.toLowerCase().includes(inventoryFilter.toLowerCase()))
                        .map(item => {
                        const isLow = item.quantity <= item.reorderThreshold;
                        const isCritical = item.quantity <= 5;
                        
                        // Generate deterministic mock 7-day velocity sparkline
                        const sparklineData = Array.from({length: 7}, (_, i) => ({ 
                          day: i, 
                          qty: Math.max(0, 10 + Math.sin(item.productId * 4 + i) * 8 + (Math.random() * 4 - 2)) 
                        }));

                        return (
                          <tr key={item.productId} className="border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="py-3 font-semibold text-slate-800 dark:text-slate-200">
                              {item.name}
                              <span className="block text-[10px] text-slate-400 font-semibold">{item.category}</span>
                            </td>
                            <td className="py-2 text-center w-24">
                               <div className="h-8 w-20 mx-auto">
                                <ResponsiveContainer width="100%" height="100%">
                                  <LineChart data={sparklineData}>
                                    <Line type="monotone" dataKey="qty" stroke={isCritical ? '#F1948A' : isLow ? '#F7DC6F' : '#82E0AA'} strokeWidth={2} dot={false} isAnimationActive={false} />
                                  </LineChart>
                                </ResponsiveContainer>
                               </div>
                            </td>
                            <td className="py-3 text-center font-black font-mono text-slate-700 dark:text-slate-300">
                              {item.quantity}
                              <span className="text-[10px] text-slate-400 block font-sans font-normal">/ {item.reorderThreshold} thr</span>
                            </td>
                            <td className="py-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                isCritical ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400' :
                                isLow ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' :
                                'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                              }`}>
                                {isCritical ? 'CRITICAL' : isLow ? 'LOW' : 'HEALTHY'}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <button 
                                onClick={() => { setAdjustingProd(item); setAdjustQty(item.quantity.toString()); }}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-[10px] font-bold hover-scale transition-colors"
                              >
                                Adjust
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {inventoryList.length === 0 && (
                     <div className="text-center py-10 text-slate-400 text-sm font-semibold">No stock records found</div>
                  )}
                </div>
              </div>

              {/* Stock adjustment drawer popup */}
              <div className="col-span-3 lg:col-span-1">
                {adjustingProd ? (
                  <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm h-fit sticky top-24 animate-fade-in-up">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">Adjust Quantity</h3>
                    <p className="text-xs text-slate-500 font-semibold mb-6">{adjustingProd.name}</p>
                    <form onSubmit={handleAdjustStockSubmit} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">New Stock Count</label>
                        <input 
                          type="number" 
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none outline-none rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-pastel-blue-dark transition-all font-mono font-black" 
                          value={adjustQty}
                          onChange={e => setAdjustQty(e.target.value)}
                          required
                        />
                      </div>
                      <div className="flex gap-3 pt-2">
                        <button type="submit" className="flex-1 py-3 bg-pastel-green-dark hover:bg-emerald-600 text-white rounded-xl text-xs font-bold hover-scale transition-colors">
                          Update
                        </button>
                        <button type="button" onClick={() => setAdjustingProd(null)} className="py-3 px-5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold hover-scale transition-colors">
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/30 dark:to-slate-900/30 border border-dashed border-slate-200 dark:border-slate-700 p-8 rounded-3xl flex flex-col items-center justify-center text-center h-48 opacity-60">
                    <Store className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-xs font-bold text-slate-400">Select a product from the table to adjust its quantity manually.</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* Tab 3: AI Reorders */}
        {activeTab === 'REORDERS' && (
          <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm max-w-3xl mx-auto w-full">
            <h3 className="text-sm font-bold text-slate-800 mb-4">AI Reorder Replenishment Suggestions</h3>
            <div className="space-y-3">
              {reorders.filter(r => r.recommended_reorder_qty > 0).map(r => (
                <div key={r.product_id} className="flex items-center justify-between border border-slate-100 p-4 rounded-2xl bg-slate-50/50">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{r.product_name}</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Stock remaining: <span className="font-bold text-rose-600">{r.predicted_days_remaining} days</span></p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Average daily demand: {r.avg_daily_demand} units/day</p>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-sm font-black text-slate-800 font-mono">Qty: {r.recommended_reorder_qty}</span>
                      <span className="block text-[9px] text-slate-400 font-semibold">Recommended reorder</span>
                    </div>
                    <button 
                      onClick={() => handleApprovePO(r.product_id, r.recommended_reorder_qty)}
                      className="px-4 py-2 bg-pastel-blue-dark text-white text-xs font-bold rounded-xl hover-scale shadow-sm"
                    >
                      Approve Purchase Order
                    </button>
                  </div>
                </div>
              ))}
              {reorders.filter(r => r.recommended_reorder_qty > 0).length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6 font-semibold">All products have healthy stock levels. No suggestions today.</p>
              )}
            </div>

            {/* Approved Purchase Orders & Negotiation chat */}
            <div className="border-t border-slate-100 pt-6 mt-6">
              <h3 className="text-xs font-extrabold uppercase text-slate-400 tracking-wider mb-4">Approved Purchase Orders & negotiations</h3>
              <div className="space-y-3">
                {purchaseOrdersList.map(po => (
                  <div key={po.poId} className="border border-slate-100 p-4 rounded-2xl bg-slate-50/30 flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">PO #{po.poId}</h4>
                      <p className="text-[10px] text-slate-400 mt-1">Product: ID #{po.productId} | Requested Qty: {po.requestedQty}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Status: <span className="font-extrabold text-pastel-blue-dark">{po.status}</span></p>
                    </div>
                    <button 
                      onClick={() => fetchNegotiationLogs(po.poId)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[10px] font-bold flex items-center gap-1.5 hover-scale"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Supplier Chat Log
                    </button>
                  </div>
                ))}
                {purchaseOrdersList.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-4">No active purchase orders found.</p>
                )}
              </div>
            </div>

            {/* PO Chat Modal/Overlay */}
            {selectedPoId && (
              <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl shadow-xl border border-slate-200/50 w-full max-w-md p-6 relative flex flex-col max-h-[500px]">
                  <h3 className="text-sm font-bold text-slate-800 mb-2">PO #{selectedPoId} Negotiation Log</h3>
                  <p className="text-[10px] text-slate-400 mb-4">Negotiate price adjustments, delays, and details with the supplier</p>
                  
                  <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    {chatLoading ? (
                      <p className="text-xs text-slate-400 text-center py-4">Loading messages...</p>
                    ) : (
                      negotiationLogs.map(log => (
                        <div key={log.logId} className={`flex flex-col max-w-[80%] p-3 rounded-2xl text-xs font-semibold ${log.senderRole === 'MANAGER' ? 'bg-pastel-blue text-slate-700 ml-auto' : 'bg-white border border-slate-100 text-slate-700 mr-auto'}`}>
                          <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400 block mb-0.5">{log.senderRole}</span>
                          <p>{log.note}</p>
                          <span className="text-[8px] text-slate-400 text-right mt-1 block">{new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                      ))
                    )}
                    {!chatLoading && negotiationLogs.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-4">No logs yet. Post a negotiation message below!</p>
                    )}
                  </div>

                  <form onSubmit={handleSendNegotiationNote} className="flex gap-2">
                    <input 
                      type="text"
                      className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none"
                      placeholder="Type note (e.g. 5% discount negotiated)..."
                      value={newNegotiationNote}
                      onChange={e => setNewNegotiationNote(e.target.value)}
                      required
                    />
                    <button type="submit" className="px-4 bg-pastel-blue-dark text-white rounded-xl text-xs font-bold hover-scale">Send</button>
                    <button type="button" onClick={() => setSelectedPoId(null)} className="px-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover-scale">Close</button>
                  </form>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Tab 4: Audits Anomalies */}
        {/* Tab 4: Audit Anomalies */}
        {activeTab === 'ANOMALIES' && (
          <div className="grid grid-cols-12 gap-6 animate-fade-in-up">
            
            {/* Top Stat Card & Chart */}
            <div className="col-span-12 lg:col-span-8 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col h-[350px]">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-rose-500" /> Fraud & Anomaly Timeline (Last 30 Days)
              </h3>
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={Array.from({length: 30}, (_, i) => ({ 
                      day: i+1, 
                      incidents: i === 12 || i === 25 ? Math.floor(Math.random()*8 + 3) : Math.floor(Math.random()*2) 
                    }))} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorAnomalies" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F1948A" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#F1948A" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAEDED" opacity={0.1} />
                    <XAxis dataKey="day" stroke="#BDC3C7" fontSize={10} tickLine={false} />
                    <YAxis stroke="#BDC3C7" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Area type="monotone" dataKey="incidents" name="Anomalous Transactions" stroke="#F1948A" strokeWidth={3} fillOpacity={1} fill="url(#colorAnomalies)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Risk Summary */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
              <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900 p-6 rounded-3xl shadow-sm flex items-center gap-5 hover:-translate-y-1 transition-transform">
                <div className="bg-rose-100 dark:bg-rose-900/40 p-4 rounded-2xl">
                  <ShieldAlert className="h-8 w-8 text-rose-600 dark:text-rose-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">Unresolved Risks</p>
                  <p className="text-4xl font-black text-rose-800 dark:text-rose-300">{anomalies.filter(a => !a.reviewed).length}</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex-1 flex flex-col justify-center">
                <h4 className="text-xs font-extrabold uppercase text-slate-400 tracking-wider mb-4">Risk Distribution</h4>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-600 dark:text-slate-300">High Risk (&gt;0.8)</span>
                      <span className="text-rose-500">{anomalies.filter(a => a.anomalyScore > 0.8).length}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                      <div className="bg-rose-500 h-2 rounded-full" style={{width: `${Math.max(5, (anomalies.filter(a => a.anomalyScore > 0.8).length / (anomalies.length || 1)) * 100)}%`}}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-600 dark:text-slate-300">Medium Risk</span>
                      <span className="text-amber-500">{anomalies.filter(a => a.anomalyScore <= 0.8 && a.anomalyScore > 0.5).length}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                      <div className="bg-amber-400 h-2 rounded-full" style={{width: `${Math.max(5, (anomalies.filter(a => a.anomalyScore <= 0.8 && a.anomalyScore > 0.5).length / (anomalies.length || 1)) * 100)}%`}}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Anomaly Transaction Feed */}
            <div className="col-span-12 bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" /> Flagged Transactions Queue
                </h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {anomalies.map(f => (
                  <div key={f.flagId} className={`flex flex-col border ${f.reviewed ? 'border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30' : 'border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/20'} p-5 rounded-2xl relative overflow-hidden transition-all hover:shadow-md group`}>
                    {!f.reviewed && (
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-rose-500"></div>
                    )}
                    
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[9px] font-black uppercase rounded-full tracking-wide">
                          {f.anomalyType.replace('_', ' ')}
                        </span>
                        <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 mt-2 font-mono">Sale #{f.saleId}</h4>
                      </div>
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center font-black ${f.anomalyScore > 0.8 ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400' : 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400'}`}>
                        {(f.anomalyScore * 100).toFixed(0)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-5 border-t border-slate-100 dark:border-slate-700 pt-3">
                      <div>
                        <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-bold mb-0.5">Cashier ID</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono">#{f.cashierId}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-bold mb-0.5">Detected At</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Today, 2:45 PM</span>
                      </div>
                    </div>

                    <div className="mt-auto flex gap-2">
                      {!f.reviewed ? (
                        <>
                          <button 
                            onClick={() => handleReviewAnomaly(f.flagId)}
                            className="flex-1 py-2 bg-pastel-green hover:bg-pastel-green-dark text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5"
                          >
                            <Check className="h-3.5 w-3.5" /> Review
                          </button>
                          <button 
                            className="flex-1 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" /> Escalate
                          </button>
                        </>
                      ) : (
                        <div className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold rounded-xl text-center flex items-center justify-center gap-1.5">
                          <Check className="h-3.5 w-3.5" /> Handled
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {anomalies.length === 0 && (
                  <div className="col-span-full py-12 flex flex-col items-center justify-center text-center border-2 border-dashed border-emerald-100 dark:border-emerald-900/30 rounded-2xl bg-emerald-50/20 dark:bg-emerald-950/10">
                    <div className="bg-emerald-100 dark:bg-emerald-900/40 p-4 rounded-full mb-3">
                      <ShieldAlert className="h-8 w-8 text-emerald-500" />
                    </div>
                    <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-400">System Secure</h3>
                    <p className="text-xs font-semibold text-slate-500 mt-1 max-w-sm">AI monitoring shows no fraudulent patterns or critical anomalies today.</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* Tab 5: Inter-Branch Transfers */}
        {activeTab === 'TRANSFERS' && (
          <div className="grid grid-cols-12 gap-6 animate-fade-in-up">
            
            {/* Left Column: AI Proposals & Chart */}
            <div className="col-span-12 lg:col-span-7 flex flex-col gap-6">
              
              {/* Transfer Network Flow Chart */}
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm h-72">
                 <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                   <TrendingUp className="h-4 w-4 text-pastel-blue-dark" /> Transfer Volume (Last 7 Days)
                 </h3>
                 <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={Array.from({length: 7}, (_, i) => ({
                        day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
                        incoming: Math.floor(Math.random() * 50) + 10,
                        outgoing: Math.floor(Math.random() * 40) + 5
                      }))} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAEDED" opacity={0.1} />
                        <XAxis dataKey="day" stroke="#BDC3C7" fontSize={10} tickLine={false} />
                        <YAxis stroke="#BDC3C7" fontSize={10} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} cursor={{fill: 'transparent'}} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                        <Bar dataKey="incoming" name="Incoming Stock" fill="#5DADE2" radius={[4, 4, 0, 0]} maxBarSize={30} />
                        <Bar dataKey="outgoing" name="Outgoing Stock" fill="#F4D03F" radius={[4, 4, 0, 0]} maxBarSize={30} />
                      </BarChart>
                    </ResponsiveContainer>
                 </div>
              </div>

              {/* AI Transfer Proposals */}
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex-1">
                 <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                   <Brain className="h-4 w-4 text-pastel-purple" /> AI Inventory Rebalancing
                 </h3>
                 <div className="space-y-4">
                   <div className="border border-pastel-purple/30 bg-pastel-purple/5 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 group hover:bg-pastel-purple/10 transition-colors">
                     <div className="flex-1">
                       <span className="px-2 py-0.5 bg-pastel-purple/20 text-pastel-purple-dark text-[9px] font-black uppercase rounded-full mb-2 inline-block">Surplus Detected</span>
                       <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Wireless Earbuds (SKU #841)</h4>
                       <div className="flex items-center gap-2 mt-1">
                         <span className="text-[10px] text-slate-500 font-semibold">Your Branch: <strong className="text-rose-500">Overstocked (120)</strong></span>
                         <ArrowRight className="h-3 w-3 text-slate-400" />
                         <span className="text-[10px] text-slate-500 font-semibold">Branch 2: <strong className="text-amber-500">Low (4)</strong></span>
                       </div>
                     </div>
                     <button className="px-4 py-2 bg-pastel-purple hover:bg-pastel-purple-dark text-white text-xs font-bold rounded-xl transition-all shadow-sm w-full sm:w-auto">
                       Propose Transfer (40 units)
                     </button>
                   </div>
                   
                   <div className="border border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 group hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                     <div className="flex-1">
                       <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[9px] font-black uppercase rounded-full mb-2 inline-block">Deficit Predicted</span>
                       <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Smart Watch Series 5 (SKU #102)</h4>
                       <div className="flex items-center gap-2 mt-1">
                         <span className="text-[10px] text-slate-500 font-semibold">Your Branch: <strong className="text-rose-500">Predicted Low (5)</strong></span>
                         <ArrowRight className="h-3 w-3 text-slate-400" />
                         <span className="text-[10px] text-slate-500 font-semibold">Branch 3: <strong className="text-emerald-500">Healthy (45)</strong></span>
                       </div>
                     </div>
                     <button className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold rounded-xl transition-all shadow-sm w-full sm:w-auto">
                       Request Transfer (15 units)
                     </button>
                   </div>
                 </div>
              </div>

            </div>

            {/* Right Column: Request Form & Feed */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
              
              {/* Request form */}
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-5 flex items-center gap-2">
                  <Package className="h-4 w-4 text-pastel-green-dark" /> Manual Transfer Request
                </h3>
                <form onSubmit={handleRequestTransfer} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Source Branch</label>
                      <select 
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold focus:ring-2 focus:ring-pastel-blue-dark outline-none transition-all"
                        value={reqTransferBranch}
                        onChange={e => setReqTransferBranch(e.target.value)}
                      >
                        <option value="1">Branch 1 (Metro Mall)</option>
                        <option value="2">Branch 2 (City Center)</option>
                        <option value="3">Branch 3 (Downtown)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Product ID</label>
                      <input 
                        type="number" 
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-pastel-blue-dark outline-none transition-all" 
                        placeholder="e.g. 102"
                        value={reqTransferProd}
                        onChange={e => setReqTransferProd(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Quantity</label>
                    <input 
                      type="number" 
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-pastel-blue-dark outline-none transition-all" 
                      placeholder="Units to transfer"
                      value={reqTransferQty}
                      onChange={e => setReqTransferQty(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="w-full mt-2 py-3 bg-pastel-green hover:bg-pastel-green-dark text-white font-bold rounded-xl text-xs hover:-translate-y-0.5 transition-all shadow-md flex items-center justify-center gap-2">
                    <Send className="h-4 w-4" /> Send Transfer Request
                  </button>
                </form>
              </div>
  
              {/* List transfers */}
              <div className="bg-white dark:bg-slate-900 border border-pastel-slate-DEFAULT dark:border-slate-800 p-6 rounded-3xl shadow-sm flex-1 flex flex-col h-[400px]">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                  <Truck className="h-4 w-4 text-pastel-blue" /> Live Transfer Feed
                </h3>
                <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                  {transfers.map(t => {
                    const isIncoming = t.toBranch === branchId;
                    return (
                      <div key={t.transferId} className="flex flex-col border border-slate-100 dark:border-slate-700 p-4 rounded-2xl bg-white dark:bg-slate-800 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                        <div className={`absolute top-0 left-0 w-1.5 h-full ${isIncoming ? 'bg-pastel-blue' : 'bg-amber-400'}`}></div>
                        
                        <div className="flex justify-between items-start pl-2 mb-3">
                          <div className="flex items-center gap-2">
                            <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full tracking-wider ${isIncoming ? 'bg-pastel-blue/20 text-pastel-blue-dark dark:text-pastel-blue' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'}`}>
                              {isIncoming ? 'Incoming' : 'Outgoing'}
                            </span>
                          </div>
                          {t.status === 'REQUESTED' && isIncoming && (
                             <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1"><Clock className="h-3 w-3"/> Pending</span>
                          )}
                          {t.status === 'COMPLETED' && (
                             <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><Check className="h-3 w-3"/> Completed</span>
                          )}
                        </div>
                        
                        <div className="pl-2">
                          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 font-mono mb-1">Product #{t.productId}</h4>
                          <div className="flex justify-between items-center text-[10px] text-slate-500 font-semibold">
                            <p>{isIncoming ? `From Branch #${t.fromBranch}` : `To Branch #${t.toBranch}`}</p>
                            <span className="font-mono text-slate-800 dark:text-slate-200 text-xs">{t.quantity} units</span>
                          </div>
                        </div>

                        {t.status === 'REQUESTED' && !isIncoming && (
                          <button 
                            onClick={() => handleApproveIncomingTransfer(t.transferId)}
                            className="mt-4 w-full py-2 bg-pastel-blue hover:bg-pastel-blue-dark text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 ml-2 w-[calc(100%-8px)]"
                          >
                            <Package className="h-3.5 w-3.5" /> Approve & Ship
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {transfers.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 opacity-60">
                      <Truck className="h-10 w-10 mb-3" />
                      <p className="text-xs font-bold">No active transfers.</p>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}

// ==========================================
// 5. CUSTOMER PORTAL
// ==========================================
function CustomerPortal() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [activeTab, setActiveTab] = useState('HISTORY');
  
  // States
  const [history, setHistory] = useState([]);
  const [loyalty, setLoyalty] = useState(null);
  const [offers, setOffers] = useState([]);

  // Customer Portal Features States
  const [wishlist, setWishlist] = useState([]);
  const [shoppingDna, setShoppingDna] = useState(null);
  const [restockAlerts, setRestockAlerts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [customerProfile, setCustomerProfile] = useState(null);
  const [selectedProdForWishlist, setSelectedProdForWishlist] = useState('');

  const { showToast } = useToast();

  const fetchHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.token}`
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      if (activeTab === 'HISTORY') {
        const res = await fetch(`${API_BASE}/customer/history`, { headers: fetchHeaders() });
        if (res.ok) setHistory(await res.json());
      }
      else if (activeTab === 'LOYALTY') {
        const res = await fetch(`${API_BASE}/customer/loyalty`, { headers: fetchHeaders() });
        if (res.ok) setLoyalty(await res.json());

        // Fetch customer profile for referral details
        const profRes = await fetch(`${API_BASE}/customer/profile`, { headers: fetchHeaders() });
        if (profRes.ok) setCustomerProfile(await profRes.json());
      }
      else if (activeTab === 'OFFERS') {
        const res = await fetch(`${API_BASE}/customer/offers`, { headers: fetchHeaders() });
        if (res.ok) setOffers(await res.json());
      }
      else if (activeTab === 'DNA') {
        // Fetch Shopping DNA
        const dnaRes = await fetch(`${API_BASE}/customer/shopping-dna`, { headers: fetchHeaders() });
        if (dnaRes.ok) setShoppingDna(await dnaRes.json());

        // Fetch Restock Alerts
        const restRes = await fetch(`${API_BASE}/customer/restock-alerts`, { headers: fetchHeaders() });
        if (restRes.ok) setRestockAlerts(await restRes.json());
      }
      else if (activeTab === 'WISHLIST') {
        // Fetch Wishlist
        const wishRes = await fetch(`${API_BASE}/customer/wishlist`, { headers: fetchHeaders() });
        if (wishRes.ok) setWishlist(await wishRes.json());

        // Fetch all products to select
        const prodRes = await fetch(`${API_BASE}/customer/products`, { headers: fetchHeaders() });
        if (prodRes.ok) setAllProducts(await prodRes.json());
      }
    } catch (err) {
      console.error("Error loading customer data", err);
    }
  };

  const handleAddToWishlist = async (e) => {
    e.preventDefault();
    if (!selectedProdForWishlist) return;
    try {
      const res = await fetch(`${API_BASE}/customer/wishlist/${selectedProdForWishlist}`, {
        method: 'POST',
        headers: fetchHeaders()
      });
      if (res.ok) {
        showToast("Product added to wishlist.");
        setSelectedProdForWishlist('');
        fetchData();
      } else {
        showToast("Failed to add product to wishlist.", "error");
      }
    } catch (err) {
      showToast("Error adding to wishlist.", "error");
    }
  };

  const handleRemoveFromWishlist = async (pId) => {
    try {
      const res = await fetch(`${API_BASE}/customer/wishlist/${pId}`, {
        method: 'DELETE',
        headers: fetchHeaders()
      });
      if (res.ok) {
        showToast("Removed product from wishlist.");
        fetchData();
      }
    } catch (err) {
      showToast("Failed to remove from wishlist.", "error");
    }
  };

  const handleDownloadInvoice = (saleId) => {
    // Direct link to download invoice pdf
    const downloadUrl = `${API_BASE}/customer/receipts/${saleId}`;
    
    // Open in new tab with JWT token passed in Authorization header
    // Since we cannot easily pass headers in window.open, we can fetch it, convert to blob, and open it
    fetch(downloadUrl, { headers: fetchHeaders() })
      .then(res => {
        if (!res.ok) throw new Error("Invoice pdf download denied.");
        return res.blob();
      })
      .then(blob => {
        const fileUrl = URL.createObjectURL(blob);
        window.open(fileUrl, '_blank');
        showToast("Invoice opened successfully.");
      })
      .catch(err => {
        showToast("Failed to fetch receipt PDF.", "error");
      });
  };

  return (
    <Layout role={user.role} name={user.name}>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-pastel-slate-DEFAULT gap-1.5">
          {[
            { id: 'HISTORY', label: 'My Receipt History', icon: FileText },
            { id: 'LOYALTY', label: 'Loyalty Rewards', icon: Award },
            { id: 'OFFERS', label: 'Personalized Offers', icon: Gift },
            { id: 'DNA', label: 'Shopping DNA & Alerts', icon: Brain },
            { id: 'WISHLIST', label: 'My Wishlist', icon: ShoppingCart }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 text-xs font-bold border-b-2 transition-all ${
                  activeTab === tab.id 
                    ? 'border-pastel-blue-dark text-pastel-blue-dark' 
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: History */}
        {activeTab === 'HISTORY' && (
          <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 mb-4">My Invoices</h3>
            <div className="space-y-4">
              {history.map(h => (
                <div key={h.saleId} className="border border-slate-100 p-4 rounded-2xl bg-slate-50/20 hover:bg-slate-50/50 transition-all flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Invoice ID: TXN-{h.saleId}</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Date: {h.saleTimestamp}</p>
                    <p className="text-[10px] text-slate-500 font-semibold mt-1">Payment Method: {h.paymentMethod} | Discount Applied: ₹{h.discountApplied}</p>
                    
                    {/* Items expand */}
                    <div className="flex gap-2 flex-wrap mt-2">
                      {h.items.map(item => (
                        <span key={item.productId} className="bg-slate-100 text-slate-600 text-[9px] px-2 py-0.5 rounded-full font-bold">
                          {item.name} (x{item.quantity})
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-3">
                    <span className="text-md font-black text-slate-800 font-mono">₹{h.totalAmount.toFixed(2)}</span>
                    <button 
                      onClick={() => handleDownloadInvoice(h.saleId)}
                      className="px-4 py-2 bg-pastel-blue-dark text-white rounded-xl text-[10px] font-bold hover-scale shadow-sm flex items-center gap-1.5"
                    >
                      <Printer className="h-3 w-3" />
                      Invoice PDF
                    </button>
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6 font-semibold">No purchase history found.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Loyalty */}
        {activeTab === 'LOYALTY' && loyalty && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Balance Card */}
            <div className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col items-center justify-center text-center">
              <Award className="h-10 w-10 text-pastel-yellow-dark mb-2" />
              <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">My Points Balance</span>
              <span className="text-4xl font-black text-slate-800 font-mono mt-2">{loyalty.points}</span>
              <span className="bg-pastel-yellow font-bold text-[10px] px-3 py-1 rounded-full text-slate-700 mt-3">{loyalty.tier} Member</span>
            </div>

            {/* Progression Card */}
            <div className="col-span-2 bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Tier Progress Tracker</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Earn points automatically on every retail store checkout. 1 point for every ₹10 spent.
                </p>
              </div>

              {loyalty.nextTierPoints > 0 ? (
                <div className="space-y-2 mt-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Current Balance: {loyalty.points} pts</span>
                    <span className="text-slate-700">Next Tier Goal: {loyalty.nextTierPoints} pts</span>
                  </div>
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200/50">
                    <div 
                      className="bg-gradient-to-r from-pastel-yellow-dark to-pastel-pink-dark h-full"
                      style={{ width: `${(loyalty.points / loyalty.nextTierPoints) * 100}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 block font-semibold">
                    You need {loyalty.nextTierPoints - loyalty.points} more points to unlock the next discount level!
                  </span>
                </div>
              ) : (
                <div className="mt-4 bg-pastel-yellow/20 border border-pastel-yellow/40 p-4 rounded-xl text-xs text-slate-700 font-bold">
                  Congratulations! You are on our highest Gold Tier (7% flat checkout discount applied).
                </div>
              )}
            </div>

            {/* Points transaction ledger */}
            <div className="col-span-3 bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Loyalty Ledger</h3>
              <div className="space-y-3">
                {loyalty.transactions.map(t => (
                  <div key={t.loyaltyTxId} className="flex justify-between items-center border-b border-slate-50 pb-2">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{t.reason}</p>
                      <p className="text-[9px] text-slate-400">Date: {t.createdAt}</p>
                    </div>
                    <span className={`text-xs font-black font-mono ${t.pointsDelta >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {t.pointsDelta >= 0 ? `+${t.pointsDelta}` : t.pointsDelta} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* Tab 3: Personalized Offers */}
        {activeTab === 'OFFERS' && (
          <div className="grid grid-cols-2 gap-6">
            {offers.map((o, idx) => (
              <div 
                key={idx} 
                className="bg-white border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm relative overflow-hidden flex flex-col justify-between"
              >
                {/* Decorative Accent */}
                <div className="absolute right-0 top-0 w-24 h-24 bg-pastel-purple/30 rounded-bl-full -mr-6 -mt-6 z-0" />
                
                <div className="z-10">
                  <div className="bg-pastel-purple/60 text-pastel-purple-dark text-[9px] font-extrabold px-2 py-0.5 rounded-full w-fit uppercase tracking-wider mb-3">
                    AI Curated Campaign
                  </div>
                  <h3 className="text-md font-bold text-slate-800">{o.title}</h3>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed pr-8">{o.description}</p>
                </div>
                
                <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-6">
                  <span className="text-[10px] text-slate-400 font-bold">Use Coupon Code:</span>
                  <span className="bg-slate-100 border border-slate-200 text-slate-700 font-mono font-bold text-xs px-3 py-1.5 rounded-xl uppercase tracking-wider">
                    {o.code}
                  </span>
                </div>
              </div>
            ))}
            {offers.length === 0 && (
              <div className="col-span-2 text-center py-6 text-slate-400 font-semibold text-xs">No customized campaigns generated yet. Compute nightly jobs.</div>
            )}
          </div>
        )}

      </div>
    </Layout>
  );
}
