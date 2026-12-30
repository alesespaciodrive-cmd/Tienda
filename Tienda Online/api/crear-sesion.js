import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Precios reales en céntimos de EUR (fuente de verdad en el servidor)
const CATALOGO_SERVIDOR = {
  "cam-negra-01": { nombre: "Camiseta Boxy Negra", centimos: 3500, tallas: ["S", "M", "L", "XL"] },
  "sudadera-negra-02": { nombre: "Sudadera Heavy Obsidian", centimos: 6800, tallas: ["S", "M", "L", "XL"] }
};

// Tarifas de envío orientativas en céntimos de EUR
const ENVIO_ESPANA = {
  peninsula: 495,
  baleares: 795,
  canarias: 1295,
  ceuta_melilla: 1295
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  try {
    const { email, zonaEnvio, items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Carrito vacío" });
    }

    const envioCentimos = ENVIO_ESPANA[zonaEnvio];
    if (envioCentimos === undefined) {
      return res.status(400).json({ error: "Zona de envío no válida" });
    }

    const line_items = items.map((it) => {
      const prod = CATALOGO_SERVIDOR[it.id];
      const cantidad = Math.max(1, Math.min(20, parseInt(it.cantidad, 10) || 1));
      if (!prod || !prod.tallas.includes(it.talla)) {
        throw new Error("Producto o talla no válidos");
      }
      return {
        quantity: cantidad,
        price_data: {
          currency: "eur",
          unit_amount: prod.centimos,
          product_data: {
            name: `${prod.nombre} (Talla ${it.talla})`,
            metadata: { id: it.id, talla: it.talla }
          }
        }
      };
    });

    line_items.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: envioCentimos,
        product_data: { name: `Envío España (${zonaEnvio})` }
      }
    });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: typeof email === "string" && email.includes("@") ? email : undefined,
      shipping_address_collection: { allowed_countries: ["ES"] },
      line_items,
      success_url: `${process.env.SITE_URL}/gracias.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.SITE_URL}/carrito.html`,
      metadata: { zonaEnvio }
    });

    return res.status(200).json({ checkoutUrl: session.url });
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo crear la sesión" });
  }
}