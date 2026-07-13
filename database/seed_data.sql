USE retail_central;

-- 1. Seed Suppliers
INSERT INTO suppliers (supplier_id, name, contact_email, contact_phone) VALUES
(1, 'Global Tech Supplies', 'info@globaltech.com', '+919876543210'),
(2, 'Daily Fresh Foods', 'sales@dailyfresh.com', '+919876543211'),
(3, 'StyleCraft Apparel', 'contact@stylecraft.com', '+919876543212'),
(4, 'Comfort Living Home', 'support@comfortliving.com', '+919876543213');

-- 2. Seed Branches (manager_id set to NULL initially)
INSERT INTO branches (branch_id, name, location, manager_id) VALUES
(1, 'Branch 1 - Metro Mall', 'Sector 62, Noida, UP', NULL),
(2, 'Branch 2 - City Center', 'MG Road, Bangalore, KA', NULL);

-- 3. Seed Users (Bcrypt hash of '123456' is '$2a$10$x9GUcRWFexWdHGlU.uGHgetn3ft4k2YDwTWJF6jOCpfR3hEg4y.ey')
INSERT INTO users (user_id, name, email, phone, password_hash, role, branch_id, status, referral_code) VALUES
-- Owner
(1, 'Mithra', 'sangamithra2207@gmail.com', '+919999999901', '', 'OWNER', NULL, 'ACTIVE', 'REF-MITHRA-1'),
-- Managers
(2, 'Rose', 'roseini2606@gmail.com', '+919999999902', '', 'MANAGER', 1, 'ACTIVE', 'REF-ROSE-2'),
(3, 'Neha Sharma', 'manager2@smartretail.com', '+919999999903', '', 'MANAGER', 2, 'ACTIVE', 'REF-NEHA-3'),
-- Cashiers
(4, 'Rahul Verma', 'kowsalyamahalingam04@gmail.com', '+919999999904', '', 'CASHIER', 1, 'ACTIVE', 'REF-RAHUL-4'),
(5, 'Sneha Patel', 'cashier2@smartretail.com', '+919999999905', '', 'CASHIER', 2, 'ACTIVE', 'REF-SNEHA-5'),
(6, 'Amit Kumar', 'cashier3@smartretail.com', '+919999999906', '', 'CASHIER', 1, 'ACTIVE', 'REF-AMIT-6'),
-- Customers
(7, 'Karan Johar', 'karan@gmail.com', '+919810012345', '', 'CUSTOMER', NULL, 'ACTIVE', 'REF-KARAN-7'),
(8, 'Deepika Padukone', 'deepika@gmail.com', '+919810012346', '', 'CUSTOMER', NULL, 'ACTIVE', 'REF-DEEPIKA-8'),
(9, 'Ranbir Kapoor', 'ranbir@gmail.com', '+919810012347', '', 'CUSTOMER', NULL, 'ACTIVE', 'REF-RANBIR-9'),
(10, 'Alia Bhatt', 'alia@gmail.com', '+919810012348', '', 'CUSTOMER', NULL, 'ACTIVE', 'REF-ALIA-10'),
(11, 'Priyanka Chopra', 'priyanka@gmail.com', '+919810012349', '', 'CUSTOMER', NULL, 'ACTIVE', 'REF-PRIYANKA-11'),
-- Supplier
(12, 'Supplier Admin', 'sgopz186@gmail.com', '+919876543299', '', 'SUPPLIER', NULL, 'ACTIVE', 'REF-SUPPLIER-12');

-- Update Branch Managers
UPDATE branches SET manager_id = 2 WHERE branch_id = 1;
UPDATE branches SET manager_id = 3 WHERE branch_id = 2;

