// ============================================================================
// [HITO BLACES: FRONTEND_PORTAL_CONCIERGE] Villa San Rafael v2.0
// Transport Adapter + Agente Concierge + Bilingüe ES/EN + Fallback Multimedia
// ============================================================================

const API_URL = "https://script.google.com/macros/s/AKfycbwCuuCErgJuZnj5LPRI9TaJsESWqFCMrCb6SbZEB3um2oSJdKXgsDWz66QVt6E0McAAJg/exec";

let siteData = {
  config: {},
  experiencias: [],
  itinerarios: [],
  planes: [],
  sesiones: [],
  productos: [],
  galeria: [],
  resenas: [],
  especialistas: []
};
let lang = "es";
let fisioFilter = "Todos";

const DICT = {
  es: {
    nav_retiros: "Retiros y Pasadías", nav_fisio: "Fisioterapia", nav_prod: "Productos", nav_gal: "Galería", nav_contact: "Ubicación y Contacto",
    concierge_tag: "Guía de Bienestar", concierge_reset: "Empezar de nuevo", explore_skip: "Prefiero explorar todo el catálogo por mi cuenta ↓",
    sec_retiros_t: "Retiros y Pasadías de Bienestar", sec_retiros_s: "Jornadas guiadas en la montaña para respirar, soltar tensiones y renovar energía.",
    sec_fisio_t: "Fisioterapia y Cuidado Corporal", sec_fisio_s: "Atención terapéutica personalizada en un entorno natural de calma.",
    flt_all: "Todos", flt_ind: "Individuales", flt_grp: "Grupales",
    sec_prod_t: "Línea Botánica y Natural", sec_prod_s: "Preparaciones artesanales seleccionadas para prolongar tu bienestar en casa.",
    sec_gal_t: "Nuestro Espacio y Experiencias", sec_cont_t: "Visítanos o Escríbenos",
    sec_cont_s: "Agenda tu valoración, reserva un cupo o solicita orientación personalizada.",
    btn_route: "Cómo llegar (Maps / Waze)", lbl_name: "Tu nombre *", lbl_phone: "Tu WhatsApp / Teléfono *",
    lbl_interest: "¿Qué te interesa?", lbl_msg: "Cuéntanos brevemente qué necesitas", btn_send: "Enviar solicitud",
    c_q1: "¿Qué estás buscando hoy?",
    c_opt_fisio: "💆‍♀️ Aliviar mi cuerpo (Fisioterapia)",
    c_opt_retiro: "🌿 Desconectarme (Retiros / Pasadías)",
    c_opt_prod: "🍯 Cuidado natural en casa",
    c_opt_unsure: "✨ Aún no lo sé, oriéntame",
    c_wa_cta: "Reservar / Consultar por WhatsApp",
    c_other: "Ver otra opción"
  },
  en: {
    nav_retiros: "Retreats & Day Passes", nav_fisio: "Physiotherapy", nav_prod: "Products", nav_gal: "Gallery", nav_contact: "Location & Contact",
    concierge_tag: "Wellness Guide", concierge_reset: "Start over", explore_skip: "I prefer to browse the full catalog myself ↓",
    sec_retiros_t: "Wellness Retreats & Day Passes", sec_retiros_s: "Guided mountain sessions to breathe, release tension, and renew energy.",
    sec_fisio_t: "Physiotherapy & Body Care", sec_fisio_s: "Personalized therapeutic care in a peaceful natural setting.",
    flt_all: "All", flt_ind: "Individual", flt_grp: "Group",
    sec_prod_t: "Botanical & Natural Line", sec_prod_s: "Artisanal preparations crafted to extend your wellness at home.",
    sec_gal_t: "Our Sanctuary & Experiences", sec_cont_t: "Visit or Message Us",
    sec_cont_s: "Book your assessment, reserve a spot, or request personal guidance.",
    btn_route: "Directions (Maps / Waze)", lbl_name: "Your name *", lbl_phone: "Your WhatsApp / Phone *",
    lbl_interest: "What are you interested in?", lbl_msg: "Tell us briefly what you need", btn_send: "Send request",
    c_q1: "What are you looking for today?",
    c_opt_fisio: "💆‍♀️ Relieve body pain (Physiotherapy)",
    c_opt_retiro: "🌿 Disconnect in nature (Retreats)",
    c_opt_prod: "🍯 Natural care at home",
    c_opt_unsure: "✨ Not sure yet, guide me",
    c_wa_cta: "Book / Ask via WhatsApp",
    c_other: "See another option"
  }
};

