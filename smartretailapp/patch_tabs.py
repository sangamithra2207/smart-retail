import re

with open('src/components/Dashboards/ManagerDashboard.js', 'r', encoding='utf-8') as f:
    content = f.read()

# I want to insert new blocks right before </div>\n    </div>\n    </Layout>

missing_tabs = '''
        {/* Missing Tabs Placeholders */}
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
        )}
'''

content = content.replace("</div>\n    </div>\n    </Layout>", missing_tabs + "\n      </div>\n    </div>\n    </Layout>")

with open('src/components/Dashboards/ManagerDashboard.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Added missing tabs!")
