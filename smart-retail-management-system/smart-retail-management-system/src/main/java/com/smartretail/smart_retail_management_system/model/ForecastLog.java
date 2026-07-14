package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "forecast_log", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ForecastLog {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Integer logId;
    
    @Column(name = "branch_id", nullable = false)
    private Integer branchId;
    
    @Column(name = "product_id", nullable = false)
    private Integer productId;
    
    @Column(name = "predicted_days_remaining", nullable = false)
    private BigDecimal predictedDaysRemaining;
    
    @Column(name = "recommended_reorder_qty", nullable = false)
    private Integer recommendedReorderQty;
    
    @Column(name = "computed_at", insertable = false, updatable = false)
    private LocalDateTime computedAt;
}
