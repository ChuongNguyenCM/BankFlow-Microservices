package com.bankflow.ledger.outbox;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
@ConditionalOnProperty(prefix = "bankflow.outbox.publisher", name = "enabled", havingValue = "true", matchIfMissing = true)
public class OutboxPublisher {
	private static final int MAX_ERROR_LENGTH = 500;

	private final OutboxEventRepository outboxEventRepository;
	private final RabbitTemplate rabbitTemplate;
	private final String exchange;
	private final int batchSize;
	private final Duration retryDelay;

	public OutboxPublisher(
			OutboxEventRepository outboxEventRepository,
			RabbitTemplate rabbitTemplate,
			@Value("${bankflow.rabbitmq.exchange}") String exchange,
			@Value("${bankflow.outbox.publisher.batch-size}") int batchSize,
			@Value("${bankflow.outbox.publisher.retry-delay}") Duration retryDelay
	) {
		this.outboxEventRepository = outboxEventRepository;
		this.rabbitTemplate = rabbitTemplate;
		this.exchange = exchange;
		this.batchSize = batchSize;
		this.retryDelay = retryDelay;
	}

	@Scheduled(fixedDelayString = "${bankflow.outbox.publisher.fixed-delay}")
	@Transactional
	public void publishDueEvents() {
		List<OutboxEvent> events = outboxEventRepository.findPublishable(
				List.of(OutboxEventStatus.PENDING, OutboxEventStatus.FAILED),
				Instant.now(),
				PageRequest.of(0, batchSize)
		);
		for (OutboxEvent event : events) {
			publish(event);
		}
	}

	private void publish(OutboxEvent event) {
		try {
			rabbitTemplate.convertAndSend(exchange, event.getRoutingKey(), event.getPayload());
			event.markPublished();
		} catch (RuntimeException exception) {
			event.markFailed(shortError(exception), retryDelay);
		}
	}

	private String shortError(RuntimeException exception) {
		String message = exception.getMessage();
		if (message == null || message.isBlank()) {
			message = exception.getClass().getSimpleName();
		}
		return message.length() > MAX_ERROR_LENGTH ? message.substring(0, MAX_ERROR_LENGTH) : message;
	}
}
