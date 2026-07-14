import mysql.connector
import datetime
import random
import decimal

def seed_gopika_data():
    print("Starting database seeding for customer gopika...")
    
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

    # 1. Update gopika's password to 'password123'
    gopika_hash = "$2a$10$Ix7EXBL0owcltT5gVDOgXuWaONWk7zH4XAR.ALM5elQtkIau2iTVC"
    cursor.execute("""
        UPDATE retail_central.users 
        SET password_hash = %s 
        WHERE user_id = 14
    """, (gopika_hash,))
    print("Updated gopika password hash to 'password123'.")

    # 2. Clear any existing sales and loyalty transactions for gopika to keep it fresh
    cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")
    cursor.execute("DELETE FROM retail_branch.sale_items WHERE sale_id IN (SELECT sale_id FROM retail_branch.sales WHERE customer_id = 14);")
    cursor.execute("DELETE FROM retail_branch.sales WHERE customer_id = 14;")
    cursor.execute("DELETE FROM retail_branch.loyalty_transactions WHERE customer_id = 14;")
    cursor.execute("DELETE FROM retail_central.customer_segments WHERE customer_id = 14;")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")
    conn.commit()

    # Product list cache
    products = [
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

    # Generate 15 sales over the last 90 days
    today = datetime.date.today()
    sale_dates = [today - datetime.timedelta(days=x) for x in sorted(random.sample(range(1, 90), 15))]
    
    total_loyalty_points = 0
    sale_count = 0

    for idx, s_date in enumerate(sale_dates):
        # Choose Branch and Cashier
        branch_id = random.choice([1, 2])
        cashier_id = random.choice([4, 6]) if branch_id == 1 else 5
        
        # Opening hours
        hour = random.randint(10, 19)
        minute = random.randint(0, 59)
        second = random.randint(0, 59)
        sale_time = datetime.datetime.combine(s_date, datetime.time(hour, minute, second))
        
        # Payment details
        payment_method = random.choice(['CASH', 'UPI', 'CARD', 'SPLIT'])
        sentiment = random.choice(['HAPPY', 'NEUTRAL', 'SAD'])
        
        # Select 1-3 products (We will make Grocery and Electronics dominant categories for Gopika)
        num_items = random.randint(1, 3)
        available_probs = [0.1, 0.1, 0.1, 0.05, 0.05, 0.15, 0.15, 0.1, 0.1, 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
        # Normalize weights
        w_sum = sum(available_probs)
        weights = [w / w_sum for w in available_probs]
        
        selected_indices = np.random.choice(len(products), num_items, replace=False, p=weights) if 'np' in globals() else random.sample(range(len(products)), num_items)
        selected_products = [products[i] for i in selected_indices]
        
        subtotal = decimal.Decimal('0.00')
        sale_details = []
        
        for prod_id, name, cat, unit_price in selected_products:
            qty = random.randint(1, 2)
            line_total = decimal.Decimal(str(unit_price)) * qty
            subtotal += line_total
            sale_details.append((prod_id, qty, unit_price, line_total))
            
        # Loyalty Tier discount rate based on cumulative points
        discount_pct = decimal.Decimal('0.00')
        if total_loyalty_points >= 15000:
            discount_pct = decimal.Decimal('0.07')
        elif total_loyalty_points >= 5000:
            discount_pct = decimal.Decimal('0.03')
            
        discount_applied = (subtotal * discount_pct).quantize(decimal.Decimal('0.01'))
        taxable_amount = subtotal - discount_applied
        gst_amount = (taxable_amount * decimal.Decimal('0.18')).quantize(decimal.Decimal('0.01'))
        total_amount = taxable_amount + gst_amount
        
        split_cash = None
        split_upi = None
        if payment_method == 'SPLIT':
            split_cash = (total_amount * decimal.Decimal('0.5')).quantize(decimal.Decimal('0.01'))
            split_upi = total_amount - split_cash
            
        payment_ref = f"TXNREF-{random.randint(100000, 999999)}" if payment_method != 'CASH' else None
        
        # Insert Sale
        cursor.execute("""
            INSERT INTO retail_branch.sales 
            (branch_id, cashier_id, customer_id, sale_timestamp, payment_method, subtotal, gst_amount, discount_applied, total_amount, payment_ref, customer_sentiment, split_cash_amount, split_upi_amount)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (branch_id, cashier_id, 14, sale_time, payment_method, subtotal, gst_amount, discount_applied, total_amount, payment_ref, sentiment, split_cash, split_upi))
        
        sale_id = cursor.lastrowid
        sale_count += 1
        
        # Insert Sale Items
        for prod_id, qty, unit_price, line_total in sale_details:
            cursor.execute("""
                INSERT INTO retail_branch.sale_items 
                (sale_id, product_id, quantity, unit_price_at_sale, line_total)
                VALUES (%s, %s, %s, %s, %s)
            """, (sale_id, prod_id, qty, unit_price, line_total))
            
        # Calculate points earned (1 point per 10 INR)
        points_earned = int(total_amount // 10)
        if points_earned > 0:
            total_loyalty_points += points_earned
            cursor.execute("""
                INSERT INTO retail_branch.loyalty_transactions 
                (customer_id, sale_id, points_delta, reason, created_at)
                VALUES (%s, %s, %s, %s, %s)
            """, (14, sale_id, points_earned, f"Loyalty points for Purchase #{sale_id}", sale_time))
            
    # Seed referral bonus to give a nice baseline
    cursor.execute("""
        INSERT INTO retail_branch.loyalty_transactions 
        (customer_id, sale_id, points_delta, reason, created_at)
        VALUES (14, NULL, 12000, 'Welcome and Account Referral Bonus points', DATE_SUB(NOW(), INTERVAL 95 DAY))
    """)
    total_loyalty_points += 12000
    
    # Insert customer segment (to make offers look personalized based on segment classification)
    cursor.execute("""
        INSERT INTO retail_central.customer_segments (customer_id, segment_label, rfm_score, computed_at)
        VALUES (14, 'Loyal', 4.15, NOW())
    """)
    
    conn.commit()
    cursor.close()
    conn.close()
    
    print(f"Successfully seeded gopika's data! Total sales generated: {sale_count}. Total loyalty balance: {total_loyalty_points} points.")

if __name__ == "__main__":
    seed_gopika_data()
