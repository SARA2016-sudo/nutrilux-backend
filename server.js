const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const paypal = require('@paypal/checkout-server-sdk');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Configuration de l'environnement PayPal
function environment() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (process.env.PAYPAL_MODE === 'live') {
    return new paypal.core.LiveEnvironment(clientId, clientSecret);
  } else {
    return new paypal.core.SandboxEnvironment(clientId, clientSecret);
  }
}

const client = new paypal.core.PayPalHttpClient(environment());

// Route pour créer un paiement
app.post('/api/create-payment', async (req, res) => {
  const { amount, currency, paymentToken } = req.body;

  try {
    const request = new paypal.orders.OrdersCreateRequest();
    request.prefer('return=representation');
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: currency,
          value: amount.toString()
        }
      }]
    });

    const order = await client.execute(request);
    res.status(200).json({ success: true, order: order.result });
  } catch (error) {
    console.error('Erreur PayPal:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Route pour capturer un paiement (après approbation du client)
app.post('/api/capture-payment', async (req, res) => {
  const { orderId } = req.body;

  try {
    const request = new paypal.orders.OrdersCaptureRequest(orderId);
    request.requestBody({});
    const capture = await client.execute(request);
    res.status(200).json({ success: true, capture: capture.result });
  } catch (error) {
    console.error('Erreur capture:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur backend démarré sur le port ${PORT}`);
});
