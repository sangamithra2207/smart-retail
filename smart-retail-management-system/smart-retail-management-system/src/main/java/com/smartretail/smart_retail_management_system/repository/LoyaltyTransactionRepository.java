package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.LoyaltyTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LoyaltyTransactionRepository extends JpaRepository<LoyaltyTransaction, Integer> {
    @Query(value = "SELECT * FROM retail_branch.loyalty_transactions WHERE customer_id = :customerId", nativeQuery = true)
    List<LoyaltyTransaction> findByCustomerId(Integer customerId);
    
    @Query(value = "SELECT COALESCE(SUM(points_delta), 0) FROM retail_branch.loyalty_transactions WHERE customer_id = :customerId", nativeQuery = true)
    Integer getPointsBalance(Integer customerId);
}
