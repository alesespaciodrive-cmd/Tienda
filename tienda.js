const ENDPOINT_CHECKOUT = "/api/crear-sesion";
const CLAVE_CARRITO = "noir_archive_carrito_v1";

const CATALOGO = [
  {
    id: "cam-01",
    nombre: "Camiseta Boxy Negra",
    categoria: "Camisetas",
    precioCentimos: 3500,
    tallas: ["S", "M", "L", "XL"],
    descripcion: "Algodón orgánico de 280 GSM con corte boxy y acabado lavado en prenda.",
    frente: "img/cam-01-frente.jpg",
    dorso: "img/cam-01-dorso.jpg"
  },
  {
    id: "sud-02",
    nombre: "Sudadera Heavy Obsidian",
    categoria: "Sudaderas",
    precioCentimos: 6800,
    tallas: ["S", "M", "L", "XL"],
    descripcion: "Felpa pesada de 480 GSM sin costuras laterales y capucha estructurada.",
    frente: "img/sud-02-frente.jpg",
    dorso: "img/sud-02-dorso.jpg"
  }
];

const ZONAS_ENVIO = {
  peninsula: { nombre: "Península (España)", costeCentimos: 495 },
  baleares: { nombre: "Islas Baleares", costeCentimos: 795 },
  canarias: { nombre: "Islas Canarias", costeCentimos: 1200 },
  ceuta_melilla: { nombre: "Ceuta y Melilla", costeCentimos: 1200 }
};

function formatearEuros(centimos) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR"
  }).format((centimos || 0) / 100);
}

function obtenerCarrito() {
  try {
    const raw = localStorage.getItem(CLAVE_CARRITO);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function guardarCarrito(items) {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
  actualizarContadorCarrito();
}

function actualizarContadorCarrito() {
  const totalUnidades = obtenerCarrito().reduce((acc, item) => acc + (item.cantidad || 0), 0);
  document.querySelectorAll("[data-contador-carrito]").forEach((el) => {
    el.textContent = String(totalUnidades);
  });
}

function obtenerProducto(id) {
  return CATALOGO.find((p) => p.id === id) || CATALOGO[0];
}

function agregarAlCarrito(id, talla, cantidad = 1) {
  const producto = CATALOGO.find((p) => p.id === id);
  if (!producto) return;

  const tallaFinal = talla || producto.tallas[0] || "M";
  const cantFinal = Math.max(1, parseInt(cantidad, 10) || 1);
  const carrito = obtenerCarrito();

  const existente = carrito.find((item) => item.id === producto.id && item.talla === tallaFinal);
  if (existente) {
    existente.cantidad += cantFinal;
  } else {
    carrito.push({
      id: producto.id,
      talla: tallaFinal,
      cantidad: cantFinal
    });
  }
  guardarCarrito(carrito);
}

function cambiarCantidadItem(index, delta) {
  const carrito = obtenerCarrito();
  const item = carrito[index];
  if (!item) return;

  item.cantidad += delta;
  if (item.cantidad <= 0) {
    carrito.splice(index, 1);
  }
  guardarCarrito(carrito);
  renderizarCarrito();
  renderizarResumenPago();
}

function eliminarItemCarrito(index) {
  const carrito = obtenerCarrito();
  carrito.splice(index, 1);
  guardarCarrito(carrito);
  renderizarCarrito();
  renderizarResumenPago();
}

function calcularSubtotalCentimos(carrito) {
  return carrito.reduce((acc, item) => {
    const prod = CATALOGO.find((p) => p.id === item.id);
    if (!prod) return acc;
    return acc + prod.precioCentimos * (item.cantidad || 0);
  }, 0);
}

function renderizarCatalogo() {
  const contenedor = document.getElementById("catalogo-grid");
  if (!contenedor) return;

  contenedor.innerHTML = CATALOGO.map(
    (prod) => `
      <article class="tarjeta-producto">
        <a href="producto.html?id=${encodeURIComponent(prod.id)}" class="marco-imagen">
          <img
            src="${prod.frente}"
            data-frente="${prod.frente}"
            data-dorso="${prod.dorso}"
            alt="${prod.nombre} frente"
            loading="lazy"
          />
        </a>
        <div class="info-producto">
          <h3>${prod.nombre}</h3>
          <p class="precio">${formatearEuros(prod.precioCentimos)} <span class="nota">(estimado)</span></p>
          <a href="producto.html?id=${encodeURIComponent(prod.id)}" class="btn">Ver prenda</a>
        </div>
      </article>
    `
  ).join("");

  contenedor.querySelectorAll(".tarjeta-producto").forEach((tarjeta) => {
    const img = tarjeta.querySelector("img");
    if (!img) return;
    tarjeta.addEventListener("mouseenter", () => {
      if (img.dataset.dorso) img.src = img.dataset.dorso;
    });
    tarjeta.addEventListener("mouseleave", () => {
      if (img.dataset.frente) img.src = img.dataset.frente;
    });
  });
}

function renderizarDetalleProducto() {
  const contenedor = document.getElementById("detalle-producto");
  if (!contenedor) return;

  const params = new URLSearchParams(window.location.search);
  const prod = obtenerProducto(params.get("id"));
  let tallaSeleccionada = prod.tallas[0] || "M";
  let vistaActual = "frente";

  contenedor.innerHTML = `
    <div class="galeria-producto">
      <img id="foto-detalle" src="${prod.frente}" alt="${prod.nombre}" />
      <div class="controles-vista">
        <button type="button" id="btn-frente">Frente</button>
        <button type="button" id="btn-dorso">Dorso</button>
      </div>
    </div>
    <div class="ficha-producto">
      <p class="categoria">${prod.categoria}</p>
      <h1>${prod.nombre}</h1>
      <p class="precio">${formatearEuros(prod.precioCentimos)}</p>
      <p class="descripcion">${prod.descripcion}</p>
      <div class="selector-tallas" id="selector-tallas">
        ${prod.tallas
          .map(
            (t) =>
              `<button type="button" class="talla-btn ${t === tallaSeleccionada ? "activa" : ""}" data-talla="${t}">${t}</button>`
          )
          .join("")}
      </div>
      <button type="button" id="btn-agregar-carrito" class="btn-principal">Añadir al carrito</button>
      <p id="mensaje-anadido" class="mensaje-estado" role="status"></p>
    </div>
  `;

  const foto = document.getElementById("foto-detalle");
  document.getElementById("btn-frente")?.addEventListener("click", () => {
    vistaActual = "frente";
    if (foto) foto.src = prod.frente;
  });
  document.getElementById("btn-dorso")?.addEventListener("click", () => {
    vistaActual = "dorso";
    if (foto) foto.src = prod.dorso;
  });

  contenedor.querySelectorAll(".talla-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      tallaSeleccionada = btn.dataset.talla || "M";
      contenedor.querySelectorAll(".talla-btn").forEach((b) => b.classList.remove("activa"));
      btn.classList.add("activa");
    });
  });

  document.getElementById("btn-agregar-carrito")?.addEventListener("click", () => {
    agregarAlCarrito(prod.id, tallaSeleccionada, 1);
    const msg = document.getElementById("mensaje-anadido");
    if (msg) {
      msg.textContent = `Añadido: ${prod.nombre} (Talla ${tallaSeleccionada}, vista ${vistaActual}).`;
    }
  });
}

