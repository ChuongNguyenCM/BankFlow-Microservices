package com.bankflow.ledger.outbox;

import org.springframework.amqp.core.DirectExchange;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class LedgerRabbitConfiguration {
	@Bean
	DirectExchange bankflowEventsExchange(@Value("${bankflow.rabbitmq.exchange}") String exchange) {
		return new DirectExchange(exchange, true, false);
	}
}
