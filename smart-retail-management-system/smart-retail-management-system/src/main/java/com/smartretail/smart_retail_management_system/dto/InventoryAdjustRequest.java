package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class InventoryAdjustRequest {
    private Integer branchId;
    private Integer productId;
    private Integer quantity;
}
