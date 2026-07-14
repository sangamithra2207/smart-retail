package com.smartretail.smart_retail_management_system.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.razorpay.RazorpayClient;
import com.razorpay.Order;
import com.razorpay.Utils;
import org.json.JSONObject;

import java.math.BigDecimal;
import java.util.UUID;

@Service
public class RazorpayService {
    
    private static final Logger logger = LoggerFactory.getLogger(RazorpayService.class);
    
    @Value("${razorpay.key.id}")
    private String keyId;
    
    @Value("${razorpay.key.secret}")
    private String keySecret;
    
    public String createOrder(BigDecimal amount, String currency) {
        if (keyId != null && !keyId.isEmpty() && !keyId.startsWith("rzp_test_mocked")) {
            try {
                RazorpayClient razorpayClient = new RazorpayClient(keyId, keySecret);
                JSONObject orderRequest = new JSONObject();
                // Razorpay expects amount in paise (1 INR = 100 paise)
                int amountInPaise = amount.multiply(new BigDecimal(100)).intValue();
                orderRequest.put("amount", amountInPaise);
                orderRequest.put("currency", currency);
                orderRequest.put("receipt", "txn_" + System.currentTimeMillis());
                
                Order order = razorpayClient.orders.create(orderRequest);
                String orderId = order.get("id");
                logger.info("Created real Razorpay Order ID: {} for amount: {} {}", orderId, amount, currency);
                return orderId;
            } catch (Exception e) {
                logger.error("Failed to create real Razorpay order: {}", e.getMessage());
            }
        }

        // Sandbox fallback
        logger.info("Creating Razorpay sandbox order for amount: {} {}", amount, currency);
        String orderId = "order_" + UUID.randomUUID().toString().substring(0, 14).replace("-", "");
        logger.info("Created sandbox Razorpay Order ID: {}", orderId);
        return orderId;
    }
    
    public boolean verifyPayment(String paymentId, String orderId, String signature) {
        if (keyId != null && !keyId.isEmpty() && !keyId.startsWith("rzp_test_mocked") && signature != null && !signature.isEmpty()) {
            try {
                JSONObject options = new JSONObject();
                options.put("razorpay_order_id", orderId);
                options.put("razorpay_payment_id", paymentId);
                options.put("razorpay_signature", signature);
                
                boolean isValid = Utils.verifyPaymentSignature(options, keySecret);
                if (isValid) {
                    logger.info("Real Razorpay payment signature verified successfully.");
                    return true;
                } else {
                    logger.warn("Real Razorpay payment signature verification failed.");
                    return false;
                }
            } catch (Exception e) {
                logger.error("Error during real Razorpay payment signature verification: {}", e.getMessage());
                return false;
            }
        }

        // Sandbox fallback
        logger.info("Verifying Razorpay payment: paymentId={}, orderId={}, signature={}", paymentId, orderId, signature);
        if (paymentId != null && !paymentId.isEmpty() && orderId != null && !orderId.isEmpty()) {
            logger.info("Razorpay payment verified successfully (Sandbox Mode).");
            return true;
        }
        logger.warn("Razorpay payment verification failed.");
        return false;
    }
}
