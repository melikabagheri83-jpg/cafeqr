# CaféQR — QR-Based Digital Menu & Ordering System

A full-stack web application that lets café customers scan a table QR code, browse the menu, and place orders — while staff manage everything from a real-time admin dashboard.

---

## Quick Start

### 1. Prerequisites

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- PostgreSQL database (provisioned automatically on Replit)

### 2. Install dependencies

```bash
pnpm install
```

### 3. Environment variables

The following environment variables are required. On Replit they are set automatically.

| Variable        | Description                            |
|-----------------|----------------------------------------|
| `DATABASE_URL`  | PostgreSQL connection string           |
| `PORT`          | Port for the service (set by Replit)   |
| `BASE_PATH`     | URL base path (set by Replit)          |
| `JWT_SECRET`    | Secret key for signing JWTs (optional, has default) |

### 4. Push database schema

```bash
pnpm --filter @workspace/db run push
```

### 5. Start the API server

```bash
pnpm --filter @workspace/api-server run dev
```

### 6. Start the frontend

```bash
pnpm --filter @workspace/cafeqr run dev
```

### Default admin credentials

| Username | Password   |
|----------|------------|
| `admin`  | `admin123` |

---

## Project Structure

```
artifacts/
  api-server/           # Express API server (Node.js + TypeScript)
    src/
      routes/           # Route handlers: auth, tables, menu, orders, dashboard
      middlewares/      # JWT authentication middleware
      lib/              # Logger
  cafeqr/               # React + Vite frontend
    src/
      pages/            # Customer menu page + Admin pages
      components/       # Reusable UI components
      services/         # API client hooks (generated)
lib/
  api-spec/             # OpenAPI specification (source of truth)
    openapi.yaml
  api-client-react/     # Generated React Query hooks (from OpenAPI)
  api-zod/              # Generated Zod validation schemas (from OpenAPI)
  db/                   # Drizzle ORM schema and database client
    src/schema/         # Table definitions: admin, tables, menuItems, orders
```

---

## Database Schema

### `admin`
| Column          | Type        | Notes            |
|-----------------|-------------|------------------|
| `id`            | serial PK   |                  |
| `username`      | text UNIQUE |                  |
| `password_hash` | text        | bcrypt hash      |
| `created_at`    | timestamp   |                  |

### `cafe_table`
| Column         | Type        | Notes                     |
|----------------|-------------|---------------------------|
| `id`           | serial PK   |                           |
| `table_number` | integer UNIQUE |                        |
| `qr_code_url`  | text        | URL to customer menu page |
| `created_at`   | timestamp   |                           |

### `menu_item`
| Column         | Type          | Notes                      |
|----------------|---------------|----------------------------|
| `id`           | serial PK     |                            |
| `name`         | text          |                            |
| `description`  | text          |                            |
| `price`        | numeric(10,2) |                            |
| `image_url`    | text          |                            |
| `category`     | text          | Coffee/Tea/Cold Drinks/etc |
| `is_available` | boolean       | Default true               |
| `created_at`   | timestamp     |                            |
| `updated_at`   | timestamp     |                            |

### `order`
| Column        | Type          | Notes                                     |
|---------------|---------------|-------------------------------------------|
| `id`          | serial PK     |                                           |
| `table_id`    | integer FK    | References `cafe_table.id`                |
| `status`      | text          | pending / preparing / ready / delivered   |
| `total_price` | numeric(10,2) | Calculated at order creation              |
| `created_at`  | timestamp     |                                           |
| `updated_at`  | timestamp     |                                           |

### `order_item`
| Column              | Type          | Notes                         |
|---------------------|---------------|-------------------------------|
| `id`                | serial PK     |                               |
| `order_id`          | integer FK    | References `order.id`         |
| `menu_item_id`      | integer FK    | References `menu_item.id`     |
| `quantity`          | integer       |                               |
| `price_at_purchase` | numeric(10,2) | Snapshot at time of order     |

### Relationships

- One `cafe_table` → many `order`
- One `order` → many `order_item`
- One `menu_item` → many `order_item`

---

## API Documentation

Base URL: `/api`

All admin-protected endpoints require:
```
Authorization: Bearer <jwt_token>
```

### Authentication

#### `POST /api/auth/login`
```json
// Request
{ "username": "admin", "password": "admin123" }

// Response 200
{ "token": "<jwt>", "admin": { "id": 1, "username": "admin", "createdAt": "..." } }

// Response 401
{ "error": "Invalid credentials" }
```

---

### Tables

#### `GET /api/tables` 🔒
Returns all café tables ordered by table number.
```json
[{ "id": 1, "tableNumber": 1, "qrCodeUrl": "/menu/1", "createdAt": "..." }]
```

#### `POST /api/tables` 🔒
```json
// Request
{ "tableNumber": 11 }

// Response 201
{ "id": 11, "tableNumber": 11, "qrCodeUrl": "/menu/11", "createdAt": "..." }
```

#### `GET /api/tables/:id/qrcode` 🔒
```json
{
  "tableId": 1,
  "tableNumber": 1,
  "qrCodeUrl": "/menu/1",
  "menuUrl": "/menu/1"
}
```

---

### Menu

#### `GET /api/menu`
Public endpoint. Optional `?category=Coffee` query param.
```json
[{
  "id": 1, "name": "Espresso", "description": "...", "price": 2.50,
  "imageUrl": "...", "category": "Coffee", "isAvailable": true,
  "createdAt": "...", "updatedAt": "..."
}]
```

