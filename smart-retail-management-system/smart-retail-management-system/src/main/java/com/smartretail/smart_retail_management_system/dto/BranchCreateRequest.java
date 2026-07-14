package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class BranchCreateRequest {
    private String name;
    private String location;
    private Integer managerId;
}
