package com.bankflow.account.account;

import com.bankflow.account.account.dto.InternalAccountResponse;
import com.bankflow.common.exception.ConflictException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class AccountServiceIdempotencyTest {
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
	void debitReplaysStoredResponseForSameIdempotencyKey() {
		Account account = accountWithBalance(new BigDecimal("100.00"));
		ArgumentCaptor<AccountMoneyMovementIdempotency> idempotencyCaptor =
				ArgumentCaptor.forClass(AccountMoneyMovementIdempotency.class);

		when(accountRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(account));
		when(idempotencyRepository.findByIdempotencyKey("debit-key"))
				.thenReturn(Optional.empty())
				.thenAnswer(invocation -> Optional.of(idempotencyCaptor.getValue()));

		InternalAccountResponse first = accountService.debit(10L, new BigDecimal("25.00"), "debit-key");
		verify(idempotencyRepository).saveAndFlush(idempotencyCaptor.capture());
		InternalAccountResponse second = accountService.debit(10L, new BigDecimal("25.00"), "debit-key");

		assertThat(first.balance()).isEqualByComparingTo("75.00");
		assertThat(second.balance()).isEqualByComparingTo("75.00");
		verify(accountRepository, times(1)).findByIdForUpdate(10L);
	}

	@Test
	void debitRejectsSameKeyWithDifferentRequestPayload() {
		Account account = accountWithBalance(new BigDecimal("100.00"));
		ArgumentCaptor<AccountMoneyMovementIdempotency> idempotencyCaptor =
				ArgumentCaptor.forClass(AccountMoneyMovementIdempotency.class);

		when(accountRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(account));
		when(idempotencyRepository.findByIdempotencyKey("debit-key"))
				.thenReturn(Optional.empty())
				.thenAnswer(invocation -> Optional.of(idempotencyCaptor.getValue()));

		accountService.debit(10L, new BigDecimal("25.00"), "debit-key");
		verify(idempotencyRepository).saveAndFlush(idempotencyCaptor.capture());

		assertThatThrownBy(() -> accountService.debit(10L, new BigDecimal("30.00"), "debit-key"))
				.isInstanceOf(ConflictException.class)
				.hasMessage("Idempotency key was already used with a different request");
		verify(accountRepository, times(1)).findByIdForUpdate(10L);
	}

	private Account accountWithBalance(BigDecimal balance) {
		Account account = new Account(7L, "1234567890", AccountType.CHECKING, balance, "USD");
		ReflectionTestUtils.setField(account, "id", 10L);
		ReflectionTestUtils.setField(account, "createdAt", Instant.parse("2026-01-01T00:00:00Z"));
		return account;
	}
}
