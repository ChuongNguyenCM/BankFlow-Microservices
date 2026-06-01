package com.bankflow.audit.audit;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {
	private final AuditLogRepository auditLogRepository;

	public AuditService(AuditLogRepository auditLogRepository) {
		this.auditLogRepository = auditLogRepository;
	}

	@Transactional
	public void recordSuccess(Long actorUserId, String action, String entityType, Long entityId, String details) {
		auditLogRepository.save(new AuditLog(actorUserId, action, entityType, entityId == null ? null : entityId.toString(), details, null));
	}

	@Transactional(propagation = Propagation.REQUIRES_NEW)
	public void recordFailure(Long actorUserId, String action, String entityType, Long entityId, String details) {
		auditLogRepository.save(new AuditLog(actorUserId, action, entityType, entityId == null ? null : entityId.toString(), details, null));
	}
}
