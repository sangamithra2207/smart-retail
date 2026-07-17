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

function ManagerDashboard() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [activeTab, setActiveTab] = useState('DASHBOARD');
  const [branchId, setBranchId] = useState(user.branchId || 1);
  
  // States
  const [salesSummary, setSalesSummary] = useState(null);

  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [cashierPerformance, setCashierPerformance] = useState([]);
  const [inventoryList, setInventoryList] = useState([]);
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
  }, [activeTab, branchId]);

  const fetchData = async () => {
    try {
      if (activeTab === 'DASHBOARD' || activeTab === 'SALES') {
        const sumRes = await fetch(`${API_BASE}/reports/sales-summary?branchId=${branchId}&from=2026-01-01&to=2026-12-31`, { headers: fetchHeaders() });
        if (sumRes.ok) setSalesSummary(await sumRes.json());
        
        const cashRes = await fetch(`${API_BASE}/reports/cashier-performance?branchId=${branchId}`, { headers: fetchHeaders() });
        if (cashRes.ok) setCashierPerformance(await cashRes.json());
        
        const invRes = await fetch(`${API_BASE}/inventory/${branchId}`, { headers: fetchHeaders() });
        if (invRes.ok) setInventoryList(await invRes.json());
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
      else if (activeTab === 'PRODUCTS' || activeTab === 'CATEGORIES') {
        const prodRes = await fetch(`${API_BASE}/admin/products`, { headers: fetchHeaders() });
        if (prodRes.ok) setProducts(await prodRes.json());
      }
      else if (activeTab === 'SUPPLIERS') {
        const supRes = await fetch(`${API_BASE}/manager/suppliers`, { headers: fetchHeaders() });
        if (supRes.ok) setSuppliers(await supRes.json());
      }
      else if (activeTab === 'CUSTOMERS') {
        const cusRes = await fetch(`${API_BASE}/manager/customers`, { headers: fetchHeaders() });
        if (cusRes.ok) setCustomers(await cusRes.json());
      }
      else if (activeTab === 'EMPLOYEES' || activeTab === 'SHIFT_SCHEDULER') {
        const empRes = await fetch(`${API_BASE}/manager/employees`, { headers: fetchHeaders() });
        if (empRes.ok) setEmployees(await empRes.json());
        
        if (activeTab === 'SHIFT_SCHEDULER') {
          setScheduleLoading(true);
          const shiftRes = await fetch(`${API_BASE}/ai/shift-scheduler/${branchId}`, { headers: fetchHeaders() });
          if (shiftRes.ok) setShiftSchedule(await shiftRes.json());
          setScheduleLoading(false);
        }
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
        showToast("Failed to request transfer.", "error");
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
      <div className="flex flex-col md:flex-row gap-6 min-h-[calc(100vh-100px)]">
        
        {/* Modern Sidebar */}
        <div className="w-full md:w-64 bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700 shadow-lg rounded-3xl p-4 flex flex-col gap-2 shrink-0 h-fit sticky top-24">
          <div className="px-4 py-2 mb-2">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">Manager Menu</h2>
          </div>
          {[
            { id: 'DASHBOARD', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'INVENTORY', label: 'Inventory', icon: Store },
            { id: 'PRODUCTS', label: 'Products', icon: Package },
            { id: 'CATEGORIES', label: 'Categories', icon: ListChecks },
            { id: 'SUPPLIERS', label: 'Suppliers', icon: Truck },
            { id: 'REORDERS', label: 'Purchase Orders', icon: FileText },
            { id: 'SALES', label: 'Sales', icon: ShoppingCart },
            { id: 'CUSTOMERS', label: 'Customers', icon: Users },
            { id: 'EMPLOYEES', label: 'Employees', icon: User },
            { id: 'ANOMALIES', label: 'Reports', icon: Activity },
            { id: 'AI_MANAGER', label: 'AI Retail Manager', icon: Brain },
            { id: 'SHELF_AUDIT', label: 'Shelf Audit', icon: Camera },
            { id: 'TRANSFERS', label: 'Transfers', icon: ArrowRightLeft }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-2xl transition-all ${
                  activeTab === tab.id 
                    ? 'bg-gradient-to-r from-pastel-purple to-pastel-blue text-white shadow-md shadow-pastel-purple/20' 
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-700/50 hover:text-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col gap-6 w-full overflow-hidden">
          
          {/* Tab 0: Premium Glassmorphism DASHBOARD */}
          {activeTab === 'DASHBOARD' && (
            <div className="space-y-6 animate-fade-in-up">
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Total Revenue */}
                <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/50 p-6 rounded-3xl shadow-xl flex flex-col relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><LayoutDashboard className="h-16 w-16" /></div>
                  <span className="text-xs font-extrabold uppercase text-slate-500 tracking-wider z-10">Total Revenue Today</span>
                  <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2 z-10 bg-gradient-to-r from-pastel-purple to-pastel-blue text-transparent bg-clip-text">
                    ₹{salesSummary ? salesSummary.summary.revenue?.toFixed(2) : "0.00"}
                  </span>
                </div>
                {/* Total Sales / Orders */}
                <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/50 p-6 rounded-3xl shadow-xl flex flex-col relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><ShoppingCart className="h-16 w-16" /></div>
                  <span className="text-xs font-extrabold uppercase text-slate-500 tracking-wider z-10">Total Orders</span>
                  <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2 z-10">
                    {salesSummary ? salesSummary.summary.transactionCount : "0"}
                  </span>
                </div>
                {/* Inventory Status (Low/Out) */}
                <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/50 p-6 rounded-3xl shadow-xl flex flex-col relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><AlertTriangle className="h-16 w-16" /></div>
                  <span className="text-xs font-extrabold uppercase text-slate-500 tracking-wider z-10">Low Stock</span>
                  <span className="text-3xl font-black text-rose-500 font-mono mt-2 z-10">
                    {inventoryList.filter(i => i.quantity <= i.reorderThreshold).length}
                  </span>
                </div>
                {/* Pending Deliveries */}
                <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/50 p-6 rounded-3xl shadow-xl flex flex-col relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><Truck className="h-16 w-16" /></div>
                  <span className="text-xs font-extrabold uppercase text-slate-500 tracking-wider z-10">Pending Deliveries</span>
                  <span className="text-3xl font-black text-amber-500 font-mono mt-2 z-10">
                    {purchaseOrdersList ? purchaseOrdersList.filter(p => p.status !== 'COMPLETED' && p.status !== 'RECEIVED').length : 3}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Monthly Revenue Graph */}
                <div className="col-span-2 bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/50 p-6 rounded-3xl shadow-xl">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-pastel-purple" /> Sales Trend Graph</h3>
                  </div>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={salesSummary ? salesSummary.daily : []}>
                        <defs>
                          <linearGradient id="colorGlassRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#A78BFA" stopOpacity={0.5}/>
                            <stop offset="95%" stopColor="#A78BFA" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" strokeOpacity={0.2} />
                        <XAxis dataKey="date" stroke="#9CA3AF" fontSize={10} />
                        <YAxis stroke="#9CA3AF" fontSize={10} />
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                        <Area type="monotone" dataKey="revenue" stroke="#A78BFA" fillOpacity={1} fill="url(#colorGlassRev)" strokeWidth={3} name="Revenue (₹)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* AI Insight Cards */}
                <div className="col-span-1 flex flex-col gap-4">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 px-2"><Brain className="h-4 w-4 text-pastel-blue-dark" /> AI Insights</h3>
                  
                  <div className="bg-gradient-to-br from-pastel-purple/20 to-pastel-blue/20 backdrop-blur-md border border-white/30 dark:border-slate-700 p-5 rounded-3xl shadow-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="h-4 w-4 text-pastel-purple" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Sales Prediction</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">Expected 12% increase in sales next week due to upcoming holiday trends.</p>
                  </div>
                  
                  <div className="bg-gradient-to-br from-rose-500/10 to-orange-500/10 backdrop-blur-md border border-white/30 dark:border-slate-700 p-5 rounded-3xl shadow-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="h-4 w-4 text-rose-500" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Products Expiring Soon</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">14 Dairy items expire in &lt; 5 days. Consider applying a 20% discount.</p>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-500/10 to-teal-500/10 backdrop-blur-md border border-white/30 dark:border-slate-700 p-5 rounded-3xl shadow-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldAlert className="h-4 w-4 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Inventory Health Score</span>
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="text-2xl font-black text-emerald-600">94%</span>
                      <span className="text-xs text-slate-500 mb-1">Excellent</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secondary Row: Top Sellers / Cashier Perf */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/50 p-6 rounded-3xl shadow-xl">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2"><Award className="h-4 w-4 text-amber-500" /> Top Selling Categories</h3>
                  <div className="space-y-3">
                     <div className="flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50 p-3 rounded-2xl">
                       <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Beverages</span>
                       <span className="text-xs font-mono font-black text-emerald-600">+24%</span>
                     </div>
                     <div className="flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50 p-3 rounded-2xl">
                       <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Snacks</span>
                       <span className="text-xs font-mono font-black text-emerald-600">+18%</span>
                     </div>
                     <div className="flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50 p-3 rounded-2xl">
                       <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Dairy</span>
                       <span className="text-xs font-mono font-black text-rose-500">-5%</span>
                     </div>
                  </div>
                </div>

                <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/50 p-6 rounded-3xl shadow-xl">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2"><User className="h-4 w-4 text-pastel-blue" /> Employee Performance</h3>
                  <div className="space-y-3">
                    {cashierPerformance.slice(0,3).map(c => (
                      <div key={c.cashierId} className="flex justify-between items-center border border-white/10 dark:border-slate-800 p-3 rounded-2xl bg-white/40 dark:bg-slate-900/30">
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{c.cashierName}</p>
                          <p className="text-[10px] text-slate-500">{c.transactionCount} transactions</p>
                        </div>
                        <span className="text-xs font-black text-slate-700 dark:text-slate-200 font-mono">₹{c.revenue?.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}


          {/* Tab 1: Sales Today */}

        {activeTab === 'SALES' && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Metric Summary Cards */}
            <div className="col-span-3 grid grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
                <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Branch Revenue (Today)</span>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2">
                  ₹{salesSummary ? salesSummary.summary.revenue?.toFixed(2) : "0.00"}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
                <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Checkouts Today</span>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2">
                  {salesSummary ? salesSummary.summary.transactionCount : "0"}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
                <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">Basket Size (Today)</span>
                <span className="text-3xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2">
                  ₹{salesSummary ? salesSummary.summary.averageBasketSize?.toFixed(2) : "0.00"}
                </span>
              </div>
            </div>

            {/* Sales Chart */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Branch Sales Timeline</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesSummary ? salesSummary.daily : []}>
                    <defs>
                      <linearGradient id="colorBranchRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#82E0AA" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#82E0AA" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAEDED" />
                    <XAxis dataKey="date" stroke="#BDC3C7" fontSize={10} />
                    <YAxis stroke="#BDC3C7" fontSize={10} />
                    <Tooltip />
                    <Area type="monotone" dataKey="revenue" stroke="#82E0AA" fillOpacity={1} fill="url(#colorBranchRevenue)" strokeWidth={2.5} name="Revenue (₹)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Cashier performance */}
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Cashier Performance</h3>
              <div className="space-y-4">
                {cashierPerformance.map(c => (
                  <div key={c.cashierId} className="flex justify-between items-center border border-slate-100 dark:border-slate-800 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{c.cashierName}</p>
                      <p className="text-[10px] text-slate-400">{c.transactionCount} transactions</p>
                    </div>
                    <span className="text-xs font-black text-slate-700 dark:text-slate-200 font-mono">₹{c.revenue?.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: Live Stock Control */}
        {activeTab === 'INVENTORY' && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Table of products inventory */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Branch Products Stock</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800">
                      <th className="pb-3">Product Name</th>
                      <th className="pb-3 text-center">Current Quantity</th>
                      <th className="pb-3 text-center">Threshold</th>
                      <th className="pb-3 text-center">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryList.map(item => {
                      const isLow = item.quantity <= item.reorderThreshold;
                      const isCritical = item.quantity <= 5;
                      return (
                        <tr key={item.productId} className="border-b border-slate-50 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900/50">
                          <td className="py-3 font-semibold text-slate-800 dark:text-slate-100">
                            {item.name}
                            <span className="block text-[10px] text-slate-400 font-semibold">{item.category}</span>
                          </td>
                          <td className="py-3 text-center font-bold font-mono">{item.quantity}</td>
                          <td className="py-3 text-center font-mono">{item.reorderThreshold}</td>
                          <td className="py-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              isCritical ? 'bg-pastel-red text-rose-800' :
                              isLow ? 'bg-pastel-yellow text-amber-800' :
                              'bg-pastel-green text-emerald-800'
                            }`}>
                              {isCritical ? 'CRITICAL' : isLow ? 'LOW' : 'HEALTHY'}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button 
                              onClick={() => { setAdjustingProd(item); setAdjustQty(item.quantity.toString()); }}
                              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg text-[10px] font-bold hover-scale"
                            >
                              Adjust Qty
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Stock adjustment drawer popup */}
            {adjustingProd && (
              <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm h-fit">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">Adjust Quantity</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mb-4">{adjustingProd.name}</p>
                <form onSubmit={handleAdjustStockSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">New Stock Count</label>
                    <input 
                      type="number" 
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs focus:outline-none font-bold" 
                      value={adjustQty}
                      onChange={e => setAdjustQty(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="flex-1 py-2.5 bg-pastel-green-dark text-white rounded-xl text-xs font-bold hover-scale">
                      Update Quantity
                    </button>
                    <button type="button" onClick={() => setAdjustingProd(null)} className="py-2.5 px-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold hover-scale">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        )}

        {/* Tab 3: AI Reorders */}
        {activeTab === 'REORDERS' && (
          <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm max-w-3xl mx-auto w-full">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">AI Reorder Replenishment Suggestions</h3>
            <div className="space-y-3">
              {reorders.filter(r => r.recommended_reorder_qty > 0).map(r => (
                <div key={r.product_id} className="flex items-center justify-between border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{r.product_name}</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Stock remaining: <span className="font-bold text-rose-600">{r.predicted_days_remaining} days</span></p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Average daily demand: {r.avg_daily_demand} units/day</p>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-sm font-black text-slate-800 dark:text-slate-100 font-mono">Qty: {r.recommended_reorder_qty}</span>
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
            <div className="border-t border-slate-100 dark:border-slate-800 pt-6 mt-6">
              <h3 className="text-xs font-extrabold uppercase text-slate-400 tracking-wider mb-4">Approved Purchase Orders & negotiations</h3>
              <div className="space-y-3">
                {purchaseOrdersList.map(po => (
                  <div key={po.poId} className="border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/30 flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">PO #{po.poId}</h4>
                      <p className="text-[10px] text-slate-400 mt-1">Product: ID #{po.productId} | Requested Qty: {po.requestedQty}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Status: <span className="font-extrabold text-pastel-blue-dark">{po.status}</span></p>
                    </div>
                    <button 
                      onClick={() => fetchNegotiationLogs(po.poId)}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-[10px] font-bold flex items-center gap-1.5 hover-scale"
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
                <div className="bg-white dark:bg-slate-800 transition-colors duration-200 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700/50 w-full max-w-md p-6 relative flex flex-col max-h-[500px]">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">PO #{selectedPoId} Negotiation Log</h3>
                  <p className="text-[10px] text-slate-400 mb-4">Negotiate price adjustments, delays, and details with the supplier</p>
                  
                  <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                    {chatLoading ? (
                      <p className="text-xs text-slate-400 text-center py-4">Loading messages...</p>
                    ) : (
                      negotiationLogs.map(log => (
                        <div key={log.logId} className={`flex flex-col max-w-[80%] p-3 rounded-2xl text-xs font-semibold ${log.senderRole === 'MANAGER' ? 'bg-pastel-blue text-slate-700 dark:text-slate-200 ml-auto' : 'bg-white dark:bg-slate-800 transition-colors duration-200 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 mr-auto'}`}>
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
                      className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs focus:outline-none"
                      placeholder="Type note (e.g. 5% discount negotiated)..."
                      value={newNegotiationNote}
                      onChange={e => setNewNegotiationNote(e.target.value)}
                      required
                    />
                    <button type="submit" className="px-4 bg-pastel-blue-dark text-white rounded-xl text-xs font-bold hover-scale">Send</button>
                    <button type="button" onClick={() => setSelectedPoId(null)} className="px-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold hover-scale">Close</button>
                  </form>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Tab 4: Audits Anomalies */}
        {activeTab === 'ANOMALIES' && (
          <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm max-w-3xl mx-auto w-full">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Billing Anomaly Flags</h3>
            <div className="space-y-3">
              {anomalies.filter(f => !f.reviewed).map(f => (
                <div key={f.flagId} className={`flex items-center justify-between border p-4 rounded-2xl ${f.reviewed ? 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30' : 'border-rose-100 bg-rose-50/10'}`}>
                  <div className="flex gap-3">
                    <AlertTriangle className={`h-5 w-5 ${f.reviewed ? 'text-slate-400' : 'text-rose-600'}`} />
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Sale #{f.saleId}</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-1">Anomaly Type: {f.anomalyType}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Score: <span className="font-bold text-rose-700">{f.anomalyScore}</span> | Cashier ID: #{f.cashierId}</p>
                    </div>
                  </div>
                  <div>
                    {!f.reviewed ? (
                      <button 
                        onClick={() => handleReviewAnomaly(f.flagId)}
                        className="px-4 py-2 bg-pastel-green-dark hover:bg-pastel-green text-white text-xs font-bold rounded-xl hover-scale shadow-sm"
                      >
                        Mark Reviewed
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">Reviewed</span>
                    )}
                  </div>
                </div>
              ))}
              {anomalies.filter(f => !f.reviewed).length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6 font-semibold">No anomalous transactions flagged for this branch.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: Inter-Branch Transfers */}
        {activeTab === 'TRANSFERS' && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Request form */}
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Request Stock Transfer</h3>
              <form onSubmit={handleRequestTransfer} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Source Branch</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 transition-colors duration-200"
                    value={reqTransferBranch}
                    onChange={e => setReqTransferBranch(e.target.value)}
                  >
                    <option value="1">Branch 1 (Metro Mall)</option>
                    <option value="2">Branch 2 (City Center)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Product ID</label>
                  <input 
                    type="number" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs" 
                    placeholder="Enter Product ID"
                    value={reqTransferProd}
                    onChange={e => setReqTransferProd(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Quantity</label>
                  <input 
                    type="number" 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs" 
                    placeholder="Units to transfer"
                    value={reqTransferQty}
                    onChange={e => setReqTransferQty(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="w-full py-3 bg-pastel-blue-dark text-white font-bold rounded-xl text-xs hover-scale shadow-sm">
                  Send Transfer Request
                </button>
              </form>
            </div>

            {/* List transfers */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Transfer Requests Feed</h3>
              <div className="space-y-3">
                {transfers.map(t => {
                  const isIncoming = t.toBranch === branchId;
                  return (
                    <div key={t.transferId} className="flex items-center justify-between border border-slate-100 dark:border-slate-800 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${isIncoming ? 'bg-pastel-blue text-blue-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                            {isIncoming ? 'INCOMING' : 'OUTGOING'}
                          </span>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Product #{t.productId}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {isIncoming ? `From Branch #${t.fromBranch} to your branch` : `From your branch to Branch #${t.toBranch}`}
                        </p>
                        <p className="text-[10px] text-slate-400">Quantity: <span className="font-bold text-slate-700 dark:text-slate-200">{t.quantity} units</span></p>
                      </div>
                      
                      <div>
                        {t.status === 'REQUESTED' && !isIncoming && (
                          <button 
                            onClick={() => handleApproveIncomingTransfer(t.transferId)}
                            className="px-4 py-2 bg-pastel-green-dark hover:bg-pastel-green text-white text-xs font-bold rounded-xl hover-scale shadow-sm"
                          >
                            Approve & Ship
                          </button>
                        )}
                        {t.status === 'REQUESTED' && isIncoming && (
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">Pending Approval</span>
                        )}
                        {t.status === 'COMPLETED' && (
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">Completed</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* Tab 6: Vision Shelf Audit */}
        {activeTab === 'SHELF_AUDIT' && (
          <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm max-w-3xl mx-auto w-full">
            <div className="flex items-center gap-2 mb-4">
              <Camera className="h-5 w-5 text-pastel-blue-dark" />
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Vision-Based Physical Shelf Audit</h3>
                <p className="text-[10px] text-slate-400">Upload a photograph of a retail shelf to check real-time stock levels using AI image detection</p>
              </div>
            </div>

            <form onSubmit={handleRunShelfAudit} className="flex gap-4 items-center bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 mb-6">
              <input 
                type="file" 
                accept="image/*"
                className="text-xs text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-pastel-blue file:text-pastel-blue-dark hover:file:bg-pastel-blue/80 cursor-pointer"
                onChange={e => setShelfAuditFile(e.target.files[0])}
                required
              />
              <button 
                type="submit" 
                disabled={auditLoading}
                className="px-6 py-2.5 bg-pastel-blue-dark text-white font-bold rounded-xl text-xs hover-scale shadow-sm ml-auto"
              >
                {auditLoading ? 'Analyzing Photo...' : 'Run Vision Audit'}
              </button>
            </form>

            {shelfAuditResult && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] uppercase font-extrabold text-slate-400">Audit Results (Simulated)</span>
                  <span className="text-[9px] text-slate-400 font-semibold">{shelfAuditResult.audit_timestamp}</span>
                </div>
                
                <div className="space-y-3">
                  {shelfAuditResult.detected_items.map(item => (
                    <div key={item.product_id} className="border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.product_name}</h4>
                        <p className="text-[10px] text-slate-400 mt-1">Expected Inventory: {item.expected_qty} units</p>
                        <p className="text-[10px] text-slate-400">Detected on Shelf: <span className="font-extrabold text-slate-700 dark:text-slate-200">{item.shelf_qty} units</span></p>
                      </div>
                      
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${item.status === 'OK' ? 'bg-pastel-green text-emerald-800' : 'bg-pastel-red text-rose-800'}`}>
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 7: AI Shift Scheduler */}
        {activeTab === 'SHIFT_SCHEDULER' && (
          <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm max-w-3xl mx-auto w-full">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-pastel-blue-dark" />
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Smart Shift Scheduler & Demand Recommender</h3>
                <p className="text-[10px] text-slate-400">AI-optimized cashier shift timings recommended based on hourly peak checkout transaction traffic</p>
              </div>
            </div>

            {scheduleLoading ? (
              <p className="text-xs text-slate-400 text-center py-8">Loading schedule metrics...</p>
            ) : (
              shiftSchedule && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-[9px] uppercase font-extrabold text-slate-400">Branch Analyzed</span>
                      <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">Branch #{shiftSchedule.branch_id}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-extrabold text-slate-400">Traffic Source</span>
                      <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">30-Day POS Transactions</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-extrabold text-slate-400">Last Computed</span>
                      <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5">Just now</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {shiftSchedule.schedule.map((shift, idx) => (
                      <div key={idx} className="border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{shift.shift_name}</h4>
                          <p className="text-[10px] text-slate-400 mt-1">Average hourly sales checks: {shift.avg_hourly_txns} txns/hr</p>
                          <p className="text-[10px] text-slate-400">Traffic Indicator: <span className={`font-extrabold ${shift.traffic_level === 'NORMAL' ? 'text-slate-500 dark:text-slate-400' : 'text-rose-600'}`}>{shift.traffic_level}</span></p>
                        </div>
                        
                        <div className="text-right">
                          <span className="text-sm font-black text-slate-800 dark:text-slate-100 font-mono">Count: {shift.recommended_cashiers}</span>
                          <span className="block text-[9px] text-slate-400 font-semibold">Recommended Cashiers</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        )}

      

        {/* PRODUCTS MODULE */}
        {activeTab === 'PRODUCTS' && (
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700 p-6 rounded-3xl shadow-xl max-w-6xl mx-auto w-full">
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <Package className="text-pastel-blue" /> Product Directory
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">ID</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Name</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Category</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Price</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Reorder Threshold</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                      <td className="p-3 text-sm font-mono text-slate-500">{p.id}</td>
                      <td className="p-3 text-sm font-bold text-slate-700 dark:text-slate-200">{p.name}</td>
                      <td className="p-3">
                        <span className="px-2 py-1 bg-pastel-purple/10 text-pastel-purple text-xs font-bold rounded-full">{p.category}</span>
                      </td>
                      <td className="p-3 text-sm font-semibold text-slate-700 dark:text-slate-200">₹{p.unitPrice?.toFixed(2) || '0.00'}</td>
                      <td className="p-3 text-sm font-semibold text-slate-500">{p.reorderThreshold}</td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr><td colSpan="5" className="p-4 text-center text-slate-500">No products found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES MODULE */}
        {activeTab === 'CATEGORIES' && (
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700 p-6 rounded-3xl shadow-xl max-w-6xl mx-auto w-full">
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <ListChecks className="text-pastel-purple" /> Category Overview
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...new Set(products.map(p => p.category))].map(cat => (
                <div key={cat} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                  <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{cat}</h3>
                  <p className="text-sm text-slate-500 mb-1">
                    Total Products: <span className="font-bold text-slate-700 dark:text-slate-300">{products.filter(p => p.category === cat).length}</span>
                  </p>
                </div>
              ))}
              {products.length === 0 && (
                <p className="text-slate-500">No categories found.</p>
              )}
            </div>
          </div>
        )}

        {/* SUPPLIERS MODULE */}
        {activeTab === 'SUPPLIERS' && (
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700 p-6 rounded-3xl shadow-xl max-w-6xl mx-auto w-full">
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <Truck className="text-pastel-teal" /> Supplier Directory
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">ID</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Company Name</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Contact Email</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map(s => (
                    <tr key={s.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                      <td className="p-3 text-sm font-mono text-slate-500">{s.id}</td>
                      <td className="p-3 text-sm font-bold text-slate-700 dark:text-slate-200">{s.name}</td>
                      <td className="p-3 text-sm text-slate-600 dark:text-slate-300">{s.contactEmail}</td>
                      <td className="p-3 text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                        <Sparkles className="h-4 w-4 text-yellow-400"/> {s.rating}/5
                      </td>
                    </tr>
                  ))}
                  {suppliers.length === 0 && (
                    <tr><td colSpan="4" className="p-4 text-center text-slate-500">No suppliers found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CUSTOMERS MODULE */}
        {activeTab === 'CUSTOMERS' && (
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700 p-6 rounded-3xl shadow-xl max-w-6xl mx-auto w-full">
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <Users className="text-pastel-pink" /> Customer Database
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">ID</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Name</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Email</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Loyalty Points</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                      <td className="p-3 text-sm font-mono text-slate-500">{c.id}</td>
                      <td className="p-3 text-sm font-bold text-slate-700 dark:text-slate-200">{c.name}</td>
                      <td className="p-3 text-sm text-slate-600 dark:text-slate-300">{c.email}</td>
                      <td className="p-3 text-sm font-semibold text-pastel-purple">{c.loyaltyPoints || 0}</td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr><td colSpan="4" className="p-4 text-center text-slate-500">No customers found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
        
        {/* EMPLOYEES MODULE */}
        {activeTab === 'EMPLOYEES' && (
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700 p-6 rounded-3xl shadow-xl max-w-6xl mx-auto w-full">
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <User className="text-pastel-blue" /> Employee Directory
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">ID</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Name</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Email</th>
                    <th className="p-3 text-sm font-bold text-slate-500 dark:text-slate-400">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map(e => (
                    <tr key={e.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                      <td className="p-3 text-sm font-mono text-slate-500">{e.id}</td>
                      <td className="p-3 text-sm font-bold text-slate-700 dark:text-slate-200">{e.name}</td>
                      <td className="p-3 text-sm text-slate-600 dark:text-slate-300">{e.email}</td>
                      <td className="p-3 text-sm font-bold text-slate-700 dark:text-slate-200">{e.role}</td>
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr><td colSpan="4" className="p-4 text-center text-slate-500">No employees found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AI MANAGER MODULE */}
        {activeTab === 'AI_MANAGER' && (
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700 p-8 rounded-3xl shadow-xl max-w-4xl mx-auto w-full flex flex-col items-center justify-center text-center min-h-[500px]">
             <div className="bg-gradient-to-br from-pastel-purple/20 to-pastel-blue/20 w-32 h-32 rounded-full flex items-center justify-center mb-6 shadow-inner animate-pulse">
               <Brain className="h-14 w-14 text-pastel-purple" />
             </div>
             <h2 className="text-3xl font-black bg-gradient-to-r from-pastel-purple to-pastel-blue bg-clip-text text-transparent mb-4">
               RetailGPT Dashboard
             </h2>
             <p className="text-slate-500 dark:text-slate-400 max-w-lg mb-8 text-lg">
               I am your intelligent Retail Assistant. I can analyze sales trends, predict inventory shortages, and give actionable insights.
             </p>
             <button 
                onClick={() => document.getElementById('chat-bubble-button')?.click()}
                className="bg-pastel-purple hover:bg-pastel-purple-dark text-white font-bold py-3 px-8 rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 flex items-center gap-2">
               <MessageSquare className="w-5 h-5" /> Open Chat Interface
             </button>
          </div>
        )}


      </div>
    </div>
    </Layout>
  );
}

export default ManagerDashboard;
