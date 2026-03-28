# MediCare HMS — Developer Documentation

A full-stack Hospital Management System (HMS) built as a cross-platform Expo mobile app
(iOS, Android, Web) backed by an Express REST API and a PostgreSQL database.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Repository Structure](#2-repository-structure)
3. [Technology Stack](#3-technology-stack)
4. [Getting Started (Local Setup)](#4-getting-started-local-setup)
5. [Environment Variables & Secrets](#5-environment-variables--secrets)
6. [Database Schema](#6-database-schema)
7. [Backend (API Server)](#7-backend-api-server)
8. [Frontend (Mobile App)](#8-frontend-mobile-app)
9. [API Integration Layer](#9-api-integration-layer)
10. [Authentication & Authorization](#10-authentication--authorization)
11. [Role-Based Access Control](#11-role-based-access-control)
12. [API Endpoint Reference](#12-api-endpoint-reference)
13. [Adding New Features](#13-adding-new-features)
14. [Common Issues & Debugging](#14-common-issues--debugging)
15. [Demo Credentials](#15-demo-credentials)

---

## 1. Project Overview

MediCare HMS serves two types of users from the same app:

| User Type | What they can do |
|-----------|-----------------|
| **Patient** | View appointments, book appointments, view medical records, manage profile |
| **Staff / Admin** | Dashboard stats, manage all appointments (confirm/reschedule/cancel), view patient list + detail, view doctor schedules |

Registration always creates a **patient** account. Staff and admin accounts must be
created directly in the database (see seeding below).

---

## 2. Repository Structure

This is a **pnpm monorepo** managed with workspaces. All packages live under the
workspace root.

```
/
├── artifacts/
│   ├── api-server/          ← Express REST API (this package)
│   │   ├── src/
│   │   │   ├── index.ts         Entry point — reads PORT, starts HTTP server
│   │   │   ├── app.ts           Express app setup (CORS, JSON, Pino logger, router)
│   │   │   ├── lib/
│   │   │   │   ├── auth.ts      JWT middleware: requireAuth, requireRole
│   │   │   │   └── logger.ts    Pino structured logger
│   │   │   └── routes/
│   │   │       ├── index.ts     Mounts all route modules under /api
│   │   │       ├── auth.ts      /auth/login, /auth/register, /auth/logout, /auth/me
│   │   │       ├── patients.ts  /patients (list, get, upsert)
│   │   │       ├── doctors.ts   /doctors (list, get, schedule)
│   │   │       ├── appointments.ts  /appointments (list, get, create, update)
│   │   │       ├── medical-records.ts  /medical-records (list, create)
│   │   │       ├── dashboard.ts  /dashboard/stats
│   │   │       └── health.ts    /healthz
│   │   ├── build.mjs            esbuild bundle script (outputs to dist/)
│   │   ├── DEVELOPER.md         ← You are here
│   │   └── package.json
│   │
│   └── mobile/              ← Expo React Native app
│       ├── app/                 Expo Router file-based routing
│       │   ├── _layout.tsx      Root layout (QueryClient, AuthProvider, fonts)
│       │   ├── index.tsx        Redirects to /(auth)/login
│       │   ├── (auth)/          Auth group — login & register screens
│       │   ├── (patient)/       Patient tab group (Home, Appointments, Records, Profile, Book)
│       │   └── (staff)/         Staff tab group (Dashboard, Appointments, Patients, Profile,
│       │                         PatientDetail, DoctorSchedule)
│       ├── components/
│       │   ├── ui/              Primitive UI components (Button, Input, Card, Badge, Skeleton)
│       │   ├── AppointmentCard.tsx
│       │   ├── DoctorCard.tsx
│       │   └── StatCard.tsx
│       ├── constants/
│       │   └── colors.ts        Light/dark theme color tokens
│       ├── context/
│       │   └── AuthContext.tsx  Auth state, token storage, login/logout logic
│       └── package.json
│
└── lib/
    ├── db/                  ← Drizzle ORM schema + database client
    │   ├── src/
    │   │   ├── index.ts         Exports db client and all tables
    │   │   └── schema/index.ts  Drizzle table definitions + Zod insert schemas
    │   └── drizzle.config.ts
    │
    ├── api-spec/            ← Single source of truth for the API contract
    │   ├── openapi.yaml         OpenAPI 3.1 specification
    │   └── orval.config.ts      Codegen config (Orval)
    │
    ├── api-client-react/    ← Generated TypeScript + React Query client
    │   └── src/
    │       ├── custom-fetch.ts  Fetch wrapper (injects auth token, sets base URL)
    │       ├── generated/api.ts Generated hooks + functions (DO NOT EDIT MANUALLY)
    │       └── index.ts         Public exports
    │
    └── api-zod/             ← Generated Zod validation schemas
        └── src/generated/   Generated from openapi.yaml (DO NOT EDIT MANUALLY)
```

---

## 3. Technology Stack

### Backend
| Tool | Purpose |
|------|---------|
| **Node.js + TypeScript** | Runtime and language |
| **Express 5** | HTTP server and routing |
| **Drizzle ORM** | Type-safe SQL query builder |
| **PostgreSQL** | Primary database (Replit managed) |
| **jsonwebtoken** | JWT creation and verification |
| **bcryptjs** | Password hashing (bcrypt, cost 10) |
| **Pino** | Structured JSON logging |
| **esbuild** | TypeScript bundler (outputs ESM to `dist/`) |

### Frontend
| Tool | Purpose |
|------|---------|
| **Expo SDK 53** | Cross-platform React Native framework |
| **Expo Router 6** | File-based navigation (like Next.js for mobile) |
| **React Query (TanStack Query v5)** | Server state, caching, loading/error states |
| **AsyncStorage** | Persistent JWT token storage on device |
| **expo-blur / expo-symbols** | iOS-native visual effects and SF Symbols |
| **@expo/vector-icons (Feather)** | Cross-platform icon set |
| **Inter font** | Typography (weights 400/500/600/700) |

### Code Generation
| Tool | Purpose |
|------|---------|
| **Orval** | Generates React Query hooks + Zod schemas from OpenAPI spec |

---

## 4. Getting Started (Local Setup)

### Prerequisites
- Node.js 20+
- pnpm 9+
- A PostgreSQL database (the `DATABASE_URL` secret must be set)

### Install dependencies
```bash
pnpm install
```

### Push the database schema
```bash
pnpm --filter @workspace/db run db:push
```
This uses Drizzle Kit to sync the schema from `lib/db/src/schema/index.ts` to the
connected PostgreSQL database. It is safe to run repeatedly.

### Seed demo data
The project does not yet have an automated seed script. Use the database console or a
PostgreSQL client to insert staff/admin users:

```sql
-- Insert an admin user (password = "password123", bcrypt hash below)
INSERT INTO users (name, email, password_hash, role, phone)
VALUES ('Admin User', 'admin@medicare.com',
        '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', NULL);

-- Insert a doctor user
INSERT INTO users (name, email, password_hash, role, phone)
VALUES ('Dr. Johnson', 'dr.johnson@medicare.com',
        '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'staff', NULL);

-- Then insert the doctor profile row (replace user_id with actual id from above)
INSERT INTO doctors (user_id, specialization, qualification, experience, available_days, available_hours, consultation_fee)
VALUES (<user_id>, 'General Medicine', 'MBBS, MD', 10, 'Mon-Fri', '09:00-17:00', '150');
```

### Start the development servers
```bash
# In separate terminals:
pnpm --filter @workspace/api-server run dev   # API on port assigned by Replit
pnpm --filter @workspace/mobile run dev       # Expo Metro bundler
```

### Regenerate the API client after OpenAPI changes
```bash
pnpm --filter @workspace/api-spec run codegen
```
This re-generates `lib/api-client-react/src/generated/api.ts` and all Zod types under
`lib/api-zod/src/generated/`. After running this, you must rebuild the libs:
```bash
pnpm --filter @workspace/api-client-react run build
pnpm --filter @workspace/api-zod run build
```

---

## 5. Environment Variables & Secrets

| Variable | Where set | Description |
|----------|-----------|-------------|
| `JWT_SECRET` | Replit Secrets | Required. Signs and verifies all JWTs. The server throws at startup if absent. Minimum 32 random characters recommended. |
| `DATABASE_URL` | Replit Secrets | PostgreSQL connection string. Used by Drizzle ORM. |
| `PORT` | Set by Replit runtime | HTTP port the Express server listens on. Throws at startup if absent. |
| `EXPO_PUBLIC_DOMAIN` | Mobile env | Base domain for API calls (e.g. `yourapp.replit.dev`). Set at build time in the Expo workflow command. |
| `REPLIT_DEV_DOMAIN` | Replit runtime | Injected automatically by Replit. Used as `EXPO_PUBLIC_DOMAIN`. |

---

## 6. Database Schema

Defined in `lib/db/src/schema/index.ts` using Drizzle ORM.

### `users` — Core identity table
```
id            serial PRIMARY KEY
name          text NOT NULL
email         text NOT NULL UNIQUE
password_hash text NOT NULL
role          text NOT NULL  -- "patient" | "staff" | "admin"
phone         text
created_at    timestamp DEFAULT now()
```

### `patients` — Extended patient profile (1:1 with users where role=patient)
```
id                  serial PRIMARY KEY
user_id             integer FK → users.id
date_of_birth       date
gender              text  -- "male" | "female" | "other"
blood_type          text
address             text
emergency_contact   text
allergies           text
created_at          timestamp DEFAULT now()
```

### `doctors` — Doctor profile (1:1 with users where role=staff)
```
id               serial PRIMARY KEY
user_id          integer FK → users.id
specialization   text NOT NULL
qualification    text
experience       integer  -- years
available_days   text     -- e.g. "Mon-Fri"
available_hours  text     -- e.g. "09:00-17:00"
consultation_fee text
created_at       timestamp DEFAULT now()
```

### `appointments`
```
id                serial PRIMARY KEY
patient_id        integer FK → patients.id
doctor_id         integer FK → doctors.id
appointment_date  date NOT NULL
appointment_time  text NOT NULL  -- e.g. "10:00"
status            text           -- "pending" | "confirmed" | "cancelled" | "completed"
reason            text
notes             text
created_at        timestamp DEFAULT now()
```

### `medical_records`
```
id           serial PRIMARY KEY
patient_id   integer FK → patients.id
doctor_id    integer FK → doctors.id
diagnosis    text NOT NULL
prescription text
notes        text
record_date  date NOT NULL
created_at   timestamp DEFAULT now()
```

### Key relationships
```
users (1) ──── (1) patients
users (1) ──── (1) doctors
patients (1) ── (N) appointments
doctors  (1) ── (N) appointments
patients (1) ── (N) medical_records
doctors  (1) ── (N) medical_records
```

> **Schema changes:** Edit `lib/db/src/schema/index.ts`, then run `pnpm --filter @workspace/db run db:push` to apply. Never write raw SQL migrations manually.

---

## 7. Backend (API Server)

### Entry point flow
```
index.ts
  └── reads PORT → starts Express on that port
      app.ts
        ├── Pino HTTP logger middleware
        ├── CORS (allows all origins in development)
        ├── express.json() body parser
        └── mounts all routes under /api
            routes/index.ts
              ├── /healthz       → health.ts
              ├── /auth/*        → auth.ts
              ├── /patients/*    → patients.ts
              ├── /doctors/*     → doctors.ts
              ├── /appointments/* → appointments.ts
              ├── /medical-records/* → medical-records.ts
              └── /dashboard/*   → dashboard.ts
```

### Auth middleware (`src/lib/auth.ts`)

Two exported middleware functions:

**`requireAuth`** — Validates the `Authorization: Bearer <token>` header, decodes the JWT,
and attaches `req.user = { userId, role }` to the request. Returns 401 on failure.

**`requireRole(...roles)`** — Must be used after `requireAuth`. Returns 403 if
`req.user.role` is not in the allowed list.

```typescript
// Example: staff/admin only endpoint
router.get("/patients", requireAuth, requireRole("staff", "admin"), async (req, res) => { ... });

// Example: any authenticated user
router.get("/appointments", requireAuth, async (req, res) => { ... });
```

### Route logic patterns

#### Patient self-scoping
Routes that serve both patients and staff scope data automatically:

```typescript
if (user.role === "patient") {
  // Look up the patient row for this user and restrict to own data
  const [patientRow] = await db.select().from(patientsTable)
    .where(eq(patientsTable.userId, user.userId)).limit(1);
  if (!patientRow) { res.json([]); return; }
  ownPatientId = patientRow.id;
}
// staff/admin: ownPatientId stays null → full access
```

#### Enrichment pattern (N+1)
Many endpoints join user names onto appointments/records after fetching:
```typescript
const enriched = await Promise.all(
  records.map(async (r) => {
    const [patient] = await db.select({ name: usersTable.name })...
    const [doctor]  = await db.select({ name: usersTable.name })...
    return { ...r, patientName: patient?.name ?? "", doctorName: doctor?.name ?? "" };
  })
);
```
> **Performance note:** This is an N+1 query pattern. For production at scale, replace
> with a single JOIN query or a batch lookup.

### Building and running

Development (TypeScript compiled in watch mode):
```bash
pnpm run dev   # runs: export NODE_ENV=development && pnpm build && pnpm start
```

Production build:
```bash
pnpm run build  # esbuild bundles src/ → dist/index.mjs
pnpm run start  # node --enable-source-maps ./dist/index.mjs
```

---

## 8. Frontend (Mobile App)

### Navigation structure (Expo Router)

Expo Router uses the file system as the route tree. Route groups `(groupName)` are
invisible in the URL — they only provide layout nesting.

```
app/
├── _layout.tsx          Root layout: wraps everything in QueryClientProvider + AuthProvider
│                        Loads Inter fonts. Sets up ErrorBoundary.
├── index.tsx            Entry redirect: sends to /(auth)/login always
│
├── (auth)/
│   ├── _layout.tsx      Stack layout (no header)
│   ├── login.tsx        Login screen
│   └── register.tsx     Registration screen (patient only)
│
├── (patient)/           Shown after patient login
│   ├── _layout.tsx      Tabs layout: Home | Appointments | Records | Profile
│   │                    book.tsx hidden from tabs (href: null)
│   ├── index.tsx        Home: upcoming appointments + quick actions
│   ├── appointments.tsx List of all patient appointments
│   ├── book.tsx         Appointment booking flow (navigated to from Home)
│   ├── records.tsx      Medical records list
│   └── profile.tsx      Patient profile + logout
│
└── (staff)/             Shown after staff/admin login
    ├── _layout.tsx      Tabs layout: Dashboard | Appointments | Patients | Profile
    │                    patient-detail.tsx and doctor-schedule.tsx hidden (href: null)
    ├── index.tsx        Dashboard: stats cards + recent appointments
    ├── appointments.tsx All appointments + reschedule/confirm/cancel actions
    ├── patients.tsx     Patient search list
    ├── patient-detail.tsx  Patient profile + appointment history (stack screen)
    ├── doctor-schedule.tsx Doctor's daily schedule (stack screen)
    └── profile.tsx      Staff profile + logout
```

### Auth flow

```
app/index.tsx
  ↓  (always)
/(auth)/login.tsx
  ↓  on successful login
  ├─ role === "patient"  →  /(patient)   (home tab)
  └─ role === "staff" | "admin"  →  /(staff)   (dashboard tab)
```

Each tab group's `_layout.tsx` also performs a redirect guard:
- `(patient)/_layout.tsx`: if `user.role !== "patient"` → redirect to `/(staff)`
- `(staff)/_layout.tsx`: if `user.role === "patient"` → redirect to `/(patient)`

### AuthContext (`context/AuthContext.tsx`)

The `AuthProvider` component manages:

| State | Description |
|-------|-------------|
| `user` | Parsed user object (`{ id, name, email, role, phone, createdAt }`) |
| `token` | Raw JWT string |
| `isLoading` | True while reading AsyncStorage on first mount |
| `isAuthenticated` | `!!token && !!user` |

**Key functions:**
- `login(token, user)` — Persists token + user to AsyncStorage, sets state
- `logout()` — Calls `POST /api/auth/logout`, clears AsyncStorage, resets state

**Token injection:** At module load time, `setAuthTokenGetter` registers an async
function that reads the JWT from AsyncStorage. The generated API client calls this
getter before every request.

**Base URL:** Set once at module load from `process.env.EXPO_PUBLIC_DOMAIN`:
```typescript
if (process.env.EXPO_PUBLIC_DOMAIN) {
  setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);
}
```

### UI components (`components/ui/`)

| Component | Props | Notes |
|-----------|-------|-------|
| `Button` | `label`, `onPress`, `variant`, `size`, `loading`, `fullWidth` | Variants: primary, secondary, outline, ghost, danger |
| `Input` | `label`, `value`, `onChangeText`, `leftIcon`, `error`, `secureTextEntry` | Feather icon name for `leftIcon` |
| `Card` | `children`, `style`, `onPress` | Accepts `StyleProp<ViewStyle>` |
| `Badge` | `label`, `variant` | Variants: success, warning, danger, info, default |
| `SkeletonCard` | none | Loading placeholder |

### Colors (`constants/colors.ts`)

```typescript
Colors.primary      // #0D6EFD  — healthcare blue, used for CTAs
Colors.success      // #198754
Colors.warning      // #FFC107
Colors.danger       // #DC3545
Colors.info         // #0DCAF0
Colors.muted        // #6C757D
Colors.light        // { background, card, text, textSecondary, textTertiary, border, ... }
Colors.dark         // same shape as light, dark theme values
```

Use `useColorScheme()` to pick the right theme:
```typescript
const isDark = useColorScheme() === "dark";
const theme = isDark ? Colors.dark : Colors.light;
```

### Safe area and platform guards

- Never use hardcoded padding for top/bottom — always use `useSafeAreaInsets()`
- For web, add extra top padding: `insets.top + (Platform.OS === "web" ? 67 : 0)`
- Do NOT render `SymbolView` on Android/web — check `Platform.OS === "ios"` and fall
  back to Feather icons

---

## 9. API Integration Layer

### How it works end-to-end

```
openapi.yaml  ──(orval codegen)──►  lib/api-client-react/src/generated/api.ts
                                          │
                                    Generated React Query hooks
                                    (useLogin, useListAppointments, etc.)
                                          │
                                    custom-fetch.ts
                                    (injects Authorization header + base URL)
                                          │
                                    HTTP → Express /api/*
```

### Using generated hooks in screens

**Query hooks** (data fetching):
```typescript
import { useListAppointments } from "@workspace/api-client-react";

const { data, isLoading, error } = useListAppointments({ status: "pending" });
```

**Mutation hooks** (write operations):
```typescript
import { useUpdateAppointment } from "@workspace/api-client-react";

const mutation = useUpdateAppointment({
  mutation: {
    onSuccess: (data) => { /* navigate or show toast */ },
    onError: (err) => { Alert.alert("Error", err.message); },
  },
});

// Call it:
mutation.mutate({ id: appointmentId, data: { status: "confirmed" } });
```

**Conditional fetching** (when ID may not be available yet):
```typescript
import { getGetPatientQueryOptions } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

const { data: patient } = useQuery({
  ...getGetPatientQueryOptions(patientId),
  enabled: patientId > 0,   // disable until we have a real ID
});
```
> Use this pattern (spreading the options helper + adding `enabled`) whenever you need
> to conditionally fetch — it avoids the TypeScript error about missing `queryKey`.

### `custom-fetch.ts`

This is the central HTTP client. It:
1. Calls `getAuthToken()` (registered by AuthContext) to get the JWT
2. Prepends the base URL to every relative path
3. Attaches `Authorization: Bearer <token>` header
4. Parses JSON responses and throws typed errors on non-2xx status

Do not call `fetch` directly in screen code — always go through the generated hooks or
functions from `@workspace/api-client-react`.

### Adding a new API endpoint

1. **Add to `lib/api-spec/openapi.yaml`** — define the path, method, request/response schemas
2. **Run codegen:**
   ```bash
   pnpm --filter @workspace/api-spec run codegen
   pnpm --filter @workspace/api-client-react run build
   pnpm --filter @workspace/api-zod run build
   ```
3. **Implement the route** in `artifacts/api-server/src/routes/`
4. **Use the generated hook** in the mobile screen

---

## 10. Authentication & Authorization

### JWT structure

Every JWT contains:
```json
{
  "userId": 3,
  "role": "patient",
  "iat": 1711234567,
  "exp": 1711839367
}
```
Tokens expire after **7 days**. There is no refresh token mechanism — on expiry the user
must log in again.

### Password hashing

bcrypt with cost factor 10:
```typescript
const hash = await bcrypt.hash(plainText, 10);
const valid = await bcrypt.compare(plainText, hash);
```

### Login flow
```
POST /api/auth/login  { email, password }
  → find user by email
  → bcrypt.compare(password, user.passwordHash)
  → jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: "7d" })
  → return { token, user }
```

### Token storage on mobile
The JWT is stored in `AsyncStorage` under key `hms_auth_token`. On app launch,
AuthContext reads this key to restore the session without requiring a new login.

---

## 11. Role-Based Access Control

### Role definitions

| Role | Description |
|------|-------------|
| `patient` | Self-service: own appointments, own records, own profile |
| `staff` | Full appointment/record/patient management (typically doctors) |
| `admin` | Same as staff + user management (future) |

### Access matrix

| Endpoint | patient | staff | admin |
|----------|:-------:|:-----:|:-----:|
| `POST /auth/login` | ✓ | ✓ | ✓ |
| `POST /auth/register` | ✓ | — | — |
| `GET /auth/me` | ✓ | ✓ | ✓ |
| `POST /auth/logout` | ✓ | ✓ | ✓ |
| `GET /appointments` | own only | all | all |
| `POST /appointments` | own only | any patient | any patient |
| `PATCH /appointments/:id` | cancel only | full update | full update |
| `GET /patients` | — | ✓ | ✓ |
| `GET /patients/:id` | own only | ✓ | ✓ |
| `POST /patients` (upsert) | own only | — | — |
| `GET /doctors` | ✓ | ✓ | ✓ |
| `GET /doctors/:id` | ✓ | ✓ | ✓ |
| `GET /doctors/:id/schedule` | — | ✓ | ✓ |
| `GET /medical-records` | own only | all / by patient | all / by patient |
| `POST /medical-records` | — | doctors only | doctors only |
| `GET /dashboard/stats` | — | ✓ | ✓ |

### Appointment update rules (PATCH /appointments/:id)

- **Patient**: Can only set `status: "cancelled"`. Any attempt to change
  `appointmentDate`, `appointmentTime`, or `notes` is rejected with 403.
- **Staff / Admin**: Can change `status`, `appointmentDate`, `appointmentTime`, `notes`.

---

## 12. API Endpoint Reference

All routes are prefixed with `/api`.

### Auth

| Method | Path | Auth | Body / Params | Returns |
|--------|------|------|---------------|---------|
| POST | `/auth/login` | — | `{ email, password }` | `{ token, user }` |
| POST | `/auth/register` | — | `{ name, email, password, phone? }` | `{ token, user }` 201 |
| POST | `/auth/logout` | Bearer | — | `{ message }` |
| GET | `/auth/me` | Bearer | — | User object |

### Patients

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/patients` | Bearer + staff/admin | Query: `?search=` |
| GET | `/patients/:id` | Bearer | Patient can only get own record |
| POST | `/patients` | Bearer | Upsert own patient profile |

### Doctors

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/doctors` | Bearer | All doctors |
| GET | `/doctors/:id` | Bearer | Single doctor |
| GET | `/doctors/:id/schedule` | Bearer + staff/admin | Query: `?date=YYYY-MM-DD` |

### Appointments

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/appointments` | Bearer | Query: `?patientId=&doctorId=&status=&date=` |
| GET | `/appointments/:id` | Bearer | Patient can only get own |
| POST | `/appointments` | Bearer | Body: `{ doctorId, appointmentDate, appointmentTime, reason, patientId? }` |
| PATCH | `/appointments/:id` | Bearer | Patient: cancel only. Staff: full update |

### Medical Records

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/medical-records` | Bearer | Query: `?patientId=` |
| POST | `/medical-records` | Bearer + staff/admin | Requires caller to have a doctor row |

### Dashboard

| Method | Path | Auth | Returns |
|--------|------|------|---------|
| GET | `/dashboard/stats` | Bearer + staff/admin | `{ totalPatients, totalDoctors, todayAppointments, pendingAppointments, confirmedAppointments, completedAppointments }` |

### Health

| Method | Path | Auth | Returns |
|--------|------|------|---------|
| GET | `/healthz` | — | `{ status: "ok" }` |

---

## 13. Adding New Features

### Adding a new backend route

1. Create (or edit) a file in `artifacts/api-server/src/routes/`
2. Export a default Express Router from that file
3. Register it in `routes/index.ts`:
   ```typescript
   import myNewRouter from "./my-new-route";
   router.use(myNewRouter);
   ```
4. Update `lib/api-spec/openapi.yaml` with the new paths and schemas
5. Run codegen (see section 9)

### Adding a new mobile screen

1. Create a `.tsx` file in the appropriate route group:
   - Public: `app/(auth)/`
   - Patient-only: `app/(patient)/`
   - Staff-only: `app/(staff)/`

2. If the screen is NOT a tab (it is navigated to from another screen), add a hidden
   entry in the group's `_layout.tsx`:
   ```tsx
   <Tabs.Screen name="my-screen" options={{ href: null }} />
   ```

3. Navigate to it:
   ```typescript
   router.push("/(patient)/my-screen");
   // With params:
   router.push("/(staff)/patient-detail?id=42");
   // Read params:
   const { id } = useLocalSearchParams<{ id: string }>();
   ```

### Extending the database schema

1. Edit `lib/db/src/schema/index.ts` — add columns or tables using Drizzle syntax
2. Run `pnpm --filter @workspace/db run db:push`
3. Export the new table from `lib/db/src/index.ts` if needed
4. Import and query it in your route handlers

---

## 14. Common Issues & Debugging

### API server won't start
- Check that `JWT_SECRET` and `DATABASE_URL` are set in Replit Secrets
- Check that `PORT` is provided (Replit injects this automatically)
- Run `pnpm --filter @workspace/api-server tsc --noEmit` to catch TypeScript errors

### Mobile app shows blank screen
- Check the Expo Metro logs — bundling errors appear there
- Run `pnpm --filter @workspace/mobile tsc --noEmit` to check types
- Make sure the API server is running and `EXPO_PUBLIC_DOMAIN` resolves correctly

### Generated client is out of sync
If you get type errors related to API hooks, regenerate:
```bash
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/api-client-react run build
pnpm --filter @workspace/api-zod run build
```

### Login returns 401 even with correct credentials
- Verify the user exists in the `users` table
- The password hash must be a bcrypt hash (cost 10). You can generate one:
  ```javascript
  const bcrypt = require("bcryptjs");
  console.log(await bcrypt.hash("yourpassword", 10));
  ```

### `queryKey is missing` TypeScript error in screens
Do NOT pass `{ query: { enabled: ... } as any }` into generated hooks. Instead, use the
query options helper + `useQuery` directly:
```typescript
import { getListAppointmentsQueryOptions } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

const { data } = useQuery({
  ...getListAppointmentsQueryOptions({ patientId }),
  enabled: patientId > 0,
});
```

### Extra tab appearing in the mobile app
Every `.tsx` file in a `(patient)/` or `(staff)/` folder is automatically registered
as a route. If it should not appear as a tab, declare it hidden in `_layout.tsx`:
```tsx
<Tabs.Screen name="my-screen" options={{ href: null }} />
```

---

## 15. Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Patient | `patient@medicare.com` | `password123` |
| Doctor (staff) | `dr.johnson@medicare.com` | `password123` |
| Admin | `admin@medicare.com` | `password123` |

> New registrations via the app always create patient accounts. Staff and admin accounts
> must be seeded directly into the database.
