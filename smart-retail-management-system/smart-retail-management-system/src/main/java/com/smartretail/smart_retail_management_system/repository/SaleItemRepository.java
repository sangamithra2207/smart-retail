package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.SaleItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SaleItemRepository extends JpaRepository<SaleItem, Integer> {
    List<SaleItem> findBySaleId(Integer saleId);
}
