# 📢 Distributed Notification System - LLD

## 🚀 Overview
This document defines the low-level design for implementing a distributed notification system using **NestJS + BullMQ + Redis**.

---

## 📁 Project Structure

src/
  ├── modules/
  │    ├── notification/
  │    ├── user/
  │    ├── preference/
  │
  ├── queues/
  │    ├── queue.module.ts
  │    ├── queue.service.ts
  │
  ├── workers/
  │    ├── email.worker.ts
  │    ├── sms.worker.ts
  │    ├── push.worker.ts
  │
  ├── providers/
  │    ├── email.provider.ts
  │    ├── sms.provider.ts
  │    ├── push.provider.ts

---

## 🧩 Core Entities

### Notification Entity

- id: string
- userId: string
- channel: EMAIL | SMS | PUSH
- status: PENDING | SENT | FAILED
- priority: HIGH | MEDIUM | LOW
- payload: JSON
- createdAt: Date

---

## 📦 DTO

### SendNotificationDto

- userId: string
- channels: string[]
- message: string
- priority: number
- requestId: string

---

## ⚙️ Queue Configuration

- attempts: 5
- backoff: exponential
- removeOnComplete: true
- removeOnFail: false

---

## 🔥 Core Services

### NotificationService

Responsibilities:
- Validate request
- Filter channels based on preferences
- Assign priority
- Push job to queue

---

### QueueService

Responsibilities:
- Add job to BullMQ
- Handle job options (priority, delay, retries)

---

## 🔄 Job Structure

Job Payload:
{
    requestId: string,
    userId: string,
    channel: string,
    message: string,
    priority: number
}

---

## 👷 Workers

### EmailWorker
- Consumes email jobs
- Calls email provider
- Handles failure

### SMSWorker
- Sends SMS

### PushWorker
- Sends push notifications

---

## ❌ Dead Letter Queue (DLQ)

- Separate queue for failed jobs
- Triggered after max retries

Flow:
Worker Failure → Max Attempts → Move to DLQ

---

## 🔁 Retry Strategy

- Exponential backoff
- Max attempts: 3–5

---

## ⚡ Idempotency

- Use requestId as jobId
- Prevent duplicate processing

---

## 🚦 Rate Limiting

- Limit jobs per second per worker
- Protect external APIs

---

## 🔌 Provider Interface (Adapter Pattern)

NotificationProvider:
- send(payload): Promise<void>

Implementations:
- EmailProvider
- SmsProvider
- PushProvider

---

## 🧠 Error Handling

- Try-catch inside workers
- Log failures
- Push to DLQ

---

## 📊 Logging & Monitoring

- Job lifecycle events
- Failure logs
- Queue metrics

---

## 🔐 Security

- JWT authentication
- Input validation
- Rate limiting

---

## 🧪 Testing Strategy

- Unit tests (services)
- Integration tests (queue + worker)
- Load testing

---

## 🚀 Scalability

- Multiple worker instances
- Separate queues per channel
- Redis cluster

---

## 🔥 Future Enhancements

- Circuit breaker
- Outbox pattern (for reliability)
- Multi-tenant support
- Notification templates

---

## 📌 Conclusion

This LLD provides a modular and scalable implementation using:
- NestJS (structure)
- BullMQ (queue)
- Redis (storage)

Ensuring:
- Async processing
- Fault tolerance
- High scalability
