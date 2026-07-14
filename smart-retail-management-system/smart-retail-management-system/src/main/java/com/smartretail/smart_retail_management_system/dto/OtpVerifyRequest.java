package com.smartretail.smart_retail_management_system.dto;

import lombok.Data;

@Data
public class OtpVerifyRequest {
    private String phone;
    private String otp;
    private String name;
    private String email;
    private String password;
    private String referralCode;
}
