package com.smartretail.smart_retail_management_system.model;

import java.io.Serializable;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WishlistId implements Serializable {
    private Integer customerId;
    private Integer productId;
}
