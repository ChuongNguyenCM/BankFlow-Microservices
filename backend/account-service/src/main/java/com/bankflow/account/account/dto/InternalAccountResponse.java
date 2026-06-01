package com.bankflow.account.account.dto;

import com.bankflow.account.account.AccountStatus;
import com.bankflow.account.account.AccountType;
import java.math.BigDecimal;
import java.time.Instant;

public record InternalAccountResponse(
		Long id,
		Long ownerUserId,
		String accountNumber,
		AccountType accountType,
		BigDecimal balance,
		String currency,
		AccountStatus status,
		Instant createdAt
) {
}
