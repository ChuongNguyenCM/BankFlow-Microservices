# AGENTS.md

## Purpose

This file defines repository-level rules for AI coding agents working on BankFlow.

BankFlow is currently a full-stack microservices project:

- Angular frontend in `frontend/`
- Spring Boot backend services in `backend/`
- Shared backend Java library in `backend/bankflow-common`
- Docker Compose environment in `docker-compose.yml`

Do not rely on old monolith assumptions. The public backend entrypoint for the frontend is the gateway service on port `8085`.

## Command Rules

- Prefix shell commands with `rtk` when running commands in this repository.
- Prefer `rg` and `rg --files` for search.
- Use `./mvnw` from `backend/` for backend Maven commands.
- Use npm scripts from `frontend/` for Angular commands.

## Stack

Frontend:

- Angular 21
- TypeScript
- Angular Router
- Angular HttpClient
- Reactive Forms
- Tailwind CSS
- Vitest / Angular unit-test builder

Backend:

- Java 21
- Spring Boot 3.5.x
- Spring Security + JWT resource server
- Spring Cloud Gateway MVC
- Spring Data JPA
- PostgreSQL
- Flyway
- Springdoc OpenAPI
- Resilience4j
- JUnit 5 / Mockito

DevOps:

- Docker
- Docker Compose
- PostgreSQL 16

## Backend Services

- `bankflow-common` - shared `ApiResponse`, `ApiErrorResponse`, `PageMetadata`, `PaginatedApiResponse`, and base exceptions.
- `identity-service` - auth/register/login/current user, port `8080`.
- `account-service` - accounts, ownership checks, balance mutation, admin account controls, port `8081`.
- `ledger-service` - deposits, withdrawals, transfers, transaction history, idempotency, port `8082`.
- `fraud-service` - transfer assessment and admin fraud alerts, port `8083`.
- `audit-service` - audit recording and admin audit logs, port `8084`.
- `gateway-service` - `/api/**` routing and rate limiting, port `8085`.

## Core Architecture Rules

- Keep service boundaries clear. Do not import another service's entities, repositories, or business services.
- Use HTTP clients for service-to-service communication.
- It is OK for all backend services to depend on `bankflow-common` for shared response and exception classes.
- Use Controller -> Service -> Repository -> Database inside each service.
- Controllers handle HTTP only; services contain business logic.
- Use DTOs for request/response.
- Do not expose JPA entities from controllers.
- Use constructor injection.
- Keep exception handling centralized per service, using shared exception/response types from `bankflow-common`.

## API Contract Rules

- Frontend API calls go through `/api` and should target the gateway in local development.
- Gateway routes forward to the owning service.
- Do not silently change API response shapes.
- Paginated API responses use `page.number`, `page.size`, `page.totalElements`, and `page.totalPages`.
- Money mutation endpoints require `Idempotency-Key`:
  - `POST /api/transactions/deposit`
  - `POST /api/transactions/withdraw`
  - `POST /api/transactions/transfer`

## Banking Rules

- Use `BigDecimal` for money in Java.
- Never use `double` or `float` for balances or amounts.
- Money movement must happen inside `@Transactional` service methods.
- Never update balances in controllers.
- Always validate account ownership for USER flows.
- Never trust `userId` from frontend requests.
- Frozen or closed accounts cannot send money.
- Successful money movement must create a transaction record.
- Important success and failure events must create audit logs.
- Suspicious transfers must create fraud alerts through the fraud service.
- Reusing an idempotency key with a different request must fail.

## Security Rules

- Use Spring Security + JWT.
- Hash passwords with BCrypt.
- Never return `passwordHash`.
- Never log secrets, passwords, JWTs, refresh tokens, internal service tokens, or password hashes.
- USER can access only their own accounts and transactions.
- ADMIN-only endpoints must require ADMIN role.
- Validate request bodies with Jakarta Bean Validation.
- Internal service endpoints must verify the configured internal service token.

