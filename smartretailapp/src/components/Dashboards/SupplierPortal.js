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
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:text-slate-100'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            My Pending Purchase Orders
          </button>
        </div>

        {/* Tab 1: Orders list */}
        {activeTab === 'ORDERS' && (
          <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Assigned Purchase Orders</h3>
            <div className="space-y-4">
              {purchaseOrders.map(po => (
                <div key={po.poId} className="border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/20 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900/50 transition-all flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">PO ID: #{po.poId}</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Branch ID: #{po.branchId} | Requested Qty: {po.requestedQty} units</p>
                    <p className="text-[10px] text-slate-400">Created: {new Date(po.createdAt).toLocaleDateString()}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-1">Status: <span className="font-extrabold text-pastel-blue-dark">{po.status}</span></p>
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
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700/50 w-full max-w-md p-6 relative flex flex-col max-h-[550px]">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">PO #{selectedPoId} Negotiation & ETA</h3>
              <p className="text-[10px] text-slate-400 mb-4">Send messages to branch manager and confirm your estimated delivery date</p>
              
              {/* ETA Confirmation form */}
              <div className="bg-slate-50 dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4 flex gap-2 items-end">
                <div className="flex-1">
                  <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Confirm Delivery ETA</label>
                  <input 
                    type="date"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs focus:outline-none"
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
              <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                {chatLoading ? (
                  <p className="text-xs text-slate-400 text-center py-4">Loading messages...</p>
                ) : (
                  negotiationLogs.map(log => (
                    <div key={log.logId} className={`flex flex-col max-w-[80%] p-3 rounded-2xl text-xs font-semibold ${log.senderRole === 'SUPPLIER' ? 'bg-pastel-blue text-slate-700 dark:text-slate-200 ml-auto' : 'bg-white dark:bg-slate-800 transition-colors duration-200 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 mr-auto'}`}>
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
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs focus:outline-none"
                  placeholder="Type note to branch manager..."
                  value={newNegotiationNote}
                  onChange={e => setNewNegotiationNote(e.target.value)}
                  required
                />
                <button type="submit" className="px-4 bg-pastel-blue-dark text-white rounded-xl text-xs font-bold hover-scale">Send</button>
                <button type="button" onClick={() => { setSelectedPoId(null); setEtaDate(''); }} className="px-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold hover-scale">Close</button>
              </form>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}

export default SupplierPortal;
