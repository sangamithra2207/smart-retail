package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory", catalog = "retail_branch")
@IdClass(InventoryId.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Inventory {
    
    @Id
    @Column(name = "branch_id")
    private Integer branchId;
    
    @Id
    @Column(name = "product_id")
    private Integer productId;
    
    @Column(nullable = false)
    private Integer quantity;
    
    @Version
    @Column(nullable = false)
    private Integer version = 0;
    
    @Column(name = "last_updated", insertable = false, updatable = false)
    private LocalDateTime lastUpdated;
}
