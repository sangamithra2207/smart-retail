package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.model.PoNegotiationLog;
import com.smartretail.smart_retail_management_system.model.PurchaseOrder;
import com.smartretail.smart_retail_management_system.model.User;
import com.smartretail.smart_retail_management_system.repository.PoNegotiationLogRepository;
import com.smartretail.smart_retail_management_system.repository.PurchaseOrderRepository;
import com.smartretail.smart_retail_management_system.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/supplier")
@PreAuthorize("hasAnyRole('SUPPLIER', 'MANAGER')")
public class SupplierController {

    private static final Logger logger = LoggerFactory.getLogger(SupplierController.class);

    @Autowired
    private PurchaseOrderRepository purchaseOrderRepository;

    @Autowired
    private PoNegotiationLogRepository poNegotiationLogRepository;

    @Autowired
    private UserRepository userRepository;

    private User getAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByEmail(auth.getName()).orElse(null);
    }

    @GetMapping("/purchase-orders")
    public ResponseEntity<?> getMyPurchaseOrders() {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Unauthorized."));
        }

        if (user.getRole() == User.UserRole.SUPPLIER) {
            if (user.getSupplierId() == null) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Collections.singletonMap("error", "Supplier user is not linked to any Supplier record."));
            }
            logger.info("Fetching POs for supplier id: {}", user.getSupplierId());
            List<PurchaseOrder> pos = purchaseOrderRepository.findBySupplierId(user.getSupplierId());
            return ResponseEntity.ok(pos);
        } else {
            // Managers can view all POs
            logger.info("Manager fetching all POs");
            List<PurchaseOrder> pos = purchaseOrderRepository.findAll();
            return ResponseEntity.ok(pos);
        }
    }

    @GetMapping("/purchase-orders/{poId}/negotiate")
    public ResponseEntity<?> getPoNegotiationLogs(@PathVariable Integer poId) {
        logger.info("Fetching negotiation log for PO ID: {}", poId);
        List<PoNegotiationLog> logs = poNegotiationLogRepository.findByPoIdOrderByCreatedAtAsc(poId);
        return ResponseEntity.ok(logs);
    }

    @PostMapping("/purchase-orders/{poId}/negotiate")
    public ResponseEntity<?> addPoNegotiationNote(@PathVariable Integer poId, @RequestBody Map<String, String> body) {
        User user = getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Unauthorized."));
        }

        String note = body.get("note");
        if (note == null || note.trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Note cannot be empty."));
        }

        PoNegotiationLog.SenderRole senderRole = (user.getRole() == User.UserRole.SUPPLIER) ? 
                PoNegotiationLog.SenderRole.SUPPLIER : PoNegotiationLog.SenderRole.MANAGER;

        PoNegotiationLog log = PoNegotiationLog.builder()
                .poId(poId)
                .senderRole(senderRole)
                .note(note)
                .build();

        poNegotiationLogRepository.save(log);
        logger.info("Saved negotiation note for PO ID {} by {}", poId, senderRole);
        return ResponseEntity.ok(log);
    }

    @PutMapping("/purchase-orders/{poId}/eta")
    public ResponseEntity<?> updatePoEta(@PathVariable Integer poId, @RequestBody Map<String, String> body) {
        User user = getAuthenticatedUser();
        if (user == null || user.getRole() != User.UserRole.SUPPLIER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", "Only suppliers can confirm ETA."));
        }

        String etaDate = body.get("etaDate");
        if (etaDate == null || etaDate.trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "ETA date cannot be empty."));
        }

        PurchaseOrder po = purchaseOrderRepository.findById(poId).orElse(null);
        if (po == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Purchase order not found."));
        }

        // Update PO status to APPROVED (Supplier confirms it)
        po.setStatus(PurchaseOrder.PoStatus.APPROVED);
        po.setApprovedAt(LocalDateTime.now());
        po.setApprovedQty(po.getRequestedQty()); // Auto-approve requested qty
        purchaseOrderRepository.save(po);

        // Add negotiation log note about ETA
        String note = "ETA confirmed by Supplier: " + etaDate;
        PoNegotiationLog log = PoNegotiationLog.builder()
                .poId(poId)
                .senderRole(PoNegotiationLog.SenderRole.SUPPLIER)
                .note(note)
                .build();
        poNegotiationLogRepository.save(log);

        logger.info("Supplier updated PO ID {} status to APPROVED with ETA: {}", poId, etaDate);
        return ResponseEntity.ok(po);
    }
}
