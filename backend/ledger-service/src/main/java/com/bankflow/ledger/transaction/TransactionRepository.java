package com.bankflow.ledger.transaction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
	boolean existsByReferenceNumber(String referenceNumber);

	Optional<Transaction> findByActorUserIdAndTypeAndIdempotencyKey(
			Long actorUserId,
			TransactionType type,
			String idempotencyKey
	);

	long countBySenderAccountIdAndTypeAndCreatedAtAfter(
			Long senderAccountId,
			TransactionType type,
			Instant createdAt
	);

	@Query("""
			select tx from Transaction tx
			where tx.actorUserId = :userId
			or tx.senderOwnerUserIdSnapshot = :userId
			or tx.receiverOwnerUserIdSnapshot = :userId
			order by tx.createdAt desc
			""")
	Page<Transaction> findByRelatedUserId(@Param("userId") Long userId, Pageable pageable);

	@Query("""
			select tx from Transaction tx
			where tx.id = :transactionId
			and (
				tx.actorUserId = :userId
				or tx.senderOwnerUserIdSnapshot = :userId
				or tx.receiverOwnerUserIdSnapshot = :userId
			)
			""")
	Optional<Transaction> findByIdAndRelatedUserId(
			@Param("transactionId") Long transactionId,
			@Param("userId") Long userId
	);
}
