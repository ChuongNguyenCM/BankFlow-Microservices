package com.bankflow.account.account.dto;

import com.bankflow.account.account.AccountType;
import com.bankflow.account.account.AccountStatus;
import java.time.Instant;

public record AccountResponse(
		Long id,
		Long ownerUserId,
		String accountNumber,
		AccountType accountType,
		String balance,
		String currency,
		AccountStatus status,
		Instant createdAt
) {
}
