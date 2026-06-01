ALTER TABLE transactions
    ADD COLUMN idempotency_key VARCHAR(120);

ALTER TABLE transactions
    ADD COLUMN idempotency_request_hash VARCHAR(64);

CREATE UNIQUE INDEX idx_transactions_idempotency_key
    ON transactions (actor_user_id, type, idempotency_key);
