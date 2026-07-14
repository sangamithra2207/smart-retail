package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class PoCreateRequest {
    private Integer branchId;
    private Integer supplierId;
    private Integer productId;
    private Integer requestedQty;
}
