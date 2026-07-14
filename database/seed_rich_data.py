import mysql.connector
import datetime
import random
import decimal

def seed_rich_data():
    print("Starting rich data seeding (70 days history)...")
    
    # Connect to MySQL
    try:
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="root"
        )
        cursor = conn.cursor()
    except Exception as e:
        print(f"Error connecting to MySQL: {e}")
        return

    # Products catalog cache
    products = [
        # (id, name, category, unit_price)
        (1, 'Logitech Wireless Mouse', 'Electronics', 999.00),
        (2, 'SanDisk 64GB Flash Drive', 'Electronics', 650.00),
        (3, 'JBL Bluetooth Speaker', 'Electronics', 2999.00),
        (4, 'Syska LED Smart Bulb', 'Electronics', 499.00),
        (5, 'BoAt Wired Earphones', 'Electronics', 399.00),
        (6, 'Tata Salt 1kg', 'Grocery', 28.00),
        (7, 'Aashirvaad Atta 5kg', 'Grocery', 260.00),
        (8, 'Fortune Soya Oil 1L', 'Grocery', 145.00),
        (9, 'Amul Salted Butter 500g', 'Grocery', 275.00),
        (10, 'Maggi 2-Min Noodles 12pk', 'Grocery', 168.00),
        (11, 'Levi Cotton T-Shirt L', 'Apparel', 799.00),
        (12, 'Peter England Formal Shirt M', 'Apparel', 1299.00),
        (13, 'Jockey Men Socks Pack', 'Apparel', 299.00),
        (14, 'Puma Sports Socks Pack', 'Apparel', 399.00),
        (15, 'Adidas Sweatband Black', 'Apparel', 199.00),
        (16, 'Pigeon Stainless Water Bottle', 'Home', 450.00),
        (17, 'Milton Casserole Cookware', 'Home', 850.00),
        (18, 'Solimo Microfiber Bed Sheet', 'Home', 599.00),
        (19, 'Philips Hair Dryer 1000W', 'Home', 999.00),
        (20, 'Godrej Air Spray Fresh', 'Home', 149.00)
    ]

    # Clean old branch transactions and loyalty history
    print("Clearing old sale records...")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")
    cursor.execute("TRUNCATE retail_branch.sale_items;")
    cursor.execute("TRUNCATE retail_branch.sales;")
    cursor.execute("TRUNCATE retail_branch.returns;")
    cursor.execute("TRUNCATE retail_branch.loyalty_transactions;")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")
    conn.commit()

    # Generate dates (70 days ago to yesterday)
    today = datetime.date.today()
    start_date = today - datetime.timedelta(days=70)
    
    # We will simulate sales for each day
    current_date = start_date
    sale_count = 0
    item_count = 0

    print("Generating sales logs...")
    while current_date < today:
        day_of_week = current_date.weekday() # 0 = Monday, 6 = Sunday
        # Define weekend multiplier for sales volume
        vol_multiplier = 1.6 if day_of_week >= 5 else 1.0
        
        for branch_id in [1, 2]:
            # Number of transactions for this branch today
            num_sales = int(random.randint(4, 9) * vol_multiplier) if branch_id == 1 else int(random.randint(3, 7) * vol_multiplier)
            
            for _ in range(num_sales):
                # Choose Cashier
                cashier_id = random.choice([4, 6]) if branch_id == 1 else 5
                
                # Choose Customer (7-11) or Walk-in (None)
                customer_id = None
                if random.random() < 0.7:  # 70% registered customers
                    customer_id = random.randint(7, 11)
                
                # Random timestamp during opening hours
                hour = random.randint(9, 20)
                minute = random.randint(0, 59)
                second = random.randint(0, 59)
                sale_time = datetime.datetime.combine(current_date, datetime.time(hour, minute, second))
                
                # Payment method & sentiment
                payment_method = random.choice(['CASH', 'UPI', 'CARD', 'SPLIT'])
                sentiment = random.choice(['HAPPY', 'NEUTRAL', 'SAD'])
                
                # Select random products
                num_items = random.randint(1, 4)
                selected_products = random.sample(products, num_items)
                
                subtotal = decimal.Decimal('0.00')
                sale_details = []
                
                for prod_id, name, cat, unit_price in selected_products:
                    qty = random.randint(1, 3)
                    line_total = decimal.Decimal(str(unit_price)) * qty
                    subtotal += line_total
                    sale_details.append((prod_id, qty, unit_price, line_total))
                    
                # Loyalty discount
                discount_pct = decimal.Decimal('0.00')
                if customer_id:
                    # Give random discount levels based on simulation
                    discount_pct = random.choice([decimal.Decimal('0.00'), decimal.Decimal('0.03'), decimal.Decimal('0.07')])
                
                discount_applied = (subtotal * discount_pct).quantize(decimal.Decimal('0.01'))
                taxable_amount = subtotal - discount_applied
                gst_amount = (taxable_amount * decimal.Decimal('0.18')).quantize(decimal.Decimal('0.01'))
                total_amount = taxable_amount + gst_amount
                
                # Split payment distribution
                split_cash = None
                split_upi = None
                if payment_method == 'SPLIT':
                    split_cash = (total_amount * decimal.Decimal(str(random.uniform(0.2, 0.8)))).quantize(decimal.Decimal('0.01'))
                    split_upi = total_amount - split_cash
                
                payment_ref = f"REF-{random.randint(100000, 999999)}" if payment_method != 'CASH' else None
                
                # Insert Sale
                cursor.execute("""
                    INSERT INTO retail_branch.sales 
                    (branch_id, cashier_id, customer_id, sale_timestamp, payment_method, subtotal, gst_amount, discount_applied, total_amount, payment_ref, customer_sentiment, split_cash_amount, split_upi_amount)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (branch_id, cashier_id, customer_id, sale_time, payment_method, subtotal, gst_amount, discount_applied, total_amount, payment_ref, sentiment, split_cash, split_upi))
                
                sale_id = cursor.lastrowid
                sale_count += 1
                
                # Insert Sale Items
                for prod_id, qty, unit_price, line_total in sale_details:
                    cursor.execute("""
                        INSERT INTO retail_branch.sale_items 
                        (sale_id, product_id, quantity, unit_price_at_sale, line_total)
                        VALUES (%s, %s, %s, %s, %s)
                    """, (sale_id, prod_id, qty, unit_price, line_total))
                    item_count += 1
                
                # Insert Loyalty Points
                if customer_id:
                    points_earned = int(total_amount // 10)
                    if points_earned > 0:
                        cursor.execute("""
                            INSERT INTO retail_branch.loyalty_transactions 
                            (customer_id, sale_id, points_delta, reason, created_at)
                            VALUES (%s, %s, %s, %s, %s)
                        """, (customer_id, sale_id, points_earned, f"Points earned for Sale #{sale_id}", sale_time))
        
        current_date += datetime.timedelta(days=1)

    # Restock inventories so the store doesn't look depleted
    print("Replenishing inventory balances...")
    for branch_id in [1, 2]:
        for prod_id in range(1, 21):
            cursor.execute("""
                INSERT INTO retail_branch.inventory (branch_id, product_id, quantity, version, last_updated)
                VALUES (%s, %s, %s, 0, NOW())
                ON DUPLICATE KEY UPDATE quantity = %s, version = version + 1, last_updated = NOW();
            """, (branch_id, prod_id, 150, 150))
            
    conn.commit()
    cursor.close()
    conn.close()
    
    print(f"Data seeding complete! Seeded {sale_count} sales transactions and {item_count} line items across 70 days.")

if __name__ == "__main__":
    seed_rich_data()
