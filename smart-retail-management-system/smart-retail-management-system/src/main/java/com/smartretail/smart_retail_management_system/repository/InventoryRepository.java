package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.Inventory;
import com.smartretail.smart_retail_management_system.model.InventoryId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryRepository extends JpaRepository<Inventory, InventoryId> {
    List<Inventory> findByBranchId(Integer branchId);
    Optional<Inventory> findByBranchIdAndProductId(Integer branchId, Integer productId);
}
