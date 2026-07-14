package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.dto.ReturnRequest;
import com.smartretail.smart_retail_management_system.dto.SaleRequest;
import com.smartretail.smart_retail_management_system.model.*;
import com.smartretail.smart_retail_management_system.repository.*;
import com.smartretail.smart_retail_management_system.service.BillingService;
import com.smartretail.smart_retail_management_system.service.RedisService;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('CASHIER', 'MANAGER')")
public class BillingController {

    private static final Logger logger = LoggerFactory.getLogger(BillingController.class);

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LoyaltyTransactionRepository loyaltyTransactionRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private ReturnRepository returnRepository;

    @Autowired
    private BillingService billingService;

    @Autowired
    private RedisService redisService;

    @GetMapping("/products/lookup")
    public ResponseEntity<?> lookupProduct(@RequestParam String barcode, HttpServletRequest request) {
        logger.info("Product lookup for barcode: {}", barcode);
        
        Optional<Product> prodOpt = productRepository.findByBarcode(barcode);
        if (prodOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Product not found."));
        }
        Product product = prodOpt.get();
        Integer branchId = (Integer) request.getAttribute("branchId");

        int stockQty = 0;
        if (branchId != null) {
            // Try fetching from Redis first
            String cacheKey = "stock:" + branchId + ":" + product.getProductId();
            String cachedVal = redisService.get(cacheKey);
            if (cachedVal != null) {
                stockQty = Integer.parseInt(cachedVal);
            } else {
                InventoryId invId = new InventoryId(branchId, product.getProductId());
                Optional<Inventory> inv = inventoryRepository.findById(invId);
                if (inv.isPresent()) {
                    stockQty = inv.get().getQuantity();
                    redisService.set(cacheKey, String.valueOf(stockQty), 3600); // cache
                }
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("productId", product.getProductId());
        response.put("name", product.getName());
        response.put("category", product.getCategory());
        response.put("barcode", product.getBarcode());
        response.put("unitPrice", product.getUnitPrice());
        response.put("stockQuantity", stockQty);
        response.put("reorderThreshold", product.getReorderThreshold());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/customers/lookup")
    public ResponseEntity<?> lookupCustomer(@RequestParam String phone) {
        logger.info("Customer lookup for phone: {}", phone);
        
        Optional<User> custOpt = userRepository.findByPhone(phone);
        if (custOpt.isEmpty() || custOpt.get().getRole() != User.UserRole.CUSTOMER) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Customer not registered."));
        }
        User customer = custOpt.get();
        
        Integer pointsBalance = loyaltyTransactionRepository.getPointsBalance(customer.getUserId());
        if (pointsBalance == null) pointsBalance = 0;

        String tier = "Bronze";
        BigDecimal discountPct = BigDecimal.ZERO;
        if (pointsBalance >= 15000) {
            tier = "Gold";
            discountPct = new BigDecimal("0.07");
        } else if (pointsBalance >= 5000) {
            tier = "Silver";
            discountPct = new BigDecimal("0.03");
        }

        Map<String, Object> response = new HashMap<>();
        response.put("customerId", customer.getUserId());
        response.put("name", customer.getName());
        response.put("email", customer.getEmail());
        response.put("phone", customer.getPhone());
        response.put("points", pointsBalance);
        response.put("tier", tier);
        response.put("discountPercentage", discountPct.multiply(new BigDecimal("100")));

        return ResponseEntity.ok(response);
    }

    @PostMapping("/sales")
    public ResponseEntity<?> createSale(@RequestBody SaleRequest saleRequest, HttpServletRequest request) {
        Integer cashierId = (Integer) request.getAttribute("userId");
        try {
            Sale sale = billingService.processSale(saleRequest, cashierId);
            return ResponseEntity.ok(sale);
        } catch (ObjectOptimisticLockingFailureException e) {
            logger.error("Concurrency conflict during checkout: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Collections.singletonMap("error", "Stock levels changed by another counter. Please refresh and retry."));
        } catch (Exception e) {
            logger.error("Checkout transaction failed: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/returns")
    @Transactional
    public ResponseEntity<?> processReturn(@RequestBody ReturnRequest returnRequest, HttpServletRequest request) {
        logger.info("Processing return for original sale ID: {}", returnRequest.getOriginalSaleId());
        
        Integer cashierId = (Integer) request.getAttribute("userId");
        User cashier = userRepository.findById(cashierId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Integer branchId = cashier.getBranchId();
        
        Optional<Sale> saleOpt = saleRepository.findById(returnRequest.getOriginalSaleId());
        if (saleOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Original invoice bill ID not found."));
        }

        // Return inventory increment
        InventoryId invId = new InventoryId(branchId, returnRequest.getProductId());
        Optional<Inventory> invOpt = inventoryRepository.findById(invId);
        if (invOpt.isPresent()) {
            Inventory inventory = invOpt.get();
            inventory.setQuantity(inventory.getQuantity() + returnRequest.getQuantity());
            inventoryRepository.save(inventory);
            
            // Invalidate Redis stock cache
            String cacheKey = "stock:" + branchId + ":" + returnRequest.getProductId();
            redisService.delete(cacheKey);
        }

        // Create return receipt
        Return returnRecord = Return.builder()
                .originalSaleId(returnRequest.getOriginalSaleId())
                .processedBy(cashierId)
                .refundAmount(returnRequest.getRefundAmount())
                .build();

        returnRecord = returnRepository.save(returnRecord);
        return ResponseEntity.ok(returnRecord);
    }
}
class ObjectOptimisticLockingFailureException extends RuntimeException {
    public ObjectOptimisticLockingFailureException(String msg) {
        super(msg);
    }
}
