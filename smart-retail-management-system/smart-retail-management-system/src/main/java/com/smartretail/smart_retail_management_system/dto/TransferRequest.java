package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class TransferRequest {
    private Integer fromBranch;
    private Integer toBranch;
    private Integer productId;
    private Integer quantity;
}
