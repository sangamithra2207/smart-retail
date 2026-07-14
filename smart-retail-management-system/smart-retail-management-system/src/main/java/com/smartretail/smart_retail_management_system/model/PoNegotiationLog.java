package com.smartretail.smart_retail_management_system.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "po_negotiation_logs", catalog = "retail_branch")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PoNegotiationLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Integer logId;

    @Column(name = "po_id", nullable = false)
    private Integer poId;

    @Enumerated(EnumType.STRING)
    @Column(name = "sender_role", nullable = false, columnDefinition = "ENUM('MANAGER', 'SUPPLIER')")
    private SenderRole senderRole;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String note;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    public enum SenderRole {
        MANAGER, SUPPLIER
    }
}
