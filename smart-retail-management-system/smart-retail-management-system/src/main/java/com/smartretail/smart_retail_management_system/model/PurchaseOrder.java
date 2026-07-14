package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "purchase_orders", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOrder {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "po_id")
    private Integer poId;
    
    @Column(name = "branch_id", nullable = false)
    private Integer branchId;
    
    @Column(name = "supplier_id", nullable = false)
    private Integer supplierId;
    
    @Column(name = "product_id", nullable = false)
    private Integer productId;
    
    @Column(name = "requested_qty", nullable = false)
    private Integer requestedQty;
    
    @Column(name = "approved_qty")
    private Integer approvedQty;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "ENUM('PENDING', 'APPROVED', 'RECEIVED')")
    private PoStatus status = PoStatus.PENDING;
    
    @Column(name = "created_by", nullable = false)
    private Integer createdBy;
    
    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "approved_at")
    private LocalDateTime approvedAt;
    
    public enum PoStatus {
        PENDING, APPROVED, RECEIVED
    }
}
