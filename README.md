# BankFlow Microservices

BankFlow is a full-stack banking MVP built with an Angular frontend and a Spring Boot microservices backend. It covers authentication, account ownership, deposits, withdrawals, transfers, fraud review, audit logging, gateway routing, and PostgreSQL persistence.

This project is for learning and portfolio use. It is not a production banking system.

## Architecture

Frontend:

- `frontend/` - Angular 21 app with protected USER and ADMIN routes.
- Local API calls go through `/api` and are proxied to the gateway at `http://localhost:8085`.

Backend:

- `backend/bankflow-common` - shared API response wrappers and base exceptions.
- `backend/identity-service` - registration, login, JWT, current-user API on port `8080`.
- `backend/account-service` - account creation, ownership checks, balance updates, admin account controls on port `8081`.
- `backend/ledger-service` - deposits, withdrawals, transfers, transaction history, idempotency on port `8082`.
- `backend/fraud-service` - transfer risk assessment and admin fraud alert review on port `8083`.
- `backend/audit-service` - audit log recording and admin audit log review on port `8084`.
- `backend/gateway-service` - Spring Cloud Gateway MVC routes and rate limiting on port `8085`.
- `nginx` - Docker Compose edge proxy on port `80`, forwarding to the gateway.

Persistence:

- PostgreSQL 16 via Docker Compose.
- Flyway migrations live under each service's `src/main/resources/db/migration`.
- The PostgreSQL init scripts create one database per backend service.

Observability:

- Prometheus scrapes Spring Boot actuator metrics from `/actuator/prometheus`.
- Grafana is provisioned with Prometheus as the default datasource.
- OpenTelemetry traces are exported to an OpenTelemetry Collector.
- The collector exports traces to both Jaeger and Tempo.

## Key API Notes

- Frontend traffic should use the gateway: `http://localhost:8085/api/...`.
- Money mutation requests must include `Idempotency-Key`:
  - `POST /api/transactions/deposit`
  - `POST /api/transactions/withdraw`
  - `POST /api/transactions/transfer`
- Common response wrappers come from `bankflow-common`:
  - `ApiResponse`
  - `ApiErrorResponse`
  - `PageMetadata`
  - `PaginatedApiResponse`
- Shared response and exception classes are imported as `com.bankflow.common.*`; service-to-service behavior still communicates over HTTP clients.

## Prerequisites

- Java 21
- Docker and Docker Compose
- Node.js LTS for Angular 21
- npm

Node.js odd-numbered releases are not recommended for Angular builds. Use an LTS release if `npm run build` aborts before diagnostics.

## Run With Docker Compose

From the repository root:

```bash
docker compose up --build
```

Useful URLs:

- Frontend dev server, when started separately: `http://localhost:4200`
- NGINX edge proxy: `http://localhost`
- Gateway: `http://localhost:8085`
- Identity service: `http://localhost:8080`
- Account service: `http://localhost:8081`
- Ledger service: `http://localhost:8082`
- Fraud service: `http://localhost:8083`
- Audit service: `http://localhost:8084`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000` with `admin` / `admin`
- Jaeger UI: `http://localhost:16686`
- Tempo API: `http://localhost:3200`

## Run Locally

Start PostgreSQL only:

```bash
docker compose up postgres
```

Run all backend tests:

```bash
cd backend
./mvnw test
```

Run one backend service:

```bash
cd backend
./mvnw -pl gateway-service spring-boot:run
```

For a full local backend without Compose service containers, start the services in separate terminals:

```bash
cd backend
./mvnw -pl identity-service spring-boot:run
./mvnw -pl account-service spring-boot:run
./mvnw -pl ledger-service spring-boot:run
./mvnw -pl fraud-service spring-boot:run
./mvnw -pl audit-service spring-boot:run
./mvnw -pl gateway-service spring-boot:run
```

Run the frontend:

```bash
cd frontend
npm install
npm start
```

## Tests

Backend:

```bash
cd backend
./mvnw test
```

Frontend:

```bash
cd frontend
npm test -- --watch=false
npx tsc -p tsconfig.app.json --noEmit
npm run build
```

## API Documentation

Each Spring Boot service exposes OpenAPI when running:

- Gateway Swagger UI: `http://localhost:8085/swagger-ui.html`
- Identity Swagger UI: `http://localhost:8080/swagger-ui.html`
- Account Swagger UI: `http://localhost:8081/swagger-ui.html`
- Ledger Swagger UI: `http://localhost:8082/swagger-ui.html`
- Fraud Swagger UI: `http://localhost:8083/swagger-ui.html`
- Audit Swagger UI: `http://localhost:8084/swagger-ui.html`

Use the JWT returned by `/api/auth/login` as a Bearer token for protected routes.

## Development Rules

- Keep business logic in service classes, not controllers.
- Do not expose JPA entities from controllers.
- Use `BigDecimal` for money in Java.
- Never trust `userId` from frontend requests.
- USER routes must enforce ownership.
- ADMIN routes must require ADMIN role.
- Balance changes must be transactional and idempotent where applicable.
- Inter-service calls should use HTTP clients, not direct imports of another service's domain classes.
- Shared response and exception types belong in `bankflow-common`.
