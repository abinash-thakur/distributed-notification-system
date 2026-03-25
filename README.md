# Distributed Notification System

Implementation scaffold derived from the HLD and LLD documents in this repository. The codebase uses NestJS as the application framework, BullMQ for asynchronous job processing, Redis as the queue backend, and PostgreSQL for persistence.

## What is included

- Notification ingestion API with validation
- User preference filtering before queueing
- Per-channel BullMQ queues with priority-based job ordering
- Retry handling with exponential backoff
- Dead-letter queue routing after max retries
- TypeORM entities for users, notifications, preferences, and delivery logs
- Provider adapter layer for Email, SMS, and Push channels
- Worker processors for each channel
- Unit tests for the core service behavior

## Project structure

```text
frontend/
    src/
src/
    modules/
        notification/
        preference/
        user/
    providers/
    queues/
    workers/
```

## Local setup

1. Copy `.env.example` to `.env`.
2. Start infrastructure with `docker compose up -d`.
3. Install dependencies with `npm install`.
4. Start the API with `npm run start:dev`.
5. Start workers with `npm run start:worker`.
6. Install frontend dependencies with `cd frontend && npm install`.
7. Start the frontend UI with `npm run ui:dev`.
8. Open Swagger UI at `http://localhost:3000/docs`.
9. Open the frontend UI at `http://localhost:3001`.

## API example

`POST /api/notifications`

```json
{
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "channels": ["EMAIL", "SMS"],
    "message": "Your OTP is 123456",
    "priority": "HIGH",
    "requestId": "otp-2026-03-24-001"
}
```

`POST /api/users`

```json
{
    "email": "abinash@example.com",
    "phoneNumber": "+919876543210",
    "pushToken": "firebase-device-token"
}
```

`PUT /api/preferences/:userId`

```json
{
    "emailEnabled": true,
    "smsEnabled": true,
    "pushEnabled": false
}
```

Additional API routes now available:

- `GET /api/users/:id`
- `GET /api/preferences/:userId`
- `PUT /api/preferences/:userId`
- `POST /api/notifications`
- `GET /api/notifications/request/:requestId`
- `GET /api/notifications/user/:userId`

## Swagger

Swagger UI is available at:

`GET /docs`

OpenAPI JSON is available at:

`GET /docs-json`

## Frontend UI

The repository now includes a Next.js dashboard in [frontend/package.json](/home/abinash/Projects/distributed-notification-system/frontend/package.json) that implements the current APIs:

- create and fetch a user
- create and fetch preferences
- send a notification
- query notifications by request id
- query notifications by user id

Useful commands:

- `npm run ui:dev`
- `npm run ui:build`
- `npm run ui:start`

## Assumptions used while implementing

- The HLD mentions priority queues while the LLD also emphasizes separate queues per channel. This implementation uses separate queues per channel and BullMQ priority values inside each queue.
- Idempotency is enforced per `requestId + channel`, which avoids collisions when one request fan-outs to multiple delivery channels.
- Provider classes are stubs for SES/Twilio/Firebase integrations and are ready to be replaced with real SDK calls.

## Next steps

- Add a real JWT auth guard and API rate limiting middleware
- Replace `synchronize: true` with TypeORM migrations
- Integrate real provider SDKs and a circuit breaker
- Add integration tests against Redis and PostgreSQL
