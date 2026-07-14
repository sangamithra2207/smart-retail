package com.smartretail.smart_retail_management_system.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SyncService {

    private static final Logger logger = LoggerFactory.getLogger(SyncService.class);

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Runs every 15 minutes to aggregate branch transaction metrics into retail_central tables.
     */
    @Scheduled(cron = "0 */15 * * * *")
    @Transactional
    public void runMultiBranchSync() {
        logger.info("Initiating scheduled multi-branch data aggregation to retail_central...");
        try {
            // 1. Ensure consolidated analytics tables exist in retail_central schema
            ensureConsolidatedTablesExist();

            // 2. Clear old consolidated statistics (re-build aggregation from branch transactions)
            entityManager.createNativeQuery("TRUNCATE TABLE retail_central.consolidated_revenue").executeUpdate();
            entityManager.createNativeQuery("TRUNCATE TABLE retail_central.consolidated_inventory").executeUpdate();

            // 3. Aggregate Sales Revenue: Group sales by branch and day
            entityManager.createNativeQuery("""
                INSERT INTO retail_central.consolidated_revenue (branch_id, sync_date, revenue, tx_count)
                SELECT 
                    branch_id, 
                    DATE(sale_timestamp) as sync_date, 
                    SUM(total_amount) as revenue, 
                    COUNT(sale_id) as tx_count
                FROM retail_branch.sales
                GROUP BY branch_id, DATE(sale_timestamp)
            """).executeUpdate();

            // 4. Aggregate Inventory Levels: Classify stock health per branch-product
            entityManager.createNativeQuery("""
                INSERT INTO retail_central.consolidated_inventory (branch_id, product_id, quantity, status)
                SELECT 
                    i.branch_id, 
                    i.product_id, 
                    i.quantity,
                    CASE 
                        WHEN i.quantity <= 0 THEN 'CRITICAL'
                        WHEN i.quantity <= p.reorder_threshold THEN 'LOW'
                        ELSE 'HEALTHY'
                    END as status
                FROM retail_branch.inventory i
                JOIN retail_central.products p ON i.product_id = p.product_id
            """).executeUpdate();

            logger.info("Consolidated statistics sync completed successfully.");
        } catch (Exception e) {
            logger.error("Error executing multi-branch synchronization: {}", e.getMessage(), e);
        }
    }

    private void ensureConsolidatedTablesExist() {
        // Create consolidated_revenue in retail_central if not present
        entityManager.createNativeQuery("""
            CREATE TABLE IF NOT EXISTS retail_central.consolidated_revenue (
                id INT AUTO_INCREMENT PRIMARY KEY,
                branch_id INT NOT NULL,
                sync_date DATE NOT NULL,
                revenue DECIMAL(12, 2) NOT NULL,
                tx_count INT NOT NULL
            )
        """).executeUpdate();

        // Create consolidated_inventory in retail_central if not present
        entityManager.createNativeQuery("""
            CREATE TABLE IF NOT EXISTS retail_central.consolidated_inventory (
                id INT AUTO_INCREMENT PRIMARY KEY,
                branch_id INT NOT NULL,
                product_id INT NOT NULL,
                quantity INT NOT NULL,
                status VARCHAR(20) NOT NULL
            )
        """).executeUpdate();
    }
}
