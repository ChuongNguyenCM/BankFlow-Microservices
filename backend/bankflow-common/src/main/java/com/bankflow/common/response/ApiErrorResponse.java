package com.bankflow.common.response;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
		boolean success,
		String message,
		int status,
		String path,
		Instant timestamp,
		Map<String, String> errors
) {
	public static ApiErrorResponse of(String message, int status, String path, Map<String, String> errors) {
		return new ApiErrorResponse(false, message, status, path, Instant.now(), errors);
	}
}
