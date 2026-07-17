package com.smartretail.smart_retail_management_system.config;

import com.smartretail.smart_retail_management_system.model.*;
import com.smartretail.smart_retail_management_system.repository.*;
import com.smartretail.smart_retail_management_system.service.TwilioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.core.env.Environment;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataSeeder.class);

    @Autowired private UserRepository userRepository;
    @Autowired private SupplierRepository supplierRepository;
    @Autowired private BranchRepository branchRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private TwilioService twilioService;
    @Autowired private Environment environment;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        seedInitialData();
        handleLegacyUserPasswords();
    }

    private void seedInitialData() {
        if (productRepository.count() > 25) {
            logger.info("Database already seeded with mid-size retail products. Skipping generation.");
            return;
        }

        logger.info("Seeding initial data for mid-size retail store (appending to existing data)...");

        // 1. Create Supplier
        Supplier supplier = supplierRepository.save(Supplier.builder()
                .name("General Retail Supplies Ltd.")
                .contactEmail("supply@generalretail.com")
                .contactPhone("9876543210")
                .build());

        // 2. Create Branch
        Branch branch = branchRepository.save(Branch.builder()
                .name("Main Downtown Store")
                .location("Downtown Central")
                .build());

        // 3. Create Products and Inventory

        Product p_GROC001 = productRepository.save(Product.builder()
                .name("Rice 5kg").category("Groceries").barcode("GROC-001")
                .unitPrice(new BigDecimal("350.0")).reorderThreshold(27)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC001.getProductId())
                .quantity(26).version(0).build());

        Product p_GROC002 = productRepository.save(Product.builder()
                .name("Wheat Flour 10kg").category("Groceries").barcode("GROC-002")
                .unitPrice(new BigDecimal("450.0")).reorderThreshold(22)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC002.getProductId())
                .quantity(56).version(0).build());

        Product p_GROC003 = productRepository.save(Product.builder()
                .name("Sugar 1kg").category("Groceries").barcode("GROC-003")
                .unitPrice(new BigDecimal("50.0")).reorderThreshold(15)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC003.getProductId())
                .quantity(71).version(0).build());

        Product p_GROC004 = productRepository.save(Product.builder()
                .name("Salt 1kg").category("Groceries").barcode("GROC-004")
                .unitPrice(new BigDecimal("20.0")).reorderThreshold(21)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC004.getProductId())
                .quantity(28).version(0).build());

        Product p_GROC005 = productRepository.save(Product.builder()
                .name("Sunflower Oil 1L").category("Groceries").barcode("GROC-005")
                .unitPrice(new BigDecimal("180.0")).reorderThreshold(21)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC005.getProductId())
                .quantity(90).version(0).build());

        Product p_GROC006 = productRepository.save(Product.builder()
                .name("Dal 1kg").category("Groceries").barcode("GROC-006")
                .unitPrice(new BigDecimal("120.0")).reorderThreshold(30)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC006.getProductId())
                .quantity(145).version(0).build());

        Product p_GROC007 = productRepository.save(Product.builder()
                .name("Tea Powder 500g").category("Groceries").barcode("GROC-007")
                .unitPrice(new BigDecimal("250.0")).reorderThreshold(20)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC007.getProductId())
                .quantity(133).version(0).build());

        Product p_GROC008 = productRepository.save(Product.builder()
                .name("Coffee Powder 200g").category("Groceries").barcode("GROC-008")
                .unitPrice(new BigDecimal("300.0")).reorderThreshold(11)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC008.getProductId())
                .quantity(61).version(0).build());

        Product p_GROC009 = productRepository.save(Product.builder()
                .name("Biscuits Pack").category("Groceries").barcode("GROC-009")
                .unitPrice(new BigDecimal("40.0")).reorderThreshold(21)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC009.getProductId())
                .quantity(116).version(0).build());

        Product p_GROC010 = productRepository.save(Product.builder()
                .name("Noodles 4-Pack").category("Groceries").barcode("GROC-010")
                .unitPrice(new BigDecimal("60.0")).reorderThreshold(26)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_GROC010.getProductId())
                .quantity(85).version(0).build());

        Product p_ELEC001 = productRepository.save(Product.builder()
                .name("AA Batteries (4 Pack)").category("Electronics").barcode("ELEC-001")
                .unitPrice(new BigDecimal("150.0")).reorderThreshold(16)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_ELEC001.getProductId())
                .quantity(116).version(0).build());

        Product p_ELEC002 = productRepository.save(Product.builder()
                .name("LED Bulb 9W").category("Electronics").barcode("ELEC-002")
                .unitPrice(new BigDecimal("120.0")).reorderThreshold(21)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_ELEC002.getProductId())
                .quantity(73).version(0).build());

        Product p_ELEC003 = productRepository.save(Product.builder()
                .name("Extension Cord").category("Electronics").barcode("ELEC-003")
                .unitPrice(new BigDecimal("350.0")).reorderThreshold(15)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_ELEC003.getProductId())
                .quantity(34).version(0).build());

        Product p_ELEC004 = productRepository.save(Product.builder()
                .name("USB Charging Cable").category("Electronics").barcode("ELEC-004")
                .unitPrice(new BigDecimal("200.0")).reorderThreshold(13)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_ELEC004.getProductId())
                .quantity(148).version(0).build());

        Product p_ELEC005 = productRepository.save(Product.builder()
                .name("Wireless Mouse").category("Electronics").barcode("ELEC-005")
                .unitPrice(new BigDecimal("499.0")).reorderThreshold(15)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_ELEC005.getProductId())
                .quantity(131).version(0).build());

        Product p_HOUS001 = productRepository.save(Product.builder()
                .name("Dishwashing Liquid 500ml").category("Household").barcode("HOUS-001")
                .unitPrice(new BigDecimal("110.0")).reorderThreshold(26)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_HOUS001.getProductId())
                .quantity(66).version(0).build());

        Product p_HOUS002 = productRepository.save(Product.builder()
                .name("Laundry Detergent 2kg").category("Household").barcode("HOUS-002")
                .unitPrice(new BigDecimal("350.0")).reorderThreshold(29)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_HOUS002.getProductId())
                .quantity(121).version(0).build());

        Product p_HOUS003 = productRepository.save(Product.builder()
                .name("Toilet Cleaner 1L").category("Household").barcode("HOUS-003")
                .unitPrice(new BigDecimal("140.0")).reorderThreshold(16)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_HOUS003.getProductId())
                .quantity(123).version(0).build());

        Product p_HOUS004 = productRepository.save(Product.builder()
                .name("Floor Cleaner 1L").category("Household").barcode("HOUS-004")
                .unitPrice(new BigDecimal("160.0")).reorderThreshold(17)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_HOUS004.getProductId())
                .quantity(24).version(0).build());

        Product p_HOUS005 = productRepository.save(Product.builder()
                .name("Garbage Bags (30s)").category("Household").barcode("HOUS-005")
                .unitPrice(new BigDecimal("130.0")).reorderThreshold(10)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_HOUS005.getProductId())
                .quantity(38).version(0).build());

        Product p_HOUS006 = productRepository.save(Product.builder()
                .name("Sponge Wipes").category("Household").barcode("HOUS-006")
                .unitPrice(new BigDecimal("85.0")).reorderThreshold(30)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_HOUS006.getProductId())
                .quantity(86).version(0).build());

        Product p_HOUS007 = productRepository.save(Product.builder()
                .name("Room Freshener").category("Household").barcode("HOUS-007")
                .unitPrice(new BigDecimal("150.0")).reorderThreshold(22)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_HOUS007.getProductId())
                .quantity(76).version(0).build());

        Product p_PERS001 = productRepository.save(Product.builder()
                .name("Bath Soap (3 Pack)").category("Personal Care").barcode("PERS-001")
                .unitPrice(new BigDecimal("120.0")).reorderThreshold(13)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_PERS001.getProductId())
                .quantity(104).version(0).build());

        Product p_PERS002 = productRepository.save(Product.builder()
                .name("Shampoo 400ml").category("Personal Care").barcode("PERS-002")
                .unitPrice(new BigDecimal("320.0")).reorderThreshold(21)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_PERS002.getProductId())
                .quantity(49).version(0).build());

        Product p_PERS003 = productRepository.save(Product.builder()
                .name("Toothpaste 200g").category("Personal Care").barcode("PERS-003")
                .unitPrice(new BigDecimal("110.0")).reorderThreshold(27)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_PERS003.getProductId())
                .quantity(27).version(0).build());

        Product p_PERS004 = productRepository.save(Product.builder()
                .name("Body Lotion 300ml").category("Personal Care").barcode("PERS-004")
                .unitPrice(new BigDecimal("250.0")).reorderThreshold(20)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_PERS004.getProductId())
                .quantity(106).version(0).build());

        Product p_PERS005 = productRepository.save(Product.builder()
                .name("Deodorant").category("Personal Care").barcode("PERS-005")
                .unitPrice(new BigDecimal("199.0")).reorderThreshold(29)
                .supplierId(supplier.getSupplierId()).build());
        inventoryRepository.save(Inventory.builder()
                .branchId(branch.getBranchId()).productId(p_PERS005.getProductId())
                .quantity(121).version(0).build());

        // 4. Create Customers
        String[] customerNames = {"Amit Kumar", "Priya Sharma", "Rahul Verma", "Sneha Patel", "Vikram Singh",
                                  "Neha Gupta", "Rohan Das", "Anjali Desai", "Karan Malhotra", "Pooja Joshi"};
        for (int i = 0; i < customerNames.length; i++) {
            String cName = customerNames[i];
            User cust = User.builder()
                    .name(cName)
                    .email("cust" + i + "@example.com")
                    .phone("999990000" + i)
                    .passwordHash(passwordEncoder.encode("password123"))
                    .role(User.UserRole.CUSTOMER)
                    .status("ACTIVE")
                    .build();
            userRepository.save(cust);
        }

        logger.info("Mock data seeding completed.");
    }

    private void handleLegacyUserPasswords() {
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
            if (user.getPhone() != null && !user.getPhone().isEmpty()) {
                delivered = twilioService.sendPasswordSms(user.getPhone(), rawPassword);
            }
            if (!delivered && user.getEmail() != null && !user.getEmail().isEmpty()) {
                delivered = twilioService.sendPasswordEmail(user.getEmail(), rawPassword);
            }

            if (delivered) {
                logger.info("Successfully delivered generated password to user ID: {}", user.getUserId());
            } else {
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
