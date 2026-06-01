package com.bankflow.account.account;

import com.bankflow.account.account.dto.AccountResponse;
import com.bankflow.account.account.dto.CreateAccountRequest;
import com.bankflow.common.response.ApiResponse;
import com.bankflow.account.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {
	private final AccountService accountService;

	public AccountController(AccountService accountService) {
		this.accountService = accountService;
	}

	@PostMapping
	public ResponseEntity<ApiResponse<AccountResponse>> createAccount(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody CreateAccountRequest request
	) {
		return ResponseEntity
				.status(HttpStatus.CREATED)
				.body(ApiResponse.success("Account created successfully", accountService.createAccount(CurrentUser.from(jwt), request)));
	}

	@GetMapping("/me")
	public ApiResponse<List<AccountResponse>> getMyAccounts(@AuthenticationPrincipal Jwt jwt) {
		return ApiResponse.success("Accounts loaded successfully", accountService.getMyAccounts(CurrentUser.from(jwt)));
	}

	@GetMapping("/{accountId}")
	public ApiResponse<AccountResponse> getAccount(@PathVariable Long accountId, @AuthenticationPrincipal Jwt jwt) {
		return ApiResponse.success("Account loaded successfully", accountService.getAccount(accountId, CurrentUser.from(jwt)));
	}
}
