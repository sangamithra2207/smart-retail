package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.Sale;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SaleRepository extends JpaRepository<Sale, Integer> {
    List<Sale> findByBranchId(Integer branchId);
    List<Sale> findByCustomerId(Integer customerId);
    List<Sale> findByCashierId(Integer cashierId);
}
