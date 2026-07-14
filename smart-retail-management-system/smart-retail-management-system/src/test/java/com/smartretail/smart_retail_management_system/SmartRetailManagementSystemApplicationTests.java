package com.smartretail.smart_retail_management_system;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@SpringBootTest
class SmartRetailManagementSystemApplicationTests {

	@Test
	void contextLoads() {
		BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
		String freshHash = encoder.encode("123456");
		System.out.println("=========================================");
		System.out.println("FRESH BCRYPT HASH FOR 123456: " + freshHash);
		System.out.println("=========================================");
	}

}



