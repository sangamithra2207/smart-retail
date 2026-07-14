package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Integer> {
    Optional<User> findByEmail(String email);
    Optional<User> findByPhone(String phone);
    List<User> findByBranchId(Integer branchId);
    List<User> findByRole(User.UserRole role);
}
