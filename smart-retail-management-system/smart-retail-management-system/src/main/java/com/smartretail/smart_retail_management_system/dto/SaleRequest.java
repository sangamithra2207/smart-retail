package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class SaleRequest {
    private String customerPhone;
    private String paymentMethod; // "CASH", "UPI", "CARD", "SPLIT"
    private String paymentRef;
    private String customerSentiment; // "HAPPY", "NEUTRAL", "SAD"
    private BigDecimal splitCashAmount;
    private BigDecimal splitUpiAmount;
    private List<SaleItemRequest> items;
}
