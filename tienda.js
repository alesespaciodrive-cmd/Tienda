const STORAGE_KEYS = ["noir_archive_cart", "cart", "noir_cart", "carrito"];
const PRIMARY_CART_KEY = "noir_archive_cart";
const ENDPOINT_CHECKOUT = "/api/crear-sesion";

const CATALOGO_NOIR = {
  "camiseta-archive-01": {
    id: "camiseta-archive-01",
    nombre: "CAMISETA ARCHIVE 01",
    precioCents: 3800,
    tallas: ["S", "M", "L", "XL"]
  },
  "zapatillas-noir-low": {
    id: "zapatillas-noir-low",
    nombre: "ZAPATILLAS NOIR LOW",
    precioCents: 9500,
    tallas: ["40", "41", "42", "43", "44"]
  },
  "bolsa-conejo-35": {
    id: "bolsa-conejo-35",
    nombre: "BOLSA MOCHILA 35 RABBIT",
    precioCents: 2400,
    tallas: ["UNICA"]
  },
  "bolsa-skull-35": {
    id: "bolsa-skull-35",
    nombre: "BOLSA 35 SKULL",
    precioCents: 2200,
    tallas: ["UNICA"]
  }
};

function normalizarTalla(talla) {
  const clean = String(talla || "UNICA")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return clean === "UNICA" || clean === "TALLA UNICA" ? "UNICA" : clean;
}

function normalizarItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || raw.slug || raw.productId || "").trim();
  const prod = CATALOGO_NOIR[id];
  if (!prod) return null;

  const talla = normalizarTalla(raw.talla || raw.size || "UNICA");
  if (!prod.tallas.includes(talla)) return null;

  const cantidad = Math.max(1, Math.min(20, parseInt(raw.cantidad ?? raw.qty ?? 1, 10) || 1));
  return {
    id: prod.id,
    nombre: prod.nombre,
    talla,
    cantidad,
    precioCents: prod.precioCents
  };
}

function leerCarrito() {
  for (const key of STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : []);
      const valid = list.map(normalizarItem).filter(Boolean);
      if (valid.length) return valid;
    } catch (_) {}
  }
  return [];
}

function guardarCarrito(items) {
  const valid = (Array.isArray(items) ? items : []).map(normalizarItem).filter(Boolean);
  const serialized = JSON.stringify(valid);
  for (const key of STORAGE_KEYS) {
    try { localStorage.setItem(key, serialized); } catch (_) {}
  }
  actualizarContadorCarrito(valid);
  return valid;
}

function añadirAlCarrito(id, talla = "UNICA", cantidad = 1) {
  const items = leerCarrito();
  const tallaNorm = normalizarTalla(talla);
  const existing = items.find((i) => i.id === id && i.talla === tallaNorm);
  if (existing) {
    existing.cantidad = Math.min(20, existing.cantidad + (parseInt(cantidad, 10) || 1));
  } else {
    items.push({ id, talla: tallaNorm, cantidad: parseInt(cantidad, 10) || 1 });
  }
  return guardarCarrito(items);
}

function vaciarCarrito() {
  for (const key of STORAGE_KEYS) {
    try { localStorage.removeItem(key); } catch (_) {}
  }
  actualizarContadorCarrito([]);
}

function formatearEur(cents) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format((cents || 0) / 100);
}

function actualizarContadorCarrito(items = leerCarrito()) {
  const total = items.reduce((acc, item) => acc + (item.cantidad || 0), 0);
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = String(total);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  actualizarContadorCarrito();
});
