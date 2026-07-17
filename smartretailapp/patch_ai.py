import re
with open('src/components/Shared/AIChatAssistant.js', 'r', encoding='utf-8') as f:
    content = f.read()
    
old_token_logic = "'Authorization': \Bearer \"
new_token_logic = "'Authorization': \Bearer \"

content = content.replace(old_token_logic, new_token_logic)

with open('src/components/Shared/AIChatAssistant.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Fixed AI Chat Assistant token!")
