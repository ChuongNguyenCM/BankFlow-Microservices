package com.bankflow.ledger.transaction;

import com.bankflow.common.response.ApiResponse;
import com.bankflow.common.response.PaginatedApiResponse;
import com.bankflow.ledger.common.security.CurrentUser;
import com.bankflow.ledger.transaction.dto.DepositRequest;
import com.bankflow.ledger.transaction.dto.TransactionResponse;
import com.bankflow.ledger.transaction.dto.TransferRequest;
import com.bankflow.ledger.transaction.dto.WithdrawRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {
	private static final String IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";

	private final TransactionService transactionService;

	public TransactionController(TransactionService transactionService) {
		this.transactionService = transactionService;
	}

	@PostMapping("/deposit")
	public ApiResponse<TransactionResponse> deposit(
			@AuthenticationPrincipal Jwt jwt,
			@RequestHeader(value = IDEMPOTENCY_KEY_HEADER, required = false) String idempotencyKey,
			@Valid @RequestBody DepositRequest request
	) {
		return ApiResponse.success(
				"Deposit processed",
				transactionService.deposit(CurrentUser.from(jwt), jwt.getTokenValue(), idempotencyKey, request)
		);
	}

	@PostMapping("/withdraw")
	public ApiResponse<TransactionResponse> withdraw(
			@AuthenticationPrincipal Jwt jwt,
			@RequestHeader(value = IDEMPOTENCY_KEY_HEADER, required = false) String idempotencyKey,
			@Valid @RequestBody WithdrawRequest request
	) {
		return ApiResponse.success(
				"Withdrawal processed",
				transactionService.withdraw(CurrentUser.from(jwt), jwt.getTokenValue(), idempotencyKey, request)
		);
	}

	@PostMapping("/transfer")
	public ApiResponse<TransactionResponse> transfer(
			@AuthenticationPrincipal Jwt jwt,
			@RequestHeader(value = IDEMPOTENCY_KEY_HEADER, required = false) String idempotencyKey,
			@Valid @RequestBody TransferRequest request
	) {
		return ApiResponse.success(
				"Transfer processed",
				transactionService.transfer(CurrentUser.from(jwt), jwt.getTokenValue(), idempotencyKey, request)
		);
	}

	@GetMapping("/me")
	public PaginatedApiResponse<List<TransactionResponse>> getMyTransactions(
			@AuthenticationPrincipal Jwt jwt,
			@PageableDefault(size = 20) Pageable pageable
	) {
		return PaginatedApiResponse.success(
				"Transactions loaded successfully",
				transactionService.getMyTransactions(CurrentUser.from(jwt), pageable)
		);
	}

	@GetMapping("/{transactionId}")
	public ApiResponse<TransactionResponse> getTransaction(
			@PathVariable Long transactionId,
			@AuthenticationPrincipal Jwt jwt
	) {
		return ApiResponse.success(
				"Transaction loaded successfully",
				transactionService.getTransaction(transactionId, CurrentUser.from(jwt))
		);
	}
}
