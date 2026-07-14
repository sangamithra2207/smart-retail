package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Integer> {
    List<PurchaseOrder> findByBranchId(Integer branchId);
    List<PurchaseOrder> findByBranchIdAndStatus(Integer branchId, PurchaseOrder.PoStatus status);
    List<PurchaseOrder> findBySupplierId(Integer supplierId);
}
