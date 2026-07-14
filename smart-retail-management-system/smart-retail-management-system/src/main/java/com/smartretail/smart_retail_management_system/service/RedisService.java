package com.smartretail.smart_retail_management_system.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Service
public class RedisService {
    
    private static final Logger logger = LoggerFactory.getLogger(RedisService.class);
    
    @Autowired(required = false)
    private StringRedisTemplate redisTemplate;
    
    // In-memory cache fallback when Redis is unavailable
    private final ConcurrentHashMap<String, String> localCache = new ConcurrentHashMap<>();
    
    public void set(String key, String value, long timeoutSeconds) {
        try {
            if (redisTemplate != null) {
                redisTemplate.opsForValue().set(key, value, timeoutSeconds, TimeUnit.SECONDS);
                return;
            }
        } catch (Exception e) {
            logger.warn("Redis SET failed for key {}. Falling back to in-memory cache: {}", key, e.getMessage());
        }
        localCache.put(key, value);
    }
    
    public String get(String key) {
        try {
            if (redisTemplate != null) {
                return redisTemplate.opsForValue().get(key);
            }
        } catch (Exception e) {
            logger.warn("Redis GET failed for key {}. Falling back to in-memory cache: {}", key, e.getMessage());
        }
        return localCache.get(key);
    }
    
    public void delete(String key) {
        try {
            if (redisTemplate != null) {
                redisTemplate.delete(key);
                return;
            }
        } catch (Exception e) {
            logger.warn("Redis DELETE failed for key {}: {}", key, e.getMessage());
        }
        localCache.remove(key);
    }
    
    public void publish(String channel, String message) {
        try {
            if (redisTemplate != null) {
                redisTemplate.convertAndSend(channel, message);
                logger.info("Published to Redis channel {}: {}", channel, message);
                return;
            }
        } catch (Exception e) {
            logger.warn("Redis PUBLISH failed for channel {}: {}", channel, e.getMessage());
        }
        logger.info("[Local PubSub Fallback] Channel {}: {}", channel, message);
    }
}
