package com.bankflow.common.response;

public record PageMetadata(
		int number,
		int size,
		long totalElements,
		int totalPages
) {
}
