package com.smartretail.smart_retail_management_system.service;

import com.smartretail.smart_retail_management_system.dto.SaleItemRequest;
import com.smartretail.smart_retail_management_system.dto.SaleRequest;
import com.smartretail.smart_retail_management_system.model.*;
import com.smartretail.smart_retail_management_system.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.CompletableFuture;

@Service
public class BillingService {

    private static final Logger logger = LoggerFactory.getLogger(BillingService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private SaleItemRepository saleItemRepository;

    @Autowired
    private LoyaltyTransactionRepository loyaltyTransactionRepository;

    @Autowired
    private BranchRepository branchRepository;

    @Autowired
    private TwilioService twilioService;

    @Autowired
    private RedisService redisService;

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    @Transactional
    public Sale processSale(SaleRequest request, Integer cashierId) {
        logger.info("Processing sale for Cashier ID: {}", cashierId);

        // 1. Resolve cashier and branch details
        User cashier = userRepository.findById(cashierId)
                .orElseThrow(() -> new IllegalArgumentException("Cashier not found."));
        Integer branchId = cashier.getBranchId();
        if (branchId == null) {
            throw new IllegalStateException("Cashier is not assigned to any branch.");
        }

        Branch branch = branchRepository.findById(branchId)
                .orElseThrow(() -> new IllegalArgumentException("Branch not found."));

        // 2. Load customer and loyalty tier if phone provided
        User customer = null;
        BigDecimal discountPct = BigDecimal.ZERO;
        if (request.getCustomerPhone() != null && !request.getCustomerPhone().trim().isEmpty()) {
            customer = userRepository.findByPhone(request.getCustomerPhone().trim())
                    .orElse(null);
            if (customer != null) {
                // Determine loyalty tier
                Integer pointsBalance = loyaltyTransactionRepository.getPointsBalance(customer.getUserId());
                if (pointsBalance == null) pointsBalance = 0;

                if (pointsBalance >= 15000) {
                    discountPct = new BigDecimal("0.07"); // Gold (7%)
                } else if (pointsBalance >= 5000) {
                    discountPct = new BigDecimal("0.03"); // Silver (3%)
                } else {
                    discountPct = BigDecimal.ZERO; // Bronze (0%)
                }
                logger.info("Customer [{}] resolved. Loyalty points balance: {}, Tier discount: {}%", 
                        customer.getName(), pointsBalance, discountPct.multiply(new BigDecimal("100")));
            }
        }

        // 3. Process line items, verify inventory and decrement stock with optimistic locking
        BigDecimal subtotal = BigDecimal.ZERO;
        List<SaleItem> saleItemsToSave = new ArrayList<>();
        int totalItemsCount = 0;

        for (SaleItemRequest itemReq : request.getItems()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found: " + itemReq.getProductId()));
            
            // Check inventory
            InventoryId invId = new InventoryId(branchId, product.getProductId());
            Inventory inventory = inventoryRepository.findById(invId)
                    .orElseThrow(() -> new IllegalArgumentException("No inventory record for product " + product.getName() + " in this branch."));

            if (inventory.getQuantity() < itemReq.getQuantity()) {
                throw new IllegalStateException("Insufficient stock for product " + product.getName() 
                        + ". Requested: " + itemReq.getQuantity() + ", Available: " + inventory.getQuantity());
            }

            // Decrement quantity (Optimistic locking is enforced automatically by Spring Data JPA due to @Version)
            inventory.setQuantity(inventory.getQuantity() - itemReq.getQuantity());
            inventoryRepository.save(inventory);

            // Update live stock count cache in Redis
            String cacheKey = "stock:" + branchId + ":" + product.getProductId();
            redisService.set(cacheKey, String.valueOf(inventory.getQuantity()), 3600); // cache for 1 hour

            // Calculate item price
            BigDecimal lineTotal = product.getUnitPrice().multiply(new BigDecimal(itemReq.getQuantity()));
            subtotal = subtotal.add(lineTotal);
            totalItemsCount += itemReq.getQuantity();

            SaleItem saleItem = SaleItem.builder()
                    .productId(product.getProductId())
                    .quantity(itemReq.getQuantity())
                    .unitPriceAtSale(product.getUnitPrice())
                    .lineTotal(lineTotal)
                    .build();
            saleItemsToSave.add(saleItem);
        }

        // 4. Calculate prices
        BigDecimal discountApplied = subtotal.multiply(discountPct).setScale(2, RoundingMode.HALF_UP);
        BigDecimal taxableAmount = subtotal.subtract(discountApplied);
        BigDecimal gstAmount = taxableAmount.multiply(new BigDecimal("0.18")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = taxableAmount.add(gstAmount).setScale(2, RoundingMode.HALF_UP);

        // 5. Save Sale Header
        Sale sale = Sale.builder()
                .branchId(branchId)
                .cashierId(cashierId)
                .customerId(customer != null ? customer.getUserId() : null)
                .paymentMethod(Sale.PaymentMethod.valueOf(request.getPaymentMethod().toUpperCase()))
                .subtotal(subtotal)
                .gstAmount(gstAmount)
                .discountApplied(discountApplied)
                .totalAmount(totalAmount)
                .paymentRef(request.getPaymentRef())
                .customerSentiment(request.getCustomerSentiment() != null ? Sale.CustomerSentiment.valueOf(request.getCustomerSentiment().toUpperCase()) : null)
                .splitCashAmount(request.getSplitCashAmount())
                .splitUpiAmount(request.getSplitUpiAmount())
                .build();

        sale = saleRepository.save(sale);
        final Integer saleId = sale.getSaleId();

        // 6. Save Sale Items linked with Sale ID
        for (SaleItem item : saleItemsToSave) {
            item.setSaleId(saleId);
            saleItemRepository.save(item);
        }

        // 7. Credit loyalty points to customer
        if (customer != null) {
            // 1 point per 10 INR spent
            int pointsEarned = totalAmount.divide(new BigDecimal("10"), RoundingMode.DOWN).intValue();
            if (pointsEarned > 0) {
                LoyaltyTransaction loyaltyTx = LoyaltyTransaction.builder()
                        .customerId(customer.getUserId())
                        .saleId(saleId)
                        .pointsDelta(pointsEarned)
                        .reason("Points credited for checkout (Sale #" + saleId + ")")
                        .build();
                loyaltyTransactionRepository.save(loyaltyTx);
                logger.info("Credited {} loyalty points to customer ID: {}", pointsEarned, customer.getUserId());
                
                // Alert customer via Twilio sandbox SMS
                twilioService.sendReceiptAlert(customer.getPhone(), saleId, totalAmount);
            }
        }

        // 8. Generate Digital Receipt (PDF) and store PDF link in sales table
        String customerName = customer != null ? customer.getName() : "Walk-in Guest";
        String pdfPath = twilioService.generateReceiptPdf(sale, saleItemsToSave, customerName, branch.getName());
        if (pdfPath != null) {
            sale.setReceiptPdfPath(pdfPath);
            sale = saleRepository.save(sale);
            
            // Send receipt attachment to email if customer exists
            if (customer != null && customer.getEmail() != null) {
                twilioService.sendEmailReceipt(customer.getEmail(), pdfPath);
            }
        }

        // 9. Fire async anomaly score check in Python FastAPI AI service
        LocalDateTime now = LocalDateTime.now();
        triggerAsyncAnomalyCheck(
                saleId,
                branchId,
                cashierId,
                subtotal,
                discountApplied,
                totalAmount,
                totalItemsCount,
                now.getHour(),
                now.getDayOfWeek().getValue(),
                sale.getPaymentMethod().name()
        );

        return sale;
    }

    private void triggerAsyncAnomalyCheck(Integer saleId, Integer branchId, Integer cashierId, BigDecimal subtotal,
                                          BigDecimal discountApplied, BigDecimal totalAmount, Integer itemsCount,
                                          Integer hourOfDay, Integer dayOfWeek, String paymentMethod) {
        CompletableFuture.runAsync(() -> {
            try {
                logger.info("Triggering async AI anomaly scoring for Sale ID: {}", saleId);
                String url = aiServiceUrl + "/anomalies/score";
                
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);

                Map<String, Object> body = new HashMap<>();
                body.put("sale_id", saleId);
                body.put("branch_id", branchId);
                body.put("cashier_id", cashierId);
                body.put("subtotal", subtotal.doubleValue());
                body.put("discount_applied", discountApplied.doubleValue());
                body.put("total_amount", totalAmount.doubleValue());
                body.put("items_count", itemsCount);
                body.put("hour_of_day", hourOfDay);
                body.put("day_of_week", dayOfWeek);
                body.put("payment_method", paymentMethod);

                HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
                Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);
                logger.info("AI Microservice responded for Sale #{}: {}", saleId, response);
            } catch (Exception e) {
                logger.error("Failed to execute AI anomaly scoring for Sale #{}: {}", saleId, e.getMessage());
            }
        });
    }
}
