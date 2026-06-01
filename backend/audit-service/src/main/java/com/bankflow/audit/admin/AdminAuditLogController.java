package com.bankflow.audit.admin;

import com.bankflow.audit.audit.AuditLogService;
import com.bankflow.audit.audit.dto.AuditLogResponse;
import com.bankflow.common.response.PaginatedApiResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/audit-logs")
public class AdminAuditLogController {
	private final AuditLogService auditLogService;

	public AdminAuditLogController(AuditLogService auditLogService) {
		this.auditLogService = auditLogService;
	}

	@GetMapping
	public PaginatedApiResponse<List<AuditLogResponse>> getAuditLogs(@PageableDefault(size = 20) Pageable pageable) {
		return PaginatedApiResponse.success("Audit logs loaded successfully", auditLogService.getAuditLogs(pageable));
	}
}
