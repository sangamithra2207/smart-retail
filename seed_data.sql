
-- CLEANUP
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE retail_branch.loyalty_transactions;
TRUNCATE TABLE retail_branch.purchase_orders;
TRUNCATE TABLE retail_branch.po_negotiation_logs;
TRUNCATE TABLE retail_branch.returns;
TRUNCATE TABLE retail_branch.sale_items;
TRUNCATE TABLE retail_branch.sales;
TRUNCATE TABLE retail_branch.inventory;
TRUNCATE TABLE retail_central.products;
TRUNCATE TABLE retail_central.suppliers;
TRUNCATE TABLE retail_central.users;
TRUNCATE TABLE retail_central.branches;
SET FOREIGN_KEY_CHECKS = 1;

-- SEED BRANCH
INSERT INTO retail_central.branches (branch_id, name, location, manager_id) VALUES (1, 'Branch 1', 'Mumbai Central', NULL);

-- SEED USERS
INSERT INTO retail_central.users (user_id, name, email, phone, password_hash, role, branch_id) VALUES
(1, 'Owner', 'admin@smartretail.com', '0000000001', '$2b$12$vUIQQSlP.3aSh26JQ..4H.APy4i7hl8vGGCSEqnsP2qB4qJYfSp.S', 'OWNER', NULL),
(2, 'Rose Mathew', 'rose@smartretail.com', '0000000002', '$2b$12$lThN84PxLdUS92/95bnXBui/opajyHu9nM92Y9RN3uQZxhxd0G8/i', 'MANAGER', 1),
(3, 'Karthik Rajan', 'cashier1@smartretail.com', '0000000003', '$2b$12$i/6tHUZtCNNn5WMyJeqms.COtzmHVObUPe7/R29kVWFN0xKxqcjly', 'CASHIER', 1),
(4, 'Divya Menon', 'cashier2@smartretail.com', '0000000004', '$2b$12$i/6tHUZtCNNn5WMyJeqms.COtzmHVObUPe7/R29kVWFN0xKxqcjly', 'CASHIER', 1),
(5, 'Suresh Kumar', 'cashier3@smartretail.com', '0000000005', '$2b$12$i/6tHUZtCNNn5WMyJeqms.COtzmHVObUPe7/R29kVWFN0xKxqcjly', 'CASHIER', 1),
(6, 'Arjun Sharma', 'arjun@gmail.com', '9876543210', '$2b$12$kVWOs.lpIpZqUJFtNmzJ2eqUdRVXGW6JRNNVSQ/QkGFHmuvCqGmv.', 'CUSTOMER', 1),
(7, 'Priya Nair', 'priya@gmail.com', '9865432109', '$2b$12$kVWOs.lpIpZqUJFtNmzJ2eqUdRVXGW6JRNNVSQ/QkGFHmuvCqGmv.', 'CUSTOMER', 1),
(8, 'Ravi Kumar', 'ravi@gmail.com', '9854321098', '$2b$12$kVWOs.lpIpZqUJFtNmzJ2eqUdRVXGW6JRNNVSQ/QkGFHmuvCqGmv.', 'CUSTOMER', 1),
(9, 'Sneha Patel', 'sneha@gmail.com', '9843210987', '$2b$12$kVWOs.lpIpZqUJFtNmzJ2eqUdRVXGW6JRNNVSQ/QkGFHmuvCqGmv.', 'CUSTOMER', 1),
(10, 'Mohammed Ali', 'ali@gmail.com', '9832109876', '$2b$12$kVWOs.lpIpZqUJFtNmzJ2eqUdRVXGW6JRNNVSQ/QkGFHmuvCqGmv.', 'CUSTOMER', 1),
(11, 'Anitha Pillai', 'anitha@smartretail.com', '0000000011', '$2b$12$4oI5pxz7KQOt8QaCD9LqqO0glK.RVw/5D0fvcegMWvSKVhqOLP3kq', 'MANAGER', 1),
(12, 'Biju Thomas', 'biju@smartretail.com', '0000000012', '$2b$12$4oI5pxz7KQOt8QaCD9LqqO0glK.RVw/5D0fvcegMWvSKVhqOLP3kq', 'CASHIER', 1),
(13, 'Lakshmi Nair', 'lakshmi@smartretail.com', '0000000013', '$2b$12$4oI5pxz7KQOt8QaCD9LqqO0glK.RVw/5D0fvcegMWvSKVhqOLP3kq', 'CASHIER', 1),
(14, 'Praveen Raj', 'praveen@smartretail.com', '0000000014', '$2b$12$4oI5pxz7KQOt8QaCD9LqqO0glK.RVw/5D0fvcegMWvSKVhqOLP3kq', 'CASHIER', 1);

