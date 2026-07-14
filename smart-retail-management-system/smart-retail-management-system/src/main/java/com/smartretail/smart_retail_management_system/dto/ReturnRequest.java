package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class ReturnRequest {
    private Integer originalSaleId;
    private Integer productId;
    private Integer quantity;
    private BigDecimal refundAmount;
}