-- 4. Seed Products (20 products, 4 categories: Electronics, Grocery, Apparel, Home)
INSERT INTO products (product_id, name, category, barcode, unit_price, reorder_threshold, supplier_id) VALUES
-- Electronics (1-5)
(1, 'Logitech Wireless Mouse', 'Electronics', '8901234567890', 999.00, 15, 1),
(2, 'SanDisk 64GB Flash Drive', 'Electronics', '8901234567891', 650.00, 20, 1),
(3, 'JBL Bluetooth Speaker', 'Electronics', '8901234567892', 2999.00, 10, 1),
(4, 'Syska LED Smart Bulb', 'Electronics', '8901234567893', 499.00, 25, 1),
(5, 'BoAt Wired Earphones', 'Electronics', '8901234567894', 399.00, 30, 1),
-- Grocery (6-10)
(6, 'Tata Salt 1kg', 'Grocery', '8901234567895', 28.00, 50, 2),
(7, 'Aashirvaad Atta 5kg', 'Grocery', '8901234567896', 260.00, 40, 2),
(8, 'Fortune Soya Oil 1L', 'Grocery', '8901234567897', 145.00, 35, 2),
(9, 'Amul Salted Butter 500g', 'Grocery', '8901234567898', 275.00, 30, 2),
(10, 'Maggi 2-Min Noodles 12pk', 'Grocery', '8901234567899', 168.00, 45, 2),
-- Apparel (11-15)
(11, 'Levi Cotton T-Shirt L', 'Apparel', '8901234567900', 799.00, 12, 3),
(12, 'Peter England Formal Shirt M', 'Apparel', '8901234567901', 1299.00, 10, 3),
(13, 'Jockey Men Socks Pack', 'Apparel', '8901234567902', 299.00, 20, 3),
(14, 'Puma Sports Socks Pack', 'Apparel', '8901234567903', 399.00, 15, 3),
(15, 'Adidas Sweatband Black', 'Apparel', '8901234567904', 199.00, 10, 3),
-- Home (16-20)
(16, 'Pigeon Stainless Water Bottle', 'Home', '8901234567905', 450.00, 18, 4),
(17, 'Milton Casserole Cookware', 'Home', '8901234567906', 850.00, 8, 4),
(18, 'Solimo Microfiber Bed Sheet', 'Home', '8901234567907', 599.00, 12, 4),
(19, 'Philips Hair Dryer 1000W', 'Home', '8901234567908', 999.00, 10, 4),
(20, 'Godrej Air Spray Fresh', 'Home', '8901234567909', 149.00, 20, 4);

-- 5. Seed Customer Segments (Initial setup)
INSERT INTO customer_segments (customer_id, segment_label, rfm_score, computed_at) VALUES
(7, 'High-Value', 4.80, NOW()),
(8, 'Loyal', 3.90, NOW()),
(9, 'New', 1.50, NOW()),
(10, 'At-Risk', 2.10, NOW()),
(11, 'Loyal', 3.70, NOW());


USE retail_branch;

-- 6. Seed Inventory for both branches (for all 20 products)
-- Branch 1 Inventory
INSERT INTO inventory (branch_id, product_id, quantity, version, last_updated) VALUES
(1, 1, 45, 0, NOW()),
(1, 2, 60, 0, NOW()),
(1, 3, 8, 0, NOW()), -- low stock
(1, 4, 35, 0, NOW()),
(1, 5, 5, 0, NOW()), -- critical stock
(1, 6, 120, 0, NOW()),
(1, 7, 85, 0, NOW()),
(1, 8, 50, 0, NOW()),
(1, 9, 4, 0, NOW()), -- critical stock
(1, 10, 95, 0, NOW()),
(1, 11, 22, 0, NOW()),
(1, 12, 14, 0, NOW()),
(1, 13, 40, 0, NOW()),
(1, 14, 25, 0, NOW()),
(1, 15, 18, 0, NOW()),
(1, 16, 30, 0, NOW()),
(1, 17, 12, 0, NOW()),
(1, 18, 15, 0, NOW()),
(1, 19, 7, 0, NOW()), -- low stock
(1, 20, 28, 0, NOW());

-- Branch 2 Inventory
INSERT INTO inventory (branch_id, product_id, quantity, version, last_updated) VALUES
(2, 1, 30, 0, NOW()),
(2, 2, 50, 0, NOW()),
(2, 3, 15, 0, NOW()),
(2, 4, 18, 0, NOW()), -- low stock
(2, 5, 40, 0, NOW()),
(2, 6, 100, 0, NOW()),
(2, 7, 60, 0, NOW()),
(2, 8, 55, 0, NOW()),
(2, 9, 32, 0, NOW()),
(2, 10, 80, 0, NOW()),
(2, 11, 15, 0, NOW()),
(2, 12, 8, 0, NOW()), -- low stock
(2, 13, 30, 0, NOW()),
(2, 14, 35, 0, NOW()),
(2, 15, 25, 0, NOW()),
(2, 16, 20, 0, NOW()),
(2, 17, 15, 0, NOW()),
(2, 18, 12, 0, NOW()),
(2, 19, 14, 0, NOW()),
(2, 20, 3, 0, NOW()); -- critical stock

