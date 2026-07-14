package com.smartretail.smart_retail_management_system.controller;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyRole('MANAGER', 'OWNER')")
public class ReportController {

    private static final Logger logger = LoggerFactory.getLogger(ReportController.class);

    @PersistenceContext
    private EntityManager entityManager;

    @GetMapping("/sales-summary")
    public ResponseEntity<?> getSalesSummary(
            @RequestParam(required = false) Integer branchId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        
        logger.info("Sales summary report requested. branchId: {}, from: {}, to: {}", branchId, from, to);
        
        // Build filters
        String branchClause = branchId != null ? " AND s.branch_id = :branchId " : "";
        String dateClause = (from != null && to != null) ? " AND s.sale_timestamp BETWEEN :from AND :to " : "";

        // 1. Compute summary stats
        String statsSql = "SELECT " +
                "  COALESCE(SUM(s.total_amount), 0) as revenue, " +
                "  COUNT(s.sale_id) as txCount, " +
                "  COALESCE(AVG(s.total_amount), 0) as avgBasketSize " +
                "FROM retail_branch.sales s WHERE 1=1 " + branchClause + dateClause;

        Query statsQuery = entityManager.createNativeQuery(statsSql);
        if (branchId != null) statsQuery.setParameter("branchId", branchId);
        if (from != null && to != null) {
            statsQuery.setParameter("from", from + " 00:00:00");
            statsQuery.setParameter("to", to + " 23:59:59");
        }

        Object[] statsResult = (Object[]) statsQuery.getSingleResult();
        Map<String, Object> summary = new HashMap<>();
        summary.put("revenue", statsResult[0]);
        summary.put("transactionCount", statsResult[1]);
        summary.put("averageBasketSize", statsResult[2]);

        // 2. Fetch daily sales timeline for charts
        String dailySql = "SELECT " +
                "  DATE(s.sale_timestamp) as sale_date, " +
                "  SUM(s.total_amount) as revenue, " +
                "  COUNT(s.sale_id) as tx_count " +
                "FROM retail_branch.sales s WHERE 1=1 " + branchClause + dateClause +
                "GROUP BY DATE(s.sale_timestamp) ORDER BY sale_date ASC";

        Query dailyQuery = entityManager.createNativeQuery(dailySql);
        if (branchId != null) dailyQuery.setParameter("branchId", branchId);
        if (from != null && to != null) {
            dailyQuery.setParameter("from", from + " 00:00:00");
            dailyQuery.setParameter("to", to + " 23:59:59");
        }

        List<Object[]> dailyResults = dailyQuery.getResultList();
        List<Map<String, Object>> dailyList = new ArrayList<>();
        for (Object[] row : dailyResults) {
            Map<String, Object> dailyMap = new HashMap<>();
            dailyMap.put("date", row[0].toString());
            dailyMap.put("revenue", row[1]);
            dailyMap.put("transactionCount", row[2]);
            dailyList.add(dailyMap);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("summary", summary);
        response.put("daily", dailyList);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/top-products")
    public ResponseEntity<?> getTopProducts(
            @RequestParam(required = false) Integer branchId,
            @RequestParam(defaultValue = "5") Integer limit,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        
        logger.info("Top products requested. branchId: {}, limit: {}", branchId, limit);
        
        String branchClause = branchId != null ? " AND s.branch_id = :branchId " : "";
        String dateClause = (from != null && to != null) ? " AND s.sale_timestamp BETWEEN :from AND :to " : "";

        String sql = "SELECT " +
                "  p.product_id, p.name, p.category, SUM(si.quantity) as qty_sold, SUM(si.line_total) as revenue " +
                "FROM retail_branch.sale_items si " +
                "JOIN retail_branch.sales s ON si.sale_id = s.sale_id " +
                "JOIN retail_central.products p ON si.product_id = p.product_id " +
                "WHERE 1=1 " + branchClause + dateClause +
                "GROUP BY p.product_id, p.name, p.category " +
                "ORDER BY qty_sold DESC LIMIT :limit";

        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("limit", limit);
        if (branchId != null) query.setParameter("branchId", branchId);
        if (from != null && to != null) {
            query.setParameter("from", from + " 00:00:00");
            query.setParameter("to", to + " 23:59:59");
        }

        List<Object[]> results = query.getResultList();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Object[] row : results) {
            Map<String, Object> map = new HashMap<>();
            map.put("productId", row[0]);
            map.put("name", row[1]);
            map.put("category", row[2]);
            map.put("quantitySold", row[3]);
            map.put("revenue", row[4]);
            list.add(map);
        }

        return ResponseEntity.ok(list);
    }

    @GetMapping("/cashier-performance")
    public ResponseEntity<?> getCashierPerformance(
            @RequestParam(required = false) Integer branchId,
            @RequestParam(required = false) String date) {
        
        logger.info("Cashier performance requested. branchId: {}, date: {}", branchId, date);
        
        String branchClause = branchId != null ? " AND s.branch_id = :branchId " : "";
        String dateClause = date != null ? " AND DATE(s.sale_timestamp) = :date " : " AND s.sale_timestamp >= DATE_SUB(NOW(), INTERVAL 90 DAY) ";

        String sql = "SELECT " +
                "  u.user_id, u.name, COUNT(s.sale_id) as tx_count, COALESCE(SUM(s.total_amount), 0) as revenue, " +
                "  COALESCE(AVG(s.total_amount), 0) as avg_basket, " +
                "  COALESCE((SELECT COUNT(*) FROM retail_branch.returns r WHERE r.processed_by = u.user_id) * 100.0 / COUNT(s.sale_id), 0.0) as return_rate " +
                "FROM retail_branch.sales s " +
                "JOIN retail_central.users u ON s.cashier_id = u.user_id " +
                "WHERE 1=1 " + branchClause + dateClause +
                "GROUP BY u.user_id, u.name " +
                "ORDER BY revenue DESC";

        Query query = entityManager.createNativeQuery(sql);
        if (branchId != null) query.setParameter("branchId", branchId);
        if (date != null) query.setParameter("date", date);

        List<Object[]> results = query.getResultList();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Object[] row : results) {
            Map<String, Object> map = new HashMap<>();
            map.put("cashierId", row[0]);
            map.put("cashierName", row[1]);
            map.put("transactionCount", row[2]);
            map.put("revenue", row[3]);
            map.put("avgBasketSize", row[4]);
            map.put("returnRate", row[5]);
            list.add(map);
        }

        return ResponseEntity.ok(list);
    }

