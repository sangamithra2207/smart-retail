package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.dto.InventoryAdjustRequest;
import com.smartretail.smart_retail_management_system.dto.PoCreateRequest;
import com.smartretail.smart_retail_management_system.dto.TransferRequest;
import com.smartretail.smart_retail_management_system.model.*;
import com.smartretail.smart_retail_management_system.repository.*;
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

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('MANAGER', 'OWNER')")
public class InventoryController {

    private static final Logger logger = LoggerFactory.getLogger(InventoryController.class);

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PurchaseOrderRepository purchaseOrderRepository;

    @Autowired
    private StockTransferRepository stockTransferRepository;

    @Autowired
    private RedisService redisService;

    @GetMapping("/inventory/{branchId}")
    public ResponseEntity<?> getBranchInventory(@PathVariable Integer branchId) {
        logger.info("Fetching inventory for branch ID: {}", branchId);
        List<Inventory> inventories = inventoryRepository.findByBranchId(branchId);
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Inventory inv : inventories) {
            Product prod = productRepository.findById(inv.getProductId()).orElse(null);
            if (prod != null) {
                Map<String, Object> map = new HashMap<>();
                map.put("productId", inv.getProductId());
                map.put("name", prod.getName());
                map.put("category", prod.getCategory());
                map.put("barcode", prod.getBarcode());
                map.put("unitPrice", prod.getUnitPrice());
                map.put("reorderThreshold", prod.getReorderThreshold());
                map.put("quantity", inv.getQuantity());
                map.put("lastUpdated", inv.getLastUpdated());
                responseList.add(map);
            }
        }
        return ResponseEntity.ok(responseList);
    }

    @PutMapping("/inventory/adjust")
    @Transactional
    public ResponseEntity<?> adjustInventory(@RequestBody InventoryAdjustRequest request) {
        logger.info("Adjusting inventory for branch: {}, product: {}, quantity: {}", 
                request.getBranchId(), request.getProductId(), request.getQuantity());

        InventoryId invId = new InventoryId(request.getBranchId(), request.getProductId());
        Inventory inventory = inventoryRepository.findById(invId)
                .orElse(Inventory.builder()
                        .branchId(request.getBranchId())
                        .productId(request.getProductId())
                        .quantity(0)
                        .version(0)
                        .build());

        inventory.setQuantity(request.getQuantity());
        inventory = inventoryRepository.save(inventory);

        // Invalidate Redis cache
        String cacheKey = "stock:" + request.getBranchId() + ":" + request.getProductId();
        redisService.set(cacheKey, String.valueOf(inventory.getQuantity()), 3600);

        return ResponseEntity.ok(inventory);
    }

    @PostMapping("/purchase-orders")
    public ResponseEntity<?> createPurchaseOrder(@RequestBody PoCreateRequest request, HttpServletRequest servletRequest) {
        logger.info("Creating purchase order for branch: {}, product: {}", request.getBranchId(), request.getProductId());
        Integer userId = (Integer) servletRequest.getAttribute("userId");

        PurchaseOrder po = PurchaseOrder.builder()
                .branchId(request.getBranchId())
                .supplierId(request.getSupplierId())
                .productId(request.getProductId())
                .requestedQty(request.getRequestedQty())
                .status(PurchaseOrder.PoStatus.PENDING)
                .createdBy(userId)
                .build();

        po = purchaseOrderRepository.save(po);
        return ResponseEntity.ok(po);
    }

    @PutMapping("/purchase-orders/{id}/approve")
    @Transactional
    public ResponseEntity<?> approvePurchaseOrder(@PathVariable Integer id, @RequestParam String status, @RequestParam(required = false) Integer approvedQty) {
        logger.info("Updating purchase order ID {} to status: {}", id, status);
        PurchaseOrder po = purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Purchase order not found."));

        PurchaseOrder.PoStatus nextStatus = PurchaseOrder.PoStatus.valueOf(status.toUpperCase());
        po.setStatus(nextStatus);

        if (nextStatus == PurchaseOrder.PoStatus.APPROVED) {
            po.setApprovedQty(approvedQty != null ? approvedQty : po.getRequestedQty());
            po.setApprovedAt(LocalDateTime.now());
        } else if (nextStatus == PurchaseOrder.PoStatus.RECEIVED) {
            // Add quantity to branch inventory
            Integer qtyToAdd = po.getApprovedQty() != null ? po.getApprovedQty() : po.getRequestedQty();
            InventoryId invId = new InventoryId(po.getBranchId(), po.getProductId());
            Inventory inventory = inventoryRepository.findById(invId)
                    .orElse(Inventory.builder()
                            .branchId(po.getBranchId())
                            .productId(po.getProductId())
                            .quantity(0)
                            .version(0)
                            .build());

            inventory.setQuantity(inventory.getQuantity() + qtyToAdd);
            inventoryRepository.save(inventory);

            // Invalidate Redis stock cache
            String cacheKey = "stock:" + po.getBranchId() + ":" + po.getProductId();
            redisService.set(cacheKey, String.valueOf(inventory.getQuantity()), 3600);
            logger.info("Stock updated for Product ID {} in Branch ID {}: added {}", po.getProductId(), po.getBranchId(), qtyToAdd);
        }

        po = purchaseOrderRepository.save(po);
        return ResponseEntity.ok(po);
    }

    @PostMapping("/stock-transfers")
    public ResponseEntity<?> requestStockTransfer(@RequestBody TransferRequest request, HttpServletRequest servletRequest) {
        logger.info("Requesting stock transfer from branch {} to branch {} for product {}", 
                request.getFromBranch(), request.getToBranch(), request.getProductId());
        
        Integer userId = (Integer) servletRequest.getAttribute("userId");

        try {
            StockTransfer transfer = StockTransfer.builder()
                    .fromBranch(request.getFromBranch())
                    .toBranch(request.getToBranch())
                    .productId(request.getProductId())
                    .quantity(request.getQuantity())
                    .status(StockTransfer.TransferStatus.REQUESTED)
                    .requestedBy(userId)
                    .build();

            transfer = stockTransferRepository.save(transfer);
            return ResponseEntity.ok(transfer);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", "Invalid Product ID. Please ensure the Product ID exists in the catalog."));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(java.util.Map.of("error", "An unexpected error occurred while requesting transfer."));
        }
    }

    @PutMapping("/stock-transfers/{id}/approve")
    @Transactional
    public ResponseEntity<?> approveStockTransfer(@PathVariable Integer id, @RequestParam String status) {
        logger.info("Approving stock transfer ID {} to status: {}", id, status);
        
        StockTransfer transfer = stockTransferRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Stock transfer record not found."));

        StockTransfer.TransferStatus nextStatus = StockTransfer.TransferStatus.valueOf(status.toUpperCase());
        
        if (nextStatus == StockTransfer.TransferStatus.COMPLETED) {
            // Atomic decrement from source and increment at target
            InventoryId sourceId = new InventoryId(transfer.getFromBranch(), transfer.getProductId());
            Inventory sourceInv = inventoryRepository.findById(sourceId)
                    .orElseThrow(() -> new IllegalArgumentException("No inventory found at source branch."));

            if (sourceInv.getQuantity() < transfer.getQuantity()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Collections.singletonMap("error", "Source branch has insufficient stock. Available: " + sourceInv.getQuantity()));
            }

            InventoryId targetId = new InventoryId(transfer.getToBranch(), transfer.getProductId());
            Inventory targetInv = inventoryRepository.findById(targetId)
                    .orElse(Inventory.builder()
                            .branchId(transfer.getToBranch())
                            .productId(transfer.getProductId())
                            .quantity(0)
                            .version(0)
                            .build());

            // Adjust stocks
            sourceInv.setQuantity(sourceInv.getQuantity() - transfer.getQuantity());
            targetInv.setQuantity(targetInv.getQuantity() + transfer.getQuantity());

            inventoryRepository.save(sourceInv);
            inventoryRepository.save(targetInv);

            // Invalidate Redis caches
            redisService.set("stock:" + transfer.getFromBranch() + ":" + transfer.getProductId(), String.valueOf(sourceInv.getQuantity()), 3600);
            redisService.set("stock:" + transfer.getToBranch() + ":" + transfer.getProductId(), String.valueOf(targetInv.getQuantity()), 3600);
        }

        transfer.setStatus(nextStatus);
        transfer = stockTransferRepository.save(transfer);
        return ResponseEntity.ok(transfer);
    }
    
    // Auxiliary endpoints for showing POs and Transfers in dashboard
    @GetMapping("/purchase-orders")
    public ResponseEntity<?> getPurchaseOrders(@RequestParam(required = false) Integer branchId) {
        List<PurchaseOrder> pos = (branchId != null) ? 
                purchaseOrderRepository.findByBranchId(branchId) : purchaseOrderRepository.findAll();
        return ResponseEntity.ok(pos);
    }

    @GetMapping("/stock-transfers")
    public ResponseEntity<?> getStockTransfers(@RequestParam(required = false) Integer branchId) {
        List<StockTransfer> transfers;
        if (branchId != null) {
            transfers = stockTransferRepository.findByFromBranchOrToBranch(branchId, branchId);
        } else {
            transfers = stockTransferRepository.findAll();
        }
        return ResponseEntity.ok(transfers);
    }
}
