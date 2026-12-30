import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Nota: en muchos frameworks serverless necesitas leer el raw body (sin parsear a JSON antes)
export const config = { api: { bodyParser: false } };

async function leerRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const sig = req.headers["stripe-signature"];
  let event;

  try {
    const rawBody = await leerRawBody(req);
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    // Aquí guardas el pedido como PAGADO en tu BD/hoja/email interno usando session.id
    // y evitas duplicados comprobando si event.id ya se procesó.
    console.log("Pedido pagado:", session.id, session.customer_details?.email);
  }

  return res.status(200).json({ received: true });
}