package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.model.Supplier;
import com.smartretail.smart_retail_management_system.model.User;
import com.smartretail.smart_retail_management_system.repository.SupplierRepository;
import com.smartretail.smart_retail_management_system.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/manager")
@PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
public class ManagerController {

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/suppliers")
    public ResponseEntity<List<Supplier>> getAllSuppliers() {
        return ResponseEntity.ok(supplierRepository.findAll());
    }

    @GetMapping("/customers")
    public ResponseEntity<List<User>> getAllCustomers() {
        return ResponseEntity.ok(userRepository.findAll().stream()
                .filter(u -> User.UserRole.CUSTOMER.equals(u.getRole()))
                .toList());
    }
    
    @GetMapping("/employees")
    public ResponseEntity<List<User>> getAllEmployees() {
        return ResponseEntity.ok(userRepository.findAll().stream()
                .filter(u -> !User.UserRole.CUSTOMER.equals(u.getRole()))
                .toList());
    }
}
