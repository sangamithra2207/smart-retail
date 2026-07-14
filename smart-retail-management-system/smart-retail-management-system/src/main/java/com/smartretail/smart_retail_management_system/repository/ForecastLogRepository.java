package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.ForecastLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ForecastLogRepository extends JpaRepository<ForecastLog, Integer> {
    List<ForecastLog> findByBranchId(Integer branchId);
}
