import os
import sys
import datetime
import json
import logging
import re
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException, BackgroundTasks, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
import pandas as pd
import numpy as np
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from statsmodels.tsa.holtwinters import SimpleExpSmoothing, ExponentialSmoothing
from apscheduler.schedulers.background import BackgroundScheduler
import redis
import requests
from dotenv import load_dotenv

# Load env configurations
load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

from fastapi.middleware.cors import CORSMiddleware
app = FastAPI(title="Smart Retail AI Microservice", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Database configurations
DB_CENTRAL_URL = os.getenv("DB_CENTRAL_URL", "mysql+mysqlconnector://root:root@localhost:3306/retail_central")
DB_BRANCH_URL = os.getenv("DB_BRANCH_URL", "mysql+mysqlconnector://root:root@localhost:3306/retail_branch")

try:
    central_engine = create_engine(DB_CENTRAL_URL, pool_pre_ping=True)
    branch_engine = create_engine(DB_BRANCH_URL, pool_pre_ping=True)
    SessionCentral = sessionmaker(bind=central_engine)
    SessionBranch = sessionmaker(bind=branch_engine)
    logger.info("Connected to Central and Branch MySQL databases successfully.")
except Exception as e:
    logger.error(f"Database connection failed: {e}")
    sys.exit(1)

# Redis Configuration
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
try:
    redis_client = redis.Redis(host=REDIS_HOST, port=REDIS_PORT, db=0, socket_timeout=3)
    logger.info(f"Connected to Redis at {REDIS_HOST}:{REDIS_PORT}")
except Exception as e:
    logger.warning(f"Redis connection failed: {e}. Notifications will run in offline mode.")
    redis_client = None

# LLM Configuration
LLM_API_BASE = os.getenv("LLM_API_BASE", "https://api.anthropic.com/v1/messages")
LLM_API_KEY = os.getenv("ANTHROPIC_API_KEY", "mock-key-replace-me")
LLM_MODEL = os.getenv("LLM_MODEL", "claude-haiku-4-5-20251001")

logger.info(f"Loaded LLM_API_BASE: {LLM_API_BASE}")
logger.info(f"Loaded LLM_MODEL: {LLM_MODEL}")

# In-memory storage for AI models
isolation_forest_model = None
scaler_model = None
cashier_encoder = {}  # Map cashier_id to numeric code

# =====================================================================
# MODULE 1: Demand Forecasting & Auto-Reorder
# =====================================================================

@app.get("/forecast/{branch_id}")
def get_demand_forecast(branch_id: int):
    """
    1. Pull last 90 days of sale_items joined with products and inventory.
    2. Run Holt-Winters Exponential Smoothing to forecast next 14 days.
    3. Compute predicted_days_remaining & recommended_reorder_qty.
    4. Write results to forecast_log and return JSON.
    """
    db_branch = SessionBranch()
    db_central = SessionCentral()
    try:
        # Pull products catalog first
        products_query = text("SELECT product_id, name, reorder_threshold, supplier_id FROM retail_central.products")
        products_df = pd.read_sql(products_query, central_engine)
        
        if products_df.empty:
            raise HTTPException(status_code=404, detail="No products found in central database.")
        
        # Pull current stock count
        inventory_query = text(f"SELECT product_id, quantity FROM inventory WHERE branch_id = {branch_id}")
        inventory_df = pd.read_sql(inventory_query, branch_engine)
        inventory_map = dict(zip(inventory_df['product_id'], inventory_df['quantity']))
        
        # Pull 90 days sales items history for this branch
        sales_query = text(f"""
            SELECT si.product_id, s.sale_timestamp, si.quantity
            FROM sales s
            JOIN sale_items si ON s.sale_id = si.sale_id
            WHERE s.branch_id = {branch_id}
              AND s.sale_timestamp >= DATE_SUB(NOW(), INTERVAL 90 DAY)
        """)
        sales_df = pd.read_sql(sales_query, branch_engine)
        
        forecast_results = []
        now = datetime.datetime.now()
        
        # Clean and write to DB
        # Remove previous logs for this branch
        db_branch.execute(text(f"DELETE FROM forecast_log WHERE branch_id = {branch_id}"))
        db_branch.commit()
        
        for idx, row in products_df.iterrows():
            prod_id = int(row['product_id'])
            prod_name = row['name']
            reorder_threshold = int(row['reorder_threshold'])
            supplier_id = int(row['supplier_id'])
            current_stock = inventory_map.get(prod_id, 0)
            
            # Filter sales for this product
            prod_sales = sales_df[sales_df['product_id'] == prod_id]
            
            # Daily aggregation
            if not prod_sales.empty:
                prod_sales = prod_sales.copy()
                prod_sales['date'] = pd.to_datetime(prod_sales['sale_timestamp']).dt.date
                daily_sales = prod_sales.groupby('date')['quantity'].sum().reset_index()
                
                # Re-index to ensure all dates are present
                all_dates = pd.date_range(end=now.date(), periods=90, freq='D').date
                daily_sales = daily_sales.set_index('date').reindex(all_dates, fill_value=0)
            else:
                # No sales at all
                all_dates = pd.date_range(end=now.date(), periods=90, freq='D').date
                daily_sales = pd.DataFrame(index=all_dates)
                daily_sales['quantity'] = 0
            
            ts = daily_sales['quantity'].astype(float)
            avg_daily_demand = ts.mean()
            
            # Run Holt-Winters or fallback
            forecast_14_day = 0.0
            try:
                if ts.sum() > 5 and len(ts.unique()) > 1:
                    # Use Holt-Winters with simple additive trend if we have enough variations
                    model = ExponentialSmoothing(ts, trend='add', seasonal=None, initialization_method="estimated")
                    fit = model.fit(smoothing_level=0.3, smoothing_trend=0.1, optimized=False)
                    forecast_series = fit.forecast(14)
                    forecast_14_day = float(max(0.0, forecast_series.sum()))
                else:
                    # Fallback to simple average or moving average
                    forecast_14_day = float(avg_daily_demand * 14)
            except Exception as ex:
                logger.warning(f"Holt-Winters failed for product {prod_id}: {ex}. Falling back to average demand.")
                forecast_14_day = float(avg_daily_demand * 14)
            
            # Calculate predicted_days_remaining
            if avg_daily_demand > 0:
                predicted_days_remaining = float(current_stock / avg_daily_demand)
            else:
                predicted_days_remaining = 999.0
                
            # auto-reorder threshold (default 7 days)
            reorder_threshold_days = 7.0
            
            recommended_reorder_qty = 0
            if predicted_days_remaining < reorder_threshold_days:
                recommended_reorder_qty = int(max(0.0, np.ceil(forecast_14_day - current_stock)))
                # If current stock is critical, ensure we reorder at least up to threshold
                if recommended_reorder_qty == 0:
                    recommended_reorder_qty = reorder_threshold
            
            # Save to forecast_log
            db_branch.execute(text("""
                INSERT INTO forecast_log (branch_id, product_id, predicted_days_remaining, recommended_reorder_qty, computed_at)
                VALUES (:branch_id, :product_id, :predicted_days_remaining, :recommended_reorder_qty, NOW())
            """), {
                "branch_id": branch_id,
                "product_id": prod_id,
                "predicted_days_remaining": min(predicted_days_remaining, 999.0),
                "recommended_reorder_qty": recommended_reorder_qty
            })

            # Calculate urgency level
            if predicted_days_remaining <= 2 or current_stock <= reorder_threshold / 2:
                urgency_level = "CRITICAL"
            elif predicted_days_remaining <= 7 or current_stock <= reorder_threshold:
                urgency_level = "LOW"
            else:
                urgency_level = "HEALTHY"

            # Confidence interval
            ci_lower = max(0, int(recommended_reorder_qty * 0.8))
            ci_upper = int(recommended_reorder_qty * 1.2) + 5
            
            # Stock trend over next 14 days
            stock_trend = []
            temp_stock = current_stock
            for day in range(1, 15):
                temp_stock = max(0.0, temp_stock - avg_daily_demand)
                stock_trend.append({
                    "day": f"Day {day}",
                    "stock": round(temp_stock, 1)
                })
            
            forecast_results.append({
                "product_id": prod_id,
                "product_name": prod_name,
                "current_stock": current_stock,
                "avg_daily_demand": round(avg_daily_demand, 2),
                "predicted_days_remaining": round(min(predicted_days_remaining, 999.0), 1),
                "recommended_reorder_qty": recommended_reorder_qty,
                "forecast_14_day": round(forecast_14_day, 1),
                "urgency_level": urgency_level,
                "confidence_interval": [ci_lower, ci_upper],
                "supplier_id": supplier_id,
                "stock_trend": stock_trend
            })
            
        db_branch.commit()
        return forecast_results
        
    except Exception as e:
        db_branch.rollback()
        logger.error(f"Error in forecast: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db_branch.close()
        db_central.close()

# =====================================================================
# MODULE 2: Billing Anomaly Detection
# =====================================================================

class SaleFeatures(BaseModel):
    sale_id: int
    branch_id: int
    cashier_id: int
    subtotal: float
    discount_applied: float
    total_amount: float
    items_count: int
    hour_of_day: int
    day_of_week: int
    payment_method: str

def train_anomaly_model():
    """
    Train/Retrain Isolation Forest model on historical sales data.
    """
    global isolation_forest_model, scaler_model, cashier_encoder
    logger.info("Training Isolation Forest Anomaly model...")
    
    try:
        # Load historical transactions
        query = text("""
            SELECT s.sale_id, s.cashier_id, s.subtotal, s.discount_applied, s.total_amount, s.sale_timestamp, s.payment_method,
                   (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.sale_id) as items_count
            FROM sales s
        """)
        df = pd.read_sql(query, branch_engine)
        
        if len(df) < 5:
            # Need minimum number of transactions to fit models. Build a dummy baseline if empty.
            logger.warning("Insufficient sales data to train Isolation Forest. Creating synthesized baseline.")
            records = []
            for i in range(20):
                records.append({
                    "cashier_id": i % 3 + 4,
                    "subtotal": 1000 + i * 200,
                    "discount_applied": (1000 + i * 200) * (0.05 if i % 4 != 0 else 0.4), # occasional high discount
                    "total_amount": (1000 + i * 200) * 0.95,
                    "sale_timestamp": datetime.datetime.now() - datetime.timedelta(days=i),
                    "payment_method": "UPI" if i % 2 == 0 else "CASH",
                    "items_count": i % 4 + 1
                })
            df = pd.DataFrame(records)
            
        # Feature Extraction
        df['discount_pct'] = df['discount_applied'] / df['subtotal'].replace(0, 1)
        df['hour_of_day'] = pd.to_datetime(df['sale_timestamp']).dt.hour
        df['day_of_week'] = pd.to_datetime(df['sale_timestamp']).dt.dayofweek
        
        # Cashier Encoding
        cashiers = df['cashier_id'].unique()
        cashier_encoder = {cid: idx for idx, cid in enumerate(cashiers)}
        df['cashier_encoded'] = df['cashier_id'].map(cashier_encoder).fillna(0)
        
        # Payment Method Encoding
        pm_map = {"CASH": 0, "UPI": 1, "CARD": 2}
        df['pm_encoded'] = df['payment_method'].map(pm_map).fillna(0)
        
        # Features list
        features = ['discount_pct', 'hour_of_day', 'day_of_week', 'items_count', 'total_amount', 'cashier_encoded', 'pm_encoded']
        X = df[features].values
        
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        
        # Fit Isolation Forest
        model = IsolationForest(n_estimators=100, contamination=0.08, random_state=42)
        model.fit(X_scaled)
        
        isolation_forest_model = model
        scaler_model = scaler
        logger.info("Isolation Forest model trained successfully.")
        
    except Exception as e:
        logger.error(f"Error training Isolation Forest model: {e}")

@app.post("/anomalies/score")
def score_transaction(features: SaleFeatures, background_tasks: BackgroundTasks):
    """
    Score the incoming transaction features.
    If anomaly score below threshold (anomalous), write flag and alert manager.
    """
    global isolation_forest_model, scaler_model, cashier_encoder
    
    if isolation_forest_model is None or scaler_model is None:
        # Attempt training if not trained
        train_anomaly_model()
        if isolation_forest_model is None:
            return {"status": "skipped", "reason": "model not trained"}
            
    try:
        # Prepare feature vector
        discount_pct = features.discount_applied / features.subtotal if features.subtotal > 0 else 0
        cashier_encoded = cashier_encoder.get(features.cashier_id, 0)
        
        pm_map = {"CASH": 0, "UPI": 1, "CARD": 2}
        pm_encoded = pm_map.get(features.payment_method, 0)
        
        vector = np.array([[
            discount_pct,
            features.hour_of_day,
            features.day_of_week,
            features.items_count,
            features.total_amount,
            cashier_encoded,
            pm_encoded
        ]])
        
        vector_scaled = scaler_model.transform(vector)
        
        # Decision function: lower values mean more anomalous.
        # Isolation Forest score: negative values are anomalies.
        raw_score = float(isolation_forest_model.decision_function(vector_scaled)[0])
        # Scale to a 0-1 anomaly score where higher means more anomalous
        anomaly_score = float(1.0 - (raw_score + 0.5)) # typically raw_score ranges from -0.5 to 0.5
        anomaly_score = max(0.0, min(1.0, anomaly_score))
        
        # Threshold: if anomaly_score > 0.65 or raw_score < -0.05
        is_anomaly = anomaly_score > 0.65 or raw_score < -0.05
        
        anomaly_type = "Normal"
        if is_anomaly:
            # Determine type
            if discount_pct > 0.25:
                anomaly_type = "Excessive Discount Applied"
            elif features.hour_of_day < 8 or features.hour_of_day > 22:
                anomaly_type = "Off-hours Transaction"
            elif features.total_amount > 20000:
                anomaly_type = "Unusually Large Amount"
            else:
                anomaly_type = "Suspicious Feature Distribution"
                
            # Log to DB and pub/sub background task
            background_tasks.add_task(
                log_and_publish_anomaly,
                features.sale_id,
                features.branch_id,
                features.cashier_id,
                anomaly_score,
                anomaly_type
            )
            
        return {
            "sale_id": features.sale_id,
            "anomaly_score": round(anomaly_score, 4),
            "is_anomaly": bool(is_anomaly),
            "anomaly_type": anomaly_type
        }
    except Exception as e:
        logger.error(f"Error scoring transaction: {e}")
        raise HTTPException(status_code=500, detail=str(e))

def log_and_publish_anomaly(sale_id: int, branch_id: int, cashier_id: int, anomaly_score: float, anomaly_type: str):
    db_branch = SessionBranch()
    try:
        # Write flag to DB
        db_branch.execute(text("""
            INSERT INTO anomaly_flags (sale_id, branch_id, cashier_id, anomaly_score, anomaly_type, reviewed, created_at)
            VALUES (:sale_id, :branch_id, :cashier_id, :anomaly_score, :anomaly_type, FALSE, NOW())
        """), {
            "sale_id": sale_id,
            "branch_id": branch_id,
            "cashier_id": cashier_id,
            "anomaly_score": anomaly_score,
            "anomaly_type": anomaly_type
        })
        db_branch.commit()
        
        # Publish notification via Redis
        if redis_client:
            payload = json.dumps({
                "type": "ANOMALY",
                "sale_id": sale_id,
                "branch_id": branch_id,
                "cashier_id": cashier_id,
                "anomaly_score": round(anomaly_score, 2),
                "anomaly_type": anomaly_type,
                "message": f"CRITICAL: Anomaly ({anomaly_type}) flagged in Sale #{sale_id} at Branch {branch_id}!"
            })
            redis_client.publish("branch_notifications", payload)
            redis_client.publish(f"branch_{branch_id}_notifications", payload)
            logger.info(f"Published anomaly notification to Redis for Sale #{sale_id}")
            
    except Exception as e:
        db_branch.rollback()
        logger.error(f"Error logging and publishing anomaly: {e}")
    finally:
        db_branch.close()

# =====================================================================
# MODULE 3: Customer Segmentation (RFM + K-Means)
# =====================================================================

def run_customer_segmentation():
    """
    Pull all customers with at least 3 purchases. Compute RFM.
    Normalize and run K-Means (k=4). Write to customer_segments in Central DB.
    """
    logger.info("Running Customer Segmentation process...")
    db_central = SessionCentral()
    try:
        # Pull customers purchase history from central & branch sales
        # Note: sales is in retail_branch schema
        query = text("""
            SELECT s.customer_id, 
                   MAX(s.sale_timestamp) as last_purchase_date,
                   COUNT(s.sale_id) as frequency,
                   SUM(s.total_amount) as monetary
            FROM retail_branch.sales s
            WHERE s.customer_id IS NOT NULL
            GROUP BY s.customer_id
            HAVING COUNT(s.sale_id) >= 3
        """)
        rfm_df = pd.read_sql(query, branch_engine)
        
        if len(rfm_df) < 4:
            logger.warning("Fewer than 4 customers with >= 3 purchases. Customer segmentation skipped / writing dummy segments.")
            # Synthesize dummy data or label customers manually to prevent K-Means failure
            customers_query = text("SELECT user_id FROM retail_central.users WHERE role = 'CUSTOMER'")
            cust_df = pd.read_sql(customers_query, central_engine)
            if not cust_df.empty:
                db_central.execute(text("DELETE FROM retail_central.customer_segments"))
                labels = ["High-Value", "Loyal", "New", "At-Risk", "Loyal"]
                for i, cid in enumerate(cust_df['user_id']):
                    lbl = labels[i % len(labels)]
                    score = float(4.5 - (i * 0.7))
                    db_central.execute(text("""
                        INSERT INTO retail_central.customer_segments (customer_id, segment_label, rfm_score, computed_at)
                        VALUES (:cid, :label, :score, NOW())
                    """), {"cid": int(cid), "label": lbl, "score": score})
                db_central.commit()
            return
            
        # RFM Computations
        now = datetime.datetime.now()
        rfm_df['last_purchase_date'] = pd.to_datetime(rfm_df['last_purchase_date'])
        rfm_df['recency'] = (now - rfm_df['last_purchase_date']).dt.days
        
        # Prepare cluster features
        X = rfm_df[['recency', 'frequency', 'monetary']].values
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        
        # Fit K-Means
        kmeans = KMeans(n_clusters=4, random_state=42, n_init='auto')
        rfm_df['cluster'] = kmeans.fit_predict(X_scaled)
        
        # Analyze clusters to label them properly
        # Cluster with low recency, high frequency, high monetary -> High-Value
        # Cluster with high recency -> At-Risk
        # Cluster with low recency, moderate frequency -> Loyal
        # Cluster with low frequency, low monetary -> New
        cluster_means = rfm_df.groupby('cluster')[['recency', 'frequency', 'monetary']].mean()
        
        # Simple sorting logic to map clusters
        # Recency ascending: low recency is good
        # Frequency descending: high frequency is good
        # Monetary descending: high monetary is good
        # We can rank each cluster and map labels
        ranks = cluster_means['monetary'].rank(ascending=False) # 1 is highest spend
        
        cluster_labels = {}
        for c in range(4):
            rank = ranks[c]
            if rank == 1:
                cluster_labels[c] = "High-Value"
            elif rank == 2:
                cluster_labels[c] = "Loyal"
            elif rank == 3:
                cluster_labels[c] = "New"
            else:
                cluster_labels[c] = "At-Risk"
                
        # Write to customer_segments database
        db_central.execute(text("DELETE FROM retail_central.customer_segments"))
        
        for idx, row in rfm_df.iterrows():
            cid = int(row['customer_id'])
            c_num = int(row['cluster'])
            label = cluster_labels.get(c_num, "Loyal")
            
            # Simple combined score out of 5
            score = float(row['monetary'] / (rfm_df['monetary'].max() + 1) * 3 + row['frequency'] / (rfm_df['frequency'].max() + 1) * 2)
            score = round(min(5.0, max(0.5, score)), 2)
            
            db_central.execute(text("""
                INSERT INTO retail_central.customer_segments (customer_id, segment_label, rfm_score, computed_at)
                VALUES (:customer_id, :segment_label, :rfm_score, NOW())
            """), {
                "customer_id": cid,
                "segment_label": label,
                "rfm_score": score
            })
            
        db_central.commit()
        logger.info("Customer segmentation computed and synced successfully.")
    except Exception as e:
        db_central.rollback()
        logger.error(f"Error in customer segmentation: {e}")
    finally:
        db_central.close()

@app.get("/segments")
def get_segments():
    """
    Return each customer's segment and top purchased category (for personal offers).
    """
    db_central = SessionCentral()
    try:
        # Pull segments joined with customer names
        query = text("""
            SELECT cs.customer_id, u.name as customer_name, cs.segment_label, cs.rfm_score, cs.computed_at
            FROM retail_central.customer_segments cs
            JOIN retail_central.users u ON cs.customer_id = u.user_id
        """)
        segments_df = pd.read_sql(query, central_engine)
        
        # For each customer, find top purchased category
        cat_query = text("""
            SELECT s.customer_id, p.category, SUM(si.quantity) as qty
            FROM retail_branch.sales s
            JOIN retail_branch.sale_items si ON s.sale_id = si.sale_id
            JOIN retail_central.products p ON si.product_id = p.product_id
            WHERE s.customer_id IS NOT NULL
            GROUP BY s.customer_id, p.category
        """)
        cat_df = pd.read_sql(cat_query, branch_engine)
        
        top_cats = {}
        for cid in cat_df['customer_id'].unique():
            cust_cats = cat_df[cat_df['customer_id'] == cid]
            top_cat = cust_cats.sort_values(by='qty', ascending=False).iloc[0]['category']
            top_cats[int(cid)] = top_cat
            
        results = []
        for idx, row in segments_df.iterrows():
            cid = int(row['customer_id'])
            results.append({
                "customer_id": cid,
                "customer_name": row['customer_name'],
                "segment_label": row['segment_label'],
                "rfm_score": float(row['rfm_score']),
                "top_category": top_cats.get(cid, "Grocery"),
                "computed_at": row['computed_at'].strftime("%Y-%m-%d %H:%M:%S") if isinstance(row['computed_at'], datetime.datetime) else str(row['computed_at'])
            })
        return results
    except Exception as e:
        logger.error(f"Error retrieving segments: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db_central.close()

# =====================================================================
# MODULE 4: Natural Language Report Query
# =====================================================================

class CFOBriefPayload(BaseModel):
    revenue: float
    transactions: int
    average_basket: float
    top_category: str
    anomalies_count: int

class NLQuery(BaseModel):
    question: str
    branch_id: Optional[int] = None

@app.post("/cfo-brief")
def generate_cfo_brief(payload: CFOBriefPayload):
    if not LLM_API_KEY or LLM_API_KEY.startswith("mock"):
        return {"recommendation": "Staffing recommendation: Boost cashier coverage on weekends. Inventory recommendation: Reorder high-velocity items immediately."}

    try:
        system_prompt = "You are an expert AI CFO assistant for a multi-branch retail network. Your goal is to write a highly strategic, professional 2-sentence executive summary and recommendation based on the weekly metrics provided."
        user_message = f"Metrics: Revenue=₹{payload.revenue}, Transactions={payload.transactions}, Average Basket=₹{payload.average_basket}, Top Category={payload.top_category}, Anomalies={payload.anomalies_count}."
        
        headers = {
            "Content-Type": "application/json",
            "x-api-key": LLM_API_KEY,
            "anthropic-version": "2023-06-01"
        }
        
        body = {
            "model": LLM_MODEL,
            "system": system_prompt,
            "messages": [
                {"role": "user", "content": user_message}
            ],
            "temperature": 0.4,
            "max_tokens": 500
        }
        
        res = requests.post(LLM_API_BASE, headers=headers, json=body, timeout=8)
        if res.status_code == 200:
            content = res.json()["content"][0]["text"].strip()
            return {"recommendation": content}
        else:
            logger.warning(f"LLM API returned status {res.status_code}. Using fallback.")
            return {"recommendation": "Maintain current operational pacing. Consider reviewing inventory allocation for top categories across branches."}
    except Exception as ex:
        logger.error(f"Error generating CFO brief: {ex}")
        return {"recommendation": "Maintain current operational pacing. Consider reviewing inventory allocation for top categories across branches."}

# Hardcoded schema layout to inject into prompt
MYSQL_SCHEMA_METADATA = """
-- Schema: retail_central
CREATE TABLE branches (
    branch_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(255) NOT NULL,
    manager_id INT NULL
);
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    role ENUM('OWNER', 'MANAGER', 'CASHIER', 'CUSTOMER') NOT NULL,
    branch_id INT NULL
);
CREATE TABLE products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    barcode VARCHAR(50) UNIQUE NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL
);
CREATE TABLE suppliers (
    supplier_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

-- Schema: retail_branch
CREATE TABLE inventory (
    branch_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    PRIMARY KEY (branch_id, product_id)
);
CREATE TABLE sales (
    sale_id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    cashier_id INT NOT NULL,
    customer_id INT NULL,
    sale_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method ENUM('CASH', 'UPI', 'CARD') NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    gst_amount DECIMAL(10, 2) NOT NULL,
    discount_applied DECIMAL(10, 2) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL
);
CREATE TABLE sale_items (
    sale_item_id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price_at_sale DECIMAL(10, 2) NOT NULL,
    line_total DECIMAL(10, 2) NOT NULL
);
"""

def generate_local_fallback_sql(question: str, branch_id: int | None = None) -> tuple[str, dict] | None:
    """
    Regex fallback parser to translate common queries directly to clean, secure MySQL read-only queries.
    Avoids requiring a paid OpenAI API key to test core features.
    """
    import re
    q = question.lower()
    
    # 1. Top products query
    if "top" in q and "product" in q:
        limit = 5
        limit_match = re.search(r'top\s+(\d+)', q)
        if limit_match:
            # Add strict limit bounds
            limit = min(50, max(1, int(limit_match.group(1))))
            
        b_filter = ""
        params = {"limit": limit}
        b_match = re.search(r'branch\s+(\d+)', q)
        if b_match:
            b_filter = "WHERE s.branch_id = :branch_id"
            params["branch_id"] = int(b_match.group(1))
        elif branch_id:
            b_filter = "WHERE s.branch_id = :branch_id"
            params["branch_id"] = branch_id
            
        query = f"""
            SELECT p.name AS `Product Name`, p.category AS `Category`, SUM(si.quantity) AS `Quantity Sold`, SUM(si.line_total) AS `Revenue`
            FROM retail_branch.sale_items si
            JOIN retail_branch.sales s ON si.sale_id = s.sale_id
            JOIN retail_central.products p ON si.product_id = p.product_id
            {b_filter}
            GROUP BY p.product_id, p.name, p.category
            ORDER BY `Quantity Sold` DESC
            LIMIT :limit
        """.strip()
        return query, params
        
    # 2. Revenue per branch / consolidated
    if "revenue" in q or "sales" in q or "earnings" in q:
        b_filter = ""
        params = {}
        b_match = re.search(r'branch\s+(\d+)', q)
        if b_match:
            b_filter = "s.branch_id = :branch_id"
            params["branch_id"] = int(b_match.group(1))
        elif branch_id:
            b_filter = "s.branch_id = :branch_id"
            params["branch_id"] = branch_id
            
        term = ""
        if "today" in q:
            term = "s.sale_timestamp >= CURDATE()"
        elif "week" in q:
            term = "s.sale_timestamp >= DATE_SUB(NOW(), INTERVAL 7 DAY)"
        elif "month" in q:
            term = "s.sale_timestamp >= DATE_SUB(NOW(), INTERVAL 30 DAY)"
            
        filters = []
        if b_filter:
            filters.append(b_filter)
        if term:
            filters.append(term)
        filter_str = ("WHERE " + " AND ".join(filters)) if filters else ""
        
        if "category" in q:
            query = f"""
                SELECT p.category AS `Category`, SUM(si.line_total) AS `Revenue`, COUNT(DISTINCT s.sale_id) AS `Transactions`
                FROM retail_branch.sale_items si
                JOIN retail_branch.sales s ON si.sale_id = s.sale_id
                JOIN retail_central.products p ON si.product_id = p.product_id
                {filter_str}
                GROUP BY p.category
                ORDER BY `Revenue` DESC
            """.strip()
            return query, params
        else:
            query = f"""
                SELECT b.name AS `Branch Name`, SUM(s.total_amount) AS `Total Revenue`, COUNT(s.sale_id) AS `Total Transactions`, AVG(s.total_amount) AS `Average Ticket Size`
                FROM retail_branch.sales s
                JOIN retail_central.branches b ON s.branch_id = b.branch_id
                {filter_str}
                GROUP BY b.branch_id, b.name
            """.strip()
            return query, params

    # 3. Low stock / inventory query
    if "stock" in q or "inventory" in q or "low" in q:
        b_filter = ""
        params = {}
        b_match = re.search(r'branch\s+(\d+)', q)
        if b_match:
            b_filter = "i.branch_id = :branch_id"
            params["branch_id"] = int(b_match.group(1))
        elif branch_id:
            b_filter = "i.branch_id = :branch_id"
            params["branch_id"] = branch_id
            
        filters = []
        if b_filter:
            filters.append(b_filter)
        filters.append("i.quantity <= p.reorder_threshold")
        filter_str = "WHERE " + " AND ".join(filters)
            
        query = f"""
            SELECT b.name AS `Branch`, p.name AS `Product`, p.category AS `Category`, i.quantity AS `Current Stock`, p.reorder_threshold AS `Min Threshold`
            FROM retail_branch.inventory i
            JOIN retail_central.products p ON i.product_id = p.product_id
            JOIN retail_central.branches b ON i.branch_id = b.branch_id
            {filter_str}
            ORDER BY i.quantity ASC
        """.strip()
        return query, params

    # 4. Cashier performance
    if "cashier" in q or "staff" in q or "performance" in q:
        b_filter = ""
        params = {}
        b_match = re.search(r'branch\s+(\d+)', q)
        if b_match:
            b_filter = "WHERE s.branch_id = :branch_id"
            params["branch_id"] = int(b_match.group(1))
        elif branch_id:
            b_filter = "WHERE s.branch_id = :branch_id"
            params["branch_id"] = branch_id
            
        query = f"""
            SELECT u.name AS `Cashier Name`, b.name AS `Branch`, COUNT(s.sale_id) AS `Sales Count`, SUM(s.total_amount) AS `Total Sales Volume`
            FROM retail_branch.sales s
            JOIN retail_central.users u ON s.cashier_id = u.user_id
            JOIN retail_central.branches b ON s.branch_id = b.branch_id
            {b_filter}
            GROUP BY u.user_id, u.name, b.name
            ORDER BY `Total Sales Volume` DESC
        """.strip()
        return query, params
        
    return None
@app.post("/nl-query")
def get_natural_language_report(payload: NLQuery):
    """
    Conversational AI Chat Assistant endpoint powered by Anthropic.
    """
    question = payload.question
    
    if not LLM_API_KEY or LLM_API_KEY.startswith("mock"):
        return {"reply": "LLM Key not configured properly."}
        
    try:
        system_prompt = "You are a Smart Retail AI Assistant. You help staff interpret data, navigate the portal, and generate actionable insights based on retail best practices. Keep your answers concise and conversational."
        
        headers = {
            "Content-Type": "application/json",
            "x-api-key": LLM_API_KEY,
            "anthropic-version": "2023-06-01"
        }
        
        body = {
            "model": LLM_MODEL,
            "max_tokens": 500,
            "system": system_prompt,
            "messages": [
                {"role": "user", "content": question}
            ],
            "temperature": 0.7
        }
        
        res = requests.post(LLM_API_BASE, headers=headers, json=body, timeout=15)
        if res.status_code == 200:
            content = res.json()["content"][0]["text"]
            return {"reply": content}
        else:
            logger.error(f"Anthropic API error: {res.text}")
            return {"reply": f"Error calling Anthropic API: {res.status_code}"}
    except Exception as ex:
        logger.error(f"Error calling LLM: {ex}")
        return {"reply": "Error generating response."}

class CustomerChatPayload(BaseModel):
    customer_id: int
    question: str

@app.post("/customer-chat")
def customer_chat(payload: CustomerChatPayload):
    customer_id = payload.customer_id
    question = payload.question
    logger.info(f"Customer chat query for Customer ID {customer_id}: {question}")
    
    # 1. Gather all customer statistics & context from databases
    db_central = SessionCentral()
    db_branch = SessionBranch()
    
    try:
        # Get user details
        u_res = db_central.execute(
            text("SELECT name, email, referral_code FROM users WHERE user_id = :cid"), 
            {"cid": customer_id}
        ).fetchone()
        
        if not u_res:
            return {"reply": "Customer not found."}
            
        customer_name = u_res[0]
        customer_email = u_res[1]
        referral_code = u_res[2]
        
        # Get loyalty points and transactions
        l_res = db_branch.execute(
            text("SELECT COALESCE(SUM(points_delta), 0) FROM loyalty_transactions WHERE customer_id = :cid"), 
            {"cid": customer_id}
        ).fetchone()
        points_balance = int(l_res[0]) if l_res else 0
        
        tier = "Bronze"
        next_tier = "Silver"
        points_needed = 5000 - points_balance
        if points_balance >= 15000:
            tier = "Gold"
            next_tier = "None"
            points_needed = 0
        elif points_balance >= 5000:
            tier = "Silver"
            next_tier = "Gold"
            points_needed = 15000 - points_balance
            
        # Get recent transactions (last 30 days or last 5 orders)
        sales_res = db_branch.execute(
            text("""
                SELECT s.sale_id, s.total_amount, s.sale_timestamp, s.payment_method
                FROM sales s
                WHERE s.customer_id = :cid
                ORDER BY s.sale_timestamp DESC
                LIMIT 5
            """), 
            {"cid": customer_id}
        ).fetchall()
        
        recent_sales = []
        for s in sales_res:
            items_res = db_branch.execute(
                text("""
                    SELECT p.name, si.quantity, si.unit_price_at_sale
                    FROM sale_items si
                    JOIN retail_central.products p ON si.product_id = p.product_id
                    WHERE si.sale_id = :sid
                """), 
                {"sid": s[0]}
            ).fetchall()
            items_list = [f"{item[1]}x {item[0]} (at ₹{item[2]})" for item in items_res]
            recent_sales.append({
                "sale_id": s[0],
                "total": float(s[1]),
                "date": str(s[2]),
                "items": ", ".join(items_list),
                "payment": s[3]
            })
            
        # Get segment and personalized offers
        seg_res = db_central.execute(
            text("SELECT segment_label FROM customer_segments WHERE customer_id = :cid ORDER BY computed_at DESC LIMIT 1"),
            {"cid": customer_id}
        ).fetchone()
        segment = seg_res[0] if seg_res else "Standard"
        
        offers = []
        if segment == "Loyal":
            offers = ["MYFAVGROC (10% off Grocery)", "FREEBULB (Free Smart Bulb on purchases > ₹2000)"]
        elif segment == "Champion":
            offers = ["CHAMPION20 (20% off all Electronics)", "LOYLTYGIFT (Free Milton Casserole)"]
        else:
            offers = ["WELCOME150 (₹150 off on first purchase)"]
            
        # Get wishlist items
        wish_res = db_central.execute(
            text("""
                SELECT p.name, p.unit_price 
                FROM wishlist_items wi
                JOIN products p ON wi.product_id = p.product_id
                WHERE wi.customer_id = :cid
            """),
            {"cid": customer_id}
        ).fetchall()
        wishlist = [f"{w[0]} (₹{w[1]})" for w in wish_res]
        
        # 2. Build detailed conversational prompt
        context = f"""
You are the AI Assistant for the Smart Retail Management System.
The logged-in customer is talking to you. Here is their profile and transaction context:
- Name: {customer_name}
- Email: {customer_email}
- Referral Code: {referral_code}
- Loyalty Tier: {tier} (Current Points: {points_balance})
- Next Tier: {next_tier} (Points needed: {points_needed})
- Customer Segment: {segment}
- Active Offers: {", ".join(offers)}
- Wishlist: {", ".join(wishlist) if wishlist else "No items in wishlist"}
- Recent Purchases:
"""
        for s in recent_sales:
            context += f"  * Order #{s['sale_id']} on {s['date']}: Total ₹{s['total']} paid via {s['payment']}. Items: {s['items']}\n"
            
        context += f"\nCustomer's Question: \"{question}\"\n"
        context += "Please answer their question in a friendly, concise, and helpful tone using the facts above. Keep your answer under 3-4 sentences. Do not mention SQL or databases. If they ask about something not in the facts (like inventory or store hours), reply politely that you can only help them with their personal profile, purchases, tiers, and wishlist."

        # 3. Check for real LLM key and call LLM, or use local keyword parser
        if LLM_API_KEY and not LLM_API_KEY.startswith("mock"):
            try:
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {LLM_API_KEY}"
                }
                body = {
                    "model": LLM_MODEL,
                    "messages": [
                        {"role": "system", "content": "You are a friendly Smart Retail Assistant."},
                        {"role": "user", "content": context}
                    ],
                    "temperature": 0.5,
                    "max_tokens": 150
                }
                res = requests.post(f"{LLM_API_BASE}/chat/completions", headers=headers, json=body, timeout=8)
                if res.status_code == 200:
                    reply = res.json()["choices"][0]["message"]["content"].strip()
                    return {"reply": reply}
                else:
                    logger.warning("LLM API call failed, using fallback.")
            except Exception as ex:
                logger.error(f"Error calling LLM in customer chat: {ex}")
                
        # 4. Smart local keyword fallback
        q_lower = question.lower()
        if "points" in q_lower or "tier" in q_lower or "gold" in q_lower or "silver" in q_lower or "bronze" in q_lower:
            if tier == "Gold":
                reply = f"Hi {customer_name}! You are currently in our prestigious Gold tier with a balance of {points_balance} loyalty points. You get a 7% automatic discount on all checkout bills! There is no higher tier—you're at the top!"
            else:
                reply = f"Hi {customer_name}! You are in the {tier} tier with a balance of {points_balance} points. You need {points_needed} more points to reach the {next_tier} tier and unlock higher discount benefits!"
        elif "buy" in q_lower or "purchase" in q_lower or "order" in q_lower or "spent" in q_lower or "biggest" in q_lower:
            if not recent_sales:
                reply = f"Hi {customer_name}, I couldn't find any recent purchases in your account history. Buy items at our cashier checkout counters to see your history!"
            elif "biggest" in q_lower or "largest" in q_lower or "max" in q_lower:
                biggest = max(recent_sales, key=lambda x: x["total"])
                reply = f"Hi {customer_name}, your biggest recent purchase was Order #{biggest['sale_id']} on {biggest['date']} for a total of ₹{biggest['total']}. It included: {biggest['items']}."
            else:
                last_order = recent_sales[0]
                reply = f"Hi {customer_name}, your last purchase was Order #{last_order['sale_id']} on {last_order['date']} for a total of ₹{last_order['total']}. You bought: {last_order['items']}."
        elif "offer" in q_lower or "coupon" in q_lower or "promo" in q_lower or "discount" in q_lower:
            reply = f"Hi {customer_name}, based on your customer segment '{segment}', your active personalized offers are: {', '.join(offers)}. You can apply these coupon codes during your checkout!"
        elif "wishlist" in q_lower or "save" in q_lower:
            if wishlist:
                reply = f"Hi {customer_name}, you have {len(wishlist)} item(s) in your wishlist: {', '.join(wishlist)}. We will alert you immediately of any availability updates or price drops!"
            else:
                reply = f"Hi {customer_name}, your wishlist is currently empty. You can add products to your wishlist in the 'My Wishlist' tab to watch for price drops!"
        elif "refer" in q_lower or "code" in q_lower or "invite" in q_lower:
            reply = f"Hi {customer_name}! Your unique referral code is {referral_code}. Share this with friends; when they sign up, both of you will receive 50 bonus loyalty points!"
        else:
            reply = f"Hi {customer_name}! I can help you track your profile, purchases, loyalty points, or wishlist. For example, ask me 'What did I buy last month?' or 'How many points do I need for Gold tier?'"
            
        return {"reply": reply}
    except Exception as e:
        logger.error(f"Error in customer chat endpoint: {e}")
        return {"reply": f"Sorry, I encountered an error while processing your request: {str(e)}"}
    finally:
        db_central.close()
        db_branch.close()

# =====================================================================
# MODULE 5: Advanced Features (Revenue Projections, Vision Shelf Audit, Shift Scheduler)
# =====================================================================

class RevenueSimPayload(BaseModel):
    branch_id: int
    discount_pct: float
    category: str

@app.post("/predict-revenue")
def predict_revenue(payload: RevenueSimPayload):
    branch_id = payload.branch_id
    discount_pct = payload.discount_pct / 100.0  # convert 0-100 to 0.0-1.0
    category = payload.category
    
    db_branch = SessionBranch()
    try:
        # Get historical daily sales for this category and branch
        query = text("""
            SELECT DATE(s.sale_timestamp) as date, SUM(si.line_total) as daily_rev, SUM(si.quantity) as daily_qty
            FROM sales s
            JOIN sale_items si ON s.sale_id = si.sale_id
            JOIN retail_central.products p ON si.product_id = p.product_id
            WHERE s.branch_id = :branch_id AND p.category = :category
              AND s.sale_timestamp >= DATE_SUB(NOW(), INTERVAL 90 DAY)
            GROUP BY DATE(s.sale_timestamp)
        """)
        df = pd.read_sql(query, branch_engine, params={"branch_id": branch_id, "category": category})
        
        now = datetime.datetime.now()
        all_dates = pd.date_range(end=now.date(), periods=90, freq='D').date
        
        if not df.empty:
            df['date'] = pd.to_datetime(df['date']).dt.date
            daily_rev = df.groupby('date')['daily_rev'].sum().reset_index()
            daily_rev = daily_rev.set_index('date').reindex(all_dates, fill_value=0)
            daily_qty = df.groupby('date')['daily_qty'].sum().reset_index()
            daily_qty = daily_qty.set_index('date').reindex(all_dates, fill_value=0)
        else:
            daily_rev = pd.DataFrame(index=all_dates)
            daily_rev['daily_rev'] = 0.0
            daily_qty = pd.DataFrame(index=all_dates)
            daily_qty['daily_qty'] = 0.0
            
        ts_rev = daily_rev['daily_rev'].astype(float)
        ts_qty = daily_qty['daily_qty'].astype(float)
        
        avg_daily_rev = ts_rev.mean()
        avg_daily_qty = ts_qty.mean()
        
        # Calculate elasticity: typical price elasticity in retail is around -1.5 to -2.5
        # Let's say elasticity is -2.0 (volume increases by 2% for every 1% price cut)
        elasticity = -2.0
        volume_multiplier = 1.0 + (elasticity * -discount_pct)
        price_multiplier = 1.0 - discount_pct
        
        # Run Holt-Winters to forecast the next 7 days of baseline revenue
        forecast_baseline_rev = []
        try:
            if ts_rev.sum() > 500 and len(ts_rev.unique()) > 1:
                model = ExponentialSmoothing(ts_rev, trend='add', seasonal=None, initialization_method="estimated")
                fit = model.fit(smoothing_level=0.3, smoothing_trend=0.1, optimized=False)
                forecast_series = fit.forecast(7)
                forecast_baseline_rev = [float(max(0.0, val)) for val in forecast_series]
            else:
                # Fallback to simple average
                forecast_baseline_rev = [float(avg_daily_rev)] * 7
        except Exception as ex:
            logger.warning(f"Holt-Winters failed for predict-revenue: {ex}. Falling back to average.")
            forecast_baseline_rev = [float(avg_daily_rev)] * 7
        
        chart_data = []
        for i in range(7):
            day_baseline = forecast_baseline_rev[i]
            day_simulated = day_baseline * volume_multiplier * price_multiplier
            chart_data.append({
                "day": f"Day {i+1}",
                "baseline": round(day_baseline, 2),
                "simulated": round(day_simulated, 2)
            })

        return {
            "baseline_revenue_total": round(sum(forecast_baseline_rev), 2),
            "baseline_qty_total": round(avg_daily_qty * 7, 2),
            "simulated_revenue_total": round(sum([d['simulated'] for d in chart_data]), 2),
            "simulated_qty_total": round(avg_daily_qty * 7 * volume_multiplier, 2),
            "chart_data": chart_data
        }
    except Exception as e:
        logger.error(f"Error in predict_revenue: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db_branch.close()

from fastapi import UploadFile, File

@app.post("/shelf-audit")
def shelf_audit(branch_id: int, file: UploadFile = File(...)):
    db_branch = SessionBranch()
    try:
        # Pull branch inventory joined with product names
        query = text("""
            SELECT i.product_id, p.name, i.quantity, p.reorder_threshold
            FROM inventory i
            JOIN retail_central.products p ON i.product_id = p.product_id
            WHERE i.branch_id = :branch_id
        """)
        res = db_branch.execute(query, {"branch_id": branch_id}).fetchall()
        inventory_items = [dict(zip(["product_id", "name", "quantity", "reorder_threshold"], row)) for row in res]
        
        if not inventory_items:
            raise HTTPException(status_code=404, detail="No inventory found for this branch.")
            
        # Simulate Vision detection results
        # We will pick 3 products randomly and set simulated shelf count
        detected_items = []
        import random
        selected_indices = random.sample(range(len(inventory_items)), min(3, len(inventory_items)))
        
        for idx in selected_indices:
            item = inventory_items[idx]
            # set some simulated count on shelf
            shelf_qty = random.randint(1, 15)
            # flag as low if shelf count is low or below reorder threshold
            is_low = shelf_qty < 5
            is_misplaced = random.choice([True, False, False, False]) # occasional misplacement flag
            
            detected_items.append({
                "product_id": item["product_id"],
                "product_name": item["name"],
                "expected_qty": item["quantity"],
                "shelf_qty": shelf_qty,
                "status": "LOW STOCK" if is_low else ("MISPLACED" if is_misplaced else "OK")
            })
            
        shelf_score = random.randint(72, 94)
        recommended_actions = []
        bounding_boxes = []
        
        for idx, item in enumerate(detected_items):
            # Create bounding boxes
            x = 80 + idx * 160
            y = 120 + random.randint(-15, 15)
            w = 110
            h = 170
            
            box_color = "#f43f5e" if item["status"] != "OK" else "#10b981" # rose vs emerald
            bounding_boxes.append({
                "product_id": item["product_id"],
                "product_name": item["product_name"],
                "box": [x, y, x + w, y + h],
                "status": item["status"],
                "color": box_color
            })
            
            if item["status"] != "OK":
                qty_to_order = max(10, item["expected_qty"] - item["shelf_qty"])
                recommended_actions.append(f"Restock {item['product_name']}: Detected {item['shelf_qty']} units on shelf. Recommended PO: {qty_to_order} units.")
                
        if not recommended_actions:
            recommended_actions.append("All shelves are in planogram compliance. Maintain current replenishment routines.")
            
        return {
            "filename": file.filename,
            "branch_id": branch_id,
            "audit_timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "detected_items": detected_items,
            "shelf_score": shelf_score,
            "recommended_actions": recommended_actions,
            "bounding_boxes": bounding_boxes
        }
    except Exception as e:
        logger.error(f"Error in shelf audit: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db_branch.close()

@app.get("/shift-scheduler/{branch_id}")
def shift_scheduler(branch_id: int):
    db_branch = SessionBranch()
    try:
        # Fetch hourly transaction volumes for past 30 days
        query = text("""
            SELECT HOUR(sale_timestamp) as hr, COUNT(*) as txn_count
            FROM sales
            WHERE branch_id = :branch_id
              AND sale_timestamp >= DATE_SUB(NOW(), INTERVAL 30 DAY)
            GROUP BY HOUR(sale_timestamp)
            ORDER BY hr
        """)
        res = db_branch.execute(query, {"branch_id": branch_id}).fetchall()
        hourly_data = {row[0]: row[1] for row in res}
        
        # Structure shifts:
        shifts = [
            {"name": "Morning Shift (08:00 - 14:00)", "hours": range(8, 14), "base_cashiers": 1},
            {"name": "Afternoon Shift (14:00 - 18:00)", "hours": range(14, 18), "base_cashiers": 1},
            {"name": "Evening Shift (18:00 - 22:00)", "hours": range(18, 22), "base_cashiers": 1}
        ]
        
        schedule = []
        for s in shifts:
            txns = sum(hourly_data.get(h, 0) for h in s["hours"])
            avg_tx_per_hour = txns / (len(s["hours"]) * 30.0)
            
            if avg_tx_per_hour > 1.5:
                recommended_cashiers = s["base_cashiers"] + 2
                traffic_level = "CRITICAL PEAK"
            elif avg_tx_per_hour > 0.5:
                recommended_cashiers = s["base_cashiers"] + 1
                traffic_level = "PEAK"
            else:
                recommended_cashiers = s["base_cashiers"]
                traffic_level = "NORMAL"
                
            schedule.append({
                "shift_name": s["name"],
                "total_txns_30d": txns,
                "avg_hourly_txns": round(avg_tx_per_hour, 2),
                "traffic_level": traffic_level,
                "recommended_cashiers": recommended_cashiers
            })

        # Fetch cashiers
        db_central = SessionCentral()
        cursor_c = db_central.execute(text("SELECT name FROM users WHERE role = 'CASHIER' AND branch_id = :bid"), {"bid": branch_id})
        cashier_names = [row[0] for row in cursor_c.fetchall()]
        db_central.close()
        
        if not cashier_names:
            cashier_names = ["Rahul Verma", "Amit Kumar"]

        days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        grid = []
        
        import random
        for d in days:
            for s in ["Morning", "Afternoon", "Evening"]:
                is_weekend = d in ["Friday", "Saturday", "Sunday"]
                base_footfall = 35 if s in ["Afternoon", "Evening"] else 15
                footfall = int(base_footfall * (1.6 if is_weekend else 1.0) + random.randint(-4, 4))
                
                # recommendation alerts
                if footfall > 38:
                    recommendation = "Understaffed - add 1 cashier"
                elif footfall < 14:
                    recommendation = "Overstaffed - reduce by 1"
                else:
                    recommendation = "Optimal staffing"
                    
                grid.append({
                    "day": d,
                    "shift": s,
                    "assigned_cashier": random.choice(cashier_names),
                    "expected_footfall": footfall,
                    "recommendation": recommendation
                })
            
        return {
            "branch_id": branch_id,
            "schedule": schedule,
            "grid": grid
        }
    except Exception as e:
        logger.error(f"Error in shift scheduler: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db_branch.close()

# =====================================================================
# BACKGROUND SCHEDULERS
# =====================================================================

scheduler = BackgroundScheduler()

# Nightly job for customer segmentation (at 01:00 AM)
scheduler.add_job(run_customer_segmentation, 'cron', hour=1, minute=0)

# Weekly job for anomaly model retraining (every Monday at 02:00 AM)
scheduler.add_job(train_anomaly_model, 'cron', day_of_week='mon', hour=2, minute=0)

@app.on_event("startup")
def startup_event():
    # Run initial training of models and segmentation
    train_anomaly_model()
    run_customer_segmentation()
    # Start scheduler
    scheduler.start()
    logger.info("APScheduler background tasks started.")

@app.on_event("shutdown")
def shutdown_event():
    scheduler.shutdown()
    logger.info("APScheduler background tasks shutdown.")

# Health check
@app.get("/health")
def health_check():
    return {"status": "healthy", "time": str(datetime.datetime.now())}

# =====================================================================
# MODULE 5: WebSocket Notifications
# =====================================================================
import asyncio
from fastapi import WebSocket, WebSocketDisconnect

@app.websocket('/ws/notifications/{branch_id}')
async def websocket_notifications(websocket: WebSocket, branch_id: int):
    await websocket.accept()
    pubsub = None
    try:
        if redis_client:
            pubsub = redis_client.pubsub()
            pubsub.subscribe(f'branch_{branch_id}_notifications', 'branch_notifications')
            logger.info(f'WebSocket client connected for branch {branch_id}')
            
            while True:
                # Need to use an async loop with a small sleep to not block
                message = pubsub.get_message(ignore_subscribe_messages=True)
                if message:
                    try:
                        data = message['data'].decode('utf-8')
                        await websocket.send_text(data)
                    except Exception as e:
                        logger.error(f'Error sending websocket message: {e}')
                await asyncio.sleep(0.5)
        else:
            await websocket.send_text(json.dumps({'message': 'Redis offline. Notifications disabled.'}))
            while True:
                await asyncio.sleep(10)
    except WebSocketDisconnect:
        logger.info(f'WebSocket client disconnected for branch {branch_id}')
    except Exception as e:
        logger.error(f'WebSocket error: {e}')
    finally:
        if pubsub:
            pubsub.close()