// ============================================================================
// [HITO BLACES: SAFE_FETCH_CORS] Transport Adapter con Timeout e Idempotencia
// ============================================================================
async function transportGetPublic() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(API_URL + "?t=" + Date.now(), { method: "GET", redirect: "follow", signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("HTTP_" + res.status);
    const json = await res.json();
    if (json && json.ok && json.data) return json.data;
    throw new Error("INVALID_PAYLOAD");
  } finally {
    clearTimeout(timer);
  }
}

async function transportPostLead(payload, requestId) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "REGISTRAR_LEAD", requestId: requestId, payload: payload }),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    const json = await res.json();
    return { status: json.ok ? "CONFIRMED" : "REJECTED", data: json };
  } catch (err) {
    // Nunca simular éxito si hay error opaco de CORS o timeout
    return { status: "UNCONFIRMED", error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

// ============================================================================
// INICIALIZACIÓN Y RENDERIZADO
// ============================================================================
document.addEventListener("DOMContentLoaded", async () => {
  renderConciergeStep1();
  setupEvents();
  try {
    const data = await transportGetPublic();
    siteData = data;
    aplicarConfig();
    renderRetiros();
    renderFisio();
    renderProductos();
    renderGaleriaYResenas();
    renderConciergeStep1();
  } catch (err) {
    console.warn("Cargando en modo respaldo local:", err);
  }
});

function setupEvents() {
  document.getElementById("btnLang").addEventListener("click", () => {
    lang = lang === "es" ? "en" : "es";
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const k = el.dataset.i18n;
      if (DICT[lang][k]) el.textContent = DICT[lang][k];
    });
    renderConciergeStep1();
    renderRetiros();
    renderFisio();
    renderProductos();
  });

  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      fisioFilter = btn.dataset.filter;
      renderFisio();
    });
  });

  document.getElementById("btnConciergeReset").addEventListener("click", renderConciergeStep1);

  document.getElementById("btnHelpPublic").addEventListener("click", () => {
    openPubModal(lang === "es" ? "Ayuda Express" : "Express Help", `
      <p style="margin-bottom:10px;"><strong>1. Qué haces:</strong> Eliges una opción en la Guía de Bienestar o exploras los servicios.</p>
      <p style="margin-bottom:10px;"><strong>2. Qué pasa:</strong> Te mostramos tarifas reales, fechas disponibles y planes recomendados.</p>
      <p><strong>3. Qué sigue:</strong> Tocas el botón de WhatsApp para conversar directo con Blanca Esther sin intermediarios.</p>
    `);
  });

  document.getElementById("btnAboutFactoryPub").addEventListener("click", () => {
    openPubModal("BlaCes Project Technologies", `
      <div class="factory-zone" style="background:var(--factory-fondo);padding:14px;border-radius:12px;">
        <p style="margin-bottom:8px;"><strong>Villa San Rafael v2.0</strong> — Ingeniería Web Autónoma.</p>
        <p style="font-size:0.88rem;color:#444;margin-bottom:10px;">Desarrollado bajo arquitectura Free-First (GitHub Pages + Google Apps Script + Google Sheets + Drive) para autonomía operativa total.</p>
        <p style="font-size:0.8rem;color:#595959;">Privacidad: No vendemos datos ni usamos rastreadores publicitarios.</p>
      </div>
    `);
  });

  document.getElementById("btnClosePubModal").addEventListener("click", closePubModal);

  // Envío formulario contacto
  document.getElementById("formContacto").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSendContact");
    const statusEl = document.getElementById("contactStatus");
    const payload = {
      nombre: document.getElementById("cNombre").value.trim(),
      telefono: document.getElementById("cTel").value.trim(),
      interes: document.getElementById("cInteres").value,
      mensaje: document.getElementById("cMsg").value.trim()
    };
    btn.disabled = true;
    statusEl.textContent = lang === "es" ? "Enviando solicitud..." : "Sending request...";

    const reqId = "WEB-" + Date.now();
    const res = await transportPostLead(payload, reqId);
    btn.disabled = false;

    if (res.status === "CONFIRMED") {
      statusEl.style.color = "#1E6B3A";
      statusEl.textContent = lang === "es"
        ? "✓ Solicitud recibida. También puedes escribirnos por WhatsApp para atención inmediata."
        : "✓ Request received. You can also message us on WhatsApp for immediate assistance.";
      e.target.reset();
    } else {
      statusEl.style.color = "#B3261E";
      statusEl.innerHTML = (lang === "es"
        ? "RESULTADO NO CONFIRMADO por señal de red. "
        : "RESULT UNCONFIRMED due to network signal. ") +
        `<a href="${buildWaUrl(`Hola Blanca, soy ${payload.nombre}. Me interesa: ${payload.interes}. ${payload.mensaje}`)}" target="_blank" style="color:#0B7A3B;font-weight:700;">Abrir WhatsApp directo →</a>`;
    }
  });
}

