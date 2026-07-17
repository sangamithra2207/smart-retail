package com.smartretail.smart_retail_management_system.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    @Autowired
    private JavaMailSender mailSender;

    public boolean sendOtpEmail(String toEmail, String otpCode) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom("noreply@smartretail.com");
            message.setTo(toEmail);
            message.setSubject("Your SmartRetail Verification Code");
            message.setText("Your SmartRetail verification OTP code is: " + otpCode + "\\n\\nThis code will expire in 5 minutes.");
            
            mailSender.send(message);
            logger.info("Successfully sent OTP email to {}", toEmail);
            return true;
        } catch (Exception e) {
            logger.error("Failed to send OTP email to {}: {}", toEmail, e.getMessage());
            return false;
        }
    }
}
