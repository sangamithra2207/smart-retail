package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.dto.ProductRequest;
import com.smartretail.smart_retail_management_system.model.Product;
import com.smartretail.smart_retail_management_system.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/products")
@PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
public class ProductController {

    private static final Logger logger = LoggerFactory.getLogger(ProductController.class);

    @Autowired
    private ProductRepository productRepository;

    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts() {
        return ResponseEntity.ok(productRepository.findAll());
    }

    @PostMapping
    public ResponseEntity<?> createProduct(@RequestBody ProductRequest request) {
        logger.info("Admin creating product: {}", request.getName());

        Product product = Product.builder()
                .name(request.getName())
                .category(request.getCategory())
                .barcode(request.getBarcode())
                .unitPrice(request.getUnitPrice())
                .reorderThreshold(request.getReorderThreshold() != null ? request.getReorderThreshold() : 10)
                .supplierId(request.getSupplierId() != null ? request.getSupplierId() : 1) // default to 1 for demo
                .build();

        product = productRepository.save(product);
        return ResponseEntity.ok(product);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateProduct(@PathVariable Integer id, @RequestBody ProductRequest request) {
        logger.info("Admin updating product ID: {}", id);

        Optional<Product> optProduct = productRepository.findById(id);
        if (optProduct.isPresent()) {
            Product product = optProduct.get();
            if (request.getName() != null) product.setName(request.getName());
            if (request.getCategory() != null) product.setCategory(request.getCategory());
            if (request.getBarcode() != null) product.setBarcode(request.getBarcode());
            if (request.getUnitPrice() != null) product.setUnitPrice(request.getUnitPrice());
            if (request.getReorderThreshold() != null) product.setReorderThreshold(request.getReorderThreshold());
            if (request.getSupplierId() != null) product.setSupplierId(request.getSupplierId());

            product = productRepository.save(product);
            return ResponseEntity.ok(product);
        }

        return ResponseEntity.badRequest().body(java.util.Map.of("error", "Product not found"));
    }
}