function aplicarConfig() {
  const c = siteData.config || {};
  if (c.titulo_sitio) {
    document.getElementById("navBrandTitle").textContent = c.titulo_sitio;
    document.getElementById("heroTitle").textContent = c.titulo_sitio;
  }
  if (c.mensaje_bienvenida) document.getElementById("heroSub").textContent = c.mensaje_bienvenida;
  if (c.subtitulo_social) document.getElementById("heroBadge").textContent = c.subtitulo_social;
  if (c.ubicacion) document.getElementById("txtUbicacion").textContent = c.ubicacion;
  if (c.url_mapa_embed) document.getElementById("mapIframe").src = c.url_mapa_embed;

  const routeUrl = (c.waze_maps_link || "").replace(/^\[+/, "").replace(/\]+$/, "") || "https://maps.google.com/?q=3.6383084,-76.191293";
  document.getElementById("btnMapsLink").href = routeUrl;

  const waDefault = buildWaUrl("Hola Blanca Esther, vengo desde la página de Villa San Rafael y quisiera información.");
  document.getElementById("btnWaDirect").href = waDefault;
  document.getElementById("waFloatBtn").href = waDefault;
  if (c.url_foto_portada) {
    const heroEl = document.getElementById("inicio");
    const cleanHero = resolverImagen(c.url_foto_portada, "assets/Imagenes/galeria-rio.jpg");
    heroEl.style.backgroundImage = `linear-gradient(180deg, rgba(35, 53, 41, 0.78) 0%, rgba(52, 77, 60, 0.72) 100%), url("${cleanHero}")`;
  }
}

// ============================================================================
// [HITO BLACES: AGENTE_CONCIERGE] Guía de Bienestar en 3 Pasos
// ============================================================================
function renderConciergeStep1() {
  document.getElementById("btnConciergeReset").style.display = "none";
  const t = DICT[lang];
  document.getElementById("conciergeBody").innerHTML = `
    <h2 class="concierge-title">${t.c_q1}</h2>
    <div class="concierge-grid">
      <button type="button" class="choice-btn" onclick="runConciergeRoute('fisio')">${t.c_opt_fisio}</button>
      <button type="button" class="choice-btn" onclick="runConciergeRoute('retiro')">${t.c_opt_retiro}</button>
      <button type="button" class="choice-btn" onclick="runConciergeRoute('producto')">${t.c_opt_prod}</button>
      <button type="button" class="choice-btn" onclick="runConciergeRoute('unsure')">${t.c_opt_unsure}</button>
    </div>
  `;
}

