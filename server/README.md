# Velvet Brew - Payments Server

This is a minimal Express scaffold to support server-side payment creation. It supports two modes:

- Stripe mode: set `STRIPE_SECRET_KEY` in environment and the `/create-payment` endpoint will create a PaymentIntent.
- Mock mode: if no stripe key is provided, the endpoint returns a mock payment id for local testing.

The server now also supports optional MongoDB logging and SendGrid email receipts. Set the following environment variables as needed:

```
MONGODB_URI=<your mongodb connection string>
SENDGRID_API_KEY=<your sendgrid api key>
SENDGRID_FROM=<sender email for receipts>  # defaults to no-reply@example.com
```

Usage:

1. Install dependencies:

```bash
cd server
npm install
```

2. (Optional) Set Stripe secret key in your environment:

```bash
export STRIPE_SECRET_KEY=sk_test_...
# On Windows (PowerShell):
# $env:STRIPE_SECRET_KEY = "sk_test_..."
```

3. Start the server:

```bash
npm start
```

4. Create a payment (example using curl):

```bash
curl -X POST http://localhost:4242/create-payment \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000, "currency":"INR"}'
```

The endpoint expects `amount` (integer, smallest currency unit for Stripe or arbitrary for mock) and returns a JSON response containing either a `clientSecret` (Stripe) or a `paymentId` (mock).
