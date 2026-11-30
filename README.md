# Schedula — Production-Style Appointment Scheduling SaaS

> A modern, service-driven appointment booking application inspired by Calendly, engineered with a modular monolith architecture using **Next.js**, **Aiven PostgreSQL**, **Aiven Valkey**, and **Aiven Kafka**.

---

## ✦ Key Highlights & Architectural Principles

- **Modular Monolith Architecture**: Built as a single Next.js application with domain-isolated business services (Auth, User, AppointmentType, Availability, Booking, Valkey, Kafka).
- **Strictly No Microservices or Containerization Overkill**: No Dockerfiles or distributed container clusters; background workers run as lightweight Node.js processes within the same repository.
- **Relational Source of Truth (Aiven PostgreSQL)**: 10 normalized tables with Prisma ORM, atomic transactions, and zero risk of double booking.
- **Microsecond Availability & Concurrency Guard (Aiven Valkey)**: Redis-compatible caching for dynamic slots, atomic checkout slot locking (`schedula:lock:slot:*`), API rate limiting, and idempotency protection.
- **Asynchronous Event-Driven Messaging (Aiven Kafka)**: Transactional Outbox pattern publishing domain events to Kafka topics `appointment-created` and `appointment-cancelled`, consumed by the `notification-service` consumer group.
- **Minimalist Black-and-White Aesthetic**: Swiss-style high-contrast monochrome design, clean typography, generous whitespace, zero gradients, and zero box-shadows.
- **Persistent Theme Toggle**: Switch effortlessly between Dark Mode and Light Mode with instant flash-free persistence via `localStorage`.
- **Hidden Admin Console**: Double-clicking the top-left **Schedula** logo opens the comprehensive Admin Console to inspect data collections, test PostgreSQL connectivity, and monitor backend infrastructure.

---

## ✦ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS (monochrome system), Lucide Icons |
| **Backend** | Next.js Route Handlers, Node.js, Zod 3, Jose (JWT sessions), bcryptjs |
| **Primary Database** | **Aiven PostgreSQL** with Prisma ORM 6 |
| **Caching & Locking** | **Aiven Valkey** (ioredis client, TLS rediss:// support, atomic lua scripts) |
| **Event Broker** | **Aiven Kafka** (KafkaJS with SSL/TLS certificates and SASL_SSL support) |
| **Background Workers**| Independent Node.js processes: `outbox-publisher` & `notification-consumer` |

---

## ✦ Database Schema (10 Normalized Relational Tables)

1. `users` — Host accounts with secure password hashing and roles.
2. `user_profiles` — Public profile details, booking handle (`username`), timezone, buffer minutes, and advance notice windows.
3. `appointment_types` — Meeting offerings (e.g., *Student Mentoring 30m*, *Technical Consultation 45m*), duration, location type, and status.
4. `availability_rules` — Weekly recurring host hours per weekday (Mon–Sun).
5. `availability_breaks` — Daily break intervals (e.g., lunch breaks).
6. `unavailable_dates` — Specific date blocks, vacations, or conference overrides.
7. `bookings` — Confirmed and pending guest bookings with timezone-aware start and end timestamps.
8. `booking_history` — Comprehensive audit trail of status transitions (`CONFIRMED`, `COMPLETED`, `CANCELLED`).
9. `notification_logs` — Structured records of dispatched emails and notices.
10. `outbox_events` — Transactional outbox records ensuring reliable event delivery to Kafka.

---

## ✦ Aiven Valkey Key Conventions & TTLs

| Purpose | Key Pattern | TTL | Behavior |
|---|---|---|---|
| **Dynamic Slot Cache** | `schedula:avail:{hostId}:{date}:{duration}` | 600s (10m) | Flushed automatically on new bookings or schedule updates |
| **Temporary Slot Lock** | `schedula:lock:slot:{hostId}:{startEpoch}` | 180s (3m) | Atomic `SET NX EX` to prevent concurrent checkout conflicts |
| **Host Profile Cache** | `schedula:profile:{username}` | 3600s (1h) | Cached public host details |
| **API Rate Limiter** | `schedula:ratelimit:booking:{ip}` | 60s | Max 20 booking submissions per minute |
| **Idempotency Key** | `schedula:idemp:{key}` | 3600s (1h) | Prevents duplicate booking creation on network retries |

---

## ✦ Aiven Kafka Event Contracts & Topics

### Topics:
- `appointment-created`: Dispatched when a booking is confirmed in PostgreSQL.
- `appointment-cancelled`: Dispatched when an appointment is cancelled by host or guest.

### Consumer Group:
- `notification-service`: Consumes events, sends email notifications, and writes audit records to `notification_logs`.

---

## ✦ Admin Console (Double-Click Logo)

To open the Schedula Admin Console:
1. Double-click the **Schedula** logo in the top-left corner on the home page, login page, or host dashboard.
2. The modal terminal provides three dedicated tabs:
   - **Data Collections**: Live table browser and record inspector for all 10 database collections.
   - **PostgreSQL Setup**: Real-time connection tester measuring latency, querying server version, database name, and active user.
   - **Backend & Kafka Config**: Health status for PostgreSQL, Valkey latency, Kafka brokers, topics, and cache flush controls.

---

## ✦ Getting Started

### 1. Environment Configuration

Copy `.env.example` to `.env` and fill in your Aiven service credentials:

```bash
cp .env.example .env
```

```env
# Aiven PostgreSQL
DATABASE_URL="postgresql://avnadmin:your-password@postgres-your-project.aivencloud.com:15432/defaultdb?sslmode=require"

# Aiven Valkey
VALKEY_URL="rediss://default:your-password@valkey-your-project.aivencloud.com:15433"

# Aiven Kafka
KAFKA_BROKERS="kafka-your-project.aivencloud.com:15434"
KAFKA_CLIENT_ID="schedula-app"
KAFKA_GROUP_ID="notification-service"

# Aiven Kafka SSL Certificates (Download from Aiven Console)
KAFKA_CA_CERT_PATH="./certs/ca.pem"
KAFKA_ACCESS_CERT_PATH="./certs/service.cert"
KAFKA_ACCESS_KEY_PATH="./certs/service.key"

# App & Auth
JWT_SECRET="your-32-char-secure-secret-key"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 2. Database Migration & Seed

Push the schema to your Aiven PostgreSQL instance and populate realistic demo data:

```bash
# Push Prisma schema to PostgreSQL
npm run prisma:push

# Seed demo host (Dr. Charan Kumar), availability schedules, and sample bookings
npm run db:seed
```

### 3. Run Application

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Run Background Workers (Optional / Production)

In separate terminal tabs:

```bash
# Outbox Publisher (Polls outbox_events and publishes to Kafka)
npm run worker:outbox

# Notification Consumer (Consumes from appointment-created and appointment-cancelled)
npm run worker:notifications
```

---

## ✦ Demo Credentials

- **Host Email**: `charan@schedula.io`
- **Password**: `password123`
- **Public Booking Page**: `http://localhost:3000/book/charan`
