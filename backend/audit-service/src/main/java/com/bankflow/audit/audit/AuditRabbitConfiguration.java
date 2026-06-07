package com.bankflow.audit.audit;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AuditRabbitConfiguration {
	@Bean
	DirectExchange bankflowEventsExchange(@Value("${bankflow.rabbitmq.exchange}") String exchange) {
		return new DirectExchange(exchange, true, false);
	}

	@Bean
	Queue auditEventsQueue(@Value("${bankflow.rabbitmq.audit-queue}") String queue) {
		return new Queue(queue, true);
	}

	@Bean
	Binding auditEventsBinding(
			Queue auditEventsQueue,
			DirectExchange bankflowEventsExchange,
			@Value("${bankflow.rabbitmq.audit-routing-key}") String routingKey
	) {
		return BindingBuilder.bind(auditEventsQueue).to(bankflowEventsExchange).with(routingKey);
	}
}
