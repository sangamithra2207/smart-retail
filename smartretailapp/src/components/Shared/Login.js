import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import { 
  LayoutDashboard, Store, Users, Brain, FileText, ShoppingCart, Award, Gift, LogOut, Search, Plus, Check, RefreshCw, AlertTriangle, ArrowRightLeft, User, Printer, Trash2, Key, Calendar, Clock, Sparkles, Camera, MessageSquare, Mic, Moon, Sun, Send, MessageCircle, Bell, X, XCircle, Minimize2,
  Eye, EyeOff, Activity, ShieldAlert, TrendingUp, ArrowRight, Package, Truck, ScanLine, ListChecks, PackagePlus, Download
} from 'lucide-react';
import { useToast } from '../../App';

const API_BASE = '/api';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authMode, setAuthMode] = useState('STAFF'); // STAFF, CUSTOMER_LOGIN, CUSTOMER_REGISTER
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regReferralCode, setRegReferralCode] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  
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

  const handleCustomerLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/customer-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('user', JSON.stringify(data));
        showToast(`Welcome back, ${data.name}!`);
        navigate('/customer');
      } else {
        showToast(data.error || "Login failed.", "error");
      }
    } catch (err) {
      showToast("Error connecting to server.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!regEmail) {
      showToast("Please enter your email address first.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/customer-register/otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail })
      });
      const data = await res.json();
      if (res.ok) {
        setOtpSent(true);
        showToast("OTP sent successfully to your email!");
      } else {
        showToast(data.error || "Failed to send OTP.", "error");
      }
    } catch (err) {
      showToast("Error connecting to server.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/customer-register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          phone: regPhone, 
          password: regPassword, 
          name: regName, 
          email: regEmail, 
          referralCode: regReferralCode,
          otp: regOtp
        })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('user', JSON.stringify(data));
        showToast(`Welcome to Smart Retail, ${data.name}!`);
        navigate('/customer');
      } else {
        showToast(data.error || "Registration failed.", "error");
      }
    } catch (err) {
      showToast("Error connecting to server.", "error");
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-pastel-blue-light via-pastel-purple-light to-pastel-pink-light p-4">
      <div className="bg-white dark:bg-slate-800 transition-colors duration-200/80 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-white/40 w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-pastel-blue rounded-2xl mb-3 shadow-inner">
            <Store className="h-7 w-7 text-pastel-blue-dark" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Smart Retail Platform</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            {authMode === 'STAFF' ? 'Store Operations Management Portal' : 
             authMode === 'CUSTOMER_LOGIN' ? 'Customer Portal Login' : 
             'Create Customer Account'}
          </p>
        </div>

        {authMode === 'STAFF' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email Address</label>
              <input 
                type="email" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-blue"
                placeholder="staff@smartretail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Password</label>
              <input 
                type="password" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-blue"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3 bg-pastel-blue hover:bg-pastel-blue-dark text-white rounded-xl font-bold shadow-md hover-scale text-sm mt-2"
            >
              Sign In
            </button>
            
            <div className="text-center mt-4">
              <button 
                type="button" 
                onClick={() => setAuthMode('CUSTOMER_LOGIN')}
                className="text-xs font-semibold text-pastel-blue-dark hover:underline"
              >
                Customer Portal Register / Login
              </button>
            </div>
          </form>
        ) : authMode === 'CUSTOMER_LOGIN' ? (
          <form onSubmit={handleCustomerLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email or Phone</label>
              <input 
                type="text" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-blue"
                placeholder="Enter email or +91..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Password</label>
              <input 
                type="password" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-blue"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3 bg-pastel-green-dark hover:bg-pastel-green text-white rounded-xl font-bold shadow-md hover-scale text-sm mt-2"
            >
              Customer Sign In
            </button>
            
            <div className="flex justify-between mt-4">
              <button 
                type="button" 
                onClick={() => setAuthMode('STAFF')}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline"
              >
                Staff Login
              </button>
              <button 
                type="button" 
                onClick={() => setAuthMode('CUSTOMER_REGISTER')}
                className="text-xs font-semibold text-pastel-blue-dark hover:underline"
              >
                Create Account
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
              <form onSubmit={otpSent ? handleCustomerRegister : handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Full Name</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                    placeholder="Enter name"
                    value={regName}
                    onChange={e => setRegName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Mobile Phone</label>
                  <input 
                    type="tel" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                    placeholder="+919810012345"
                    value={regPhone}
                    onChange={e => setRegPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email Address</label>
                  <input 
                    type="email" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                    placeholder="customer@email.com"
                    value={regEmail}
                    onChange={e => setRegEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Password</label>
                  <input 
                    type="password" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                    placeholder="••••••"
                    value={regPassword}
                    onChange={e => setRegPassword(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Referral Code (Optional)</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                    placeholder="e.g. REF-MITHRA-1"
                    value={regReferralCode}
                    onChange={e => setRegReferralCode(e.target.value)}
                  />
                </div>
                
                {otpSent && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email OTP</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2.5 rounded-xl border border-pastel-purple bg-pastel-purple/5 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                      placeholder="Enter 6-digit OTP"
                      value={regOtp}
                      onChange={e => setRegOtp(e.target.value)}
                      required
                    />
                  </div>
                )}
                
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full py-3 bg-pastel-purple hover:bg-pastel-purple-dark text-white rounded-xl font-bold shadow-md hover-scale text-sm"
                >
                  {otpSent ? "Verify & Register" : "Send OTP Verification"}
                </button>
              </form>
            <div className="flex justify-between mt-4">
              <button 
                type="button" 
                onClick={() => setAuthMode('STAFF')}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline"
              >
                Staff Login
              </button>
              <button 
                type="button" 
                onClick={() => setAuthMode('CUSTOMER_LOGIN')}
                className="text-xs font-semibold text-pastel-blue-dark hover:underline"
              >
                Already have an account? Login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Login;
