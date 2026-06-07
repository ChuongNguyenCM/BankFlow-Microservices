package com.bankflow.ledger.transaction;

import com.bankflow.ledger.client.AccountClient;
import com.bankflow.ledger.client.FraudClient;
import com.bankflow.common.exception.ConflictException;
import com.bankflow.ledger.common.security.CurrentUser;
import com.bankflow.ledger.outbox.AuditOutboxService;
import com.bankflow.ledger.transaction.dto.DepositRequest;
import com.bankflow.ledger.transaction.dto.TransactionResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TransactionServiceIdempotencyTest {
	private final TransactionRepository transactionRepository = mock(TransactionRepository.class);
	private final ReferenceNumberGenerator referenceNumberGenerator = mock(ReferenceNumberGenerator.class);
	private final AccountClient accountClient = mock(AccountClient.class);
	private final FraudClient fraudClient = mock(FraudClient.class);
	private final AuditOutboxService auditOutboxService = mock(AuditOutboxService.class);

	private TransactionService transactionService;

	@BeforeEach
	void setUp() {
		transactionService = new TransactionService(
				transactionRepository,
				referenceNumberGenerator,
				accountClient,
				fraudClient,
				auditOutboxService
		);
	}

	@Test
	void depositReplaysExistingTransactionForSameIdempotencyKey() {
		CurrentUser currentUser = new CurrentUser(7L, "user@example.com", "USER");
		AccountClient.AccountSnapshot account = new AccountClient.AccountSnapshot(
				10L,
				7L,
				"1234567890",
				"CHECKING",
				new BigDecimal("100.00"),
				"USD",
				"ACTIVE",
				Instant.parse("2026-01-01T00:00:00Z")
		);
		ArgumentCaptor<Transaction> transactionCaptor = ArgumentCaptor.forClass(Transaction.class);

		when(transactionRepository.findByActorUserIdAndTypeAndIdempotencyKey(7L, TransactionType.DEPOSIT, "deposit-key"))
				.thenReturn(Optional.empty())
				.thenAnswer(invocation -> Optional.of(transactionCaptor.getValue()));
		when(accountClient.getAccount(10L, "token")).thenReturn(account);
		when(referenceNumberGenerator.generate()).thenReturn("TX-1");
		when(transactionRepository.existsByReferenceNumber("TX-1")).thenReturn(false);
		when(transactionRepository.saveAndFlush(any(Transaction.class))).thenAnswer(invocation -> {
			Transaction transaction = invocation.getArgument(0);
			ReflectionTestUtils.setField(transaction, "id", 55L);
			ReflectionTestUtils.setField(transaction, "createdAt", Instant.parse("2026-01-02T00:00:00Z"));
			return transaction;
		});

		DepositRequest request = new DepositRequest(10L, new BigDecimal("25.00"), "paycheck");
		TransactionResponse first = transactionService.deposit(currentUser, "token", "deposit-key", request);
		verify(transactionRepository).saveAndFlush(transactionCaptor.capture());
		TransactionResponse second = transactionService.deposit(currentUser, "token", "deposit-key", request);

		assertThat(first.referenceNumber()).isEqualTo("TX-1");
		assertThat(second.referenceNumber()).isEqualTo("TX-1");
		verify(accountClient, times(1)).credit(10L, new BigDecimal("25.00"), "token", "deposit-key:TX-1:credit");
		verify(accountClient, times(1)).getAccount(10L, "token");
		verify(auditOutboxService, times(1)).recordAudit(7L, "DEPOSIT_SUCCESS", "TRANSACTION", 55L, "Deposit completed");
	}

	@Test
	void depositRejectsSameKeyWithDifferentRequestPayload() {
		Transaction existing = Transaction.pendingDeposit(
				"TX-2",
				7L,
				10L,
				7L,
				"1234567890",
				new BigDecimal("25.00"),
				"USD",
				"paycheck"
		);
		existing.setIdempotency("deposit-key", hashForDeposit(new BigDecimal("25.00"), "paycheck"));
		ReflectionTestUtils.setField(existing, "id", 56L);
		ReflectionTestUtils.setField(existing, "createdAt", Instant.parse("2026-01-02T00:00:00Z"));
		when(transactionRepository.findByActorUserIdAndTypeAndIdempotencyKey(7L, TransactionType.DEPOSIT, "deposit-key"))
				.thenReturn(Optional.of(existing));

		CurrentUser currentUser = new CurrentUser(7L, "user@example.com", "USER");
		DepositRequest request = new DepositRequest(10L, new BigDecimal("30.00"), "paycheck");

		assertThatThrownBy(() -> transactionService.deposit(currentUser, "token", "deposit-key", request))
				.isInstanceOf(ConflictException.class)
				.hasMessage("Idempotency key was already used with a different request");
		verifyNoInteractions(accountClient, fraudClient, auditOutboxService);
	}

	private String hashForDeposit(BigDecimal amount, String description) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			for (Object value : new Object[]{"deposit", 10L, amount, description}) {
				String normalized = value instanceof BigDecimal money
						? money.setScale(2, RoundingMode.UNNECESSARY).toPlainString()
						: String.valueOf(value == null ? "" : value);
				digest.update(normalized.getBytes(StandardCharsets.UTF_8));
				digest.update((byte) '\n');
			}
			return HexFormat.of().formatHex(digest.digest());
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException(exception);
		}
	}
}
