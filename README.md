# Library & Book Rental Management System (MERN)

A full-stack library and book rental management web application built with **MongoDB, Express.js, React, and Node.js**.

## Features

- **Authentication**: Register, login, logout, and forgot/reset password with `bcryptjs` password hashing and `httpOnly` JWT cookies.
- **Book Catalog & GridFS Covers**: 20 seeded demo books across `Fiction`, `Non-Fiction`, `Academic`, and `Comics`. Book covers are uploaded via **Multer** and stored directly in **MongoDB GridFS** (no external image URLs).
- **Search, Combinable Filters & Pagination**: Search by title/author/description, filter simultaneously by `category`, `format`, and `availability` (`available` / `all`), with reusable pagination (`?page=1&limit=10`).
- **Input Sanitization**: Reusable middleware using `xss` to trim and sanitize `req.body`, `req.query`, and `req.params`.
- **Rental Cart (Guest + User)**: Guests can add books to a cart (`localStorage`); on login/register, items automatically merge into their MongoDB cart. Supports format selection, quantity updates, and item removal.
- **Mock Checkout & Rental Orders**: Flat rental fee per book (`$5` default), 14-day due date, stock validation & decrement, and saved order history in MongoDB.
- **Confirmation Email (Nodemailer)**: Sends HTML rental confirmation and password reset emails via SMTP configured in `.env`.
- **Role-Based Admin**: Admin-only book creation (`POST /api/books`) and super admin endpoints to inspect stats, all users, orders, and active carts.
- **React Frontend**: Simple functional UI with **Zustand** state management, custom form validation, confirmation modals, toast notifications, route protection, 404 page, and a reusable `<Pagination />` component.

## Project Structure

```
├── backend/
│   ├── config/        # db.js, gridfs.js
│   ├── controllers/   # authController, bookController, cartController, orderController, adminController
│   ├── middleware/    # auth.js (protect, adminOnly), upload.js (Multer), sanitizeInput.js (xss)
│   ├── models/        # User, Book, Cart, Order
│   ├── routes/        # authRoutes, bookRoutes, cartRoutes, orderRoutes, adminRoutes
│   ├── seed/          # demoBooks.js, seedBooks.js, seedAdmin.js
│   ├── templates/     # rentalConfirmation.html, resetPassword.html
│   ├── utils/         # tokenCookie.js, paginate.js, sendEmail.js
│   └── server.js
└── frontend/
    └── src/
        ├── api/       # client.js
        ├── components/# Navbar, Pagination, ConfirmModal, ProtectedRoute
        ├── pages/     # Catalog, BookDetail, Cart, Orders, Login, Register, ForgotPassword, ResetPassword, AddBook, Admin, NotFound
        ├── store/     # authStore.js, cartStore.js (Zustand)
        └── utils/     # validators.js
```

## Setup & Run

### 1. Backend

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and set your `MONGO_URI`, `JWT_SECRET`, and SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`).

Seed the 20 demo books (with GridFS cover images) and the default super admin:

```bash
npm run seed
npm run seed:admin
```

Start the backend server:

```bash
npm run dev
```

Runs on `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173`.

### Default Super Admin Account

- **Email**: `admin@library.com`
- **Password**: `admin123`

## API Endpoints

### Auth
- `POST /api/auth/register` — Register user & set `httpOnly` JWT cookie
- `POST /api/auth/login` — Log in & set `httpOnly` JWT cookie
- `POST /api/auth/logout` — Clear JWT cookie
- `GET /api/auth/me` — Get current logged-in user (protected)
- `POST /api/auth/forgot-password` — Generate SHA-256 hashed reset token (15 min expiry) and send HTML reset email
- `POST /api/auth/reset-password/:token` — Verify reset token and update password

### Books
- `GET /api/books` — List books (`?search=&category=&format=&availability=available&page=1&limit=10`)
- `GET /api/books/:id` — Single book details
- `GET /api/books/cover/:id` — Stream cover image from MongoDB GridFS
- `POST /api/books` — Add book with Multer cover upload to GridFS (admin only)

### Rental Cart (protected)
- `GET /api/cart` — Get saved cart
- `POST /api/cart/items` — Add book with selected format & quantity
- `PATCH /api/cart/items/:itemId` — Update quantity
- `DELETE /api/cart/items/:itemId` — Remove item
- `POST /api/cart/merge` — Merge guest cart items after login
- `DELETE /api/cart` — Clear cart

### Orders & Checkout (protected)
- `POST /api/orders/checkout` — Mock checkout, create order, decrement stock, clear cart, send Nodemailer email
- `GET /api/orders` — List current user's orders
- `GET /api/orders/:id` — Get single order

### Super Admin (admin only)
- `GET /api/admin/stats` — System counts & total revenue
- `GET /api/admin/users` — Paginated users list
- `GET /api/admin/users/:id` — Single user profile, cart, and orders
- `GET /api/admin/orders` — Paginated list of all rental orders
- `GET /api/admin/carts` — Paginated list of all active carts