#### `POST /api/menu` 🔒
```json
// Request
{ "name": "Oat Latte", "description": "...", "price": 4.75, "category": "Coffee", "imageUrl": "..." }

// Response 201 — MenuItem object
```

#### `PUT /api/menu/:id` 🔒
Partial update — only send fields to change.
```json
// Request
{ "price": 5.00, "isAvailable": false }

// Response 200 — updated MenuItem object
```

#### `DELETE /api/menu/:id` 🔒
Response: `204 No Content`

#### `PATCH /api/menu/:id/availability` 🔒
```json
// Request
{ "isAvailable": false }

// Response 200 — updated MenuItem object
```

---

### Orders

#### `POST /api/orders`
Public endpoint (customers place orders).
```json
// Request
{
  "tableId": 3,
  "items": [
    { "menuItemId": 1, "quantity": 2 },
    { "menuItemId": 5, "quantity": 1 }
  ]
}

// Response 201 — full Order object with items and table
```

#### `GET /api/orders` 🔒
Optional `?status=pending` filter. Returns all orders with items.

#### `GET /api/orders/:id`
```json
{
  "id": 1, "tableId": 3, "status": "pending", "totalPrice": 7.00,
  "createdAt": "...", "updatedAt": "...",
  "table": { "id": 3, "tableNumber": 3, ... },
  "items": [{
    "id": 1, "menuItemId": 1, "quantity": 2, "priceAtPurchase": 2.50,
    "menuItem": { ... }
  }]
}
```

#### `PATCH /api/orders/:id/status` 🔒
```json
// Request
{ "status": "preparing" }   // pending | preparing | ready | delivered

// Response 200 — updated Order object
```

---

### Dashboard

#### `GET /api/dashboard/stats` 🔒
```json
{
  "totalActive": 5,
  "pending": 3,
  "preparing": 1,
  "ready": 1,
  "delivered": 12,
  "totalToday": 17
}
```

---

## Architecture

### Frontend (`artifacts/cafeqr/`)

React 18 + Vite + TypeScript. Uses:
- **Wouter** for client-side routing
- **TanStack React Query** for server state and caching
- **Generated React Query hooks** from the OpenAPI spec (via Orval)
- **Tailwind CSS** for styling
- **Sonner** for toast notifications
- **Zustand or React Context** for cart state

### Backend (`artifacts/api-server/`)

Express 5 + TypeScript. Uses:
- **Drizzle ORM** for type-safe database access
- **Zod** for input validation (schemas generated from OpenAPI spec)
- **jsonwebtoken** for JWT signing and verification
- **bcryptjs** for password hashing
- **Pino** for structured logging

### Database

PostgreSQL managed by Replit. Schema defined with Drizzle ORM in `lib/db/src/schema/`. Push changes with:
```bash
pnpm --filter @workspace/db run push
```

### Authentication Flow

1. Admin submits username + password to `POST /api/auth/login`
2. Server verifies password hash using bcrypt
3. On success, server signs a JWT (24h expiry) with `{ id, username }`
4. Frontend stores JWT in `localStorage` under key `cafeqr_token`
5. All subsequent admin API calls include `Authorization: Bearer <token>`
6. `requireAuth` middleware verifies the token on every protected route

### Order Lifecycle

```
Customer scans QR → /menu/:tableId
  → Browses menu (GET /api/menu)
  → Builds cart
  → Places order (POST /api/orders)
    → Server validates items are available
    → Captures price at purchase time (priceAtPurchase)
    → Calculates total
    → Creates order with status: pending

Admin Dashboard
  → Views pending orders
  → Updates status: pending → preparing → ready → delivered
```

### API Contract Flow (Contract-First)

```
lib/api-spec/openapi.yaml   ← source of truth
        ↓
pnpm codegen
        ↓
lib/api-client-react/   ← React Query hooks (used by frontend)
lib/api-zod/            ← Zod schemas (used by backend for validation)
```

---

## Seed Data

The database is pre-seeded with:
- **10 tables** (table numbers 1–10)
- **15 menu items** across 5 categories: Coffee, Tea, Cold Drinks, Breakfast, Desserts
- **1 admin account**: `admin` / `admin123`

### Re-run seed

```bash
# Using pnpm --filter @workspace/db run push first, then the seed script
pnpm --filter @workspace/db run push
```

---

## Development Commands

| Command | Description |
|---------|-------------|
| `pnpm --filter @workspace/api-server run dev` | Start API server |
| `pnpm --filter @workspace/cafeqr run dev` | Start frontend dev server |
| `pnpm --filter @workspace/db run push` | Push DB schema changes |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate API hooks from OpenAPI spec |
| `pnpm run typecheck` | Full TypeScript check across all packages |
| `pnpm run build` | Typecheck + build all packages |

---

## Regenerating the API Client

If you change `lib/api-spec/openapi.yaml`, regenerate the client:

```bash
pnpm --filter @workspace/api-spec run codegen
```

This updates:
- `lib/api-client-react/src/generated/api.ts` — React Query hooks
- `lib/api-client-react/src/generated/api.schemas.ts` — TypeScript types
- `lib/api-zod/src/generated/api.ts` — Zod validation schemas
