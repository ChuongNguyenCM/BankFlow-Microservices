package com.bankflow.account.account;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
public class AccountNumberGenerator {
	private static final int ACCOUNT_NUMBER_MIN = 1_000_000_000;
	private static final int ACCOUNT_NUMBER_RANGE = 900_000_000;

	private final SecureRandom secureRandom = new SecureRandom();

	public String generate() {
		return String.valueOf(ACCOUNT_NUMBER_MIN + secureRandom.nextInt(ACCOUNT_NUMBER_RANGE));
	}
}