    @GetMapping("/hourly-sales")
    public ResponseEntity<?> getHourlySales(
            @RequestParam(required = false) Integer branchId) {
        
        logger.info("Hourly sales requested for branchId: {}", branchId);
        
        String branchClause = branchId != null ? " AND s.branch_id = :branchId " : "";
        String sql = "SELECT HOUR(s.sale_timestamp) as hr, COALESCE(SUM(s.total_amount), 0) as revenue, COUNT(s.sale_id) as tx_count " +
                "FROM retail_branch.sales s " +
                "WHERE s.sale_timestamp >= DATE_SUB(NOW(), INTERVAL 90 DAY) " + branchClause +
                "GROUP BY HOUR(s.sale_timestamp) " +
                "ORDER BY hr";

        Query query = entityManager.createNativeQuery(sql);
        if (branchId != null) query.setParameter("branchId", branchId);

        List<Object[]> results = query.getResultList();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Object[] row : results) {
            Map<String, Object> map = new HashMap<>();
            map.put("hour", row[0]);
            map.put("revenue", row[1]);
            map.put("transactionCount", row[2]);
            list.add(map);
        }

        return ResponseEntity.ok(list);
    }

    @GetMapping("/category-revenue")
    public ResponseEntity<?> getCategoryRevenue(
            @RequestParam(required = false) Integer branchId) {
        
        logger.info("Category revenue requested for branchId: {}", branchId);
        
        String branchClause = branchId != null ? " AND s.branch_id = :branchId " : "";
        String sql = "SELECT p.category, COALESCE(SUM(si.line_total), 0) as revenue " +
                "FROM retail_branch.sale_items si " +
                "JOIN retail_branch.sales s ON si.sale_id = s.sale_id " +
                "JOIN retail_central.products p ON si.product_id = p.product_id " +
                "WHERE s.sale_timestamp >= DATE_SUB(NOW(), INTERVAL 90 DAY) " + branchClause +
                "GROUP BY p.category " +
                "ORDER BY revenue DESC";

        Query query = entityManager.createNativeQuery(sql);
        if (branchId != null) query.setParameter("branchId", branchId);

        List<Object[]> results = query.getResultList();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Object[] row : results) {
            Map<String, Object> map = new HashMap<>();
            map.put("category", row[0]);
            map.put("revenue", row[1]);
            list.add(map);
        }

        return ResponseEntity.ok(list);
    }

    @GetMapping("/branch-comparison")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<?> getBranchComparison() {
        logger.info("Consolidated branch comparison requested by OWNER");
        
        String sql = "SELECT " +
                "  b.branch_id, b.name, b.location, " +
                "  COALESCE(SUM(s.total_amount), 0) as revenue, " +
                "  COUNT(s.sale_id) as tx_count " +
                "FROM retail_central.branches b " +
                "LEFT JOIN retail_branch.sales s ON b.branch_id = s.branch_id " +
                "GROUP BY b.branch_id, b.name, b.location " +
                "ORDER BY revenue DESC";

        Query query = entityManager.createNativeQuery(sql);
        List<Object[]> results = query.getResultList();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Object[] row : results) {
            Map<String, Object> map = new HashMap<>();
            map.put("branchId", row[0]);
            map.put("branchName", row[1]);
            map.put("location", row[2]);
            map.put("revenue", row[3]);
            map.put("transactionCount", row[4]);
            list.add(map);
        }

        return ResponseEntity.ok(list);
    }
}

