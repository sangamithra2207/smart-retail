package com.smartretail.smart_retail_management_system.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private String role;
    private Integer userId;
    private Integer branchId;
    private String name;
}
