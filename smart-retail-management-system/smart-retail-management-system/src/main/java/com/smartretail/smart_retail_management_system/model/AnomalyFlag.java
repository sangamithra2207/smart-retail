package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "anomaly_flags", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnomalyFlag {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "flag_id")
    private Integer flagId;
    
    @Column(name = "sale_id", nullable = false)
    private Integer saleId;
    
    @Column(name = "branch_id", nullable = false)
    private Integer branchId;
    
    @Column(name = "cashier_id", nullable = false)
    private Integer cashierId;
    
    @Column(name = "anomaly_score", nullable = false)
    private BigDecimal anomalyScore;
    
    @Column(name = "anomaly_type", nullable = false)
    private String anomalyType;
    
    @Column(nullable = false)
    private Boolean reviewed = false;
    
    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}
