package com.bankflow.account.account;

import com.bankflow.account.account.dto.InternalAccountResponse;
import com.bankflow.account.account.dto.MoneyMovementRequest;
import com.bankflow.common.response.ApiResponse;
import com.bankflow.account.common.security.InternalAuth;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/accounts")
public class InternalAccountController {
	private static final String INTERNAL_TOKEN_HEADER = "X-Internal-Token";
	private static final String IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";

	private final AccountService accountService;
	private final InternalAuth internalAuth;

	public InternalAccountController(AccountService accountService, InternalAuth internalAuth) {
		this.accountService = accountService;
		this.internalAuth = internalAuth;
	}

	@GetMapping("/{accountId}")
	public ApiResponse<InternalAccountResponse> getAccount(
			@PathVariable Long accountId,
			@RequestHeader(INTERNAL_TOKEN_HEADER) String internalToken
	) {
		internalAuth.require(internalToken);
		return ApiResponse.success("Account loaded successfully", accountService.getInternalAccount(accountId));
	}

	@GetMapping("/by-number/{accountNumber}")
	public ApiResponse<InternalAccountResponse> getAccountByNumber(
			@PathVariable String accountNumber,
			@RequestHeader(INTERNAL_TOKEN_HEADER) String internalToken
	) {
		internalAuth.require(internalToken);
		return ApiResponse.success("Account loaded successfully", accountService.getInternalAccountByNumber(accountNumber));
	}

	@PostMapping("/{accountId}/debit")
	public ApiResponse<InternalAccountResponse> debit(
			@PathVariable Long accountId,
			@RequestHeader(INTERNAL_TOKEN_HEADER) String internalToken,
			@RequestHeader(value = IDEMPOTENCY_KEY_HEADER, required = false) String idempotencyKey,
			@Valid @RequestBody MoneyMovementRequest request
	) {
		internalAuth.require(internalToken);
		return ApiResponse.success("Account debited successfully", accountService.debit(accountId, request.amount(), idempotencyKey));
	}

	@PostMapping("/{accountId}/credit")
	public ApiResponse<InternalAccountResponse> credit(
			@PathVariable Long accountId,
			@RequestHeader(INTERNAL_TOKEN_HEADER) String internalToken,
			@RequestHeader(value = IDEMPOTENCY_KEY_HEADER, required = false) String idempotencyKey,
			@Valid @RequestBody MoneyMovementRequest request
	) {
		internalAuth.require(internalToken);
		return ApiResponse.success("Account credited successfully", accountService.credit(accountId, request.amount(), idempotencyKey));
	}
}
