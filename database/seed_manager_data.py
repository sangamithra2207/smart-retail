import mysql.connector
import random
import datetime
from decimal import Decimal

def seed_manager_data():
    try:
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="root"
        )
        cursor = conn.cursor()
    except Exception as e:
        print("Error connecting to MySQL:", e)
        return

    print("Deleting old sales, sale items, returns, anomalies, POs, and transfers to avoid duplicates...")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")
    cursor.execute("TRUNCATE TABLE retail_branch.sale_items;")
    cursor.execute("TRUNCATE TABLE retail_branch.sales;")
    cursor.execute("TRUNCATE TABLE retail_branch.returns;")
    cursor.execute("TRUNCATE TABLE retail_branch.anomaly_flags;")
    cursor.execute("TRUNCATE TABLE retail_branch.purchase_orders;")
    cursor.execute("TRUNCATE TABLE retail_branch.stock_transfers;")
    cursor.execute("TRUNCATE TABLE retail_branch.forecast_log;")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")
    conn.commit()

    # Get all products
    cursor.execute("SELECT product_id, name, category, unit_price, reorder_threshold, supplier_id FROM retail_central.products")
    products = [dict(zip(["product_id", "name", "category", "unit_price", "reorder_threshold", "supplier_id"], row)) for row in cursor.fetchall()]

    # Fetch cashiers
    cursor.execute("SELECT user_id, name, branch_id FROM retail_central.users WHERE role = 'CASHIER'")
    cashiers = [dict(zip(["user_id", "name", "branch_id"], row)) for row in cursor.fetchall()]
    branch_1_cashiers = [c for c in cashiers if c["branch_id"] == 1]
    branch_2_cashiers = [c for c in cashiers if c["branch_id"] == 2]

    # Fetch customers
    cursor.execute("SELECT user_id FROM retail_central.users WHERE role = 'CUSTOMER'")
    customers = [row[0] for row in cursor.fetchall()]
    if not customers:
        customers = [7, 8, 9, 10, 11]

    # Timeframe: 75 days
    start_date = datetime.datetime.now() - datetime.timedelta(days=75)
    end_date = datetime.datetime.now()

    print("Generating 75 days of checkout history...")
    current_date = start_date
    sale_id_counter = 1
    
    sales_batch = []
    items_batch = []
    
    while current_date <= end_date:
        # Determine day multiplier for weekends
        is_weekend = current_date.weekday() in [4, 5, 6] # Fri, Sat, Sun
        multiplier = 1.5 if is_weekend else 1.0
        
        # 1. Branch 1 checkout generation
        txn_count_b1 = int(random.randint(8, 14) * multiplier)
        for _ in range(txn_count_b1):
            cashier = random.choice(branch_1_cashiers)
            customer_id = random.choice(customers)
            
            # Setup hour
            hour = random.randint(8, 21)
            minute = random.randint(0, 59)
            second = random.randint(0, 59)
            txn_time = current_date.replace(hour=hour, minute=minute, second=second)
            
            # Products
            chosen_prods = random.sample(products, random.randint(1, 4))
            subtotal = Decimal('0.00')
            items_lines = []
            
            for prod in chosen_prods:
                qty = random.randint(1, 3)
                unit_price = Decimal(str(prod["unit_price"]))
                line_total = unit_price * qty
                subtotal += line_total
                items_lines.append((prod["product_id"], qty, unit_price, line_total))
                
            gst = subtotal * Decimal('0.18')
            # 5% typical discount
            discount = subtotal * Decimal('0.05') if random.random() < 0.3 else Decimal('0.00')
            total = subtotal + gst - discount
            payment_method = random.choice(["CASH", "UPI", "CARD", "SPLIT"])
            
            sales_batch.append((sale_id_counter, 1, cashier["user_id"], customer_id, txn_time, payment_method, subtotal, gst, discount, total))
            for p_id, qty, u_price, l_total in items_lines:
                items_batch.append((sale_id_counter, p_id, qty, u_price, l_total))
                
            sale_id_counter += 1

        # 2. Branch 2 checkout generation
        txn_count_b2 = int(random.randint(6, 12) * multiplier)
        for _ in range(txn_count_b2):
            cashier = random.choice(branch_2_cashiers)
            customer_id = random.choice(customers)
            
            # Setup hour
            hour = random.randint(9, 20)
            minute = random.randint(0, 59)
            txn_time = current_date.replace(hour=hour, minute=minute)
            
            # Products
            chosen_prods = random.sample(products, random.randint(1, 3))
            subtotal = Decimal('0.00')
            items_lines = []
            
            for prod in chosen_prods:
                qty = random.randint(1, 2)
                unit_price = Decimal(str(prod["unit_price"]))
                line_total = unit_price * qty
                subtotal += line_total
                items_lines.append((prod["product_id"], qty, unit_price, line_total))
                
            gst = subtotal * Decimal('0.18')
            discount = Decimal('0.00')
            total = subtotal + gst - discount
            payment_method = random.choice(["CASH", "UPI", "CARD"])
            
            sales_batch.append((sale_id_counter, 2, cashier["user_id"], customer_id, txn_time, payment_method, subtotal, gst, discount, total))
            for p_id, qty, u_price, l_total in items_lines:
                items_batch.append((sale_id_counter, p_id, qty, u_price, l_total))
                
            sale_id_counter += 1
            
        current_date += datetime.timedelta(days=1)

    print(f"Inserting {len(sales_batch)} sales and {len(items_batch)} sale items...")
    
    # Bulk insert sales
    sales_sql = """
        INSERT INTO retail_branch.sales (sale_id, branch_id, cashier_id, customer_id, sale_timestamp, payment_method, subtotal, gst_amount, discount_applied, total_amount)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    cursor.executemany(sales_sql, sales_batch)
    
    # Bulk insert items
    items_sql = """
        INSERT INTO retail_branch.sale_items (sale_id, product_id, quantity, unit_price_at_sale, line_total)
        VALUES (%s, %s, %s, %s, %s)
    """
    cursor.executemany(items_sql, items_batch)
    conn.commit()

    # 3. Seed some Suspicious Anomalies directly to Sales and Anomaly Flags
    print("Seeding suspicious transactions & anomalies...")
    anomalous_sales = [
        # Large amount anomaly
        (sale_id_counter, 1, 4, 7, datetime.datetime.now() - datetime.timedelta(days=2), "CARD", Decimal('27000.00'), Decimal('4860.00'), Decimal('0.00'), Decimal('31860.00')),
        # Off-hours anomaly
        (sale_id_counter + 1, 1, 6, 8, datetime.datetime.now().replace(hour=2, minute=15), "CASH", Decimal('1500.00'), Decimal('270.00'), Decimal('0.00'), Decimal('1770.00')),
        # High discount anomaly
        (sale_id_counter + 2, 1, 4, 9, datetime.datetime.now() - datetime.timedelta(days=5), "UPI", Decimal('8000.00'), Decimal('1440.00'), Decimal('3600.00'), Decimal('5840.00'))
    ]
    
    cursor.executemany(sales_sql, anomalous_sales)
    
    # Insert items for these sales
    anomalous_items = [
        (sale_id_counter, 3, 10, Decimal('2700.00'), Decimal('27000.00')), # 10 JBL speakers
        (sale_id_counter + 1, 6, 5, Decimal('300.00'), Decimal('1500.00')),
        (sale_id_counter + 2, 1, 8, Decimal('1000.00'), Decimal('8000.00'))
    ]
    cursor.executemany(items_sql, anomalous_items)
    
    # Insert anomaly flags
    anomaly_flags_sql = """
        INSERT INTO retail_branch.anomaly_flags (sale_id, branch_id, cashier_id, anomaly_score, anomaly_type, reviewed, created_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """
    flags = [
        (sale_id_counter, 1, 4, Decimal('0.85'), "Unusually Large Amount", False, datetime.datetime.now() - datetime.timedelta(days=2)),
        (sale_id_counter + 1, 1, 6, Decimal('0.92'), "Off-hours Transaction", False, datetime.datetime.now()),
        (sale_id_counter + 2, 1, 4, Decimal('0.78'), "Excessive Discount Applied", True, datetime.datetime.now() - datetime.timedelta(days=5))
    ]
    cursor.executemany(anomaly_flags_sql, flags)
    conn.commit()

    # 4. Adjust Inventory for Branch 1 to trigger LOW and CRITICAL stock statuses
    print("Adjusting Branch 1 inventories to force critical alerts...")
    # Set low and critical stocks
    cursor.execute("UPDATE retail_branch.inventory SET quantity = 150 WHERE branch_id IN (1, 2)")
    
    critical_adjustments = [
        (1, 1, 3),   # Logitech Mouse: 3 units (threshold 15) -> CRITICAL
        (3, 1, 4),   # JBL Speaker: 4 units (threshold 10) -> CRITICAL
        (4, 1, 12),  # Syska Smart Bulb: 12 units (threshold 25) -> LOW
        (8, 1, 8),   # Fortune Soya Oil: 8 units (threshold 20) -> LOW
        (11, 1, 6),  # Levi Cotton T-Shirt: 6 units (threshold 15) -> LOW
    ]
    
    for p_id, b_id, qty in critical_adjustments:
        cursor.execute("UPDATE retail_branch.inventory SET quantity = %s WHERE product_id = %s AND branch_id = %s", (qty, p_id, b_id))
    conn.commit()

    # 5. Seed Purchase Orders
    print("Seeding Purchase Orders...")
    po_sql = """
        INSERT INTO retail_branch.purchase_orders (po_id, branch_id, supplier_id, product_id, requested_qty, approved_qty, status, created_by, created_at, approved_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    pos_data = [
        (101, 1, 1, 3, 20, None, 'PENDING', 2, datetime.datetime.now() - datetime.timedelta(days=1), None),
        (102, 1, 1, 1, 30, 30, 'APPROVED', 2, datetime.datetime.now() - datetime.timedelta(days=3), datetime.datetime.now() - datetime.timedelta(days=2)),
        (103, 1, 4, 20, 50, 50, 'RECEIVED', 2, datetime.datetime.now() - datetime.timedelta(days=6), datetime.datetime.now() - datetime.timedelta(days=5))
    ]
    cursor.executemany(po_sql, pos_data)
    conn.commit()

    # 6. Seed Stock Transfers
    print("Seeding Stock Transfers...")
    transfer_sql = """
        INSERT INTO retail_branch.stock_transfers (transfer_id, from_branch, to_branch, product_id, quantity, status, requested_by, created_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
    """
    transfers_data = [
        (201, 2, 1, 6, 50, 'REQUESTED', 3, datetime.datetime.now() - datetime.timedelta(days=1)),
        (202, 1, 2, 11, 20, 'COMPLETED', 2, datetime.datetime.now() - datetime.timedelta(days=4))
    ]
    cursor.executemany(transfer_sql, transfers_data)
    conn.commit()

    print("Data seeding completed successfully!")
    cursor.close()
    conn.close()

if __name__ == "__main__":
    seed_manager_data()
