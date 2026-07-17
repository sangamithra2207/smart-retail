import re

with open('src/components/Shared/Login.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Import Eye and EyeOff
content = content.replace("Activity, ShieldAlert", "Eye, EyeOff, Activity, ShieldAlert")

# 2. Add showPassword state
content = content.replace(
    "const [password, setPassword] = useState('');",
    "const [password, setPassword] = useState('');\n  const [showPassword, setShowPassword] = useState(false);"
)

# 3. Replace all password inputs to include the toggle
password_input_block = '''<input 
                  type="password" 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-blue"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />'''

replacement_block = '''<div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-blue pr-10"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>'''

content = content.replace(password_input_block, replacement_block)

# Customer Registration Password Input Block
reg_password_input_block = '''<input 
                      type="password" 
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                      required
                    />'''

reg_replacement_block = '''<div className="relative">
                      <input 
                        type={showPassword ? "text" : "password"} 
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors duration-200/50 text-sm focus:outline-none focus:ring-2 focus:ring-pastel-purple pr-10"
                        placeholder="••••••••"
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        required
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>'''

content = content.replace(reg_password_input_block, reg_replacement_block)

with open('src/components/Shared/Login.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Successfully added eye toggle to Login.js")
