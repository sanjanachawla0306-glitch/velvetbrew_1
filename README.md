# Velvet Brew Web App

This workspace contains a simple cafe website with several pages (home, menu, order, booking, login, admin) and a Node/Express payment server.

## Features

- Premium glassmorphic gold/dark theme UI across all pages
- Shopping cart, booking form, login via email stored in `localStorage`
- Custom payment modal with Stripe Elements and manual fallback
- Server-side `/create-payment` endpoint (Stripe integration or mock mode)
- Order logging to `payments.json` and optional MongoDB collection
- SendGrid receipt emails when metadata.email is provided
- Admin UI displays bookings from `localStorage` and payment orders from server
- Google Analytics snippet included (replace `MEASUREMENT_ID`)
- Google Maps embed on About page

## Setup

### Server

```bash
cd server
npm install
```

Set environment variables as needed:

```
STRIPE_SECRET_KEY=sk_test_...
MONGODB_URI=mongodb+srv://user:pass@cluster.example.com/dbname
SENDGRID_API_KEY=SG.xxxxx
SENDGRID_FROM=no-reply@yourdomain.com
PORT=4242
```

Then start the server:

```bash
npm start
```

### Client

Open the HTML files in a browser or serve them via a static server pointing at `d:/project`.

- Log in using the login page to store an email address.
- Add items to cart via `menu.html` and proceed to checkout on `order.html`.
- Payments will call the server; if Stripe is configured it will create real Intents.
- Admin panel (`admin.html` served by client or from server at `/admin`) will show bookings and payments.

Enjoy developing and customizing the Velvet Brew site!