package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.AnomalyFlag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnomalyFlagRepository extends JpaRepository<AnomalyFlag, Integer> {
    List<AnomalyFlag> findByBranchId(Integer branchId);
    List<AnomalyFlag> findByBranchIdAndReviewed(Integer branchId, Boolean reviewed);
    List<AnomalyFlag> findByReviewed(Boolean reviewed);
}
