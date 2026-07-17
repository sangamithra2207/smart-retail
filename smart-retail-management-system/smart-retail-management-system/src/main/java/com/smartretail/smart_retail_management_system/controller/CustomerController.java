package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.model.CustomerSegment;
import com.smartretail.smart_retail_management_system.model.Sale;
import com.smartretail.smart_retail_management_system.model.SaleItem;
import com.smartretail.smart_retail_management_system.repository.CustomerSegmentRepository;
import com.smartretail.smart_retail_management_system.repository.SaleItemRepository;
import com.smartretail.smart_retail_management_system.repository.SaleRepository;
import com.smartretail.smart_retail_management_system.repository.UserRepository;
import com.smartretail.smart_retail_management_system.repository.LoyaltyTransactionRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.client.RestTemplate;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import java.io.File;
import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/customer")
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerController {

    private static final Logger logger = LoggerFactory.getLogger(CustomerController.class);

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private SaleItemRepository saleItemRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LoyaltyTransactionRepository loyaltyTransactionRepository;

    @Autowired
    private CustomerSegmentRepository customerSegmentRepository;

    @PersistenceContext
    private EntityManager entityManager;

    @GetMapping("/history")
    public ResponseEntity<?> getPurchaseHistory(HttpServletRequest request) {
        Integer customerId = (Integer) request.getAttribute("userId");
        logger.info("Fetching purchase history for customer ID: {}", customerId);

        List<Sale> sales = saleRepository.findByCustomerId(customerId);
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Sale sale : sales) {
            List<SaleItem> items = saleItemRepository.findBySaleId(sale.getSaleId());
            List<Map<String, Object>> itemDetailsList = new ArrayList<>();
            for (SaleItem item : items) {
                // Fetch product name
                Query q = entityManager.createNativeQuery("SELECT name, category FROM retail_central.products WHERE product_id = :pId");
                q.setParameter("pId", item.getProductId());
                Object[] prod = (Object[]) q.getSingleResult();

                Map<String, Object> itemMap = new HashMap<>();
                itemMap.put("productId", item.getProductId());
                itemMap.put("name", prod[0]);
                itemMap.put("category", prod[1]);
                itemMap.put("quantity", item.getQuantity());
                itemMap.put("unitPrice", item.getUnitPriceAtSale());
                itemMap.put("lineTotal", item.getLineTotal());
                itemDetailsList.add(itemMap);
            }

            Map<String, Object> saleMap = new HashMap<>();
            saleMap.put("saleId", sale.getSaleId());
            saleMap.put("branchId", sale.getBranchId());
            saleMap.put("saleTimestamp", sale.getSaleTimestamp());
            saleMap.put("paymentMethod", sale.getPaymentMethod());
            saleMap.put("subtotal", sale.getSubtotal());
            saleMap.put("gstAmount", sale.getGstAmount());
            saleMap.put("discountApplied", sale.getDiscountApplied());
            saleMap.put("totalAmount", sale.getTotalAmount());
            saleMap.put("paymentRef", sale.getPaymentRef());
            saleMap.put("items", itemDetailsList);
            responseList.add(saleMap);
        }

        // Sort descending by date
        responseList.sort((a, b) -> b.get("saleId").toString().compareTo(a.get("saleId").toString()));
        return ResponseEntity.ok(responseList);
    }

    @GetMapping("/loyalty")
    public ResponseEntity<?> getLoyaltyDetails(HttpServletRequest request) {
        Integer customerId = (Integer) request.getAttribute("userId");
        logger.info("Fetching loyalty info for customer ID: {}", customerId);

        Integer pointsBalance = loyaltyTransactionRepository.getPointsBalance(customerId);
        if (pointsBalance == null) pointsBalance = 0;

        String tier = "Bronze";
        BigDecimal discountPct = BigDecimal.ZERO;
        int nextTierPoints = 5000;
        
        if (pointsBalance >= 15000) {
            tier = "Gold";
            discountPct = new BigDecimal("0.07");
            nextTierPoints = 0; // Top tier
        } else if (pointsBalance >= 5000) {
            tier = "Silver";
            discountPct = new BigDecimal("0.03");
            nextTierPoints = 15000;
        }

        Map<String, Object> response = new HashMap<>();
        response.put("points", pointsBalance);
        response.put("tier", tier);
        response.put("discountPercentage", discountPct.multiply(new BigDecimal("100")));
        response.put("nextTierPoints", nextTierPoints);
        response.put("transactions", loyaltyTransactionRepository.findByCustomerId(customerId));

        return ResponseEntity.ok(response);
    }

    @GetMapping("/receipts/{saleId}")
    public ResponseEntity<?> downloadReceiptPdf(@PathVariable Integer saleId, HttpServletRequest request) {
        Integer customerId = (Integer) request.getAttribute("userId");
        logger.info("Customer ID {} requesting PDF download for sale ID {}", customerId, saleId);

        Sale sale = saleRepository.findById(saleId)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found."));

        // Security check: Customer can only view their own receipts
        if (!customerId.equals(sale.getCustomerId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", "Access denied: You do not own this invoice."));
        }

        if (sale.getReceiptPdfPath() == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Receipt PDF file has not been generated for this invoice."));
        }

        File file = new File(sale.getReceiptPdfPath());
        if (!file.exists()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Receipt file not found on disk."));
        }

        Resource resource = new FileSystemResource(file);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + file.getName() + "\"")
                .body(resource);
    }

    @GetMapping("/offers")
    public ResponseEntity<?> getPersonalizedOffers(HttpServletRequest request) {
        Integer customerId = (Integer) request.getAttribute("userId");
        logger.info("Fetching personalized AI campaigns for customer ID: {}", customerId);

        String customerName = "Valued Customer";
        Optional<com.smartretail.smart_retail_management_system.model.User> userOpt = userRepository.findById(customerId);
        if (userOpt.isPresent()) {
            customerName = userOpt.get().getName();
        }

        Optional<CustomerSegment> segmentOpt = customerSegmentRepository.findByCustomerId(customerId);
        String label = segmentOpt.map(CustomerSegment::getSegmentLabel).orElse("New");

        // Fetch top purchased category from sales items
        String topCategory = "Grocery";
        try {
            Query q = entityManager.createNativeQuery("""
                SELECT p.category, SUM(si.quantity) as qty
                FROM retail_branch.sales s
                JOIN retail_branch.sale_items si ON s.sale_id = si.sale_id
                JOIN retail_central.products p ON si.product_id = p.product_id
                WHERE s.customer_id = :cId
                GROUP BY p.category
                ORDER BY qty DESC LIMIT 1
            """);
            q.setParameter("cId", customerId);
            List<?> results = q.getResultList();
            if (!results.isEmpty()) {
                Object[] row = (Object[]) results.get(0);
                topCategory = row[0].toString();
            }
        } catch (Exception e) {
            logger.warn("Could not retrieve customer category data: {}", e.getMessage());
        }
        
        int points = 0;
        try {
            Query ptsQuery = entityManager.createNativeQuery("SELECT COALESCE(SUM(points_delta), 0) FROM retail_branch.loyalty_transactions WHERE customer_id = :customerId");
            ptsQuery.setParameter("customerId", customerId);
            List<?> ptsResult = ptsQuery.getResultList();
            if (!ptsResult.isEmpty()) {
                points = ((Number) ptsResult.get(0)).intValue();
            }
        } catch (Exception e) {
            logger.warn("Could not retrieve customer points: {}", e.getMessage());
        }

        try {
            String url = aiServiceUrl + "/generate-offer";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            Map<String, Object> payload = new HashMap<>();
            payload.put("customer_name", customerName);
            payload.put("segment", label);
            payload.put("top_category", topCategory);
            payload.put("points", points);
            
            org.springframework.http.HttpEntity<Map<String, Object>> entity = new org.springframework.http.HttpEntity<>(payload, headers);
            Map<String, Object> response = restTemplate.postForObject(url, entity, Map.class);
            
            String offerText = response != null && response.containsKey("offer") ? (String) response.get("offer") : "Enjoy an exclusive discount on your next visit!";
            
            List<Map<String, String>> offersList = new ArrayList<>();
            Map<String, String> aiOffer = new HashMap<>();
            aiOffer.put("title", "Your Exclusive AI Campaign");
            aiOffer.put("description", offerText);
            aiOffer.put("code", "SMART" + Math.round(Math.random() * 1000));
            offersList.add(aiOffer);
            
            return ResponseEntity.ok(offersList);
        } catch (Exception e) {
            logger.error("AI service generate-offer failed: {}", e.getMessage());
            
            // Fallback to static offers if AI fails
            List<Map<String, String>> fallbackList = new ArrayList<>();
            Map<String, String> catOffer = new HashMap<>();
            catOffer.put("title", "Special " + topCategory + " Discount");
            catOffer.put("description", "Get 10% discount on your most purchased category: " + topCategory + " items this month.");
            catOffer.put("code", "MYFAV" + topCategory.toUpperCase().substring(0, Math.min(topCategory.length(), 4)));
            fallbackList.add(catOffer);
            return ResponseEntity.ok(fallbackList);
        }
    }
}