function runConciergeRoute(route) {
  document.getElementById("btnConciergeReset").style.display = "inline-block";
  const t = DICT[lang];
  let title = "", desc = "", price = "", waText = "", altRoute = "fisio";

  if (route === "retiro" || route === "unsure") {
    const abierto = (siteData.experiencias || []).find(x => String(x.Estado || "").toLowerCase() !== "agotado");
    if (abierto) {
      title = abierto.Nombre_Retiro;
      desc  = abierto.Descripcion_Corta || "Jornada integral de descanso, alimentación consciente y conexión natural.";
      price = "$" + Number(abierto.Valor_Total || 0).toLocaleString("es-CO") + " COP";
      waText = lang === "es"
        ? `Hola Blanca Esther, la Guía de Bienestar me recomendó "${title}" y me gustaría reservar.`
        : `Hello Blanca Esther, the Wellness Guide recommended "${title}" and I would like to book.`;
      altRoute = "fisio";
    } else {
      route = "fisio"; // Fallback automático si no hay retiros abiertos
    }
  }

  if (route === "fisio") {
    const plan = (siteData.planes || [])[0];
    title = plan ? plan.Nombre_Plan : "Valoración y Sesión de Fisioterapia";
    desc  = plan ? plan.Descripcion_General : "Atención personalizada enfocada en aliviar dolor, mejorar movilidad y recuperar tu bienestar.";
    price = plan ? ("$" + Number(plan.Valor_Plan || 0).toLocaleString("es-CO") + " COP") : "";
    waText = lang === "es"
      ? `Hola Blanca Esther, quisiera agendar una valoración de "${title}" en Villa San Rafael.`
      : `Hello Blanca Esther, I would like to schedule an assessment for "${title}" at Villa San Rafael.`;
    altRoute = "producto";
  }

  if (route === "producto") {
    const prod = (siteData.productos || [])[0];
    title = prod ? prod.Nombre_Producto : "Línea Natural Villa San Rafael";
    desc  = prod ? prod.Beneficio_Clave : "Productos artesanales naturales elaborados con cuidado para tu salud diaria.";
    price = prod ? ("$" + Number(prod.Precio || 0).toLocaleString("es-CO") + " COP") : "";
    waText = lang === "es"
      ? `Hola Blanca Esther, me interesa adquirir "${title}" de Villa San Rafael.`
      : `Hello Blanca Esther, I am interested in purchasing "${title}" from Villa San Rafael.`;
    altRoute = "retiro";
  }

  // Registro silencioso no bloqueante del interés en LEADS_CONTACTO
  transportPostLead({ nombre: "Guía Concierge", telefono: "Pendiente WA", interes: title, mensaje: "Ruta: " + route }, "CONC-" + Date.now());

  document.getElementById("conciergeBody").innerHTML = `
    <p style="font-size:0.82rem;font-weight:700;color:var(--terracota-text);margin-bottom:4px;">
      ${lang === "es" ? "RECOMENDACIÓN PARA TI" : "RECOMMENDED FOR YOU"}
    </p>
    <h3 class="concierge-title" style="margin-bottom:6px;">${esc(title)}</h3>
    ${price ? `<p style="font-weight:700;color:var(--primary);margin-bottom:8px;">${esc(price)}</p>` : ""}
    <p style="font-size:0.94rem;color:var(--text-muted);margin-bottom:16px;">${esc(desc)}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <a class="btn btn-wa" href="${buildWaUrl(waText)}" target="_blank" rel="noopener" style="flex:2;">${t.c_wa_cta}</a>
      <button type="button" class="btn btn-outline" onclick="runConciergeRoute('${altRoute}')" style="flex:1;">${t.c_other}</button>
    </div>
  `;
}

