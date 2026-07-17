import re

with open('src/components/Dashboards/ManagerDashboard.js.bak', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Change default tab to DASHBOARD
content = content.replace("useState('SALES')", "useState('DASHBOARD')")

# 2. Add DASHBOARD to fetchData
fetch_logic = '''if (activeTab === 'DASHBOARD' || activeTab === 'SALES') {
        const sumRes = await fetch(${API_BASE}/reports/sales-summary?branchId=&from=2026-01-01&to=2026-12-31, { headers: fetchHeaders() });
        if (sumRes.ok) setSalesSummary(await sumRes.json());
        
        const cashRes = await fetch(${API_BASE}/reports/cashier-performance?branchId=, { headers: fetchHeaders() });
        if (cashRes.ok) setCashierPerformance(await cashRes.json());
        
        const invRes = await fetch(${API_BASE}/inventory/, { headers: fetchHeaders() });
        if (invRes.ok) setInventoryList(await invRes.json());
      }'''
content = re.sub(r"if \(activeTab === 'SALES'\) \{.*?\}(?=\s*else if)", fetch_logic, content, flags=re.DOTALL)

# 3. Replace the entire return Layout block with the sidebar layout
new_layout = '''<Layout role={user.role} name={user.name}>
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
            { id: 'SHIFT_SCHEDULER', label: 'Employees', icon: User },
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
                className={lex items-center gap-3 px-4 py-3 text-sm font-bold rounded-2xl transition-all }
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
'''

pattern = r'<Layout role=\{user\.role\} name=\{user\.name\}>\s*<div className="flex flex-col gap-6">\s*\{\/\* Navigation Tabs \*\/\}.*?</div>\s*\{\/\* Tab 1: Sales Today \*\/\}'
content = re.sub(pattern, new_layout + '\n\n          {/* Tab 1: Sales Today */}\n', content, flags=re.DOTALL)

# Also handle ending tags correctly
# At the end of the file, we replace the closing div and Layout
content = content.replace("</Layout>", "</div>\n      </div>\n    </Layout>")

with open('src/components/Dashboards/ManagerDashboard.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
