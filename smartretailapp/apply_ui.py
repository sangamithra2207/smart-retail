import re

with open('src/components/Dashboards/ManagerDashboard.js', 'r', encoding='utf-8') as f:
    content = f.read()

# ADD STATES
state_additions = '''
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
'''
content = content.replace("const [salesSummary, setSalesSummary] = useState(null);", "const [salesSummary, setSalesSummary] = useState(null);\n" + state_additions)


# ADD FETCHING LOGIC
fetch_logic = '''
      // ADDED FETCHES
      if (activeTab === 'PRODUCTS' || activeTab === 'CATEGORIES') {
        const prodRes = await fetch(${API_BASE}/admin/products, { headers: fetchHeaders() });
        if (prodRes.ok) setProducts(await prodRes.json());
      } else if (activeTab === 'SUPPLIERS') {
        const supRes = await fetch(${API_BASE}/manager/suppliers, { headers: fetchHeaders() });
        if (supRes.ok) setSuppliers(await supRes.json());
      } else if (activeTab === 'CUSTOMERS') {
        const custRes = await fetch(${API_BASE}/manager/customers, { headers: fetchHeaders() });
        if (custRes.ok) setCustomers(await custRes.json());
      } else if (activeTab === 'EMPLOYEES') {
        const empRes = await fetch(${API_BASE}/manager/employees, { headers: fetchHeaders() });
        if (empRes.ok) setEmployees(await empRes.json());
      }
'''
content = content.replace("const cashRes = await fetch(${API_BASE}/reports/cashier-performance?branchId=, { headers: fetchHeaders() });", "const cashRes = await fetch(${API_BASE}/reports/cashier-performance?branchId=, { headers: fetchHeaders() });" + fetch_logic)


# ADD MODULES
modules = '''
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
                      <td className="p-3 text-sm font-semibold text-slate-700 dark:text-slate-200"></td>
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
'''

# REPLACE THE OLD PLACEHOLDERS WITH NEW MODULES
# We need to find the placeholder block we inserted earlier and replace it.
placeholder_start = "{/* Missing Tabs Placeholders */}"
placeholder_end = ")} </div>" # this regex might be tricky, let's just use re.sub

# Actually, the old missing_tabs was exactly this:
old_missing_tabs = '''        {/* Missing Tabs Placeholders */}
        {['PRODUCTS', 'CATEGORIES', 'SUPPLIERS', 'CUSTOMERS', 'AI_MANAGER'].includes(activeTab) && (
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700 p-8 rounded-3xl shadow-xl max-w-4xl mx-auto w-full flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="bg-gradient-to-br from-pastel-purple/20 to-pastel-blue/20 w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <Sparkles className="h-10 w-10 text-pastel-purple" />
            </div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-2">Module Under Development</h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-md">
              The {activeTab.replace('_', ' ').toLowerCase()} management module is currently being upgraded with our new premium design system. It will be available shortly!
            </p>
            {activeTab === 'AI_MANAGER' && (
              <p className="text-pastel-purple font-semibold mt-4">
                Tip: You can access the RetailGPT Assistant anytime using the floating chat button in the bottom right!
              </p>
            )}
          </div>
        )}'''

content = content.replace(old_missing_tabs, modules)

# Also fix the EMPLOYEES tab id! In the sidebar it was mapped to SHIFT_SCHEDULER. Let's make it EMPLOYEES and move SHIFT_SCHEDULER to Reports or something.
# Wait, let's just leave SHIFT_SCHEDULER as Shift Scheduler and add EMPLOYEES tab if it's missing, OR change the existing one.
content = content.replace("{ id: 'SHIFT_SCHEDULER', label: 'Employees', icon: User },", "{ id: 'EMPLOYEES', label: 'Employees', icon: User },")


with open('src/components/Dashboards/ManagerDashboard.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated ManagerDashboard with full implementations!")
