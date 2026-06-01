package com.bankflow.account.account.dto;

import com.bankflow.account.account.AccountStatus;

public record AccountStatusResponse(
		Long id,
		AccountStatus status
) {
}
