package com.bankflow.ledger.outbox;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, String> {
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
			select event from OutboxEvent event
			where event.status in :statuses
			and event.nextAttemptAt <= :now
			order by event.createdAt
			""")
	List<OutboxEvent> findPublishable(
			@Param("statuses") Collection<OutboxEventStatus> statuses,
			@Param("now") Instant now,
			Pageable pageable
	);
}
