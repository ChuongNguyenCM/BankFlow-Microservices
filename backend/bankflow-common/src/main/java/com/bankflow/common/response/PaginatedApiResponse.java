package com.bankflow.common.response;

import org.springframework.data.domain.Page;

public record PaginatedApiResponse<T>(
		boolean success,
		String message,
		T data,
		PageMetadata page
) {
	public static <T> PaginatedApiResponse<java.util.List<T>> success(String message, Page<T> page) {
		return new PaginatedApiResponse<>(
				true,
				message,
				page.getContent(),
				new PageMetadata(page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages())
		);
	}
}
