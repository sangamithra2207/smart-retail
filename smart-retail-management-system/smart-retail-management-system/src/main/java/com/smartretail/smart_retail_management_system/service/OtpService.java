package com.smartretail.smart_retail_management_system.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OtpService {

    @Autowired
    private JavaMailSender mailSender;

    // In-memory store: Email -> OtpData
    private final ConcurrentHashMap<String, OtpData> otpStorage = new ConcurrentHashMap<>();

    public void generateAndSendOtp(String email) {
        String otp = String.format("%06d", new Random().nextInt(1000000));
        otpStorage.put(email, new OtpData(otp, LocalDateTime.now().plusMinutes(10))); // Valid for 10 minutes
        
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("sangamithra2207@gmail.com");
        message.setTo(email);
        message.setSubject("Your Smart Retail OTP");
        message.setText("Welcome to Smart Retail Platform!\n\nYour OTP for registration is: " + otp + "\n\nThis OTP is valid for 10 minutes.");
        
        mailSender.send(message);
    }

    public boolean verifyOtp(String email, String otp) {
        OtpData otpData = otpStorage.get(email);
        if (otpData != null && otpData.getOtp().equals(otp)) {
            if (otpData.getExpiryTime().isAfter(LocalDateTime.now())) {
                otpStorage.remove(email); // Invalidate after successful verification
                return true;
            } else {
                otpStorage.remove(email); // Expired
                return false;
            }
        }
        return false;
    }

    private static class OtpData {
        private final String otp;
        private final LocalDateTime expiryTime;

        public OtpData(String otp, LocalDateTime expiryTime) {
            this.otp = otp;
            this.expiryTime = expiryTime;
        }

        public String getOtp() {
            return otp;
        }

        public LocalDateTime getExpiryTime() {
            return expiryTime;
        }
    }
}
