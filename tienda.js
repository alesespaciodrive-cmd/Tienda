// Catálogo solo para mostrar en la tienda; el servidor validará precios reales por ID.
const CATALOGO = [
  {
    id: "cam-negra-01",
    nombre: "Camiseta Boxy Negra",
    precioEstimado: 35,
    tallas: ["S", "M", "L", "XL"],
    frente: "img/cam-01-frente.jpg",
    dorso: "img/cam-01-dorso.jpg"
  },
  {
    id: "sudadera-negra-02",
    nombre: "Sudadera Heavy Obsidian",
    precioEstimado: 68,
    tallas: ["S", "M", "L", "XL"],
    frente: "img/sud-02-frente.jpg",
    dorso: "img/sud-02-dorso.jpg"
  }
];

const CLAVE_CARRITO = "tienda_carrito_v1";
const ENDPOINT_CHECKOUT = "https://TU-FUNCION.ejemplo/api/crear-sesion";

const fmtEUR = (n) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(n);

function leerCarrito() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x.id === "string" && typeof x.talla === "string")
      .map((x) => ({
        id: x.id,
        talla: x.talla,
        cantidad: Math.max(1, Math.min(20, parseInt(x.cantidad, 10) || 1))
      }));
  } catch {
    return [];
  }
}

function guardarCarrito(items) {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
  actualizarContadorCarrito();
}

function agregarAlCarrito(id, talla, cantidad = 1) {
  const prod = CATALOGO.find((p) => p.id === id);
  if (!prod || !prod.tallas.includes(talla)) return;
  const items = leerCarrito();
  const existente = items.find((i) => i.id === id && i.talla === talla);
  if (existente) {
    existente.cantidad = Math.min(20, existente.cantidad + cantidad);
  } else {
    items.push({ id, talla, cantidad: Math.max(1, Math.min(20, cantidad)) });
  }
  guardarCarrito(items);
}

function actualizarContadorCarrito() {
  const total = leerCarrito().reduce((acc, i) => acc + i.cantidad, 0);
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = String(total);
  });
}

function toggleFlip(el) {
  el.classList.toggle("flipped");
}

document.addEventListener("DOMContentLoaded", actualizarContadorCarrito);