// ============================================================================
// RENDERIZADO DE SECCIONES CON FALLBACK MULTIMEDIA
// ============================================================================
function parseNum(val) {
  if (typeof val === "number") return isNaN(val) ? 0 : val;
  const limpio = String(val || "0").replace(/[^\d]/g, "");
  return Number(limpio) || 0;
}

function fmtMoneda(val) {
  const n = parseNum(val);
  return n > 0 ? "$" + n.toLocaleString("es-CO") + " COP" : (lang === "es" ? "Consultar tarifa" : "Inquire for pricing");
}

function renderRetiros() {
  const cont = document.getElementById("gridRetiros");
  const list = siteData.experiencias || [];
  if (!list.length) { cont.innerHTML = "<p>Próximamente nuevas fechas de retiros y pasadías.</p>"; return; }
  cont.innerHTML = list.map(r => {
    const img = resolverImagen(r.Drive_URL_Imagen, "assets/Imagenes/retiro-pomo.jpg");
    const wa  = buildWaUrl(`Hola Blanca, quiero información sobre ${r.Nombre_Retiro}`);
    return `
      <article class="card">
        <img class="card-img" src="${img}" alt="${esc(r.Nombre_Retiro)}" loading="lazy" onerror="this.onerror=null;this.src='assets/Imagenes/retiro-pomo.jpg';">
        <div class="card-body">
          <div class="card-kicker">${esc(r.Tipo_Retiro || "Experiencia")} · ${esc(r.Estado || "Abierto")}</div>
          <h3 class="card-title">${esc(r.Nombre_Retiro)}</h3>
          <div class="card-price">${fmtMoneda(r.Valor_Total)}</div>
          <p class="card-text">${esc(r.Descripcion_Corta)}</p>
          <a class="btn btn-wa" href="${wa}" target="_blank" rel="noopener">Reservar cupo por WhatsApp</a>
        </div>
      </article>
    `;
  }).join("");
}

function renderFisio() {
  const cont = document.getElementById("gridFisio");
  const list = (siteData.planes || []).filter(p => fisioFilter === "Todos" || String(p.Modalidad || "").toLowerCase() === fisioFilter.toLowerCase());
  cont.innerHTML = list.map(p => {
    const wa = buildWaUrl(`Hola Blanca, me interesa el plan de fisioterapia: ${p.Nombre_Plan}`);
    return `
      <article class="card">
        const imgFisio = resolverImagen(siteData.config && siteData.config.url_foto_fisio, "assets/Imagenes/fisioterapia.jpg");
        <div class="card-body">
          <div class="card-kicker">${esc(p.Modalidad)} · ${esc(p.Total_Sesiones)} sesiones</div>
          <h3 class="card-title">${esc(p.Nombre_Plan)}</h3>
          <div class="card-price">${fmtMoneda(p.Valor_Plan)}</div>
          <p class="card-text">${esc(p.Descripcion_General)}</p>
          <a class="btn btn-primary" href="${wa}" target="_blank" rel="noopener">Agendar valoración</a>
        </div>
      </article>
    `;
  }).join("");

  const esps = siteData.especialistas || [];
  if (esps.length) {
    document.getElementById("boxEspecialistas").innerHTML = esps.map(e => `
      <div class="card" style="flex-direction:row;align-items:center;padding:16px;gap:16px;flex-wrap:wrap;">
        <img src="${resolverImagen(e.Foto_URL, "assets/Imagenes/blanca-perdomo.jpg")}" alt="${esc(e.Nombre)}" style="width:88px;height:88px;border-radius:50%;object-fit:cover;" onerror="this.onerror=null;this.src='assets/Imagenes/blanca-perdomo.jpg';">
        <div style="flex:1;min-width:220px;">
          <div class="card-kicker">${esc(e.Titulo_Profesional)} · ${esc(e.Experiencia_Anos)}</div>
          <h3 class="card-title" style="margin-bottom:4px;">${esc(e.Nombre)}</h3>
          <p style="font-size:0.9rem;color:var(--text-muted);">${esc(e.Biografia_Corta)}</p>
        </div>
      </div>
    `).join("");
  }
}