function renderizarCarrito() {
  const contenedor = document.getElementById("lista-carrito");
  const totalEl = document.getElementById("subtotal-carrito");
  if (!contenedor) return;

  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    contenedor.innerHTML = `<p>Tu carrito está vacío.</p>`;
    if (totalEl) totalEl.textContent = formatearEuros(0);
    return;
  }

  contenedor.innerHTML = carrito
    .map((item, idx) => {
      const prod = CATALOGO.find((p) => p.id === item.id);
      if (!prod) return "";
      const lineaCentimos = prod.precioCentimos * item.cantidad;
      return `
        <div class="item-carrito">
          <div>
            <strong>${prod.nombre}</strong>
            <span>Talla ${item.talla}</span>
            <span>${formatearEuros(lineaCentimos)}</span>
          </div>
          <div class="acciones-item">
            <button type="button" onclick="cambiarCantidadItem(${idx}, -1)">-</button>
            <span>${item.cantidad}</span>
            <button type="button" onclick="cambiarCantidadItem(${idx}, 1)">+</button>
            <button type="button" onclick="eliminarItemCarrito(${idx})">Eliminar</button>
          </div>
        </div>
      `;
    })
    .join("");

  if (totalEl) {
    totalEl.textContent = formatearEuros(calcularSubtotalCentimos(carrito));
  }
}

function renderizarResumenPago() {
  const resumenEl = document.getElementById("resumen-pago");
  const zonaSelect = document.getElementById("zona-envio");
  if (!resumenEl) return;

  const carrito = obtenerCarrito();
  const zonaKey = zonaSelect?.value || "peninsula";
  const zona = ZONAS_ENVIO[zonaKey] || ZONAS_ENVIO.peninsula;
  const subtotal = calcularSubtotalCentimos(carrito);
  const total = carrito.length > 0 ? subtotal + zona.costeCentimos : 0;

  resumenEl.innerHTML = `
    <p>Subtotal: <strong>${formatearEuros(subtotal)}</strong></p>
    <p>Envío (${zona.nombre}): <strong>${formatearEuros(carrito.length > 0 ? zona.costeCentimos : 0)}</strong></p>
    <p>Total estimado: <strong>${formatearEuros(total)}</strong></p>
  `;
}

async function iniciarCheckoutStripe(evento) {
  evento.preventDefault();

  const estadoEl = document.getElementById("estado-checkout");
  const botonEl = document.getElementById("btn-pagar");
  const emailInput = document.getElementById("email-cliente");
  const zonaSelect = document.getElementById("zona-envio");

  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    if (estadoEl) estadoEl.textContent = "Añade al menos una prenda antes de pagar.";
    return;
  }

  const email = (emailInput?.value || "").trim();
  const zonaEnvio = zonaSelect?.value || "peninsula";

  const items = carrito.map((item) => ({
    id: item.id,
    talla: item.talla,
    cantidad: item.cantidad
  }));

  try {
    if (botonEl) botonEl.disabled = true;
    if (estadoEl) estadoEl.textContent = "Conectando con Stripe...";

    const respuesta = await fetch(ENDPOINT_CHECKOUT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, zonaEnvio, items })
    });

    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok || !datos.url) {
      throw new Error(datos.error || "No se pudo iniciar la sesión de pago.");
    }

    window.location.href = datos.url;
  } catch (err) {
    if (estadoEl) estadoEl.textContent = err.message || "Error al iniciar el pago.";
    if (botonEl) botonEl.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  actualizarContadorCarrito();
  renderizarCatalogo();
  renderizarDetalleProducto();
  renderizarCarrito();
  renderizarResumenPago();

  document.getElementById("zona-envio")?.addEventListener("change", renderizarResumenPago);
  document.getElementById("form-pago")?.addEventListener("submit", iniciarCheckoutStripe);
});