-- 7. Seed Historical Sales (Sales must be inserted before they are referenced by loyalty and anomaly tables)
INSERT INTO sales (sale_id, branch_id, cashier_id, customer_id, sale_timestamp, payment_method, subtotal, gst_amount, discount_applied, total_amount, payment_ref) VALUES
(1, 1, 4, 7, DATE_SUB(NOW(), INTERVAL 20 DAY), 'CASH', 2999.00, 539.82, 0.00, 3538.82, 'TXN00001'),
(2, 1, 4, 7, DATE_SUB(NOW(), INTERVAL 18 DAY), 'UPI', 999.00, 179.82, 0.00, 1178.82, 'TXN00002'),
(3, 1, 4, 7, DATE_SUB(NOW(), INTERVAL 15 DAY), 'CARD', 1398.00, 251.64, 0.00, 1649.64, 'TXN00003'),
(4, 1, 6, 8, DATE_SUB(NOW(), INTERVAL 12 DAY), 'UPI', 3250.00, 585.00, 97.50, 3737.50, 'TXN00004'),
(5, 1, 6, 8, DATE_SUB(NOW(), INTERVAL 10 DAY), 'CASH', 1450.00, 261.00, 43.50, 1667.50, 'TXN00005'),
(6, 1, 6, 8, DATE_SUB(NOW(), INTERVAL 8 DAY), 'CARD', 2750.00, 495.00, 82.50, 3162.50, 'TXN00006'),
(7, 2, 5, 11, DATE_SUB(NOW(), INTERVAL 25 DAY), 'UPI', 1299.00, 233.82, 38.97, 1493.85, 'TXN00007'),
(8, 2, 5, 11, DATE_SUB(NOW(), INTERVAL 22 DAY), 'CASH', 799.00, 143.82, 23.97, 918.85, 'TXN00008'),
(9, 2, 5, 11, DATE_SUB(NOW(), INTERVAL 19 DAY), 'CARD', 2396.00, 431.28, 71.88, 2755.40, 'TXN00009'),
(10, 2, 5, 10, DATE_SUB(NOW(), INTERVAL 15 DAY), 'UPI', 999.00, 179.82, 0.00, 1178.82, 'TXN00010'),
(11, 2, 5, 10, DATE_SUB(NOW(), INTERVAL 12 DAY), 'CASH', 599.00, 107.82, 0.00, 706.82, 'TXN00011'),
(12, 2, 5, 9, DATE_SUB(NOW(), INTERVAL 5 DAY), 'CARD', 1500.00, 270.00, 0.00, 1770.00, 'TXN00012'),
-- Cash purchases (no customer id)
(13, 1, 4, NULL, DATE_SUB(NOW(), INTERVAL 4 DAY), 'CASH', 280.00, 50.40, 0.00, 330.40, 'TXN00013'),
(14, 1, 4, NULL, DATE_SUB(NOW(), INTERVAL 3 DAY), 'CASH', 504.00, 90.72, 0.00, 594.72, 'TXN00014'),
(15, 1, 6, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY), 'UPI', 199.00, 35.82, 0.00, 234.82, 'TXN00015'),
(16, 2, 5, NULL, DATE_SUB(NOW(), INTERVAL 3 DAY), 'CARD', 1299.00, 233.82, 0.00, 1532.82, 'TXN00016'),
(17, 2, 5, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY), 'CASH', 336.00, 60.48, 0.00, 396.48, 'TXN00017'),
(18, 2, 5, NULL, DATE_SUB(NOW(), INTERVAL 1 DAY), 'UPI', 1500.00, 270.00, 0.00, 1770.00, 'TXN00018'),
(19, 1, 4, 7, DATE_SUB(NOW(), INTERVAL 12 HOUR), 'CARD', 1650.00, 297.00, 0.00, 1947.00, 'TXN00019'),
(20, 2, 5, 8, DATE_SUB(NOW(), INTERVAL 8 HOUR), 'UPI', 900.00, 162.00, 27.00, 1035.00, 'TXN00020');

