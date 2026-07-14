DROP DATABASE IF EXISTS retail_branch;
DROP DATABASE IF EXISTS retail_central;

CREATE DATABASE retail_central;
CREATE DATABASE retail_branch;

-- ==========================================
-- SCHEMA: retail_central (Master & Analytics)
-- ==========================================
USE retail_central;

CREATE TABLE branches (
    branch_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(255) NOT NULL,
    manager_id INT NULL, -- Nullable initially to resolve circular references
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE suppliers (
    supplier_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    contact_email VARCHAR(100) NOT NULL,
    contact_phone VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('OWNER', 'MANAGER', 'CASHIER', 'CUSTOMER', 'SUPPLIER') NOT NULL,
    branch_id INT NULL,
    supplier_id INT NULL,
    referral_code VARCHAR(50) UNIQUE NULL,
    referred_by_id INT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(branch_id) ON DELETE SET NULL,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE SET NULL,
    FOREIGN KEY (referred_by_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Set manager_id foreign key on branches after users table exists
ALTER TABLE branches ADD CONSTRAINT fk_branch_manager FOREIGN KEY (manager_id) REFERENCES users(user_id) ON DELETE SET NULL;

CREATE TABLE products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    barcode VARCHAR(50) UNIQUE NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    reorder_threshold INT NOT NULL DEFAULT 10,
    supplier_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id)
);

CREATE TABLE customer_segments (
    segment_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    segment_label VARCHAR(50) NOT NULL,
    rfm_score DECIMAL(5, 2) NOT NULL,
    computed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE wishlist_items (
    customer_id INT NOT NULL,
    product_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (customer_id, product_id),
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- Indexes for central schema
CREATE INDEX idx_user_role ON users(role);
CREATE INDEX idx_product_barcode ON products(barcode);
CREATE INDEX idx_product_category ON products(category);
CREATE INDEX idx_segment_customer ON customer_segments(customer_id);

-- ==========================================
-- SCHEMA: retail_branch (Branch Transactions)
-- ==========================================
USE retail_branch;

CREATE TABLE inventory (
    branch_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    version INT NOT NULL DEFAULT 0, -- Optimistic locking version
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (branch_id, product_id),
    FOREIGN KEY (branch_id) REFERENCES retail_central.branches(branch_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES retail_central.products(product_id) ON DELETE CASCADE
);

CREATE TABLE sales (
    sale_id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    cashier_id INT NOT NULL,
    customer_id INT NULL,
    sale_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method ENUM('CASH', 'UPI', 'CARD', 'SPLIT') NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    gst_amount DECIMAL(10, 2) NOT NULL,
    discount_applied DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_ref VARCHAR(100) NULL,
    receipt_pdf_path VARCHAR(255) NULL,
    customer_sentiment ENUM('HAPPY', 'NEUTRAL', 'SAD') NULL,
    split_cash_amount DECIMAL(10, 2) NULL,
    split_upi_amount DECIMAL(10, 2) NULL,
    FOREIGN KEY (branch_id) REFERENCES retail_central.branches(branch_id),
    FOREIGN KEY (cashier_id) REFERENCES retail_central.users(user_id),
    FOREIGN KEY (customer_id) REFERENCES retail_central.users(user_id)
);


CREATE TABLE sale_items (
    sale_item_id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price_at_sale DECIMAL(10, 2) NOT NULL,
    line_total DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES retail_central.products(product_id)
);

CREATE TABLE returns (
    return_id INT AUTO_INCREMENT PRIMARY KEY,
    original_sale_id INT NOT NULL,
    processed_by INT NOT NULL,
    return_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    refund_amount DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (original_sale_id) REFERENCES sales(sale_id),
    FOREIGN KEY (processed_by) REFERENCES retail_central.users(user_id)
);

CREATE TABLE purchase_orders (
    po_id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    supplier_id INT NOT NULL,
    product_id INT NOT NULL,
    requested_qty INT NOT NULL,
    approved_qty INT NULL,
    status ENUM('PENDING', 'APPROVED', 'RECEIVED') DEFAULT 'PENDING',
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP NULL,
    FOREIGN KEY (branch_id) REFERENCES retail_central.branches(branch_id),
    FOREIGN KEY (supplier_id) REFERENCES retail_central.suppliers(supplier_id),
    FOREIGN KEY (product_id) REFERENCES retail_central.products(product_id),
    FOREIGN KEY (created_by) REFERENCES retail_central.users(user_id)
);

CREATE TABLE po_negotiation_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    po_id INT NOT NULL,
    sender_role ENUM('MANAGER', 'SUPPLIER') NOT NULL,
    note TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (po_id) REFERENCES purchase_orders(po_id) ON DELETE CASCADE
);

CREATE TABLE stock_transfers (
    transfer_id INT AUTO_INCREMENT PRIMARY KEY,
    from_branch INT NOT NULL,
    to_branch INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    status ENUM('REQUESTED', 'APPROVED', 'COMPLETED') DEFAULT 'REQUESTED',
    requested_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_branch) REFERENCES retail_central.branches(branch_id),
    FOREIGN KEY (to_branch) REFERENCES retail_central.branches(branch_id),
    FOREIGN KEY (product_id) REFERENCES retail_central.products(product_id),
    FOREIGN KEY (requested_by) REFERENCES retail_central.users(user_id)
);

CREATE TABLE loyalty_transactions (
    loyalty_tx_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    sale_id INT NULL,
    points_delta INT NOT NULL,
    reason VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES retail_central.users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE SET NULL
);

CREATE TABLE anomaly_flags (
    flag_id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    branch_id INT NOT NULL,
    cashier_id INT NOT NULL,
    anomaly_score DECIMAL(5, 4) NOT NULL,
    anomaly_type VARCHAR(100) NOT NULL,
    reviewed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES retail_central.branches(branch_id),
    FOREIGN KEY (cashier_id) REFERENCES retail_central.users(user_id)
);

CREATE TABLE forecast_log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    product_id INT NOT NULL,
    predicted_days_remaining DECIMAL(10, 2) NOT NULL,
    recommended_reorder_qty INT NOT NULL,
    computed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES retail_central.branches(branch_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES retail_central.products(product_id) ON DELETE CASCADE
);

-- Indexes for branch schema
CREATE INDEX idx_sale_branch ON sales(branch_id);
CREATE INDEX idx_sale_timestamp ON sales(sale_timestamp);
CREATE INDEX idx_sale_customer ON sales(customer_id);
CREATE INDEX idx_inventory_product ON inventory(product_id);
CREATE INDEX idx_po_status ON purchase_orders(status);
CREATE INDEX idx_transfer_status ON stock_transfers(status);
CREATE INDEX idx_anomaly_reviewed ON anomaly_flags(reviewed);
