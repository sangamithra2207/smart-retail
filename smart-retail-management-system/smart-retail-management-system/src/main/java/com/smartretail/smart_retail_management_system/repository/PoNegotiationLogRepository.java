package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.PoNegotiationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PoNegotiationLogRepository extends JpaRepository<PoNegotiationLog, Integer> {
    List<PoNegotiationLog> findByPoIdOrderByCreatedAtAsc(Integer poId);
}
