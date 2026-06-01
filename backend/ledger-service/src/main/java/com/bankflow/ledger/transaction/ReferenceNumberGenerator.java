package com.bankflow.ledger.transaction;

import org.springframework.stereotype.Component;

import java.time.Year;
import java.util.concurrent.atomic.AtomicLong;

@Component
public class ReferenceNumberGenerator {
	private final AtomicLong sequence = new AtomicLong(1);

	public String generate() {
		return "TXN-%d-%06d".formatted(Year.now().getValue(), sequence.getAndIncrement());
	}
}
