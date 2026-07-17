package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class CustomerRegisterRequest {
    private String name;
    private String phone;
    private String email;
    private String password;
    private String referralCode;
    private String otp;
}
