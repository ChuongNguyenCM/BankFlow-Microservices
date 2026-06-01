package com.bankflow.account.account.dto;

import com.bankflow.account.account.AccountType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateAccountRequest(
		@NotNull(message = "Account type is required")
		AccountType accountType,

		@NotBlank(message = "Currency is required")
		String currency
) {
}