UPDATE retail_central.branches SET manager_id = 2 WHERE branch_id = 1;

-- SEED SUPPLIERS
INSERT INTO retail_central.suppliers (supplier_id, name, contact_email, contact_phone) VALUES
(1, 'Reliance Distributors Pvt Ltd', 'reliance@supply.in', '9876543001'),
(2, 'Hindustan Unilever Supply Co', 'hul@supply.in', '9876543002'),
(3, 'Tata Consumer Wholesale', 'tata@supply.in', '9876543003'),
(4, 'ITC Limited Distributors', 'itc@supply.in', '9876543004'),
(5, 'Metro Cash & Carry India', 'metro@supply.in', '9876543005');

-- SEED PRODUCTS
INSERT INTO retail_central.products (product_id, name, category, barcode, unit_price, supplier_id, reorder_threshold) VALUES
(1, 'Samsung Earbuds', 'Electronics', '8901234567001', 1299.00, 1, 15),
(2, 'boAt Speaker', 'Electronics', '8901234567002', 2499.00, 1, 10),
(3, 'Zebronics Mouse', 'Electronics', '8901234567003', 399.00, 1, 20),
(4, 'HP Pen Drive 32GB', 'Electronics', '8901234567004', 549.00, 1, 15),
(5, 'Tata Salt 1kg', 'Groceries', '8901234567005', 22.00, 3, 20),
(6, 'Aashirvaad Atta 5kg', 'Groceries', '8901234567006', 285.00, 4, 15),
(7, 'Fortune Sunflower Oil 1L', 'Groceries', '8901234567007', 145.00, 1, 12),
(8, 'Maggi Noodles 70g', 'Groceries', '8901234567008', 14.00, 2, 20),
(9, 'Coca-Cola 600ml', 'Beverages', '8901234567009', 45.00, 5, 15),
(10, 'Tropicana Orange 1L', 'Beverages', '8901234567010', 99.00, 5, 10),
(11, 'Red Bull 250ml', 'Beverages', '8901234567011', 125.00, 5, 15),
(12, 'Bisleri Water 1L', 'Beverages', '8901234567012', 20.00, 5, 20),
(13, 'Dove Soap 100g', 'Personal Care', '8901234567013', 55.00, 2, 15),
(14, 'Colgate Toothpaste 200g', 'Personal Care', '8901234567014', 99.00, 2, 12),
(15, 'Head & Shoulders 340ml', 'Personal Care', '8901234567015', 349.00, 2, 10),
(16, 'Nivea Cream 200ml', 'Personal Care', '8901234567016', 199.00, 2, 12),
(17, 'Classmate Notebook', 'Stationery', '8901234567017', 45.00, 4, 20),
(18, 'Reynolds Pen Pack', 'Stationery', '8901234567018', 35.00, 4, 20),
(19, 'Camlin Geometry Box', 'Stationery', '8901234567019', 120.00, 4, 10),
(20, 'Fevicol 75g', 'Stationery', '8901234567020', 55.00, 4, 15);

-- SEED INVENTORY (BRANCH)
INSERT INTO retail_branch.inventory (branch_id, product_id, quantity, version, last_updated) VALUES
(1, 1, 45, 1, NOW()), (1, 2, 30, 1, NOW()), (1, 3, 60, 1, NOW()), (1, 4, 80, 1, NOW()),
(1, 5, 200, 1, NOW()), (1, 6, 150, 1, NOW()), (1, 7, 120, 1, NOW()), (1, 8, 300, 1, NOW()),
(1, 9, 180, 1, NOW()), (1, 10, 90, 1, NOW()), (1, 11, 75, 1, NOW()), (1, 12, 250, 1, NOW()),
(1, 13, 160, 1, NOW()), (1, 14, 130, 1, NOW()), (1, 15, 70, 1, NOW()), (1, 16, 85, 1, NOW()),
(1, 17, 200, 1, NOW()), (1, 18, 300, 1, NOW()), (1, 19, 95, 1, NOW()), (1, 20, 110, 1, NOW());

