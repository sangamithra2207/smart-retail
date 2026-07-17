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
import Layout from '../Shared/Layout';

const API_BASE = '/api';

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
  const [inventoryList, setInventoryList] = useState([]);
  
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
      if (activeTab === 'OVERVIEW') {
        // Sales Summary
        const sumRes = await fetch(`${API_BASE}/reports/sales-summary?from=2026-01-01&to=2026-12-31`, { headers: fetchHeaders() });
        if (sumRes.ok) setSalesSummary(await sumRes.json());
        
        // Branch Comparison
        const compRes = await fetch(`${API_BASE}/reports/branch-comparison`, { headers: fetchHeaders() });
        if (compRes.ok) setBranchComparison(await compRes.json());
      }
      else if (activeTab === 'INSIGHTS') {
        // AI Reorders suggestions (proxied to FastAPI)
        const reoRes = await fetch(`${API_BASE}/ai/forecast/1`, { headers: fetchHeaders() }); // check branch 1
        if (reoRes.ok) setReorderSuggestions(await reoRes.json());
        
        // Anomaly Flags
        const anoRes = await fetch(`${API_BASE}/ai/anomalies/1`, { headers: fetchHeaders() });
        if (anoRes.ok) setAnomalyFlags(await anoRes.json());
      }
      else if (activeTab === 'STAFF') {
        // Users list
        const usrRes = await fetch(`${API_BASE}/admin/users`, { headers: fetchHeaders() });
        if (usrRes.ok) setUsersList(await usrRes.json());

        // Staff performance leaderboard
        const perfRes = await fetch(`${API_BASE}/ai/staff-performance`, { headers: fetchHeaders() });
        if (perfRes.ok) setStaffPerformanceList(await perfRes.json());
      }
      else if (activeTab === 'INVENTORY') {
        // Fetch inventory for default branch 1
        const invRes = await fetch(`${API_BASE}/inventory/1`, { headers: fetchHeaders() });
        if (invRes.ok) setInventoryList(await invRes.json());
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
        setWeeklyBriefData({
          date: new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
          revenue: data.summary.revenue,
          transactions: data.summary.transactionCount,
          averageBasket: data.summary.averageBasketSize,
          topCategory: "Electronics",
          anomaliesCount: anomalyFlags.length || 1,
          recommendation: "Staffing recommendation: Boost Branch 1 cashier coverage on weekends. Inventory recommendation: Reorder Syska LED Bulb immediately for Branch 1."
        });
        showToast("Weekly Business Brief generated.");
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
      const res = await fetch(`${API_BASE}/ai/nl-query`, {
        method: 'POST',
        headers: fetchHeaders(),
        body: JSON.stringify({ question: nlQuery.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setNlResult(data);
        showToast("AI query successfully completed.");
      } else {
        showToast(data.error || "AI translation query failed.", "error");
      }
    } catch (err) {
      showToast("Proxy execution error.", "error");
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
            { id: 'STAFF', label: 'Staff Management', icon: Users },
            { id: 'INVENTORY', label: 'Inventory Management', icon: Package }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 text-xs font-bold border-b-2 transition-all ${
                  activeTab === tab.id 
                    ? 'border-pastel-blue-dark text-pastel-blue-dark' 
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:text-slate-100'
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
          <div className="grid grid-cols-3 gap-6">
            
            {/* KPI Cards */}
            <div className="col-span-3 grid grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
                <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Aggregated Revenue</span>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2">
                  ₹{salesSummary ? salesSummary.summary.revenue?.toFixed(2) : "0.00"}
                </span>
                <span className="text-[10px] text-emerald-600 font-bold mt-1">Conolidated across all branches</span>
              </div>
              <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
                <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Total Orders</span>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2">
                  {salesSummary ? salesSummary.summary.transactionCount : "0"}
                </span>
                <span className="text-[10px] text-pastel-blue-dark font-bold mt-1">Checkouts completed</span>
              </div>
              <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
                <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Average Basket Size</span>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2">
                  ₹{salesSummary ? salesSummary.summary.averageBasketSize?.toFixed(2) : "0.00"}
                </span>
                <span className="text-[10px] text-pastel-purple-dark font-bold mt-1">Value per transaction</span>
              </div>
            </div>

            {/* Recharts Consolidated Chart */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Consolidated Revenue Timeline</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesSummary ? salesSummary.daily : []}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#85C1E9" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#85C1E9" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAEDED" />
                    <XAxis dataKey="date" stroke="#BDC3C7" fontSize={10} />
                    <YAxis stroke="#BDC3C7" fontSize={10} />
                    <Tooltip />
                    <Area type="monotone" dataKey="revenue" stroke="#85C1E9" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2.5} name="Revenue (₹)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Branch Comparison Stats */}
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Revenue per Branch</h3>
              <div className="space-y-4">
                {branchComparison.map(b => (
                  <div key={b.branchId} className="flex flex-col gap-2 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{b.branchName}</span>
                      <span className="text-sm font-black text-slate-800 dark:text-slate-100 font-mono">₹{b.revenue?.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-pastel-blue-dark h-full" 
                        style={{ width: `${(b.revenue / (branchComparison[0]?.revenue || 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 font-semibold">{b.transactionCount} transactions</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly Business Brief Card */}
            <div className="col-span-3 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-pastel-blue-dark" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Weekly Executive CFO Brief</h3>
                    <p className="text-[10px] text-slate-400">AI-generated weekly business report digest</p>
                  </div>
                </div>
                {!weeklyBriefData ? (
                  <button 
                    onClick={fetchWeeklyBrief} 
                    disabled={briefLoading}
                    className="px-4 py-2 bg-pastel-blue text-pastel-blue-dark font-bold rounded-xl text-xs hover-scale"
                  >
                    {briefLoading ? 'Generating...' : 'Generate CFO Report'}
                  </button>
                ) : (
                  <button 
                    onClick={handlePrintBrief}
                    className="px-4 py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 font-bold rounded-xl text-xs hover-scale flex items-center gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / Download PDF
                  </button>
                )}
              </div>
              
              {weeklyBriefData && (
                <div className="grid grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 mt-2">
                  <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Report Date</span>
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">{weeklyBriefData.date}</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Anomalies Audited</span>
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">{weeklyBriefData.anomaliesCount} flagged issues</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 col-span-3 lg:col-span-1">
                    <span className="text-[10px] uppercase font-extrabold text-slate-400">Strategic CFO Suggestion</span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{weeklyBriefData.recommendation}</p>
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
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Consolidated AI Reorder Feed</h3>
                <span className="bg-pastel-purple text-pastel-purple-dark text-[10px] font-bold px-2 py-0.5 rounded-full">Forecasting Holt-Winters</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-96">
                {reorderSuggestions.map(s => (
                  <div key={s.product_id} className="flex items-center justify-between border border-slate-100 dark:border-slate-800 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{s.product_name}</p>
                      <p className="text-[10px] text-slate-400">Stock remains: {s.predicted_days_remaining} days</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${s.predicted_days_remaining < 3 ? 'bg-pastel-red text-rose-800' : 'bg-pastel-yellow text-amber-800'}`}>
                        {s.predicted_days_remaining < 3 ? 'CRITICAL' : 'LOW STOCK'}
                      </span>
                      <div className="text-right">
                        <span className="block text-xs font-black text-slate-800 dark:text-slate-100 font-mono">Qty: {s.recommended_reorder_qty}</span>
                        <span className="text-[9px] text-slate-400 font-semibold block">Suggested reorder</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Billing anomaly alert feed */}
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Cashier Anomaly Log</h3>
                <span className="bg-pastel-red text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Isolation Forest Audits</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-96">
                {anomalyFlags.map(f => (
                  <div key={f.flagId} className="flex items-start justify-between border border-rose-100 p-3 rounded-2xl bg-rose-50/20">
                    <div className="flex gap-2">
                      <AlertTriangle className="h-4 w-4 text-rose-600 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Sale #{f.saleId}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">{f.anomalyType}</p>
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

            {/* Predictive Revenue Simulator */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm mt-6">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-5 w-5 text-pastel-blue-dark" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">🔮 AI-Augmented Predictive Revenue Simulator</h3>
                  <p className="text-[10px] text-slate-400">Simulate "what-if" pricing discount scenarios on historical category sales</p>
                </div>
              </div>
              
              <form onSubmit={handleSimulate} className="grid grid-cols-4 gap-4 items-end mb-6">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Branch</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 transition-colors duration-200"
                    value={simBranch}
                    onChange={e => setSimBranch(e.target.value)}
                  >
                    <option value="1">Branch 1 - Metro Mall</option>
                    <option value="2">Branch 2 - City Center</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Category</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 transition-colors duration-200"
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
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Proposed Discount (%)</label>
                  <input 
                    type="number" 
                    min="0" 
                    max="80"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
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
                <div className="grid grid-cols-3 gap-6 border-t border-slate-100 dark:border-slate-800 pt-6">
                  <div className="col-span-1 space-y-4">
                    <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-extrabold text-slate-400">Baseline Revenue (30d)</span>
                      <span className="block text-xl font-black text-slate-700 dark:text-slate-200 font-mono mt-1">₹{simResult.baseline_revenue?.toFixed(2)}</span>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-extrabold text-slate-400">Simulated Revenue (30d)</span>
                      <span className={`block text-xl font-black font-mono mt-1 ${simResult.revenue_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        ₹{simResult.simulated_revenue?.toFixed(2)}
                      </span>
                    </div>
                    <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                      <span className="text-[10px] uppercase font-extrabold text-slate-400">Projected Volume Growth</span>
                      <span className="block text-xs font-bold text-emerald-600 mt-1">+{simResult.volume_growth_pct}% quantity increase</span>
                    </div>
                  </div>
                  
                  <div className="col-span-2 space-y-4">
                    <div className="h-56 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Daily Revenue Projections (Next 7 Days)</h4>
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
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 border-l-4 border-pastel-blue-dark p-3 rounded-r-xl">
                      💡 {simResult.commentary}
                    </p>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* Tab 3: Natural Language Query */}
        {activeTab === 'REPORTS' && (
          <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm max-w-4xl mx-auto w-full">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-pastel-purple-dark" />
              <h3 className="text-md font-bold text-slate-800 dark:text-slate-100">AI Database Analyst Report Query</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Ask plain-English questions about the retail database (e.g. <i>"top 5 products in Branch 1 last week"</i>, <i>"total sales per category today"</i>). 
              Our AI service will translate it to secure read-only SQL, execute it, and return the table results instantly.
            </p>
            
            <form onSubmit={handleNlQuerySubmit} className="flex gap-2 mb-6">
              <input 
                type="text" 
                className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple-dark/50 font-semibold"
                placeholder="Ask your reporting query..."
                value={nlQuery}
                onChange={e => setNlQuery(e.target.value)}
              />
              <button type="submit" className="px-6 py-3 bg-pastel-purple text-white font-bold rounded-2xl text-sm hover-scale shadow-sm">
                Analyze Query
              </button>
            </form>

            {nlResult && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <div className="mb-4 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700/60 font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-pre-wrap">
                  <span className="font-bold text-slate-700 dark:text-slate-200 block mb-1">Generated SQL Statement:</span>
                  {nlResult.generated_sql}
                </div>
                {nlResult.reply ? (
                  <div className="p-4 bg-pastel-purple/10 text-pastel-purple rounded-xl font-medium">
                    {nlResult.reply}
                  </div>
                ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                        {nlResult.columns.map(col => (
                          <th key={col} className="p-3 font-extrabold uppercase text-slate-500 dark:text-slate-400 tracking-wider">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {nlResult.data.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-50 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900/50">
                          {nlResult.columns.map(col => (
                            <td key={col} className="p-3 font-semibold text-slate-700 dark:text-slate-200">{row[col]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Staff Management */}
        {activeTab === 'STAFF' && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Create Staff */}
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Register Staff Member</h3>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Staff Name</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs" 
                    value={newUserName}
                    onChange={e => setNewUserName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Email</label>
                  <input 
                    type="email" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs" 
                    value={newUserEmail}
                    onChange={e => setNewUserEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Phone</label>
                  <input 
                    type="tel" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs" 
                    value={newUserPhone}
                    onChange={e => setNewUserPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Password</label>
                  <input 
                    type="password" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs" 
                    value={newUserPass}
                    onChange={e => setNewUserPass(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Role</label>
                    <select 
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 transition-colors duration-200"
                      value={newUserRole}
                      onChange={e => setNewUserRole(e.target.value)}
                    >
                      <option value="MANAGER">MANAGER</option>
                      <option value="CASHIER">CASHIER</option>
                      <option value="SUPPLIER">SUPPLIER</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Branch ID</label>
                    <input 
                      type="number" 
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs" 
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
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Active Staff Directory</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800">
                      <th className="pb-3">Name</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3 text-center">Branch</th>
                      <th className="pb-3 text-center">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map(u => (
                      <tr key={u.userId} className="border-b border-slate-50 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900/50">
                        <td className="py-3 font-semibold text-slate-800 dark:text-slate-100">
                          {u.name}
                          <span className="block text-[10px] text-slate-400 font-semibold">{u.email}</span>
                        </td>
                        <td className="py-3 font-bold text-slate-600 dark:text-slate-300">{u.role}</td>
                        <td className="py-3 text-center font-bold text-slate-600 dark:text-slate-300">{u.branchId ? `#${u.branchId}` : 'Consolidated'}</td>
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

            {/* AI Cashier Performance Leaderboard */}
            <div className="col-span-3 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm mt-6">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="h-5 w-5 text-pastel-blue-dark" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">🧠 AI Cashier Performance Leaderboard</h3>
                  <p className="text-[10px] text-slate-400">Scored based on checkout speed, refund rate, anomalies detected, and upselling patterns</p>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800">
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
                      <tr key={c.cashierId} className="border-b border-slate-50 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900/50">
                        <td className="py-3 font-bold text-slate-600 dark:text-slate-300">#{idx + 1}</td>
                        <td className="py-3 font-semibold text-slate-800 dark:text-slate-100">{c.cashierName}</td>
                        <td className="py-3 text-center font-bold text-slate-600 dark:text-slate-300">{c.salesCount}</td>
                        <td className="py-3 text-center font-bold text-slate-600 dark:text-slate-300 font-mono">₹{c.salesVolume?.toFixed(2)}</td>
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

          </div>
        )}

        {/* Tab 5: Inventory Management */}
        {activeTab === 'INVENTORY' && (
          <div className="flex flex-col gap-6 animate-fade-in">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Package className="h-5 w-5 text-pastel-blue-dark" />
                  Product Inventory
                </h3>
                <button 
                  onClick={() => {
                    const name = prompt("Product Name:");
                    if (!name) return;
                    const category = prompt("Category:");
                    const barcode = prompt("Barcode (e.g., 8901234567890):");
                    const price = parseFloat(prompt("Unit Price:") || "0");
                    const threshold = parseInt(prompt("Reorder Threshold:") || "10");
                    
                    fetch(`${API_BASE}/admin/products`, {
                      method: 'POST',
                      headers: fetchHeaders(),
                      body: JSON.stringify({
                        name: name,
                        category: category,
                        barcode: barcode,
                        unitPrice: price,
                        reorderThreshold: threshold
                      })
                    }).then(res => res.json()).then(data => {
                      if (data.productId) {
                        showToast("Product created successfully!");
                        fetchData();
                      } else {
                        showToast("Failed to create product.", "error");
                      }
                    });
                  }}
                  className="bg-pastel-blue text-pastel-blue-dark hover:bg-pastel-blue-dark hover:text-white transition-colors px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" /> Add Product
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      <th className="pb-3 font-semibold">Product</th>
                      <th className="pb-3 font-semibold">Category</th>
                      <th className="pb-3 font-semibold">Price</th>
                      <th className="pb-3 font-semibold">Stock</th>
                      <th className="pb-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryList.map(item => {
                      const isLowStock = item.quantity <= item.reorderThreshold;
                      return (
                        <tr key={item.productId} className="border-b border-slate-50 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="py-3">
                            <div className="font-bold text-slate-700 dark:text-slate-200 text-sm">{item.name}</div>
                            <div className="text-[10px] text-slate-400">{item.barcode || '-'}</div>
                          </td>
                          <td className="py-3 text-sm text-slate-600 dark:text-slate-400">{item.category}</td>
                          <td className="py-3 text-sm font-semibold text-slate-700 dark:text-slate-200">₹{item.unitPrice}</td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <span className={`text-sm font-bold ${isLowStock ? 'text-pastel-red-dark' : 'text-slate-700 dark:text-slate-200'}`}>
                                {item.quantity}
                              </span>
                              {isLowStock && (
                                <span className="bg-pastel-red text-rose-800 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                                  <AlertTriangle className="h-3 w-3" /> Low Stock
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400">Threshold: {item.reorderThreshold}</div>
                          </td>
                          <td className="py-3 text-right">
                            <button 
                              onClick={() => {
                                const newQty = prompt(`Enter new stock quantity for ${item.name}:`, item.quantity);
                                if (newQty !== null) {
                                  fetch(`${API_BASE}/inventory/adjust`, {
                                    method: 'PUT',
                                    headers: fetchHeaders(),
                                    body: JSON.stringify({
                                      branchId: 1,
                                      productId: item.productId,
                                      quantity: parseInt(newQty)
                                    })
                                  }).then(res => {
                                    if(res.ok) {
                                      showToast("Stock updated successfully");
                                      fetchData();
                                    } else {
                                      showToast("Failed to update stock", "error");
                                    }
                                  });
                                }
                              }}
                              className="text-xs font-bold text-pastel-blue-dark hover:text-blue-700 bg-pastel-blue/30 px-3 py-1 rounded-lg transition-colors"
                            >
                              Update Stock
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {inventoryList.length === 0 && (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-400 text-sm">
                          No products found.
                        </td>
                      </tr>
                    )}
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

export default OwnerDashboard;
