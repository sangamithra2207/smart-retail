package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "returns", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Return {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "return_id")
    private Integer returnId;
    
    @Column(name = "original_sale_id", nullable = false)
    private Integer originalSaleId;
    
    @Column(name = "processed_by", nullable = false)
    private Integer processedBy;
    
    @Column(name = "return_timestamp", insertable = false, updatable = false)
    private LocalDateTime returnTimestamp;
    
    @Column(name = "refund_amount", nullable = false)
    private BigDecimal refundAmount;
}