function renderProductos() {
  const cont = document.getElementById("gridProductos");
  const list = siteData.productos || [];
  cont.innerHTML = list.map(p => {
    const img = resolverImagen(p.URL_Imagen, "assets/Imagenes/mantequilla.jpg");
    const wa  = buildWaUrl(`Hola Blanca, quiero pedir el producto: ${p.Nombre_Producto}`);
    return `
      <article class="card">
        <img class="card-img" src="${img}" alt="${esc(p.Nombre_Producto)}" loading="lazy" onerror="this.onerror=null;this.src='assets/Imagenes/mantequilla.jpg';">
        <div class="card-body">
          <div class="card-kicker">${esc(p.Presentacion)}</div>
          <h3 class="card-title">${esc(p.Nombre_Producto)}</h3>
          <div class="card-price">${fmtMoneda(p.Precio)}</div>
          <p class="card-text">${esc(p.Beneficio_Clave)}</p>
          <a class="btn btn-wa" href="${wa}" target="_blank" rel="noopener">Pedir por WhatsApp</a>
        </div>
      </article>
    `;
  }).join("");
}

function renderGaleriaYResenas() {
  const gal = siteData.galeria || [];
  const galBox = document.getElementById("gridGaleria");
  if (gal.length) {
    galBox.innerHTML = gal.map(g => `<img src="${resolverImagen(g.URL_Recurso, "assets/Imagenes/galeria-rio.jpg")}" alt="${esc(g.Titulo)}" loading="lazy" onerror="this.onerror=null;this.src='assets/Imagenes/galeria-rio.jpg';">`).join("");
  } else {
    galBox.innerHTML = ["galeria-rio.jpg", "galeria-huerta.jpg", "galeria-almuerzo.jpg"]
      .map(f => `<img src="assets/Imagenes/${f}" alt="Villa San Rafael" loading="lazy">`).join("");
  }

  const res = siteData.resenas || [];
  document.getElementById("gridResenas").innerHTML = res.map(r => `
    <article class="card" style="padding:18px;">
      <div class="card-kicker">${"★".repeat(Number(r.Calificacion || 5))} · ${esc(r.Servicio_Tomado)}</div>
      <p class="card-text" style="font-style:italic;">"${esc(r.Testimonio)}"</p>
      <div style="font-weight:700;font-size:0.9rem;color:var(--primary);">${esc(r.Nombre_Cliente)} · <span style="font-weight:400;color:var(--text-muted);">${esc(r.Rol_Ciudad)}</span></div>
    </article>
  `).join("");
}

function resolverImagen(url, fallback) {
  if (!url) return fallback;
  const s = String(url).trim();
  const match = s.match(/\/d\/([a-zA-Z0-9_-]+)/) || s.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && s.indexOf("drive.google.com") !== -1) {
    return "https://lh3.googleusercontent.com/d/" + match[1];
  }
  return s;
}

function buildWaUrl(mensaje) {
  const num = String((siteData.config && siteData.config.whatsapp_numero) || "573158272120").replace(/\D/g, "");
  return `https://wa.me/${num}?text=${encodeURIComponent(mensaje)}`;
}

function openPubModal(title, html) {
  document.getElementById("pubModalTitle").textContent = title;
  document.getElementById("pubModalBody").innerHTML = html;
  document.getElementById("publicModal").classList.add("open");
}
function closePubModal() {
  document.getElementById("publicModal").classList.remove("open");
}

function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}


