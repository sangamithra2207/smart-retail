package com.smartretail.smart_retail_management_system.controller;

import com.smartretail.smart_retail_management_system.model.AnomalyFlag;
import com.smartretail.smart_retail_management_system.repository.AnomalyFlagRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.core.io.ByteArrayResource;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/ai")
@PreAuthorize("hasAnyRole('MANAGER', 'OWNER')")
public class AiProxyController {

    private static final Logger logger = LoggerFactory.getLogger(AiProxyController.class);

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    @Autowired
    private AnomalyFlagRepository anomalyFlagRepository;

    private final RestTemplate restTemplate = new RestTemplate();

    @GetMapping("/forecast/{branchId}")
    public ResponseEntity<?> getForecast(@PathVariable Integer branchId) {
        logger.info("Proxying forecast call to AI service for branch: {}", branchId);
        String url = aiServiceUrl + "/forecast/" + branchId;
        try {
            ResponseEntity<List> response = restTemplate.getForEntity(url, List.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service forecast call failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Collections.singletonMap("error", "AI service is currently unavailable."));
        }
    }

    @GetMapping("/anomalies/{branchId}")
    public ResponseEntity<?> getAnomalies(@PathVariable Integer branchId) {
        logger.info("Fetching anomaly flags from database for branch: {}", branchId);
        List<AnomalyFlag> flags = anomalyFlagRepository.findByBranchId(branchId);
        return ResponseEntity.ok(flags);
    }
    
    @PutMapping("/anomalies/review/{flagId}")
    public ResponseEntity<?> reviewAnomaly(@PathVariable Integer flagId) {
        logger.info("Marking anomaly flag ID {} as reviewed.", flagId);
        Optional<AnomalyFlag> flagOpt = anomalyFlagRepository.findById(flagId);
        if (flagOpt.isPresent()) {
            AnomalyFlag flag = flagOpt.get();
            flag.setReviewed(true);
            anomalyFlagRepository.save(flag);
            return ResponseEntity.ok(flag);
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Collections.singletonMap("error", "Anomaly flag not found."));
    }

    @GetMapping("/segments")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<?> getSegments() {
        logger.info("Proxying segments call to AI service");
        String url = aiServiceUrl + "/segments";
        try {
            ResponseEntity<List> response = restTemplate.getForEntity(url, List.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service segments call failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Collections.singletonMap("error", "AI service is currently unavailable."));
        }
    }

    @PostMapping("/nl-query")
    public ResponseEntity<?> postNlQuery(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        logger.info("Proxying natural language query: {}", body.get("question"));
        
        Integer tokenBranchId = (Integer) request.getAttribute("branchId");
        String role = (String) request.getAttribute("role");
        
        // Securely inject branch filter for managers
        Map<String, Object> payload = new HashMap<>();
        payload.put("question", body.get("question"));
        if ("MANAGER".equals(role)) {
            payload.put("branch_id", tokenBranchId);
        } else if (body.containsKey("branch_id")) {
            payload.put("branch_id", body.get("branch_id"));
        }

        String url = aiServiceUrl + "/nl-query";
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);
            
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service nl-query call failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Error translating natural language: " + e.getMessage()));
        }
    }

    @Autowired
    private EntityManager entityManager;

    @PostMapping("/cfo-brief")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<?> cfoBrief(@RequestBody Map<String, Object> body) {
        logger.info("Proxying cfo-brief call to AI service");
        String url = aiServiceUrl + "/cfo-brief";
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service cfo-brief failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "CFO brief failed: " + e.getMessage()));
        }
    }

    @PostMapping("/predict-revenue")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<?> predictRevenue(@RequestBody Map<String, Object> body) {
        logger.info("Proxying predict-revenue call to AI service");
        String url = aiServiceUrl + "/predict-revenue";
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service predict-revenue failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Revenue simulator failed: " + e.getMessage()));
        }
    }

    @PostMapping("/generate-offer")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER')")
    public ResponseEntity<?> generateOffer(@RequestBody Map<String, Object> body) {
        logger.info("Proxying generate-offer call to AI service");
        String url = aiServiceUrl + "/generate-offer";
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service generate-offer failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Offer generation failed: " + e.getMessage()));
        }
    }

    @PostMapping("/shelf-audit")
    public ResponseEntity<?> shelfAudit(@RequestParam("branchId") Integer branchId, @RequestParam("file") MultipartFile file) {
        logger.info("Proxying shelf-audit for branch: {} with file: {}", branchId, file.getOriginalFilename());
        String url = aiServiceUrl + "/shelf-audit?branch_id=" + branchId;
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
            
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            ByteArrayResource resource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            };
            body.add("file", resource);
            
            HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service shelf-audit failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Shelf photo audit failed: " + e.getMessage()));
        }
    }

    @GetMapping("/shift-scheduler/{branchId}")
    public ResponseEntity<?> getShiftSchedule(@PathVariable Integer branchId) {
        logger.info("Proxying shift-scheduler call to AI service for branch: {}", branchId);
        String url = aiServiceUrl + "/shift-scheduler/" + branchId;
        try {
            ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            logger.error("AI service shift-scheduler failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Collections.singletonMap("error", "AI scheduling service is currently offline."));
        }
    }

    @GetMapping("/staff-performance")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<?> getStaffPerformance() {
        logger.info("Computing staff performance scoring for Owner dashboard");
        String sql = "SELECT u.user_id as cashierId, u.name as cashierName, " +
                     "COUNT(s.sale_id) as salesCount, " +
                     "COALESCE(SUM(s.total_amount), 0) as salesVolume, " +
                     "COALESCE(AVG(s.total_amount), 0) as avgTicketSize, " +
                     "(SELECT COUNT(*) FROM retail_branch.returns r WHERE r.processed_by = u.user_id) as refundsCount, " +
                     "(SELECT COUNT(*) FROM retail_branch.anomaly_flags a WHERE a.cashier_id = u.user_id) as anomaliesCount " +
                     "FROM retail_central.users u " +
                     "LEFT JOIN retail_branch.sales s ON u.user_id = s.cashier_id " +
                     "WHERE u.role = 'CASHIER' " +
                     "GROUP BY u.user_id, u.name " +
                     "ORDER BY salesVolume DESC";
        try {
            Query query = entityManager.createNativeQuery(sql);
            List<Object[]> rows = query.getResultList();
            
            List<Map<String, Object>> leaderboard = new ArrayList<>();
            for (Object[] row : rows) {
                Map<String, Object> cashier = new HashMap<>();
                cashier.put("cashierId", row[0]);
                cashier.put("cashierName", row[1]);
                cashier.put("salesCount", row[2]);
                cashier.put("salesVolume", row[3]);
                cashier.put("avgTicketSize", row[4]);
                cashier.put("refundsCount", row[5]);
                cashier.put("anomaliesCount", row[6]);
                
                double volume = ((Number) row[3]).doubleValue();
                long count = ((Number) row[2]).longValue();
                long refunds = ((Number) row[5]).longValue();
                long anomalies = ((Number) row[6]).longValue();
                
                double score = (volume / 1000.0) * 10.0 + count * 5.0 - refunds * 10.0 - anomalies * 15.0;
                score = Math.max(0.0, Math.min(100.0, score));
                
                cashier.put("performanceScore", Math.round(score));
                leaderboard.add(cashier);
            }
            return ResponseEntity.ok(leaderboard);
        } catch (Exception e) {
            logger.error("Failed to compute staff performance: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Failed to compute leaderboard: " + e.getMessage()));
        }
    }
}
