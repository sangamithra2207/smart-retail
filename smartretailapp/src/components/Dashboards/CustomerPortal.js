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

function CustomerPortal() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [activeTab, setActiveTab] = useState('HISTORY');
  
  
  const [customerProfile, setCustomerProfile] = useState({ referralCode: "RETAIL-50" });
  const [shoppingDna, setShoppingDna] = useState({ categoryStats: [{category: "Electronics", quantity: 5}] });
  const [restockAlerts, setRestockAlerts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [selectedProdForWishlist, setSelectedProdForWishlist] = useState('');
  const [allProducts, setAllProducts] = useState([]);


// States
  const [history, setHistory] = useState([]);
  const [loyalty, setLoyalty] = useState(null);
  const [offers, setOffers] = useState([]);

  // Customer Portal Features States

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
        const prodRes = await fetch(`${API_BASE}/products`, { headers: fetchHeaders() });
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
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:text-slate-100'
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
          <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">My Invoices</h3>
            <div className="space-y-4">
              {history.map(h => (
                <div key={h.saleId} className="border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/20 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900/50 transition-all flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Invoice ID: TXN-{h.saleId}</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Date: {h.saleTimestamp}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-1">Payment Method: {h.paymentMethod} | Discount Applied: ₹{h.discountApplied}</p>
                    
                    {/* Items expand */}
                    <div className="flex gap-2 flex-wrap mt-2">
                      {h.items.map(item => (
                        <span key={item.productId} className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[9px] px-2 py-0.5 rounded-full font-bold">
                          {item.name} (x{item.quantity})
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-3">
                    <span className="text-md font-black text-slate-800 dark:text-slate-100 font-mono">₹{h.totalAmount?.toFixed(2)}</span>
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
        {/* Tab 4: Shopping DNA & Alerts */}
        {activeTab === 'DNA' && (
          <div className="grid grid-cols-3 gap-6">
            {/* Category DNA Chart */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">🧬 Your Shopping DNA</h3>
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
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">⏰ Smart Restock Alerts</h3>
              <p className="text-[10px] text-slate-400 mb-4">Autopilot replenishment warnings based on your repurchase cadence</p>
              
              <div className="flex-1 overflow-y-auto space-y-3 max-h-64 pr-1">
                {restockAlerts.map(alert => (
                  <div key={alert.productId} className={`border p-3 rounded-2xl flex flex-col gap-1.5 ${alert.needsRestock ? 'bg-rose-50/20 border-rose-100' : 'bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800'}`}>
                    <div className="flex justify-between items-baseline">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{alert.productName}</h4>
                      <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${alert.needsRestock ? 'bg-pastel-red text-rose-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                        {alert.needsRestock ? 'OVERDUE' : 'HEALTHY'}
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-400">Repurchase cadence: every {alert.purchaseCadenceDays} days</p>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400">Days since last checkout: {alert.daysSinceLastPurchase} days</p>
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
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">Add to Wishlist</h3>
              <p className="text-[10px] text-slate-400 mb-4">Save products here to track availability and price drop notifications</p>
              
              <form onSubmit={handleAddToWishlist} className="space-y-4">
                <div>
                  <label className="block text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Select Product</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 transition-colors duration-200 focus:outline-none font-semibold text-slate-700 dark:text-slate-200"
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
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">My Wishlisted Products</h3>
              
              <div className="grid grid-cols-2 gap-4">
                {wishlist.map(p => (
                  <div key={p.productId} className="border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900 flex flex-col justify-between">
                    <div>
                      <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400 block">{p.category}</span>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-1">{p.name}</h4>
                      <span className="block text-sm font-black text-slate-800 dark:text-slate-100 font-mono mt-2">₹{p.unitPrice?.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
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


// ==========================================


            </div>
          </div>
        )}

        {/* Tab 2: Loyalty */}
        {activeTab === 'LOYALTY' && loyalty && (
          <div className="grid grid-cols-3 gap-6">
            
            {/* Balance Card */}
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col items-center justify-center text-center">
              <Award className="h-10 w-10 text-pastel-yellow-dark mb-2" />
              <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">My Points Balance</span>
              <span className="text-4xl font-black text-slate-800 dark:text-slate-100 font-mono mt-2">{loyalty.points}</span>
              <span className="bg-pastel-yellow font-bold text-[10px] px-3 py-1 rounded-full text-slate-700 dark:text-slate-200 mt-3">{loyalty.tier} Member</span>
            </div>

            {/* Progression Card */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Tier Progress Tracker</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Earn points automatically on every retail store checkout. 1 point for every ₹10 spent.
                </p>
              </div>

              {loyalty.nextTierPoints > 0 ? (
                <div className="space-y-2 mt-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">Current Balance: {loyalty.points} pts</span>
                    <span className="text-slate-700 dark:text-slate-200">Next Tier Goal: {loyalty.nextTierPoints} pts</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700/50">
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
                <div className="mt-4 bg-pastel-yellow/20 border border-pastel-yellow/40 p-4 rounded-xl text-xs text-slate-700 dark:text-slate-200 font-bold">
                  Congratulations! You are on our highest Gold Tier (7% flat checkout discount applied).
                </div>
              )}
            </div>

            {/* Points transaction ledger */}
            <div className="col-span-3 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Loyalty Ledger</h3>
              <div className="space-y-3">
                {loyalty.transactions.map(t => (
                  <div key={t.loyaltyTxId} className="flex justify-between items-center border-b border-slate-50 pb-2">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{t.reason}</p>
                      <p className="text-[9px] text-slate-400">Date: {t.createdAt}</p>
                    </div>
                    <span className={`text-xs font-black font-mono ${t.pointsDelta >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {t.pointsDelta >= 0 ? `+${t.pointsDelta}` : t.pointsDelta} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Refer & Earn Card */}
            {customerProfile && (
              <div className="col-span-3 bg-gradient-to-tr from-pastel-purple/20 to-pastel-pink/20 border border-pastel-purple/35 p-6 rounded-3xl shadow-sm">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">🎁 Refer & Earn Rewards Program</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">Share your unique code. You and your friend both earn 50 loyalty points on signup!</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">My Referral Code</span>
                    <span className="bg-white dark:bg-slate-800 transition-colors duration-200 border-2 border-dashed border-pastel-purple text-pastel-purple-dark font-mono font-extrabold text-sm px-4 py-2 rounded-xl mt-1.5 block tracking-wide select-all shadow-sm">
                      {customerProfile.referralCode}
                    </span>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Tab 3: Personalized Offers */}
        {activeTab === 'OFFERS' && (
          <div className="grid grid-cols-2 gap-6">
            {offers.map((o, idx) => (
              <div 
                key={idx} 
                className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm relative overflow-hidden flex flex-col justify-between"
              >
                {/* Decorative Accent */}
                <div className="absolute right-0 top-0 w-24 h-24 bg-pastel-purple/30 rounded-bl-full -mr-6 -mt-6 z-0" />
                
                <div className="z-10">
                  <div className="bg-pastel-purple/60 text-pastel-purple-dark text-[9px] font-extrabold px-2 py-0.5 rounded-full w-fit uppercase tracking-wider mb-3">
                    AI Curated Campaign
                  </div>
                  <h3 className="text-md font-bold text-slate-800 dark:text-slate-100">{o.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed pr-8">{o.description}</p>
                </div>
                
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4 mt-6">
                  <span className="text-[10px] text-slate-400 font-bold">Use Coupon Code:</span>
                  <span className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-mono font-bold text-xs px-3 py-1.5 rounded-xl uppercase tracking-wider">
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

        {/* Tab 4: Shopping DNA & Alerts */}
        {activeTab === 'DNA' && (
          <div className="grid grid-cols-3 gap-6">
            {/* Category DNA Chart */}
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">🧬 Your Shopping DNA</h3>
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
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm flex flex-col">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">⏰ Smart Restock Alerts</h3>
              <p className="text-[10px] text-slate-400 mb-4">Autopilot replenishment warnings based on your repurchase cadence</p>
              
              <div className="flex-1 overflow-y-auto space-y-3 max-h-64 pr-1">
                {restockAlerts.map(alert => (
                  <div key={alert.productId} className={`border p-3 rounded-2xl flex flex-col gap-1.5 ${alert.needsRestock ? 'bg-rose-50/20 border-rose-100' : 'bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800'}`}>
                    <div className="flex justify-between items-baseline">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{alert.productName}</h4>
                      <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${alert.needsRestock ? 'bg-pastel-red text-rose-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                        {alert.needsRestock ? 'OVERDUE' : 'HEALTHY'}
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-400">Repurchase cadence: every {alert.purchaseCadenceDays} days</p>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400">Days since last checkout: {alert.daysSinceLastPurchase} days</p>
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
            <div className="bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">Add to Wishlist</h3>
              <p className="text-[10px] text-slate-400 mb-4">Save products here to track availability and price drop notifications</p>
              
              <form onSubmit={handleAddToWishlist} className="space-y-4">
                <div>
                  <label className="block text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Select Product</label>
                  <select 
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 transition-colors duration-200 focus:outline-none font-semibold text-slate-700 dark:text-slate-200"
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
            <div className="col-span-2 bg-white dark:bg-slate-800 transition-colors duration-200 border border-pastel-slate-DEFAULT p-6 rounded-3xl shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">My Wishlisted Products</h3>
              
              <div className="grid grid-cols-2 gap-4">
                {wishlist.map(p => (
                  <div key={p.productId} className="border border-slate-100 dark:border-slate-800 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-700/50 dark:bg-slate-900 flex flex-col justify-between">
                    <div>
                      <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400 block">{p.category}</span>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-1">{p.name}</h4>
                      <span className="block text-sm font-black text-slate-800 dark:text-slate-100 font-mono mt-2">₹{p.unitPrice?.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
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

export default CustomerPortal;
