package com.bankflow.account.common.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class InternalAuth {
	private final String serviceToken;

	public InternalAuth(@Value("${bankflow.internal.service-token}") String serviceToken) {
		this.serviceToken = serviceToken;
	}

	public void require(String providedToken) {
		if (!StringUtils.hasText(serviceToken) || !serviceToken.equals(providedToken)) {
			throw new AccessDeniedException("Forbidden");
		}
	}
}
