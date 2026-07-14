# Smart Retail Management System

A multi-branch, role-based, AI-augmented store operations platform designed for physical retail store staff (Owner, Manager, Cashier) and a customer loyalty portal.

---

## 🏛️ Project Architecture

```mermaid
graph TD
    React[React Frontend - Port 3000] -->|REST APIs + JWT| Spring[Spring Boot Backend - Port 8080]
    Spring -->|REST / JSON| FastAPI[FastAPI AI Service - Port 8000]
    Spring -->|SQL| MySQL[(MySQL Server - Port 3306)]
    FastAPI -->|SQL| MySQL
    Spring -->|PubSub / Cache| Redis[Python Mock Redis - Port 6379]
    FastAPI -->|PubSub| Redis
```

### 1. Database Schemas (MySQL)
- `retail_central`: Aggregates master registers, user accounts, store branch catalog, and customer RFM segmentations.
- `retail_branch`: Stores live transaction tables: inventories, sales, sale items, returns, stock transfers, and reorder forecast logs.

### 2. Mock Redis Server (Python)
- Windows-compatible RESP TCP socket server running on port `6379`. Automatically supports stock caching and inter-service Manager notifications.

---

## 🔑 Seeded Login Credentials

All users are seeded with the password **`password123`**:

| Name | Role | Email | Phone | Branch |
| :--- | :--- | :--- | :--- | :--- |
| **Aditya Roy** | OWNER / SUPER ADMIN | `owner@smartretail.com` | `+919999999901` | *Aggregated View* |
| **Vikram Singh** | BRANCH MANAGER | `manager1@smartretail.com` | `+919999999902` | Branch 1 |
| **Neha Sharma** | BRANCH MANAGER | `manager2@smartretail.com` | `+919999999903` | Branch 2 |
| **Rahul Verma** | CASHIER | `cashier1@smartretail.com` | `+919999999904` | Branch 1 |
| **Sneha Patel** | CASHIER | `cashier2@smartretail.com` | `+919999999905` | Branch 2 |
| **Karan Johar** | CUSTOMER | `karan@gmail.com` | `+919810012345` | *Loyalty Portal* |

---

## 🚀 Setup & Execution Guide

Ensure **MySQL Server** is running on port `3306` with credentials `root` / `root`.

### Step 1: Database Setup
Import the schema and seed data:
```powershell
# In PowerShell (from project root)
Get-Content database/schema.sql | mysql -u root -proot
Get-Content database/seed_data.sql | mysql -u root -proot
```

### Step 2: Run Mock Redis & FastAPI AI Service
1. Install Python requirements:
   ```bash
   cd ai-service
   pip install -r requirements.txt
   ```
2. Start the mock Redis server:
   ```bash
   python mock_redis.py
   ```
3. Start the FastAPI microservice:
   ```bash
   python -m uvicorn main:app --host 127.0.0.1 --port 8000
   ```

### Step 3: Run Spring Boot Backend
```bash
cd smart-retail-management-system/smart-retail-management-system
./mvnw spring-boot:run
```
The REST API will launch on `http://localhost:8080`.

### Step 4: Run React Frontend
```bash
cd smartretailapp
npm install
npm start
```
The client dashboard launches on `http://localhost:3000`.

---

## 🛡️ API Endpoints & Access Grid

### 1. Authentication
- `POST /api/auth/login`: Issue JWT for staff.
- `POST /api/auth/customer-login`: Issue JWT for customers.
- `POST /api/auth/customer-register`: Single-step registration, creates user and returns JWT immediately.

### 2. POS Terminal (Cashier & Manager)
- `GET /api/products/lookup?barcode=`: Scanning product and loading stock count.
- `GET /api/customers/lookup?phone=`: Fetching customer tier and points.
- `POST /api/sales`: Atomic sale creation, inventory decrement, and Twilio alerts.
- `POST /api/returns`: Increments stock count, processed return voucher.

### 3. Inventory & Orders (Manager & Owner)
- `GET /api/inventory/{branchId}`: Live branch stock list.
- `PUT /api/inventory/adjust`: Manual stock modification.
- `POST /api/purchase-orders`: Generate replenishment orders.
- `PUT /api/purchase-orders/{id}/approve`: Approves order (increases stock if status = `RECEIVED`).
- `POST /api/stock-transfers`: Request stock shipment.
- `PUT /api/stock-transfers/{id}/approve`: Process inter-branch transfer.

### 4. Consolidated Reporting (Manager & Owner)
- `GET /api/reports/sales-summary`: Daily revenue lists.
- `GET /api/reports/top-products`: Popular products ranking.
- `GET /api/reports/cashier-performance`: Cashier check-out volumes.
- `GET /api/reports/branch-comparison`: OWNER only branch statistics comparison.

### 5. AI Operations proxy
- `GET /api/ai/forecast/{branchId}`: Holt-Winters reorder suggestion.
- `GET /api/ai/anomalies/{branchId}`: Anomaly transaction scoring feed.
- `GET /api/ai/segments`: K-Means customer RFM segmentation profiles.
- `POST /api/ai/nl-query`: Translate natural language query to SQL table.

### 6. Customer Loyalty Portal
- `GET /api/customer/history`: Personal purchase details list.
- `GET /api/customer/loyalty`: Loyalty points ledgers.
- `GET /api/customer/receipts/{saleId}`: Downloads receipt PDF.
- `GET /api/customer/offers`: AI target coupons.
