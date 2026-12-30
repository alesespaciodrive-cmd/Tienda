import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const CATALOGO = {
  "camiseta-archive-01": { nombre: "Camiseta Archive 01", precioCents: 3800, tallas: ["S", "M", "L", "XL"] },
  "zapatillas-noir-low": { nombre: "Zapatillas Noir Low", precioCents: 9500, tallas: ["40", "41", "42", "43", "44"] },
  "bolsa-conejo-35": { nombre: "Bolsa Mochila 35 Rabbit", precioCents: 2400, tallas: ["UNICA"] },
  "bolsa-skull-35": { nombre: "Bolsa 35 Skull", precioCents: 2200, tallas: ["UNICA"] }
};

const ENVIO_CENTS = {
  peninsula: 500,
  baleares: 900,
  canarias: 1400,
  ceuta_melilla: 1400
};

function normalizarTalla(t) {
  const clean = String(t || "UNICA")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return clean === "TALLA UNICA" ? "UNICA" : clean;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  try {
    const { email, zonaEnvio = "peninsula", items = [] } = req.body || {};
    if (!email || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Faltan datos del pedido" });
    }

    const line_items = [];
    for (const raw of items) {
      const id = String(raw?.id || raw?.slug || "").trim();
      const talla = normalizarTalla(raw?.talla || raw?.size || "UNICA");
      const cantidad = parseInt(raw?.cantidad ?? raw?.qty ?? 0, 10);
      const prod = CATALOGO[id];

      if (!prod || !prod.tallas.includes(talla) || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) {
        return res.status(400).json({ error: "Producto o talla no válidos" });
      }

      line_items.push({
        quantity: cantidad,
        price_data: {
          currency: "eur",
          unit_amount: prod.precioCents,
          product_data: {
            name: `${prod.nombre} (${talla})`,
            metadata: { product_id: id, talla }
          }
        }
      });
    }

    const envioCents = ENVIO_CENTS[zonaEnvio] ?? ENVIO_CENTS.peninsula;
    line_items.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: envioCents,
        product_data: { name: `Envío España (${zonaEnvio})` }
      }
    });

    const origin = req.headers.origin || `https://${req.headers.host}`;
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: String(email).trim(),
      line_items,
      success_url: `${origin}/gracias.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/pago.html`,
      metadata: { zona_envio: String(zonaEnvio) }
    });

    return res.status(200).json({ checkoutUrl: session.url, url: session.url });
  } catch (err) {
    console.error("Error crear-sesion:", err);
    return res.status(500).json({ error: "No se pudo crear la sesión de pago" });
  }
}
