package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "customer_segments", catalog = "retail_central")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomerSegment {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "segment_id")
    private Integer segmentId;
    
    @Column(name = "customer_id", nullable = false)
    private Integer customerId;
    
    @Column(name = "segment_label", nullable = false)
    private String segmentLabel;
    
    @Column(name = "rfm_score", nullable = false)
    private BigDecimal rfmScore;
    
    @Column(name = "computed_at", insertable = false, updatable = false)
    private LocalDateTime computedAt;
}
