package com.smartretail.smart_retail_management_system.repository;

import com.smartretail.smart_retail_management_system.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {
    Optional<Product> findByBarcode(String barcode);
    List<Product> findByCategory(String category);
}
