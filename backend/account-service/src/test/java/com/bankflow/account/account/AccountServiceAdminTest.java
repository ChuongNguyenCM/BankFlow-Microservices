package com.bankflow.account.account;

import com.bankflow.account.account.dto.AccountResponse;
import com.bankflow.account.common.security.CurrentUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AccountServiceAdminTest {
	private final AccountRepository accountRepository = mock(AccountRepository.class);
	private final AccountNumberGenerator accountNumberGenerator = mock(AccountNumberGenerator.class);
	private final AccountMoneyMovementIdempotencyRepository idempotencyRepository =
			mock(AccountMoneyMovementIdempotencyRepository.class);

	private AccountService accountService;

	@BeforeEach
	void setUp() {
		accountService = new AccountService(accountRepository, accountNumberGenerator, idempotencyRepository);
	}

	@Test
	void getAdminAccountsReturnsAllAccountsForAdmins() {
		Account account = account(1L, 10L, "1000000001", AccountType.CHECKING, "1200.00");
		when(accountRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(account));

		List<AccountResponse> accounts = accountService.getAdminAccounts(adminUser());

		assertThat(accounts).hasSize(1);
		assertThat(accounts.getFirst().ownerUserId()).isEqualTo(10L);
		assertThat(accounts.getFirst().accountNumber()).isEqualTo("1000000001");
		verify(accountRepository).findAllByOrderByCreatedAtDesc();
	}

	@Test
	void getAdminAccountsRejectsNonAdmins() {
		assertThatThrownBy(() -> accountService.getAdminAccounts(regularUser()))
				.isInstanceOf(AccessDeniedException.class)
				.hasMessage("Forbidden");

		verifyNoInteractions(accountRepository);
	}

	private CurrentUser adminUser() {
		return new CurrentUser(1L, "admin@bankflow.test", "ADMIN");
	}

	private CurrentUser regularUser() {
		return new CurrentUser(10L, "user@bankflow.test", "USER");
	}

	private Account account(Long id, Long ownerUserId, String accountNumber, AccountType accountType, String balance) {
		Account account = new Account(ownerUserId, accountNumber, accountType, new BigDecimal(balance), "USD");
		ReflectionTestUtils.setField(account, "id", id);
		ReflectionTestUtils.setField(account, "createdAt", Instant.parse("2026-01-01T00:00:00Z"));
		return account;
	}
}