-- SEED SALES (15 SALES ACROSS LAST 30 DAYS)
INSERT INTO retail_branch.sales (sale_id, branch_id, cashier_id, customer_id, total_amount, subtotal, gst_amount, discount_applied, payment_method, sale_timestamp) VALUES
(1, 1, 3, 6, 1500.00, 1500.00, 0, 0, 'UPI', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 1, 4, 7, 450.00, 450.00, 0, 0, 'CASH', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(3, 1, 5, 8, 3200.00, 3200.00, 0, 0, 'CARD', DATE_SUB(NOW(), INTERVAL 12 DAY)),
(4, 1, 3, 9, 850.00, 850.00, 0, 0, 'UPI', DATE_SUB(NOW(), INTERVAL 15 DAY)),
(5, 1, 4, 10, 2100.00, 2100.00, 0, 0, 'CARD', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(6, 1, 5, NULL, 150.00, 150.00, 0, 0, 'CASH', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(7, 1, 3, 6, 2750.00, 2750.00, 0, 0, 'CARD', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(8, 1, 4, NULL, 500.00, 500.00, 0, 0, 'UPI', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(9, 1, 5, 8, 1200.00, 1200.00, 0, 0, 'CASH', DATE_SUB(NOW(), INTERVAL 14 DAY)),
(10, 1, 3, NULL, 300.00, 300.00, 0, 0, 'UPI', DATE_SUB(NOW(), INTERVAL 18 DAY)),
(11, 1, 4, 10, 3500.00, 3500.00, 0, 0, 'CARD', DATE_SUB(NOW(), INTERVAL 21 DAY)),
(12, 1, 5, NULL, 650.00, 650.00, 0, 0, 'CASH', DATE_SUB(NOW(), INTERVAL 25 DAY)),
(13, 1, 3, 7, 980.00, 980.00, 0, 0, 'UPI', DATE_SUB(NOW(), INTERVAL 28 DAY)),
(14, 1, 4, 9, 1450.00, 1450.00, 0, 0, 'CARD', DATE_SUB(NOW(), INTERVAL 29 DAY)),
(15, 1, 5, NULL, 200.00, 200.00, 0, 0, 'CASH', DATE_SUB(NOW(), INTERVAL 1 DAY));

-- SEED SALE ITEMS
INSERT INTO retail_branch.sale_items (sale_item_id, sale_id, product_id, quantity, unit_price_at_sale, line_total) VALUES
(1, 1, 1, 1, 1299.00, 1299.00), (2, 1, 16, 1, 199.00, 199.00),
(3, 2, 9, 2, 45.00, 90.00), (4, 2, 17, 8, 45.00, 360.00),
(5, 3, 2, 1, 2499.00, 2499.00), (6, 3, 4, 1, 549.00, 549.00), (7, 3, 7, 1, 145.00, 145.00),
(8, 4, 6, 2, 285.00, 570.00), (9, 4, 10, 2, 99.00, 198.00), (10, 4, 13, 1, 55.00, 55.00),
(11, 5, 1, 1, 1299.00, 1299.00), (12, 5, 15, 2, 349.00, 698.00), (13, 5, 14, 1, 99.00, 99.00),
(14, 6, 8, 5, 14.00, 70.00), (15, 6, 12, 4, 20.00, 80.00),
(16, 7, 2, 1, 2499.00, 2499.00), (17, 7, 16, 1, 199.00, 199.00), (18, 7, 20, 1, 55.00, 55.00),
(19, 8, 4, 1, 549.00, 549.00),
(20, 9, 6, 3, 285.00, 855.00), (21, 9, 15, 1, 349.00, 349.00),
(22, 10, 10, 3, 99.00, 297.00),
(23, 11, 2, 1, 2499.00, 2499.00), (24, 11, 1, 1, 1299.00, 1299.00),
(25, 12, 18, 10, 35.00, 350.00), (26, 12, 19, 2, 120.00, 240.00), (27, 12, 20, 1, 55.00, 55.00),
(28, 13, 7, 5, 145.00, 725.00), (29, 13, 13, 4, 55.00, 220.00),
(30, 14, 4, 2, 549.00, 1098.00), (31, 14, 15, 1, 349.00, 349.00),
(32, 15, 8, 10, 14.00, 140.00), (33, 15, 12, 3, 20.00, 60.00);

-- SEED PURCHASE ORDERS
INSERT INTO retail_branch.purchase_orders (po_id, supplier_id, branch_id, product_id, requested_qty, status, created_by) VALUES
(1, 2, 1, 8, 100, 'PENDING', 2),
(2, 1, 1, 2, 50, 'PENDING', 2),
(3, 4, 1, 6, 200, 'APPROVED', 2),
(4, 5, 1, 9, 150, 'RECEIVED', 2);
