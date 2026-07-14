package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "sales", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Sale {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sale_id")
    private Integer saleId;
    
    @Column(name = "branch_id", nullable = false)
    private Integer branchId;
    
    @Column(name = "cashier_id", nullable = false)
    private Integer cashierId;
    
    @Column(name = "customer_id")
    private Integer customerId;
    
    @Column(name = "sale_timestamp", insertable = false, updatable = false)
    private LocalDateTime saleTimestamp;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, columnDefinition = "ENUM('CASH', 'UPI', 'CARD', 'SPLIT')")
    private PaymentMethod paymentMethod;
    
    @Column(nullable = false)
    private BigDecimal subtotal;
    
    @Column(name = "gst_amount", nullable = false)
    private BigDecimal gstAmount;
    
    @Column(name = "discount_applied", nullable = false)
    private BigDecimal discountApplied = BigDecimal.ZERO;
    
    @Column(name = "total_amount", nullable = false)
    private BigDecimal totalAmount;
    
    @Column(name = "payment_ref")
    private String paymentRef;
    
    @Column(name = "receipt_pdf_path")
    private String receiptPdfPath;

    @Enumerated(EnumType.STRING)
    @Column(name = "customer_sentiment", columnDefinition = "ENUM('HAPPY', 'NEUTRAL', 'SAD')")
    private CustomerSentiment customerSentiment;

    @Column(name = "split_cash_amount")
    private BigDecimal splitCashAmount;

    @Column(name = "split_upi_amount")
    private BigDecimal splitUpiAmount;
    
    public enum PaymentMethod {
        CASH, UPI, CARD, SPLIT
    }

    public enum CustomerSentiment {
        HAPPY, NEUTRAL, SAD
    }
}
