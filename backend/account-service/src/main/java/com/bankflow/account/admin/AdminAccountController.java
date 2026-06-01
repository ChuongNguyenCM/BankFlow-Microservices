package com.bankflow.account.admin;

import com.bankflow.account.account.AccountService;
import com.bankflow.account.account.dto.AccountStatusResponse;
import com.bankflow.account.account.dto.AccountResponse;
import com.bankflow.common.response.ApiResponse;
import com.bankflow.account.common.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/accounts")
public class AdminAccountController {
	private final AccountService accountService;

	public AdminAccountController(AccountService accountService) {
		this.accountService = accountService;
	}

	@GetMapping
	public ApiResponse<List<AccountResponse>> getAdminAccounts(@AuthenticationPrincipal Jwt jwt) {
		return ApiResponse.success("Admin accounts loaded successfully", accountService.getAdminAccounts(CurrentUser.from(jwt)));
	}

	@PatchMapping("/{accountId}/freeze")
	public ApiResponse<AccountStatusResponse> freezeAccount(
			@PathVariable Long accountId,
			@AuthenticationPrincipal Jwt jwt
	) {
		return ApiResponse.success("Account frozen successfully", accountService.freezeAccount(accountId, CurrentUser.from(jwt)));
	}

	@PatchMapping("/{accountId}/unfreeze")
	public ApiResponse<AccountStatusResponse> unfreezeAccount(
			@PathVariable Long accountId,
			@AuthenticationPrincipal Jwt jwt
	) {
		return ApiResponse.success("Account unfrozen successfully", accountService.unfreezeAccount(accountId, CurrentUser.from(jwt)));
	}
}
