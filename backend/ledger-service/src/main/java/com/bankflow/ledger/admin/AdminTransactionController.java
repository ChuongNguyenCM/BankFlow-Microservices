package com.bankflow.ledger.admin;

import com.bankflow.common.response.PaginatedApiResponse;
import com.bankflow.ledger.transaction.TransactionService;
import com.bankflow.ledger.transaction.dto.TransactionResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/transactions")
public class AdminTransactionController {
	private final TransactionService transactionService;

	public AdminTransactionController(TransactionService transactionService) {
		this.transactionService = transactionService;
	}

	@GetMapping
	public PaginatedApiResponse<List<TransactionResponse>> getTransactions(@PageableDefault(size = 20) Pageable pageable) {
		return PaginatedApiResponse.success(
				"Transactions loaded successfully",
				transactionService.getAdminTransactions(pageable)
		);
	}
}
