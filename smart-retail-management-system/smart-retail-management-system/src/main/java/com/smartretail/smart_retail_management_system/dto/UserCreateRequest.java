package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class UserCreateRequest {
    private String name;
    private String email;
    private String phone;
    private String password;
    private String role; // "OWNER", "MANAGER", "CASHIER", "CUSTOMER"
    private Integer branchId;
}
