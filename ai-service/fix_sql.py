import re

with open('main.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('SELECT name, quantity, reorder_threshold FROM inventory JOIN products ON inventory.product_id = products.product_id WHERE quantity <= reorder_threshold LIMIT 10', 'SELECT product_id, quantity, reorder_threshold FROM inventory WHERE quantity <= reorder_threshold LIMIT 10')

with open('main.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed SQL Query")
