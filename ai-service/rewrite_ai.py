import re

with open('main.py', 'r', encoding='utf-8') as f:
    content = f.read()

new_func = '''def get_natural_language_report(payload: NLQuery):
    """
    Conversational AI Chat Assistant endpoint powered by Gemini.
    """
    question = payload.question
    branch_id = getattr(payload, "branch_id", None)
    
    if not gemini_model:
        return {"reply": "Hello! I am your AI Assistant (running in Free/Offline Demo mode). I can help answer basic queries using my local fallback engine, but I need a valid GEMINI_API_KEY configured for advanced responses!"}
        
    try:
        # Gather data from DB
        db = SessionBranch()
        
        # 1. Inventory Summary
        low_stock = db.execute(text("SELECT name, quantity, reorder_threshold FROM inventory JOIN products ON inventory.product_id = products.product_id WHERE quantity <= reorder_threshold LIMIT 10")).fetchall()
        low_stock_str = ", ".join([f"{r[0]} (Qty: {r[1]})" for r in low_stock]) if low_stock else "None"
        
        # 2. Sales Summary (Today)
        sales_res = db.execute(text("SELECT COUNT(*), SUM(total_amount) FROM sales WHERE DATE(sale_timestamp) = CURDATE()")).fetchone()
        today_orders = sales_res[0] if sales_res else 0
        today_revenue = sales_res[1] if sales_res and sales_res[1] else 0.0
        
        # 3. Employee Performance
        emp_res = db.execute(text("SELECT cashier_id, COUNT(*) as txns FROM sales GROUP BY cashier_id ORDER BY txns DESC LIMIT 3")).fetchall()
        emp_str = ", ".join([f"Cashier {r[0]} ({r[1]} sales)" for r in emp_res]) if emp_res else "None"
        
        # 4. Pending Deliveries
        po_res = db.execute(text("SELECT po_id, status FROM purchase_orders WHERE status != 'COMPLETED'")).fetchall()
        po_str = f"{len(po_res)} pending orders" if po_res else "None"
        
        db.close()

        # Build strict prompt
        prompt = f"""You are RetailGPT, an AI Retail Manager Assistant.
The AI must never invent business data.
If information is unavailable, respond EXACTLY: "I don't have enough business data to answer this accurately." and explain WHY.
Always provide recommendations.
Use professional language.
Use bullet points.
Never answer unrelated questions.
If users ask general questions unrelated to retail management, politely respond: "I'm designed to assist with retail operations, inventory management, sales analytics, and business intelligence."

--- CURRENT BUSINESS DATA ---
Total Orders Today: {today_orders}
Total Revenue Today: 
Low Stock Products: {low_stock_str}
Top Cashiers Today: {emp_str}
Pending Deliveries: {po_str}
-----------------------------

User Question: {question}
"""

        # Call Gemini
        response = gemini_model.generate_content(prompt)
        return {"reply": response.text.strip()}
            
    except Exception as ex:
        logger.error(f"Error calling Gemini LLM: {ex}")
        return {"reply": "Error generating response."}
'''

pattern = r'def get_natural_language_report\(payload: NLQuery\):.*?return \{"reply": "Error generating response."\}'
content = re.sub(pattern, new_func, content, flags=re.DOTALL)

with open('main.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
