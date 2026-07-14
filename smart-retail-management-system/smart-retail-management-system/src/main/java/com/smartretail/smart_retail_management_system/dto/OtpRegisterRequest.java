package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class OtpRegisterRequest {
    private String name;
    private String email;
    private String phone;
}
