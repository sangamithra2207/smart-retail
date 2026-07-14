package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "stock_transfers", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockTransfer {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "transfer_id")
    private Integer transferId;
    
    @Column(name = "from_branch", nullable = false)
    private Integer fromBranch;
    
    @Column(name = "to_branch", nullable = false)
    private Integer toBranch;
    
    @Column(name = "product_id", nullable = false)
    private Integer productId;
    
    @Column(nullable = false)
    private Integer quantity;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "ENUM('REQUESTED', 'APPROVED', 'COMPLETED')")
    private TransferStatus status = TransferStatus.REQUESTED;
    
    @Column(name = "requested_by", nullable = false)
    private Integer requestedBy;
    
    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
    
    public enum TransferStatus {
        REQUESTED, APPROVED, COMPLETED
    }
}
