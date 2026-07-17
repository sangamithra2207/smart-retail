package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.dto.AuthResponse;
import com.smartretail.smart_retail_management_system.dto.LoginRequest;
import com.smartretail.smart_retail_management_system.dto.CustomerRegisterRequest;
import com.smartretail.smart_retail_management_system.dto.OtpVerifyRequest;
import com.smartretail.smart_retail_management_system.model.User;
import com.smartretail.smart_retail_management_system.repository.UserRepository;
import com.smartretail.smart_retail_management_system.security.JwtTokenProvider;
import com.smartretail.smart_retail_management_system.service.RedisService;
import com.smartretail.smart_retail_management_system.service.TwilioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.core.env.Environment;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;
import java.util.Optional;
import java.util.Random;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtTokenProvider tokenProvider;

    @Autowired
    private RedisService redisService;

    @Autowired
    private TwilioService twilioService;

    @Autowired
    private com.smartretail.smart_retail_management_system.repository.LoyaltyTransactionRepository loyaltyTransactionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Environment env;

    @Autowired
    private com.smartretail.smart_retail_management_system.service.EmailService emailService;

    @Autowired
    private com.smartretail.smart_retail_management_system.service.OtpService otpService;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        logger.info("Login request received for: {}", loginRequest.getEmail());
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            loginRequest.getEmail(),
                            loginRequest.getPassword()
                    )
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);

            User user = userRepository.findByEmail(loginRequest.getEmail())
                    .orElseThrow(() -> new IllegalArgumentException("User not found after authentication."));

            String jwt = tokenProvider.generateToken(authentication, user.getRole().name(), user.getUserId(), user.getBranchId());
            return ResponseEntity.ok(new AuthResponse(jwt, user.getRole().name(), user.getUserId(), user.getBranchId(), user.getName()));
        } catch (Exception e) {
            logger.error("Authentication failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Invalid email or password"));
        }
    }

    @PostMapping("/customer-login")
    public ResponseEntity<?> authenticateCustomer(@RequestBody LoginRequest loginRequest) {
        logger.info("Customer login request received for: {}", loginRequest.getEmail());
        try {
            // First find the user by email or phone
            String loginId = loginRequest.getEmail();
            Optional<User> userOpt = userRepository.findByEmail(loginId);
            if (userOpt.isEmpty()) {
                if (loginId.startsWith("+91")) {
                    userOpt = userRepository.findByPhone(loginId.substring(3));
                } else {
                    userOpt = userRepository.findByPhone("+91" + loginId);
                }
            }
            
            if (userOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Collections.singletonMap("error", "Invalid email/phone or password"));
            }
            
            User user = userOpt.get();
            
            // Check password manually since we looked up the user
            if (!passwordEncoder.matches(loginRequest.getPassword(), user.getPasswordHash())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Collections.singletonMap("error", "Invalid email/phone or password"));
            }
            
            // Authenticate manually and issue JWT
            UserDetails userDetails = new org.springframework.security.core.userdetails.User(
                    user.getEmail(),
                    user.getPasswordHash(),
                    Collections.emptyList()
            );
            Authentication authentication = new UsernamePasswordAuthenticationToken(
                    userDetails, null, userDetails.getAuthorities()
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
            
            String jwt = tokenProvider.generateToken(authentication, user.getRole().name(), user.getUserId(), user.getBranchId());
            return ResponseEntity.ok(new AuthResponse(jwt, user.getRole().name(), user.getUserId(), user.getBranchId(), user.getName()));
            
        } catch (Exception e) {
            logger.error("Authentication failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Invalid email/phone or password"));
        }
    }

    @PostMapping("/customer-register/otp")
    public ResponseEntity<?> requestCustomerOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Email is required for OTP verification."));
        }
        
        try {
            otpService.generateAndSendOtp(email);
            return ResponseEntity.ok(Collections.singletonMap("message", "OTP sent successfully to " + email));
        } catch (Exception e) {
            logger.error("Failed to send OTP", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Failed to send OTP. Please try again later."));
        }
    }

    @PostMapping("/customer-register")
    public ResponseEntity<?> registerCustomer(@RequestBody CustomerRegisterRequest request) {
        logger.info("Direct registration for customer: {}", request.getEmail());
        
        if (request.getEmail() == null || request.getEmail().trim().isEmpty()) {
             return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                     .body(Collections.singletonMap("error", "Email is required."));
        }
        
        if (request.getOtp() == null || !otpService.verifyOtp(request.getEmail(), request.getOtp())) {
             return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                     .body(Collections.singletonMap("error", "Invalid or expired OTP."));
        }

        // Normalize phone and check if customer already exists
        String phoneStr = request.getPhone();
        Optional<User> existingUser = userRepository.findByPhone(phoneStr);
        if (existingUser.isEmpty()) {
            if (phoneStr.startsWith("+91")) {
                existingUser = userRepository.findByPhone(phoneStr.substring(3));
            } else {
                existingUser = userRepository.findByPhone("+91" + phoneStr);
            }
        }
        
        if (existingUser.isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Phone number is already registered. Please login."));
        }

        // Check if email already registered
        String email = request.getEmail() != null ? request.getEmail() : phoneStr + "@smartretail.com";
        if (userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Email is already registered."));
        }
        
        // Handle optional referral code
        Integer referredById = null;
        if (request.getReferralCode() != null && !request.getReferralCode().trim().isEmpty()) {
            String refCode = request.getReferralCode().trim();
            Optional<User> referrerOpt = userRepository.findAll().stream()
                    .filter(u -> refCode.equalsIgnoreCase(u.getReferralCode()))
                    .findFirst();
            if (referrerOpt.isPresent()) {
                User referrer = referrerOpt.get();
                referredById = referrer.getUserId();
                logger.info("Customer referred by User ID: {}", referredById);
            }
        }

        // Validate password
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Password must be at least 6 characters."));
        }

        // Create customer user
        User user = User.builder()
                .name(request.getName())
                .phone(phoneStr)
                .email(email)
                .role(User.UserRole.CUSTOMER)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .referredById(referredById)
                .status("ACTIVE")
                .build();
        user = userRepository.save(user);
        
        // Save a unique referral code for the new customer
        user.setReferralCode("REF-" + user.getName().replaceAll("\\s+", "").toUpperCase() + "-" + user.getUserId());
        user = userRepository.save(user);
        logger.info("Created new customer account with ID: {} and Referral Code: {}", user.getUserId(), user.getReferralCode());
        
        // Award loyalty points for referrals
        if (referredById != null) {
            // Referrer bonus
            com.smartretail.smart_retail_management_system.model.LoyaltyTransaction referrerTx = 
                    com.smartretail.smart_retail_management_system.model.LoyaltyTransaction.builder()
                            .customerId(referredById)
                            .pointsDelta(50)
                            .reason("Referral bonus for inviting " + user.getName())
                            .build();
            loyaltyTransactionRepository.save(referrerTx);

            // Referee bonus
            com.smartretail.smart_retail_management_system.model.LoyaltyTransaction refereeTx = 
                    com.smartretail.smart_retail_management_system.model.LoyaltyTransaction.builder()
                            .customerId(user.getUserId())
                            .pointsDelta(50)
                            .reason("Welcome bonus for signing up via referral")
                            .build();
            loyaltyTransactionRepository.save(refereeTx);
            logger.info("Awarded 50 referral loyalty points to both referrer {} and referee {}", referredById, user.getUserId());
        }
        
        // Authenticate manually and issue JWT
        UserDetails userDetails = new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPasswordHash(),
                Collections.emptyList()
        );
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities()
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);
        
        String jwt = tokenProvider.generateToken(authentication, user.getRole().name(), user.getUserId(), user.getBranchId());
        
        return ResponseEntity.ok(new AuthResponse(jwt, user.getRole().name(), user.getUserId(), user.getBranchId(), user.getName()));
    }

    @PostMapping("/otp-register")
    public ResponseEntity<?> otpRegister(@RequestBody com.smartretail.smart_retail_management_system.dto.OtpRegisterRequest request) {
        logger.info("OTP registration requested for email: {}", request.getEmail());
        if (request.getEmail() == null || request.getEmail().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", "Email is required"));
        }
        if (request.getPhone() == null || request.getPhone().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", "Phone number is required"));
        }

        // Rate limiting check
        String rateLimitKey = "otp_rate_limit:" + request.getEmail();
        if (redisService.get(rateLimitKey) != null) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Collections.singletonMap("error", "Please wait 60 seconds before requesting another OTP"));
        }

        // Generate 6-digit OTP
        String otp = String.format("%06d", new Random().nextInt(1000000));
        
        // Save in Redis for 5 minutes
        String otpKey = "otp_code:" + request.getEmail();
        redisService.set(otpKey, otp, 300);
        
        // Set rate limit for 60 seconds
        redisService.set(rateLimitKey, "true", 60);

        // Send Email
        boolean sent = emailService.sendOtpEmail(request.getEmail(), otp);
        if (!sent) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Failed to send OTP email"));
        }

        return ResponseEntity.ok(Collections.singletonMap("message", "OTP sent successfully to " + request.getEmail()));
    }

    @PostMapping("/otp-verify")
    public ResponseEntity<?> otpVerify(@RequestBody com.smartretail.smart_retail_management_system.dto.OtpVerifyRequest request) {
        logger.info("OTP verify requested for email: {}", request.getEmail());
        if (request.getEmail() == null || request.getOtp() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", "Email and OTP are required"));
        }

        String otpKey = "otp_code:" + request.getEmail();
        String storedOtp = redisService.get(otpKey);

        if (storedOtp == null || !storedOtp.equals(request.getOtp())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Invalid or expired OTP"));
        }

        // Clear OTP after successful verification
        redisService.delete(otpKey);

        // If user already exists, login. Otherwise, register using OtpVerifyRequest fields.
        Optional<User> userOpt = userRepository.findByEmail(request.getEmail());
        User user;
        if (userOpt.isPresent()) {
            user = userOpt.get();
        } else {
            // Register new user
            if (request.getPhone() == null || request.getPhone().trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", "Phone number is required"));
            }
            String phoneStr = request.getPhone().trim();
            Integer referredById = null;
            if (request.getReferralCode() != null && !request.getReferralCode().trim().isEmpty()) {
                String refCode = request.getReferralCode().trim();
                Optional<User> referrerOpt = userRepository.findAll().stream()
                        .filter(u -> refCode.equalsIgnoreCase(u.getReferralCode()))
                        .findFirst();
                if (referrerOpt.isPresent()) {
                    referredById = referrerOpt.get().getUserId();
                }
            }

            user = User.builder()
                    .name(request.getName() != null ? request.getName() : "New User")
                    .phone(phoneStr)
                    .email(request.getEmail())
                    .role(User.UserRole.CUSTOMER)
                    .passwordHash(passwordEncoder.encode(request.getPassword() != null ? request.getPassword() : "defaultPass" + new Random().nextInt(10000)))
                    .referredById(referredById)
                    .status("ACTIVE")
                    .build();
            user = userRepository.save(user);
            user.setReferralCode("REF-" + user.getName().replaceAll("\\s+", "").toUpperCase() + "-" + user.getUserId());
            user = userRepository.save(user);
        }

        // Authenticate manually and issue JWT
        UserDetails userDetails = new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPasswordHash(),
                Collections.emptyList()
        );
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities()
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);

        String jwt = tokenProvider.generateToken(authentication, user.getRole().name(), user.getUserId(), user.getBranchId());

        return ResponseEntity.ok(new AuthResponse(jwt, user.getRole().name(), user.getUserId(), user.getBranchId(), user.getName()));
    }
}
