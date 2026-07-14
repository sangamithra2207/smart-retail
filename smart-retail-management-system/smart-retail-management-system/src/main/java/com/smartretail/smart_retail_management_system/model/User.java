package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users", catalog = "retail_central")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Integer userId;
    
    @Column(nullable = false)
    private String name;
    
    @Column(nullable = false, unique = true)
    private String email;
    
    @Column(nullable = false, unique = true)
    private String phone;
    
    @Column(name = "password_hash", nullable = false)
    private String passwordHash;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "ENUM('OWNER', 'MANAGER', 'CASHIER', 'CUSTOMER', 'SUPPLIER')")
    private UserRole role;
    
    @Column(name = "branch_id")
    private Integer branchId;

    @Column(name = "supplier_id")
    private Integer supplierId;

    @Column(name = "referral_code", unique = true)
    private String referralCode;

    @Column(name = "referred_by_id")
    private Integer referredById;
    
    @Column(nullable = false)
    private String status = "ACTIVE";
    
    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
    
    public enum UserRole {
        OWNER, MANAGER, CASHIER, CUSTOMER, SUPPLIER
    }
}