-- 8. Seed Sale Items
INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_at_sale, line_total) VALUES
(1, 3, 1, 2999.00, 2999.00),
(2, 1, 1, 999.00, 999.00),
(3, 11, 1, 799.00, 799.00),
(3, 18, 1, 599.00, 599.00),
(4, 12, 2, 1299.00, 2598.00),
(4, 2, 1, 650.00, 650.00),
(5, 8, 10, 145.00, 145.00),
(6, 9, 10, 275.00, 275.00),
(7, 12, 1, 1299.00, 1299.00),
(8, 11, 1, 799.00, 799.00),
(9, 12, 1, 1299.00, 1299.00),
(9, 19, 1, 999.00, 999.00),
(9, 15, 1, 199.00, 199.00),
(10, 1, 1, 999.00, 999.00),
(11, 18, 1, 599.00, 599.00),
(12, 16, 2, 450.00, 900.00),
(12, 2, 1, 650.00, 650.00),
(13, 6, 10, 28.00, 280.00),
(14, 10, 3, 168.00, 504.00),
(15, 15, 1, 199.00, 199.00),
(16, 12, 1, 1299.00, 1299.00),
(17, 10, 2, 168.00, 336.00),
(18, 17, 1, 850.00, 850.00),
(18, 2, 1, 650.00, 650.00),
(19, 16, 1, 450.00, 450.00),
(19, 12, 1, 1299.00, 1299.00),
(20, 13, 3, 299.00, 897.00);

-- 9. Seed Loyalty Transactions
INSERT INTO loyalty_transactions (loyalty_tx_id, customer_id, sale_id, points_delta, reason, created_at) VALUES
(1, 7, 1, 353, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 20 DAY)),
(2, 7, 2, 117, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 18 DAY)),
(3, 7, 3, 164, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 15 DAY)),
(4, 8, 4, 373, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 12 DAY)),
(5, 8, 5, 166, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(6, 8, 6, 316, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 8 DAY)),
(7, 11, 7, 149, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 25 DAY)),
(8, 11, 8, 91, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 22 DAY)),
(9, 11, 9, 275, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 19 DAY)),
(10, 10, 10, 117, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 15 DAY)),
(11, 10, 11, 70, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 12 DAY)),
(12, 9, 12, 177, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(13, 7, 19, 194, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 12 HOUR)),
(14, 8, 20, 103, 'Points earned on purchase', DATE_SUB(NOW(), INTERVAL 8 HOUR));

-- 10. Seed Purchase Orders
INSERT INTO purchase_orders (po_id, branch_id, supplier_id, product_id, requested_qty, approved_qty, status, created_by, created_at, approved_at) VALUES
(1, 1, 1, 3, 20, 20, 'APPROVED', 2, DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 1, 2, 9, 50, NULL, 'PENDING', 2, DATE_SUB(NOW(), INTERVAL 1 DAY), NULL),
(3, 2, 4, 20, 30, 30, 'RECEIVED', 3, DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY));

-- 11. Seed Stock Transfers
INSERT INTO stock_transfers (transfer_id, from_branch, to_branch, product_id, quantity, status, requested_by, created_at) VALUES
(1, 2, 1, 1, 10, 'COMPLETED', 2, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 1, 2, 6, 20, 'REQUESTED', 3, DATE_SUB(NOW(), INTERVAL 4 HOUR));

-- 12. Seed Anomaly Flags
INSERT INTO anomaly_flags (flag_id, sale_id, branch_id, cashier_id, anomaly_score, anomaly_type, reviewed, created_at) VALUES
(1, 1, 1, 4, 0.8520, 'Unusual Discount Combination', FALSE, DATE_SUB(NOW(), INTERVAL 1 DAY));

-- 13. Seed Forecast Log entries
INSERT INTO forecast_log (log_id, branch_id, product_id, predicted_days_remaining, recommended_reorder_qty, computed_at) VALUES
(1, 1, 3, 4.20, 20, DATE_SUB(NOW(), INTERVAL 12 HOUR)),
(2, 1, 9, 3.50, 45, DATE_SUB(NOW(), INTERVAL 12 HOUR)),
(3, 2, 20, 2.10, 30, DATE_SUB(NOW(), INTERVAL 12 HOUR));
