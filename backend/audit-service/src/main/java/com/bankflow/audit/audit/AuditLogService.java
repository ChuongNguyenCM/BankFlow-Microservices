package com.bankflow.audit.audit;

import com.bankflow.audit.audit.dto.AuditLogResponse;
import com.bankflow.audit.audit.dto.AuditLogRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLogService {
	private final AuditLogRepository auditLogRepository;

	public AuditLogService(AuditLogRepository auditLogRepository) {
		this.auditLogRepository = auditLogRepository;
	}

	@Transactional(readOnly = true)
	public Page<AuditLogResponse> getAuditLogs(Pageable pageable) {
		return auditLogRepository.findAll(pageable).map(this::toAuditLogResponse);
	}

	@Transactional
	public AuditLogResponse record(AuditLogRequest request) {
		AuditLog saved = auditLogRepository.save(new AuditLog(
				request.actorUserId(),
				request.action(),
				request.entityType(),
				request.entityId(),
				request.details(),
				request.correlationId()
		));
		return toAuditLogResponse(saved);
	}

	@Transactional
	public AuditLogResponse recordIfAbsent(AuditLogRequest request) {
		if (request.correlationId() != null && !request.correlationId().isBlank()) {
			return auditLogRepository.findByCorrelationId(request.correlationId())
					.map(this::toAuditLogResponse)
					.orElseGet(() -> record(request));
		}
		return record(request);
	}

	private AuditLogResponse toAuditLogResponse(AuditLog auditLog) {
		return new AuditLogResponse(
				auditLog.getId(),
				auditLog.getActorUserId(),
				auditLog.getAction(),
				auditLog.getEntityType(),
				auditLog.getEntityId(),
				auditLog.getDetails(),
				auditLog.getCorrelationId(),
				auditLog.getCreatedAt()
		);
	}
}
