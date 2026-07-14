package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.StockTransfer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockTransferRepository extends JpaRepository<StockTransfer, Integer> {
    List<StockTransfer> findByFromBranchOrToBranch(Integer fromBranch, Integer toBranch);
    List<StockTransfer> findByToBranchAndStatus(Integer toBranch, StockTransfer.TransferStatus status);
}
