package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.Branch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BranchRepository extends JpaRepository<Branch, Integer> {
}
