# ShoeKart — Full-Stack Sneaker E-Commerce Store

Modern full-stack sneaker storefront built with **React + Vite + Three.js** (`frontend/`) and **Node.js + Express + MongoDB** (`backend/`).

## Project Structure

```text
.
├── frontend/               # React + Vite SPA, Three.js 3D viewer, shoe assets & GLB models
│   ├── public/models/      # Binary glTF 2.0 (.glb) 3D sneaker models
│   ├── images/             # Product photography
│   ├── src/
│   │   ├── components/     # Navbar, Hero, ProductCard, Product3DViewer, CartDrawer, InvoiceModal, etc.
│   │   ├── context/        # Auth, Cart, Wishlist, Products, Toast contexts
│   │   ├── pages/          # Home, Shop, ProductDetails, Offers, Cart, Checkout, Profile, Admin, etc.
│   │   └── utils/          # API client, filters, promos, storage
│   └── vercel.json         # SPA rewrite rules for Vercel
├── backend/                # Standalone Express + Mongoose REST API
│   ├── config/             # MongoDB connection
│   ├── data/               # Product catalog seed data
│   ├── middleware/         # JWT auth & admin role guards
│   ├── models/             # Product, User, Order, ContactMessage schemas
│   ├── routes/             # products, auth, cart, wishlist, orders, payments, contact, admin
│   ├── utils/              # Promo calculator & Razorpay signature helpers
│   ├── index.js            # Express server (helmet, CORS, rate limiting)
│   └── seed.js             # Seeds 16 products + demo admin account
├── scripts/                # GLB model generator script
├── tests/                  # Node test runner unit & API integration suites
├── render.yaml             # Render backend deployment blueprint
└── package.json            # Root orchestrator scripts
```

## Quick Start (Local Development)

Prerequisites: **Node.js 20+** and **MongoDB** running locally (`mongodb://127.0.0.1:27017`).

1. Install dependencies:
   ```powershell
   npm install
   npm --prefix frontend install
   npm --prefix backend install
   ```
2. Configure `backend/.env` (copy from `backend/.env.example`):
   ```env
   PORT=5000
   NODE_ENV=development
   MONGO_URI=mongodb://127.0.0.1:27017/shoekart
   JWT_SECRET=your_jwt_secret_here
   CORS_ORIGIN=http://localhost:5173
   ```
3. Seed MongoDB (16 sneakers + demo admin user):
   ```powershell
   npm run seed
   ```
4. Start both backend (`:5000`) and frontend (`:5173`):
   ```powershell
   npm run dev
   ```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Runs backend API and Vite frontend concurrently |
| `npm run dev:frontend` | Starts Vite dev server only |
| `npm run dev:backend` | Starts Express API with `--watch` |
| `npm run seed` | Resets & seeds MongoDB catalog + demo admin |
| `npm run build` | Builds production bundle into `frontend/dist` |
| `npm test` | Runs unit, GLB asset, and live API integration tests |

## Demo Credentials & Promo Codes

- **Admin Dashboard (`/admin`):** `admin@shoekart.in` / `Admin@123`
- **Promo Codes:**
  - `SUMMER50` — 15% off (up to ₹750) on orders ₹999+
  - `FREESHIP` — Free express delivery on any order
  - `STEPUP10` — 10% off (up to ₹500) on all orders

## API Endpoints

- `GET /api/health` — Service health check
- `GET /api/products`, `GET /api/products/:id`, `POST /api/products/:id/reviews`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`
- `GET /api/cart`, `PUT /api/cart`, `GET /api/wishlist`, `PUT /api/wishlist`
- `POST /api/payments/create-order` — Razorpay order creation (falls back to test simulation when keys are unset)
- `POST /api/orders`, `GET /api/orders/my`, `PATCH /api/orders/:orderId/cancel`
- `POST /api/contact`
- `GET /api/admin/stats`, `POST/PUT/DELETE /api/admin/products`, `POST /api/admin/upload`, `GET/PATCH/DELETE /api/admin/orders`, `GET /api/admin/messages`

## Deployment

- **Frontend (`frontend/`):** Deploy to Vercel (`Root Directory: frontend`), set `VITE_API_URL` to your deployed backend URL.
- **Backend (`backend/`):** Deploy to Render using `render.yaml` with MongoDB Atlas `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGIN`.
