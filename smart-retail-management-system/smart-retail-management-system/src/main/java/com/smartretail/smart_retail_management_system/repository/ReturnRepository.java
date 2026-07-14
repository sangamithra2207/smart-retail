package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.Return;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReturnRepository extends JpaRepository<Return, Integer> {
    List<Return> findByOriginalSaleId(Integer originalSaleId);
}