## Frontend Rules

- Use standalone Angular components.
- Use Angular services for API calls.
- Use route guards for protected/admin routes.
- Use the HTTP interceptor for JWT.
- Keep components focused on UI state and presentation.
- Use Reactive Forms for forms.
- Show loading, error, empty, and success states.
- Keep frontend DTO types aligned with backend response DTOs.
- Send `Idempotency-Key` for deposit, withdrawal, and transfer requests.

## Testing Rules

- Backend verification: run `rtk ./mvnw test` from `backend/`.
- Frontend verification: run `rtk npm test -- --watch=false`, `rtk npx tsc -p tsconfig.app.json --noEmit`, and `rtk npm run build` from `frontend/` when the Node version supports Angular builds.
- Test critical service logic, authorization, ownership, idempotency, and transaction flows.
- Add focused tests when changing public API behavior.
- If a verification command cannot run, report the exact command and reason.

## Do Not

- Do not put business logic in controllers.
- Do not expose JPA entities directly.
- Do not use floating-point values for money.
- Do not skip ownership checks.
- Do not hard-code production secrets.
- Do not add Redis, Kafka, Kubernetes, or new infrastructure unless explicitly requested.
- Do not rename/drop database fields without calling it out.
- Do not refactor unrelated code while implementing a focused request.
- Do not remove Maven wrapper files or Docker Compose support.

## Output Format After Coding

1. Summary
2. Modified Files
3. How to Test
4. Risks / Notes
5. Learning Notes

<!-- gitnexus:start -->

# GitNexus — Code Intelligence

This project is indexed by GitNexus as **BankFlow-microservices** (1643 symbols, 3870 relationships, 121 execution flows). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.

> If any GitNexus tool warns the index is stale, run `npx gitnexus analyze` in terminal first.

## Always Do

- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `gitnexus_impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user.
- **MUST run `gitnexus_detect_changes()` before committing** to verify your changes only affect expected symbols and execution flows.
- **MUST warn the user** if impact analysis returns HIGH or CRITICAL risk before proceeding with edits.
- When exploring unfamiliar code, use `gitnexus_query({query: "concept"})` to find execution flows instead of grepping. It returns process-grouped results ranked by relevance.
- When you need full context on a specific symbol — callers, callees, which execution flows it participates in — use `gitnexus_context({name: "symbolName"})`.

## Never Do

- NEVER edit a function, class, or method without first running `gitnexus_impact` on it.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis.
- NEVER rename symbols with find-and-replace — use `gitnexus_rename` which understands the call graph.
- NEVER commit changes without running `gitnexus_detect_changes()` to check affected scope.

## Resources

| Resource                                                | Use for                                  |
| ------------------------------------------------------- | ---------------------------------------- |
| `gitnexus://repo/BankFlow-microservices/context`        | Codebase overview, check index freshness |
| `gitnexus://repo/BankFlow-microservices/clusters`       | All functional areas                     |
| `gitnexus://repo/BankFlow-microservices/processes`      | All execution flows                      |
| `gitnexus://repo/BankFlow-microservices/process/{name}` | Step-by-step execution trace             |

## CLI

| Task                                         | Read this skill file                                        |
| -------------------------------------------- | ----------------------------------------------------------- |
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus/gitnexus-exploring/SKILL.md`       |
| Blast radius / "What breaks if I change X?"  | `.claude/skills/gitnexus/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?"             | `.claude/skills/gitnexus/gitnexus-debugging/SKILL.md`       |
| Rename / extract / split / refactor          | `.claude/skills/gitnexus/gitnexus-refactoring/SKILL.md`     |
| Tools, resources, schema reference           | `.claude/skills/gitnexus/gitnexus-guide/SKILL.md`           |
| Index, status, clean, wiki CLI commands      | `.claude/skills/gitnexus/gitnexus-cli/SKILL.md`             |

<!-- gitnexus:end -->
