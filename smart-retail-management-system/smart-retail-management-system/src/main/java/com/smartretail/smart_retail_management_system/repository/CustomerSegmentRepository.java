package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.CustomerSegment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CustomerSegmentRepository extends JpaRepository<CustomerSegment, Integer> {
    Optional<CustomerSegment> findByCustomerId(Integer customerId);
}
