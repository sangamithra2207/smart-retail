import re

with open('main.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('SELECT product_id, quantity, reorder_threshold FROM inventory WHERE quantity <= reorder_threshold LIMIT 10', 'SELECT p.name, i.quantity, p.reorder_threshold FROM inventory i JOIN retail_central.products p ON i.product_id = p.product_id WHERE i.quantity <= p.reorder_threshold LIMIT 10')

with open('main.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed SQL Query")
