package com.smartretail.smart_retail_management_system.config;

import com.smartretail.smart_retail_management_system.model.User;
import com.smartretail.smart_retail_management_system.repository.UserRepository;
import com.smartretail.smart_retail_management_system.service.TwilioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.core.env.Environment;

import java.security.SecureRandom;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataSeeder.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private TwilioService twilioService;

    @Autowired
    private Environment environment;

    @Override
    public void run(String... args) throws Exception {
        List<User> usersWithoutPasswords = userRepository.findAll().stream()
                .filter(u -> u.getPasswordHash() == null || u.getPasswordHash().isEmpty())
                .toList();

        if (usersWithoutPasswords.isEmpty()) {
            return;
        }

        logger.info("Found {} users without passwords. Generating secure passwords and delivering via SMS/Email.", usersWithoutPasswords.size());

        for (User user : usersWithoutPasswords) {
            String rawPassword = generateSecurePassword();
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(user);

            boolean delivered = false;

            // Try SMS first if phone exists
            if (user.getPhone() != null && !user.getPhone().isEmpty()) {
                delivered = twilioService.sendPasswordSms(user.getPhone(), rawPassword);
            }

            // Fallback to Email if SMS failed or no phone
            if (!delivered && user.getEmail() != null && !user.getEmail().isEmpty()) {
                delivered = twilioService.sendPasswordEmail(user.getEmail(), rawPassword);
            }

            if (delivered) {
                logger.info("Successfully delivered generated password to user ID: {}", user.getUserId());
            } else {
                logger.warn("Password delivery failed for user ID: {}. Trigger a manual reset if necessary.", user.getUserId());
                
                // Fallback for local demo/dev: print to console if 'dev' profile is active
                if (System.getProperty("spring.profiles.active", "").contains("dev") || 
                    java.util.Arrays.asList(environment.getActiveProfiles()).contains("dev")) {
                    logger.warn("[DEV MODE ONLY] Password for user ID {} is: {}", user.getUserId(), rawPassword);
                }
            }
        }
    }

    private String generateSecurePassword() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return sb.toString();
    }
}
