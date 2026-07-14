package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.dto.BranchCreateRequest;
import com.smartretail.smart_retail_management_system.dto.UserCreateRequest;
import com.smartretail.smart_retail_management_system.model.Branch;
import com.smartretail.smart_retail_management_system.model.User;
import com.smartretail.smart_retail_management_system.repository.BranchRepository;
import com.smartretail.smart_retail_management_system.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('OWNER')")
public class AdminController {

    private static final Logger logger = LoggerFactory.getLogger(AdminController.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BranchRepository branchRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers() {
        logger.info("Admin retrieving all users list");
        return ResponseEntity.ok(userRepository.findAll());
    }

    @PostMapping("/users")
    public ResponseEntity<?> createUser(@RequestBody UserCreateRequest request) {
        logger.info("Admin creating user: {}", request.getEmail());
        
        Optional<User> existingUser = userRepository.findByEmail(request.getEmail());
        if (existingUser.isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Email is already registered."));
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(User.UserRole.valueOf(request.getRole().toUpperCase()))
                .branchId(request.getBranchId())
                .status("ACTIVE")
                .build();

        user = userRepository.save(user);
        return ResponseEntity.ok(user);
    }

    @PutMapping("/users/{id}/deactivate")
    public ResponseEntity<?> deactivateUser(@PathVariable Integer id) {
        logger.info("Admin deactivating user account ID: {}", id);
        
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (user.getRole() == User.UserRole.OWNER) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Collections.singletonMap("error", "Cannot deactivate OWNER account."));
            }
            user.setStatus("DEACTIVATED");
            userRepository.save(user);
            return ResponseEntity.ok(user);
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Collections.singletonMap("error", "User not found."));
    }

    @GetMapping("/branches")
    public ResponseEntity<List<Branch>> getAllBranches() {
        logger.info("Admin retrieving all branches list");
        return ResponseEntity.ok(branchRepository.findAll());
    }

    @PostMapping("/branches")
    public ResponseEntity<?> createBranch(@RequestBody BranchCreateRequest request) {
        logger.info("Admin creating branch: {}", request.getName());
        
        Branch branch = Branch.builder()
                .name(request.getName())
                .location(request.getLocation())
                .managerId(request.getManagerId())
                .build();

        branch = branchRepository.save(branch);
        
        // If manager ID is supplied, associate the manager with this branch ID in users table
        if (request.getManagerId() != null) {
            Optional<User> managerOpt = userRepository.findById(request.getManagerId());
            if (managerOpt.isPresent()) {
                User manager = managerOpt.get();
                manager.setBranchId(branch.getBranchId());
                userRepository.save(manager);
                logger.info("Associated Manager ID {} with new Branch ID {}", manager.getUserId(), branch.getBranchId());
            }
        }
        
        return ResponseEntity.ok(branch);
    }
}
