// Basic Express server to create payment intents (optional Stripe integration)
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4242;

const fs = require('fs');
const path = require('path');

// database & email
const mongoose = require('mongoose');
const sgMail = require('@sendgrid/mail');

// connect to MongoDB if URI provided
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB connection error', err));
}

const orderSchema = new mongoose.Schema({
  id: String,
  timestamp: Date,
  amount: Number,
  currency: String,
  mode: String,
  metadata: Object
});
const Order = mongoose.model('Order', orderSchema);

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  console.log('SendGrid enabled');
} else {
  console.log('SendGrid not configured');
}

let stripe = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  console.log('Stripe enabled');
} else {
  console.log('Stripe not configured - server will return mock payment responses. Set STRIPE_SECRET_KEY in env to enable.');
}

// helper: log order to file and DB
async function logOrder(entry) {
  try {
    appendLog(entry);
    if (Order) {
      const doc = new Order(entry);
      await doc.save();
    }
  } catch (e) {
    console.error('logOrder failed', e);
  }
}

// helper: send receipt email if configured
async function sendReceiptEmail(toEmail, orderData) {
  if (!sgMail || !process.env.SENDGRID_API_KEY) return;
  if (!toEmail) return;
  const msg = {
    to: toEmail,
    from: process.env.SENDGRID_FROM || 'no-reply@example.com',
    subject: 'Your Payment Receipt',
    text: `Thank you for your payment. Order details:\n${JSON.stringify(orderData, null, 2)}`,
    html: `<pre>${JSON.stringify(orderData, null, 2)}</pre>`
  };
  try {
    await sgMail.send(msg);
    console.log('Receipt sent to', toEmail);
  } catch (e) {
    console.error('Failed to send receipt email', e);
  }
}

// payments log file
const LOG_FILE = path.join(__dirname, 'payments.json');
function ensureLog() {
  if (!fs.existsSync(LOG_FILE)) fs.writeFileSync(LOG_FILE, '[]', 'utf8');
}
function readLog() {
  ensureLog();
  try { return JSON.parse(fs.readFileSync(LOG_FILE, 'utf8') || '[]'); } catch (e) { return []; }
}
function appendLog(entry) {
  const arr = readLog();
  arr.push(entry);
  fs.writeFileSync(LOG_FILE, JSON.stringify(arr, null, 2), 'utf8');
}

app.get('/', (req, res) => {
  res.send({status: 'ok', message: 'Velvet Brew payments server'});
});

// Create a payment intent (if Stripe configured) or return a mock token
app.post('/create-payment', async (req, res) => {
  try {
    const { amount, currency = 'INR', metadata = {} } = req.body;
    if (!amount || typeof amount !== 'number') {
      return res.status(400).send({ error: 'Invalid amount' });
    }

    let entryBase = { timestamp: Date.now(), amount: Math.round(amount), currency, metadata };

    if (stripe) {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount),
        currency: currency.toLowerCase(),
        metadata,
        automatic_payment_methods: { enabled: true }
      });
      const logEntry = Object.assign({ id: paymentIntent.id, mode: 'stripe' }, entryBase);
      await logOrder(logEntry);

      // attempt to send receipt if email provided in metadata
      if (metadata.email) {
        sendReceiptEmail(metadata.email, logEntry);
      }

      return res.send({ clientSecret: paymentIntent.client_secret, id: paymentIntent.id });
    }

    // Mock response when Stripe not configured
    const mockId = 'MOCK_' + Date.now();
    const logEntry = Object.assign({ id: mockId, mode: 'mock' }, entryBase);
    await logOrder(logEntry);
    if (metadata.email) {
      sendReceiptEmail(metadata.email, logEntry);
    }
    return res.send({ mock: true, paymentId: mockId });
  } catch (err) {
    console.error('create-payment error', err);
    res.status(500).send({ error: 'server_error', message: err.message });
  }
});

// Admin endpoints
app.get('/admin/payments', async (req, res) => {
  try {
    if (Order) {
      // if Mongo is connected, return DB records as well
      const docs = await Order.find().lean();
      return res.send(docs);
    }
    res.send(readLog());
  } catch (e) { res.status(500).send({ error: 'read_error', detail: e.message }); }
});

// Simple admin HTML
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

app.listen(PORT, () => console.log(`Payments server running on http://localhost:${PORT}`));
