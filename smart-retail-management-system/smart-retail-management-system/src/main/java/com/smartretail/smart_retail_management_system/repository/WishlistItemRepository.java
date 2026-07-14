package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.WishlistItem;
import com.smartretail.smart_retail_management_system.model.WishlistId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WishlistItemRepository extends JpaRepository<WishlistItem, WishlistId> {
    List<WishlistItem> findByCustomerId(Integer customerId);
    void deleteByCustomerIdAndProductId(Integer customerId, Integer productId);
}
