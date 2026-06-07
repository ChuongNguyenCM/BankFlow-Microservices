package com.bankflow.ledger.outbox;

import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.data.domain.Pageable;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OutboxPublisherTest {
	private final OutboxEventRepository outboxEventRepository = mock(OutboxEventRepository.class);
	private final RabbitTemplate rabbitTemplate = mock(RabbitTemplate.class);
	private final OutboxPublisher outboxPublisher = new OutboxPublisher(
			outboxEventRepository,
			rabbitTemplate,
			"bankflow.events",
			50,
			Duration.ofSeconds(30)
	);

	@Test
	void publishDueEventsMarksEventPublishedAfterRabbitPublish() {
		OutboxEvent event = OutboxEvent.pending("TRANSACTION", "55", "AuditLogCreated", "audit.log.created", "{}");
		when(outboxEventRepository.findPublishable(
				eq(List.of(OutboxEventStatus.PENDING, OutboxEventStatus.FAILED)),
				any(Instant.class),
				any(Pageable.class)
		)).thenReturn(List.of(event));

		outboxPublisher.publishDueEvents();

		verify(rabbitTemplate).convertAndSend("bankflow.events", "audit.log.created", "{}");
		assertThat(event.getStatus()).isEqualTo(OutboxEventStatus.PUBLISHED);
		assertThat(event.getPublishedAt()).isNotNull();
		assertThat(event.getLastError()).isNull();
	}

	@Test
	void publishDueEventsMarksEventFailedAndSchedulesRetryAfterRabbitFailure() {
		OutboxEvent event = OutboxEvent.pending("TRANSACTION", "55", "AuditLogCreated", "audit.log.created", "{}");
		when(outboxEventRepository.findPublishable(
				eq(List.of(OutboxEventStatus.PENDING, OutboxEventStatus.FAILED)),
				any(Instant.class),
				any(Pageable.class)
		)).thenReturn(List.of(event));
		doThrow(new IllegalStateException("rabbit is unavailable"))
				.when(rabbitTemplate).convertAndSend("bankflow.events", "audit.log.created", "{}");

		outboxPublisher.publishDueEvents();

		assertThat(event.getStatus()).isEqualTo(OutboxEventStatus.FAILED);
		assertThat(event.getAttemptCount()).isEqualTo(1);
		assertThat(event.getLastError()).isEqualTo("rabbit is unavailable");
		assertThat(event.getNextAttemptAt()).isAfter(Instant.now().plusSeconds(20));
	}
}
