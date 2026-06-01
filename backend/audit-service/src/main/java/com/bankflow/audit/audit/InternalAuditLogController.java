package com.bankflow.audit.audit;

import com.bankflow.audit.audit.dto.AuditLogRequest;
import com.bankflow.audit.audit.dto.AuditLogResponse;
import com.bankflow.common.response.ApiResponse;
import com.bankflow.audit.common.security.InternalAuth;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/audit-logs")
public class InternalAuditLogController {
	private static final String INTERNAL_TOKEN_HEADER = "X-Internal-Token";

	private final AuditLogService auditLogService;
	private final InternalAuth internalAuth;

	public InternalAuditLogController(AuditLogService auditLogService, InternalAuth internalAuth) {
		this.auditLogService = auditLogService;
		this.internalAuth = internalAuth;
	}

	@PostMapping
	public ResponseEntity<ApiResponse<AuditLogResponse>> record(
			@RequestHeader(INTERNAL_TOKEN_HEADER) String internalToken,
			@Valid @RequestBody AuditLogRequest request
	) {
		internalAuth.require(internalToken);
		return ResponseEntity
				.status(HttpStatus.CREATED)
				.body(ApiResponse.success("Audit log recorded successfully", auditLogService.record(request)));
	}
}
