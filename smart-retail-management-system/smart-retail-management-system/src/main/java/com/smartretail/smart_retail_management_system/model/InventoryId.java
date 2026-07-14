package com.smartretail.smart_retail_management_system.model;

import java.io.Serializable;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InventoryId implements Serializable {
    private Integer branchId;
    private Integer productId;
}
