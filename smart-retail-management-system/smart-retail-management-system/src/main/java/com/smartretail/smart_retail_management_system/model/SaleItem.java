package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "sale_items", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SaleItem {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sale_item_id")
    private Integer saleItemId;
    
    @Column(name = "sale_id", nullable = false)
    private Integer saleId;
    
    @Column(name = "product_id", nullable = false)
    private Integer productId;
    
    @Column(nullable = false)
    private Integer quantity;
    
    @Column(name = "unit_price_at_sale", nullable = false)
    private BigDecimal unitPriceAtSale;
    
    @Column(name = "line_total", nullable = false)
    private BigDecimal lineTotal;
}
