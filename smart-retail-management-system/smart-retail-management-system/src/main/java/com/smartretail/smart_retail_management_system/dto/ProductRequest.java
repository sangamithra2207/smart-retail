package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class ProductRequest {
    private String name;
    private String category;
    private String barcode;
    private BigDecimal unitPrice;
    private Integer reorderThreshold;
    private Integer supplierId;
}
