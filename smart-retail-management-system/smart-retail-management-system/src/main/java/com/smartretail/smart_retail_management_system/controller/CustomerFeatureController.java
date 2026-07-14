package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.model.Product;
import com.smartretail.smart_retail_management_system.model.User;
import com.smartretail.smart_retail_management_system.model.WishlistItem;
import com.smartretail.smart_retail_management_system.repository.ProductRepository;
import com.smartretail.smart_retail_management_system.repository.UserRepository;
import com.smartretail.smart_retail_management_system.repository.WishlistItemRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.client.RestTemplate;
import java.util.*;

@RestController
@RequestMapping("/api/customer")
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerFeatureController {

    private static final Logger logger = LoggerFactory.getLogger(CustomerFeatureController.class);

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WishlistItemRepository wishlistItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private EntityManager entityManager;

    private User getAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByEmail(auth.getName()).orElse(null);
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getCustomerProfile() {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error", "Unauthorized."));
        }
        return ResponseEntity.ok(user);
    }

    @GetMapping("/shopping-dna")
    public ResponseEntity<?> getShoppingDna() {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error", "Unauthorized."));
        }

        logger.info("Computing Shopping DNA for customer ID: {}", user.getUserId());

        // Native SQL query to fetch category distribution for the customer
        String sql = "SELECT p.category, SUM(si.quantity) as total_qty, COUNT(DISTINCT s.sale_id) as purchase_count " +
                     "FROM retail_branch.sales s " +
                     "JOIN retail_branch.sale_items si ON s.sale_id = si.sale_id " +
                     "JOIN retail_central.products p ON si.product_id = p.product_id " +
                     "WHERE s.customer_id = :customerId " +
                     "GROUP BY p.category " +
                     "ORDER BY total_qty DESC";

        try {
            Query query = entityManager.createNativeQuery(sql);
            query.setParameter("customerId", user.getUserId());
            List<Object[]> rows = query.getResultList();

            List<Map<String, Object>> categoryStats = new ArrayList<>();
            for (Object[] row : rows) {
                Map<String, Object> stat = new HashMap<>();
                stat.put("category", row[0]);
                stat.put("quantity", row[1]);
                stat.put("purchaseCount", row[2]);
                categoryStats.add(stat);
            }

            Map<String, Object> response = new HashMap<>();
            response.put("customerId", user.getUserId());
            response.put("categoryStats", categoryStats);
            response.put("summary", categoryStats.isEmpty() ? 
                    "No purchase history found yet. Start shopping to build your DNA!" :
                    "Your primary shopping category is " + categoryStats.get(0).get("category") + "!");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error computing Shopping DNA: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Failed to compile shopping DNA: " + e.getMessage()));
        }
    }

    @GetMapping("/restock-alerts")
    public ResponseEntity<?> getRestockAlerts() {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error", "Unauthorized."));
        }

        logger.info("Fetching restock recommendations for customer ID: {}", user.getUserId());

        // Select items purchased multiple times to calculate cadence
        String sql = "SELECT p.product_id, p.name, p.category, " +
                     "COUNT(s.sale_id) as buy_count, " +
                     "MIN(s.sale_timestamp) as first_buy, " +
                     "MAX(s.sale_timestamp) as last_buy " +
                     "FROM retail_branch.sales s " +
                     "JOIN retail_branch.sale_items si ON s.sale_id = si.sale_id " +
                     "JOIN retail_central.products p ON si.product_id = p.product_id " +
                     "WHERE s.customer_id = :customerId " +
                     "GROUP BY p.product_id, p.name, p.category " +
                     "HAVING COUNT(s.sale_id) >= 2";

        try {
            Query query = entityManager.createNativeQuery(sql);
            query.setParameter("customerId", user.getUserId());
            List<Object[]> rows = query.getResultList();

            List<Map<String, Object>> alerts = new ArrayList<>();
            for (Object[] row : rows) {
                Integer productId = (Integer) row[0];
                String name = (String) row[1];
                String category = (String) row[2];
                Long buyCount = (Long) row[3];
                
                // Parse dates and calculate cadence
                java.sql.Timestamp firstBuy = (java.sql.Timestamp) row[4];
                java.sql.Timestamp lastBuy = (java.sql.Timestamp) row[5];
                
                long diffMs = lastBuy.getTime() - firstBuy.getTime();
                long diffDays = diffMs / (1000 * 60 * 60 * 24);
                
                // Typical days between purchases
                long cadenceDays = buyCount > 1 ? diffDays / (buyCount - 1) : 30;
                cadenceDays = Math.max(cadenceDays, 3); // minimum 3 days cadence
                
                // Days elapsed since last purchase
                long elapsedMs = System.currentTimeMillis() - lastBuy.getTime();
                long elapsedDays = elapsedMs / (1000 * 60 * 60 * 24);
                
                boolean needsRestock = elapsedDays >= cadenceDays;
                
                Map<String, Object> alert = new HashMap<>();
                alert.put("productId", productId);
                alert.put("productName", name);
                alert.put("category", category);
                alert.put("purchaseCadenceDays", cadenceDays);
                alert.put("daysSinceLastPurchase", elapsedDays);
                alert.put("needsRestock", needsRestock);
                alerts.add(alert);
            }

            return ResponseEntity.ok(alerts);
        } catch (Exception e) {
            logger.error("Error generating restock alerts: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Failed to generate restock alerts: " + e.getMessage()));
        }
    }

    @GetMapping("/products")
    public ResponseEntity<?> getAllProducts() {
        logger.info("Fetching all products for customer wishlist dropdown");
        return ResponseEntity.ok(productRepository.findAll());
    }

    @GetMapping("/wishlist")
    public ResponseEntity<?> getWishlist() {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error", "Unauthorized."));
        }

        List<WishlistItem> items = wishlistItemRepository.findByCustomerId(user.getUserId());
        List<Product> products = new ArrayList<>();
        for (WishlistItem item : items) {
            productRepository.findById(item.getProductId()).ifPresent(products::add);
        }
        return ResponseEntity.ok(products);
    }

    @PostMapping("/wishlist/{productId}")
    public ResponseEntity<?> addToWishlist(@PathVariable Integer productId) {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error", "Unauthorized."));
        }

        if (!productRepository.existsById(productId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Product not found."));
        }

        WishlistItem item = WishlistItem.builder()
                .customerId(user.getUserId())
                .productId(productId)
                .build();

        wishlistItemRepository.save(item);
        logger.info("Added product ID {} to Customer ID {} wishlist", productId, user.getUserId());
        return ResponseEntity.ok(Collections.singletonMap("message", "Product added to wishlist."));
    }

    @DeleteMapping("/wishlist/{productId}")
    @Transactional
    public ResponseEntity<?> removeFromWishlist(@PathVariable Integer productId) {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error", "Unauthorized."));
        }

        wishlistItemRepository.deleteByCustomerIdAndProductId(user.getUserId(), productId);
        logger.info("Removed product ID {} from Customer ID {} wishlist", productId, user.getUserId());
        return ResponseEntity.ok(Collections.singletonMap("message", "Product removed from wishlist."));
    }

    @PostMapping("/chat")
    public ResponseEntity<?> customerChat(@RequestBody Map<String, String> body) {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Collections.singletonMap("error", "Unauthorized."));
        }
        
        String question = body.get("message");
        if (question == null || question.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Message cannot be empty."));
        }
        
        try {
            logger.info("Forwarding customer chat from user ID {} to AI service", user.getUserId());
            String url = aiServiceUrl + "/customer-chat";
            
            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
            
            Map<String, Object> payload = new HashMap<>();
            payload.put("customer_id", user.getUserId());
            payload.put("question", question.trim());
            
            org.springframework.http.HttpEntity<Map<String, Object>> entity = new org.springframework.http.HttpEntity<>(payload, headers);
            Map<String, Object> response = restTemplate.postForObject(url, entity, Map.class);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("AI customer chat proxy failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "AI service is offline: " + e.getMessage()));
        }
    }
}
