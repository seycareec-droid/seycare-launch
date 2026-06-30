import { useState, useEffect } from "react";

const LS = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

async function askClaude(sys, user, onChunk) {
  const apiKey = LS.get("seycare_api_key", "");
  if (!apiKey) {
    const m = "⚠️ No has configurado tu API key todavía. Ve a Configuración y pégala ahí primero.";
    onChunk(m);
    return m;
  }
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1200, stream: true, system: sys, messages: [{ role: "user", content: user }] }),
    });
    if (!res.ok) {
      const errText = await res.text();
      const m = `❌ Error de la API (${res.status}). Verifica que tu key sea correcta y tenga créditos. Detalle: ${errText.slice(0,150)}`;
      onChunk(m);
      return m;
    }
    const reader = res.body.getReader(); const dec = new TextDecoder(); let full = "";
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      for (const line of dec.decode(value).split("\n")) {
        if (line.startsWith("data: ")) {
          try { const d = JSON.parse(line.slice(6)); if (d.type === "content_block_delta" && d.delta?.text) { full += d.delta.text; onChunk(full); } } catch {}
        }
      }
    }
    return full;
  } catch { const m = "❌ Error al conectar con la IA. Verifica tu conexión."; onChunk(m); return m; }
}

// ─── FECHAS DINÁMICAS ────────────────────────────────────────────────────────
function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }
function fmtShort(date) { return date.toLocaleDateString("es-EC", { weekday: "short", day: "numeric", month: "short" }); }
function fmtFull(date) { return date.toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "long" }); }
function fmtISO(date) { return date.toISOString().split("T")[0]; }

function buildCalendar(masterclassDate) {
  const mc = new Date(masterclassDate + "T12:00:00");
  return {
    masterclass:   mc,
    ventasCierre:  addDays(mc, 3),   // miércoles post-masterclass
    cursAcceso:    addDays(mc, 19),  // ~3 semanas después
    pautaInicio:   addDays(mc, -8),  // sábado 8 días antes
    captInicio:    addDays(mc, -8),  // mismo día que pauta
    choqueInicio:  addDays(mc, -18), // 10 días de choque antes de pauta
    ventasInicio:  addDays(mc, 1),   // lunes post-masterclass
  };
}

// ─── PLANTILLA DE PLAN (días relativos a la masterclass) ─────────────────────
function buildPlan(cal) {
  const mc = cal.masterclass;
  const d = (n) => fmtShort(addDays(mc, n));

  return [
    // CHOQUE -18 a -9
    { id:1,  fase:"Choque",      faseIcon:"🔥", offsetDia:-18, red:"IG + TT",       mins:40, urgente:false,
      tarea:"Reel: El dolor del aprendizaje desordenado",
      queEs:"Un reel directo que conecta con la frustración de tu audiencia. Sin intro. Arrancas con el dolor.",
      comoHacerlo:["Grábate frente a la cámara o con el trabajo de uñas de fondo","Arranca así: 'Llevas meses viendo tutoriales y tus uñas siguen viéndose básicas'","Habla 30-40 segundos máximo. Natural, sin leer.","Termina con CTA a la masterclass gratuita","Súbelo a IG Reels y TikTok el mismo día"],
      queEvitar:"No empieces presentándote. El hook es el dolor, no tú.",
      aiPrompt:"Crea el guión completo de un reel sobre la frustración de aprender uñas sola sin resultados. Hook de 3 segundos + desarrollo 35 segundos + CTA a masterclass gratuita. Sin intro. Directo al dolor." },
    { id:2,  fase:"Choque",      faseIcon:"🔥", offsetDia:-17, red:"IG + TT",       mins:40,
      tarea:"Reel: Uñas bonitas vs uñas rentables",
      queEs:"Comparación visual que rompe la creencia de que bonito = bien cobrado.",
      comoHacerlo:["Muestra dos trabajos con diferente acabado","Explica qué hace que uno se perciba más profesional","Mensaje central: 'No es el diseño, es el acabado'","Termina generando curiosidad sobre la masterclass"],
      queEvitar:"No compares marcas de productos. La diferencia es la técnica, no el material.",
      aiPrompt:"Guión de reel sobre la diferencia entre uñas bonitas y uñas rentables para Seycare Nails Ecuador. Hook visual + 30 segundos de explicación de qué hace que una manicura valga más + CTA a la masterclass." },
    { id:3,  fase:"Choque",      faseIcon:"🔥", offsetDia:-16, red:"IG + TT",       mins:35,
      tarea:"Reel: Si se ve barato, se cobra barato",
      queEs:"Verdad incómoda. Directo, sin filtros. De los que generan guardados.",
      comoHacerlo:["Hook: 'Si tu trabajo se ve barato, la clienta va a regatear. Siempre.'","Explica que el problema no es el material ni la clienta","El problema es el acabado y la percepción visual","CTA a la masterclass gratuita"],
      queEvitar:"No seas agresiva con las clientas. El mensaje es sobre el trabajo, no sobre juzgar.",
      aiPrompt:"Guión de reel verdad incómoda para Seycare Nails: si el trabajo se ve barato se cobra barato. Tono directo, sin rodeos. Hook fuerte + 35 seg + CTA masterclass." },
    { id:4,  fase:"Choque",      faseIcon:"🔥", offsetDia:-15, red:"IG + TT",       mins:35,
      tarea:"Reel: El problema de aprender con videos sueltos",
      queEs:"Ataca la alternativa gratuita. Explica por qué los tutoriales sueltos no generan resultados consistentes.",
      comoHacerlo:["'El problema no son los videos. El problema es que no hay ruta.'","Explica: aprendes técnicas sueltas pero sin orden no hay resultado","Ofrece la solución: clase en vivo con ruta clara"],
      queEvitar:"No ataques YouTube ni a otros creadores. El problema es la falta de estructura.",
      aiPrompt:"Guión de reel sobre por qué aprender uñas con videos sueltos no funciona. El problema es la falta de ruta. Hook + 35 seg + CTA masterclass." },
    { id:5,  fase:"Choque",      faseIcon:"🔥", offsetDia:-14, red:"IG",            mins:20,
      tarea:"Historia: encuesta de activación",
      queEs:"Historias simples con sticker de encuesta para reactivar el algoritmo y conocer tu audiencia.",
      comoHacerlo:["Historia 1: '¿Cuánto tiempo llevas haciendo uñas?' — Menos de 1 año / Más de 1 año","Historia 2: '¿Ya generas ingresos con las uñas?' — Sí / Todavía no","Historia 3: 'Viene algo especial para ustedes — link en bio'"],
      queEvitar:"No pongas más de 2 opciones por encuesta.",
      aiPrompt:"Texto para 3 historias de Instagram de Seycare Nails: encuesta tiempo haciendo uñas, encuesta ingresos, y anuncio de anticipación de la masterclass. Corto, directo, con emojis naturales." },
    { id:6,  fase:"Choque",      faseIcon:"🔥", offsetDia:-13, red:"IG + TT",       mins:40,
      tarea:"Reel: Qué hace que una manicura se perciba como profesional",
      queEs:"Mini enseñanza de valor real. Das algo concreto y aplicable — genera confianza y guardados.",
      comoHacerlo:["Enseña 1-2 elementos específicos del acabado profesional","Muestra el proceso o resultado mientras hablas","Que alguien pueda aplicarlo inmediatamente","Al final: 'El [fecha masterclass] enseño las 3 claves completas — gratis'"],
      queEvitar:"No des todo en un solo reel. Da suficiente para generar valor pero que quieran más.",
      aiPrompt:"Guión de reel educativo sobre qué hace que una manicura se perciba como profesional. Enseña 1-2 elementos específicos del acabado. Tono de experta que enseña. CTA a la masterclass." },
    { id:7,  fase:"Choque",      faseIcon:"🔥", offsetDia:-12, red:"IG + TT",       mins:35,
      tarea:"Reel: 3 señales de que tu trabajo no se percibe como profesional",
      queEs:"Lista que hace que tu audiencia diga 'esto me pasa a mí'. Genera identificación masiva.",
      comoHacerlo:["Presenta 3 señales concretas y visuales","Habla con empatía, no con juicio","'Si reconoces alguna, no es tu culpa — nadie te enseñó esto con orden'","CTA a la masterclass"],
      queEvitar:"No hagas la lista muy larga. 3 señales es suficiente.",
      aiPrompt:"Guión de reel con 3 señales concretas de que el trabajo de uñas no se percibe como profesional. Específico, visual, con empatía. CTA masterclass." },
    { id:8,  fase:"Choque",      faseIcon:"🔥", offsetDia:-11, red:"IG + WA",       mins:25,
      tarea:"Primera mención directa de la masterclass gratuita",
      queEs:"Por primera vez hablas directamente del evento. Simple, claro, con fecha.",
      comoHacerlo:["Historia de IG + mensaje al grupo de WhatsApp","Menciona el nombre, la fecha y qué aprenderán","'Los cupos son limitados. Link en bio para registrarte'"],
      queEvitar:"No hagas una presentación larga. El primer anuncio debe ser simple y directo.",
      aiPrompt:"Texto para historia de Instagram y mensaje de WhatsApp del primer anuncio de la masterclass gratuita 'De Uñas Simples a Uñas Rentables' de Seycare Nails. Simple, directo, con CTA claro. Una versión para IG y otra para WA." },
    { id:9,  fase:"Choque",      faseIcon:"🔥", offsetDia:-10, red:"IG + TT",       mins:40,
      tarea:"Reel: Por qué antes no te funcionó aprender online",
      queEs:"Responde la objeción más grande antes de que aparezca.",
      comoHacerlo:["'Si ya intentaste aprender online y no funcionó, esto es lo que pasó'","Nombra las razones: sin ruta, sin acompañamiento, sin práctica guiada","Muestra que lo que ofreces es diferente","CTA al registro"],
      queEvitar:"No hables mal de otros cursos. Habla solo de lo que hace diferente tu método.",
      aiPrompt:"Guión de reel sobre por qué el aprendizaje online de uñas falla generalmente y por qué Seycare es diferente. Valida frustración, explica razones reales, presenta la solución. CTA masterclass." },
    { id:10, fase:"Choque",      faseIcon:"🔥", offsetDia:-9,  red:"IG + TT + WA",  mins:30,
      tarea:"Anticipación: mañana arrancan los registros",
      queEs:"Último día de choque. Genera anticipación para el inicio de la pauta.",
      comoHacerlo:["Reel corto o historia: 'Mañana activo algo especial para ustedes'","Mensaje WA: 'Mañana abro los registros para la masterclass'","Genera curiosidad sin revelar todo"],
      queEvitar:"No reveles todos los detalles. Genera anticipación.",
      aiPrompt:"Reel corto de anticipación y mensaje de WhatsApp para el día anterior al inicio de la pauta de Seycare Nails. Genera curiosidad. Sin revelar demasiado." },
    // CAPTACIÓN -8 a -1
    { id:11, fase:"Captación",   faseIcon:"🎣", offsetDia:-8,  red:"Meta Ads + IG + WA", mins:45, urgente:true,
      tarea:"⚡ PAUTA ACTIVA — Verificar anuncios + abrir registros",
      queEs:"El día más importante. La pauta debe estar corriendo y los registros abiertos.",
      comoHacerlo:["Confirma con tu persona de Meta que los 6 anuncios están activos — pide captura","Verifica que el formulario de registro funciona","Historia en IG con el link de registro activo","Mensaje al grupo de WA: 'Los registros están abiertos'","Activa cuenta regresiva en historias"],
      queEvitar:"No asumas que la pauta está corriendo sin verificarlo. Revisa el Ads Manager.",
      aiPrompt:"Mensaje de WhatsApp y texto de historia de Instagram para el día que abren los registros de la masterclass gratuita de Seycare Nails. Urgencia real, CTA directo, tono celebratorio." },
    { id:12, fase:"Captación",   faseIcon:"🎣", offsetDia:-7,  red:"IG",            mins:20,
      tarea:"Historia: primer conteo de registradas",
      queEs:"Muestra que la gente se está registrando. El movimiento genera más movimiento.",
      comoHacerlo:["Si ya tienes registradas, muestra el número","Si son pocos, di 'los primeros lugares ya están tomados'","CTA: 'Regístrate antes de que se llene'"],
      queEvitar:"No inventes números.",
      aiPrompt:"Texto para historia de Instagram de Seycare Nails mostrando que los registros avanzan. Genera FOMO natural. CTA directo. Dos opciones: muchos registros y pocos pero creciendo." },
    { id:13, fase:"Captación",   faseIcon:"🎣", offsetDia:-6,  red:"IG + TT",       mins:40,
      tarea:"Reel: Por qué esta clase es diferente",
      queEs:"Diferenciación directa. Explica exactamente qué aprenderán y por qué vale su tiempo.",
      comoHacerlo:["Habla de las 3 claves del acabado que enseñarás","Explica que es en vivo, con preguntas, no grabado","Menciona que es gratuito y los cupos son limitados"],
      queEvitar:"No compares con otros cursos específicos.",
      aiPrompt:"Guión de reel de diferenciación para la masterclass de Seycare Nails. Qué aprenderán específicamente, por qué es diferente, por qué en vivo y gratuito. Urgencia de cupos. CTA registro." },
    { id:14, fase:"Captación",   faseIcon:"🎣", offsetDia:-5,  red:"IG + WA",       mins:25,
      tarea:"FAQ: responde las preguntas más frecuentes",
      queEs:"La gente tiene dudas antes de registrarse. Respóndelas antes de que te las hagan.",
      comoHacerlo:["'¿Es realmente gratis?' — Sí, completamente","'¿Necesito experiencia?' — No, todos los niveles","'¿Habrá replay?' — No, solo en vivo","'¿Cómo accedo?' — Link por WhatsApp el día antes"],
      queEvitar:"No respondas más de 5 preguntas. Demasiada info confunde.",
      aiPrompt:"Respuestas a 5 preguntas frecuentes sobre la masterclass gratuita de Seycare Nails, en formato historia de IG y mensaje WA. Respuestas cortas, claras, que empujen al registro." },
    { id:15, fase:"Captación",   faseIcon:"🎣", offsetDia:-4,  red:"IG + TT",       mins:35,
      tarea:"Reel calentamiento: Lo que intentaste y por qué no funcionó",
      queEs:"Profundiza en la objeción del fracaso anterior. Genera confianza y esperanza.",
      comoHacerlo:["Valida: 'Sé que ya intentaste aprender antes'","Nombra lo que intentaron sin resultado","Explica la diferencia: ruta + acompañamiento + práctica guiada"],
      queEvitar:"No prometas montos de dinero específicos. Promete claridad y técnica profesional.",
      aiPrompt:"Guión de reel de calentamiento sobre por qué el aprendizaje anterior no funcionó y cómo la masterclass de Seycare ofrece algo diferente. Empatía + diferenciación + CTA urgente al registro." },
    { id:16, fase:"Captación",   faseIcon:"🎣", offsetDia:-3,  red:"IG + WA",       mins:25,
      tarea:"Testimonio o resultado real",
      queEs:"El mejor argumento de venta es alguien más diciéndolo.",
      comoHacerlo:["Comparte un antes/después real con contexto","Si tienes testimonio escrito o en video, úsalo","Conecta el resultado con la masterclass","CTA al registro"],
      queEvitar:"No inventes testimonios ni exageres resultados.",
      aiPrompt:"Caption para compartir testimonio o resultado de Seycare Nails conectado a la masterclass. Dos versiones: con testimonio de alumna o con resultado propio." },
    { id:17, fase:"Captación",   faseIcon:"🎣", offsetDia:-2,  red:"IG + TT + WA",  mins:30,
      tarea:"URGENCIA: 48 horas para registrarte — sin replay",
      queEs:"El mensaje de urgencia más importante. Sin replay es real — úsalo.",
      comoHacerlo:["Sé directa: 'Quedan 48 horas para registrarte'","Confirma que NO habrá replay — esto es verdad","Lista rápida de lo que aprenderán","CTA directo: 'Link en bio — regístrate ahora'"],
      queEvitar:"No inventes urgencia falsa. 'Sin replay' ya es suficientemente real.",
      aiPrompt:"Reel y mensaje WA de urgencia para la masterclass de Seycare Nails. 48 horas. Sin replay confirmado. Lista de lo que aprenderán. CTA directo." },
    { id:18, fase:"Captación",   faseIcon:"🎣", offsetDia:-1,  red:"IG + WA",       mins:30,
      tarea:"Último recordatorio + link de acceso a registradas",
      queEs:"El día antes. Confirmación a registradas y último llamado.",
      comoHacerlo:["Envía link de acceso al live por WA a todas las registradas","Historia: 'Mañana es la clase — esto es lo que aprenderás'","Genera anticipación mencionando solo los títulos de las 3 claves","Mensaje WA al grupo: 'Mañana nos vemos'"],
      queEvitar:"No reveles las 3 claves completas. Solo los títulos para generar anticipación.",
      aiPrompt:"Mensaje WA de confirmación para registradas de Seycare Nails con el link de acceso al live + historia de IG de anticipación para el día antes de la masterclass." },
    // MASTERCLASS
    { id:19, fase:"Masterclass", faseIcon:"🎓", offsetDia:0,   red:"IG Live",       mins:120, urgente:true,
      tarea:"🌟 MASTERCLASS EN VIVO — De Uñas Simples a Uñas Rentables",
      queEs:"El momento para el que preparaste todo. Entra tranquila, sabes lo que tienes que decir.",
      comoHacerlo:["10 min antes: abre el live, saluda mientras llega la gente","Apertura (10 min): bienvenida y promesa de la clase","Historia de conexión (10 min): por qué esto importa","Clave 1 (10 min): primer elemento del acabado","Clave 2 (10 min): segundo elemento, muestra resultado","Clave 3 (10 min): el más impactante, guárdalo para el final","Transición (5 min): 'el método completo tiene todo esto...'","Oferta (15 min): Método Uñas Rentables, precio, acceso","Preguntas y cierre (10 min)"],
      queEvitar:"No improvises la transición a la oferta. Practica esa parte antes del live.",
      aiPrompt:"Guión completo de apertura de la masterclass 'De Uñas Simples a Uñas Rentables' de Seycare Nails. Saludo mientras llega la gente, presentación, promesa de la clase. Cálido, con autoridad, natural." },
    { id:20, fase:"Masterclass", faseIcon:"🎓", offsetDia:0,   red:"WA + IG",       mins:20,
      tarea:"Post-clase: envío inmediato del link de pago",
      queEs:"Las ventas están más calientes en las 2 horas después de la clase. Actúa rápido.",
      comoHacerlo:["Envía link de pago por WA a registradas máximo 30 min después","Incluye qué tiene el programa, cuándo es el acceso, precio especial y hasta cuándo","Historia de IG: 'Las ventas están abiertas — link en bio'"],
      queEvitar:"No esperes al día siguiente. La energía de la clase dura pocas horas.",
      aiPrompt:"Mensaje de WhatsApp post-masterclass de Seycare Nails para enviar el link de pago del Método Uñas Rentables. Máximo 30 min después del live. Cálido, directo, precio especial con fecha de cierre." },
    // VENTAS +1 a +3
    { id:21, fase:"Ventas",      faseIcon:"💰", offsetDia:1,   red:"IG + WA",       mins:30, urgente:true,
      tarea:"Apertura pública de ventas — anuncio oficial",
      queEs:"Primer día de ventas abierto a toda la audiencia.",
      comoHacerlo:["Reel o historia: 'Las ventas del Método Uñas Rentables están abiertas'","Qué incluye, cuándo es el acceso, precio especial con fecha de cierre","WA al grupo con el link directo"],
      queEvitar:"No pongas precio sin fecha de cierre. Sin urgencia no hay decisión.",
      aiPrompt:"Reel y mensaje WA de apertura de ventas del Método Uñas Rentables de Seycare Nails. Qué incluye, acceso, precio especial con cierre en 3 días. CTA directo al link de pago." },
    { id:22, fase:"Ventas",      faseIcon:"💰", offsetDia:1,   red:"WA",            mins:30,
      tarea:"Seguimiento personal a las que asistieron a la clase",
      queEs:"El seguimiento personal convierte 3 veces más que cualquier post.",
      comoHacerlo:["Escribe a cada registrada que asistió","'Hola [nombre], ¿qué te pareció la clase?'","Espera su respuesta antes de hablar del producto","Responde dudas una a una, luego comparte el link"],
      queEvitar:"No envíes el link sin preguntar primero. Es conversación, no spam.",
      aiPrompt:"3 mensajes de seguimiento personal por WhatsApp para Seycare Nails. Mensaje 1: abrir conversación. Mensaje 2: resolver dudas. Mensaje 3: invitar a comprar cuando están listas." },
    { id:23, fase:"Ventas",      faseIcon:"💰", offsetDia:2,   red:"IG",            mins:20,
      tarea:"Historia: responde las 3 objeciones de compra",
      queEs:"Hay personas que quieren comprar pero tienen una duda bloqueante.",
      comoHacerlo:["Objeción 1: 'Es muy caro' — el valor real vs el precio","Objeción 2: 'No sé si tengo tiempo' — cuánto requiere el método","Objeción 3: 'Ya intenté y no funcionó' — por qué esto es diferente","CTA al link de pago"],
      queEvitar:"No respondas más de 3 objeciones en una misma historia.",
      aiPrompt:"3 historias de Instagram de Seycare Nails respondiendo objeciones de compra del Método Uñas Rentables: precio, tiempo, y fracaso anterior. Una objeción por historia. CTA al link de pago." },
    { id:24, fase:"Ventas",      faseIcon:"💰", offsetDia:3,   red:"IG + WA",       mins:20,
      tarea:"🔒 CIERRE — Últimas horas del precio especial",
      queEs:"El último empujón. La urgencia real de precio cierra a los indecisos.",
      comoHacerlo:["'Esta noche a las 11:59pm sube el precio'","Sé específica con la hora y diferencia de precio","Un último recordatorio de lo que incluye","CTA final: 'Si estás dudando, este es el momento'"],
      queEvitar:"No extiendas el precio si ya dijiste que cerraba. Perderás credibilidad.",
      aiPrompt:"Mensaje de cierre de precio especial del Método Uñas Rentables de Seycare Nails para IG y WhatsApp. Vence esta noche a las 11:59pm. Urgencia real, honesta. CTA final directo." },
  ];
}

// CARRIL CURSO (relativo a masterclass)
function buildCurso(cal) {
  const mc = cal.masterclass;
  return [
    { id:"c1", semana:`Ahora mismo`, tarea:"Define los módulos finales que faltan grabar", mins:30, guia:"Lista los 2-3 temas que faltan. Define el orden dentro del curso." },
    { id:"c2", semana:`Semana 1 (antes de ${fmtShort(addDays(mc,-14))})`, tarea:"Graba el módulo pendiente #1", mins:90, guia:"Un módulo a la vez. Sin perfeccionismo. Audio claro, buena luz. El contenido importa más que la producción." },
    { id:"c3", semana:`Semana 2 (antes de ${fmtShort(addDays(mc,-7))})`, tarea:"Graba el módulo pendiente #2", mins:90, guia:"Si puedes grabar 2 en un día, mejor. Elige un día solo para grabar." },
    { id:"c4", semana:`Semana 2`, tarea:"Revisa todos los módulos — flujo y orden", mins:45, guia:"Mira cada módulo rápido. Verifica que tienen sentido en orden. No te obsesiones con errores pequeños." },
    { id:"c5", semana:`Semana 3 (antes de ${fmtShort(addDays(mc,-3))})`, tarea:"Sube todos los módulos a la plataforma", mins:60, guia:"Teachable, Hotmart, grupo privado de WA o Telegram. Lo importante es que funcione el día del acceso." },
    { id:"c6", semana:`Semana 3`, tarea:"Prueba el acceso como si fueras alumna", mins:20, guia:"Entra con un email diferente. Verifica: videos cargan, orden correcto, acceso sin problemas." },
    { id:"c7", semana:`Post-masterclass (${fmtShort(addDays(mc,1))} – ${fmtShort(addDays(mc,18))})`, tarea:"Prepara el mensaje de bienvenida al curso", mins:30, guia:"El mensaje que recibirán el día del acceso. Cálido, que celebre su decisión y les diga cómo empezar." },
    { id:"c8", semana:fmtFull(cal.cursAcceso), tarea:"🎓 ACCESO — Dar entrada al curso a todos los compradores", mins:30, guia:"Envía el link de acceso por WhatsApp a cada comprador. El primer día del curso debe sentirse especial." },
  ];
}

const FASES_META = [
  { id:"Choque",      icon:"🔥", color:"#ef4444" },
  { id:"Captación",   icon:"🎣", color:"#f97316" },
  { id:"Masterclass", icon:"🎓", color:"#a855f7" },
  { id:"Ventas",      icon:"💰", color:"#22c55e" },
];

const DEFAULT_MC = "2025-07-13";

const css = `
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#050510;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;min-height:100vh}
  ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#6d28d9;border-radius:2px}
  .app{display:flex;min-height:100vh}
  .sb{width:210px;min-width:210px;background:#080818;border-right:1px solid #13133a;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;overflow-y:auto}
  .sb-logo{padding:16px 14px 10px;border-bottom:1px solid #13133a}
  .sb-logo h2{font-size:11px;font-weight:800;color:#9333ea;letter-spacing:1.5px;text-transform:uppercase}
  .sb-logo p{font-size:10px;color:#1f2937;margin-top:1px}
  .sb-dates{margin:8px 10px 0;background:#0d0820;border:1px solid #1e1040;border-radius:8px;padding:8px 10px}
  .sb-dates .row{display:flex;justify-content:space-between;align-items:center;margin-bottom:2px}
  .sb-dates .lbl{font-size:9px;color:#374151;font-weight:600}
  .sb-dates .val{font-size:10px;color:#7c3aed;font-weight:700}
  .sb-dates .sub{font-size:9px;color:#1f2937;margin-top:4px}
  .sb-prog{padding:10px 12px;margin-top:auto;border-top:1px solid #13133a}
  .sb-prog .pct{font-size:20px;font-weight:800;color:#9333ea}
  .sb-prog .lbl{font-size:9px;color:#1f2937;font-weight:700;letter-spacing:1px;margin-bottom:3px}
  .sb-prog .sub{font-size:9px;color:#1f2937;margin-top:2px}
  .ng{padding:10px 10px 3px;font-size:9px;color:#1f2937;letter-spacing:2px;text-transform:uppercase;font-weight:700}
  .nb{display:flex;align-items:center;gap:8px;padding:8px 12px;cursor:pointer;border-radius:7px;margin:1px 5px;font-size:12px;color:#374151;border:none;background:none;width:calc(100% - 10px);text-align:left;transition:all .15s;font-family:inherit}
  .nb:hover{background:#0d0d28;color:#e2e8f0}
  .nb.on{background:#0f0820;color:#a855f7;font-weight:700;border-left:2px solid #6d28d9}
  .nb .ic{font-size:13px;width:16px;text-align:center;flex-shrink:0}
  .main{flex:1;overflow-y:auto}
  .pg{padding:22px 26px;max-width:800px}
  .ph{margin-bottom:20px}
  .pt{font-size:21px;font-weight:700;color:#f1f5f9}
  .ps{font-size:12px;color:#374151;margin-top:4px;line-height:1.6}
  .card{background:#080818;border:1px solid #13133a;border-radius:12px;padding:16px;margin-bottom:12px}
  .card.glow{border-color:#2d1b69;background:linear-gradient(135deg,#0d0820,#080818)}
  .ct{font-size:9px;font-weight:800;color:#1f2937;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:11px}
  .pb{background:#0d0d28;border-radius:999px;height:4px;overflow:hidden;margin-top:5px}
  .pf{height:100%;border-radius:999px;transition:width .6s}
  .btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;border:none;font-family:inherit;transition:all .15s}
  .bp{background:linear-gradient(135deg,#5b21b6,#7c3aed);color:#fff;box-shadow:0 2px 10px #5b21b640}
  .bp:hover:not(:disabled){opacity:.88;transform:translateY(-1px)}
  .btn:disabled{opacity:.35;cursor:not-allowed;transform:none!important}
  .ai-out{background:#030309;border:1px solid #14103a;border-radius:9px;padding:13px;font-size:12px;line-height:1.9;color:#c4b5fd;white-space:pre-wrap;margin-top:10px;max-height:400px;overflow-y:auto}
  .ail{display:flex;align-items:center;gap:5px;color:#6d28d9;font-size:11px;padding:6px 0}
  .dot{width:5px;height:5px;border-radius:50%;background:#7c3aed;animation:pu 1.2s infinite}
  .dot:nth-child(2){animation-delay:.2s}.dot:nth-child(3){animation-delay:.4s}
  @keyframes pu{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1.3)}}
  .cpb{margin-top:5px;font-size:10px;color:#1f2937;cursor:pointer;background:none;border:none;font-family:inherit;padding:0}
  .cpb:hover{color:#7c3aed}
  .tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700}
  .g4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
  .sc{background:#080818;border:1px solid #13133a;border-radius:10px;padding:12px}
  .sv{font-size:22px;font-weight:800;color:#9333ea;line-height:1}
  .sl{font-size:10px;color:#1f2937;margin-top:3px}
  .ci{display:flex;align-items:flex-start;gap:9px;padding:8px 0;border-bottom:1px solid #0c0c22}
  .ci:last-child{border-bottom:none}
  .cb{width:17px;height:17px;min-width:17px;border-radius:4px;border:2px solid #13133a;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .15s;margin-top:2px;flex-shrink:0}
  .cb.ck{background:#5b21b6;border-color:#5b21b6}
  .cl{font-size:12px;color:#4b5563;line-height:1.4}
  .cl.dn{text-decoration:line-through;color:#1f2937}
  .cm{display:flex;gap:5px;margin-top:3px;flex-wrap:wrap}
  .col2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .f label{display:block;font-size:11px;color:#374151;margin-bottom:4px;font-weight:600}
  .f input[type=date],.f select,.f textarea{width:100%;background:#0d0d28;border:1px solid #13133a;border-radius:8px;padding:8px 11px;color:#e2e8f0;font-size:13px;font-family:inherit;resize:vertical;outline:none;transition:border .15s}
  .f input[type=date]:focus,.f select:focus,.f textarea:focus{border-color:#6d28d9}
  .f textarea{min-height:55px}
  .paso{display:flex;gap:10px;padding:7px 0;border-bottom:1px solid #0c0c22}
  .paso:last-child{border-bottom:none}
  .paso-n{width:20px;height:20px;min-width:20px;border-radius:50%;background:#0f0820;border:1px solid #2d1b69;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;color:#6d28d9;flex-shrink:0;margin-top:1px}
  .paso-t{font-size:12px;color:#9ca3af;line-height:1.5}
  .hoy-card{background:linear-gradient(135deg,#0d0820,#08061a);border:1px solid #2d1b69;border-radius:13px;padding:18px;margin-bottom:12px}
  .hoy-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:#1a0a2e;font-size:10px;font-weight:800;color:#7c3aed;letter-spacing:.5px;text-transform:uppercase;margin-bottom:6px}
  .hoy-dia{font-size:10px;color:#1f2937;margin-bottom:5px}
  .hoy-tarea{font-size:15px;font-weight:700;color:#f1f5f9;line-height:1.35;margin-bottom:10px}
  .hoy-meta{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
  .hoy-qes{font-size:12px;color:#4b5563;line-height:1.6;margin-bottom:12px;padding:9px 12px;background:#050510;border-radius:8px;border-left:2px solid #2d1b69}
  .hoy-warn{font-size:11px;color:#ef4444;margin-top:8px;padding:7px 10px;background:#0d0505;border-radius:7px;border-left:2px solid #7f1d1d}
  .pill-f{padding:4px 11px;border-radius:999px;font-size:11px;font-weight:700;cursor:pointer;border:1.5px solid;font-family:inherit;transition:all .15s}
  .tl{position:relative;padding-left:18px}
  .tl::before{content:'';position:absolute;left:4px;top:4px;bottom:4px;width:1px;background:#13133a}
  .tli{position:relative;margin-bottom:13px}
  .tld{position:absolute;left:-18px;top:4px;width:10px;height:10px;border-radius:50%;border:2px solid #13133a;background:#050510}
  .tld.on{background:#7c3aed;border-color:#7c3aed}
  .tld.dn{background:#22c55e;border-color:#22c55e}
  .tll{font-size:12px;font-weight:700}
  .tls{font-size:10px;color:#1f2937;margin-top:1px}
  .config-box{background:#0d0820;border:1px solid #2d1b69;border-radius:12px;padding:16px;margin-bottom:14px}
  .config-box h3{font-size:12px;font-weight:700;color:#a855f7;margin-bottom:12px}
  .dates-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
  .date-item{background:#080818;border:1px solid #13133a;border-radius:8px;padding:10px}
  .date-item .dl{font-size:9px;color:#374151;font-weight:700;letter-spacing:.5px;text-transform:uppercase;margin-bottom:3px}
  .date-item .dv{font-size:12px;color:#c4b5fd;font-weight:600}
  @media(max-width:640px){
    .sb{width:44px;min-width:44px}
    .sb-logo h2,.sb-logo p,.sb-dates,.sb-prog .lbl,.sb-prog .sub,.ng,.nb span:not(.ic){display:none}
    .sb-prog .pct{font-size:14px}
    .nb{padding:9px;justify-content:center;margin:1px 2px;width:calc(100% - 4px)}
    .pg{padding:14px 10px}.g4{grid-template-columns:1fr 1fr}.col2{grid-template-columns:1fr}.dates-grid{grid-template-columns:1fr}
  }
`;

function AIBtn({ label, sys, user }) {
  const [out, setOut] = useState(""); const [load, setLoad] = useState(false);
  const go = async () => { setLoad(true); setOut(""); await askClaude(sys, user, setOut); setLoad(false); };
  return (
    <div style={{ marginTop: 10 }}>
      <button className="btn bp" onClick={go} disabled={load} style={{ fontSize: 12, padding: "7px 14px" }}>
        {load ? "✦ Generando..." : `✦ ${label}`}
      </button>
      {load && <div className="ail"><div className="dot"/><div className="dot"/><div className="dot"/><span>Claude escribiendo...</span></div>}
      {out && <><div className="ai-out">{out}</div><button className="cpb" onClick={() => navigator.clipboard?.writeText(out)}>⎘ Copiar</button></>}
    </div>
  );
}

const SYS = "Eres el asistente de lanzamiento de Seycare Nails, escuela de uñas en Ecuador. Creas contenido específico, directo, en español ecuatoriano natural. Avatar: mujer emprendedora 22-38 años que quiere aprender uñas para generar ingresos pero se siente confundida y frustrada por el aprendizaje desordenado. Producto: Método Uñas Rentables. Masterclass gratuita: 'De Uñas Simples a Uñas Rentables'. Precio especial de lanzamiento cierra 3 días después de la masterclass. Nunca genérico. Siempre específico para Seycare.";

// ─── PÁGINAS ──────────────────────────────────────────────────────────────────

function Hoy({ plan, done, toggle, cal }) {
  const idx = plan.findIndex((_, i) => !done[i]);
  const t = idx !== -1 ? plan[idx] : null;
  const total = done.filter(Boolean).length;
  const pct = Math.round((total / plan.length) * 100);
  const daysLeft = cal ? Math.ceil((cal.masterclass - new Date()) / 86400000) : null;

  return (
    <div className="pg">
      <div className="ph">
        <div className="pt">Hoy 🎯</div>
        <div className="ps">{new Date().toLocaleDateString("es-EC",{weekday:"long",day:"numeric",month:"long"})}{daysLeft !== null && daysLeft >= 0 ? ` — faltan ${daysLeft} días para la masterclass` : ""}</div>
      </div>
      {t ? (
        <>
          <div className="hoy-card">
            <div className="hoy-badge">{t.faseIcon} {t.fase}</div>
            <div className="hoy-dia">{fmtFull(addDays(cal.masterclass, t.offsetDia))}</div>
            <div className="hoy-tarea">{t.tarea}</div>
            <div className="hoy-meta">
              <span className="tag" style={{background:"#0f0f28",color:"#6d28d9"}}>📱 {t.red}</span>
              <span className="tag" style={{background:"#0f0f28",color:"#374151"}}>⏱ {t.mins} min</span>
              {t.urgente && <span className="tag" style={{background:"#1a0505",color:"#ef4444"}}>⚡ Urgente</span>}
            </div>
            <div className="hoy-qes">{t.queEs}</div>
            <button className="btn bp" onClick={() => toggle(idx)} style={{marginBottom:6}}>✓ Marcar como hecha</button>
          </div>
          <div className="card glow">
            <div className="ct">Cómo hacerlo — paso a paso</div>
            {t.comoHacerlo.map((p,i) => (
              <div className="paso" key={i}>
                <div className="paso-n">{i+1}</div>
                <div className="paso-t">{p}</div>
              </div>
            ))}
            {t.queEvitar && <div className="hoy-warn">⚠️ <strong>Evita esto:</strong> {t.queEvitar}</div>}
          </div>
          <div className="card">
            <div className="ct">Contenido generado con IA — listo para copiar</div>
            <AIBtn label="Generar contenido para esta tarea" sys={SYS} user={`Fecha de la masterclass: ${fmtFull(cal.masterclass)}\nTarea: ${t.tarea}\nFase: ${t.fase}\nRed: ${t.red}\n\n${t.aiPrompt}`}/>
          </div>
        </>
      ) : (
        <div className="card" style={{textAlign:"center",padding:32}}>
          <div style={{fontSize:32,marginBottom:8}}>🎉</div>
          <div style={{fontSize:15,fontWeight:700,color:"#f1f5f9"}}>¡Lanzamiento completado!</div>
        </div>
      )}
      <div className="card">
        <div className="ct">Progreso general</div>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          <div style={{textAlign:"center",minWidth:52}}>
            <div style={{fontSize:26,fontWeight:800,color:"#9333ea"}}>{pct}%</div>
            <div style={{fontSize:10,color:"#1f2937"}}>{total}/{plan.length}</div>
          </div>
          <div style={{flex:1}}>
            {FASES_META.map(f => {
              const ft = plan.filter(x => x.fase === f.id);
              const fd = ft.filter(x => done[plan.indexOf(x)]).length;
              const fp = ft.length ? Math.round((fd/ft.length)*100) : 0;
              return (
                <div key={f.id} style={{marginBottom:7}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:10,marginBottom:2}}>
                    <span style={{color:"#374151"}}>{f.icon} {f.id}</span>
                    <span style={{color:f.color,fontWeight:700}}>{fd}/{ft.length}</span>
                  </div>
                  <div className="pb"><div className="pf" style={{width:`${fp}%`,background:f.color}}/></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Vision({ plan, done, cal }) {
  const total = done.filter(Boolean).length;
  const pct = Math.round((total/plan.length)*100);
  const mc = cal.masterclass;
  return (
    <div className="pg">
      <div className="ph"><div className="pt">Visión Global 🗺️</div><div className="ps">El panorama completo recalculado con tus fechas.</div></div>
      <div className="g4">
        <div className="sc"><div className="sv">{pct}%</div><div className="sl">Progreso</div></div>
        <div className="sc"><div className="sv">{total}</div><div className="sl">Hechas</div></div>
        <div className="sc"><div className="sv">{plan.length-total}</div><div className="sl">Pendientes</div></div>
        <div className="sc"><div className="sv" style={{fontSize:13,marginTop:3}}>{fmtShort(mc)}</div><div className="sl">Masterclass</div></div>
      </div>
      <div className="card">
        <div className="ct">Tu cronograma recalculado</div>
        <div className="tl">
          {[
            {f:`${fmtShort(cal.choqueInicio)} – ${fmtShort(addDays(cal.pautaInicio,-1))}`, l:"🔥 Choque — 10 días de contenido agresivo", c:"#ef4444"},
            {f:`${fmtShort(cal.pautaInicio)} – ${fmtShort(addDays(mc,-1))}`, l:"🎣 Captación — pauta corriendo + calentamiento diario", c:"#f97316"},
            {f:fmtShort(mc), l:"🎓 Masterclass gratuita — De Uñas Simples a Uñas Rentables", c:"#a855f7"},
            {f:`${fmtShort(cal.ventasInicio)} – ${fmtShort(cal.ventasCierre)}`, l:"💰 Ventas abiertas — seguimiento y cierre", c:"#22c55e"},
            {f:fmtShort(cal.cursAcceso), l:"🎓 Acceso al curso — Método Uñas Rentables", c:"#60a5fa"},
          ].map((item,i) => (
            <div className="tli" key={i}>
              <div className="tld" style={{borderColor:item.c}}/>
              <div className="tll" style={{color:item.c}}>{item.l}</div>
              <div className="tls">{item.f}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="ct">Por fase</div>
        {FASES_META.map(f => {
          const ft = plan.filter(x => x.fase === f.id);
          const fd = ft.filter(x => done[plan.indexOf(x)]).length;
          const fp = ft.length ? Math.round((fd/ft.length)*100) : 0;
          return (
            <div key={f.id} style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
                <span style={{color:"#9ca3af",fontWeight:600}}>{f.icon} {f.id}</span>
                <span style={{color:f.color,fontWeight:700}}>{fd}/{ft.length} — {fp}%</span>
              </div>
              <div className="pb"><div className="pf" style={{width:`${fp}%`,background:f.color}}/></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlanCompleto({ plan, done, toggle }) {
  const [filtro, setFiltro] = useState("todas");
  const filtered = filtro === "todas" ? plan : plan.filter(t => t.fase === filtro);
  return (
    <div className="pg">
      <div className="ph"><div className="pt">Plan Completo 📋</div><div className="ps">Todas las tareas en orden cronológico.</div></div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12}}>
        {["todas",...FASES_META.map(f=>f.id)].map(f => {
          const fi = FASES_META.find(x=>x.id===f);
          return (
            <button key={f} className="pill-f" onClick={() => setFiltro(f)}
              style={{borderColor:filtro===f?(fi?.color||"#6d28d9"):"#13133a",color:filtro===f?(fi?.color||"#a855f7"):"#374151",background:filtro===f?"#0f0820":"transparent"}}>
              {fi?.icon||"📋"} {f==="todas"?"Todas":f}
            </button>
          );
        })}
      </div>
      <div className="card">
        {filtered.map(t => {
          const i = plan.indexOf(t);
          return (
            <div className="ci" key={t.id}>
              <div className={`cb ${done[i]?"ck":""}`} onClick={() => toggle(i)}>
                {done[i] && <span style={{color:"#fff",fontSize:9}}>✓</span>}
              </div>
              <div style={{flex:1}}>
                <div className={`cl ${done[i]?"dn":""}`}>{t.tarea}</div>
                <div className="cm">
                  <span className="tag" style={{background:"#0d0d28",color:"#6d28d9",fontSize:9}}>{t.faseIcon} {t.fase}</span>
                  <span className="tag" style={{background:"#0d0d28",color:"#1f2937",fontSize:9}}>{t.red} · {t.mins}min</span>
                  {t.urgente && <span className="tag" style={{background:"#0d0505",color:"#ef4444",fontSize:9}}>⚡</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Configuracion({ mcDate, setMcDate, cal }) {
  const [input, setInput] = useState(mcDate);
  const [apiKey, setApiKey] = useState(() => LS.get("seycare_api_key", ""));
  const [saved, setSaved] = useState(false);
  const apply = () => { if (input) setMcDate(input); };
  const saveKey = () => {
    LS.set("seycare_api_key", apiKey.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  return (
    <div className="pg">
      <div className="ph"><div className="pt">Configuración ⚙️</div><div className="ps">Cambia la fecha de la masterclass y configura tu API key.</div></div>

      <div className="config-box">
        <h3>🔑 API Key de Anthropic</h3>
        <div className="f">
          <label>Pega tu API key (se guarda solo en tu dispositivo, nunca se comparte)</label>
          <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-ant-api03-..."
            style={{width:"100%",background:"#0d0d28",border:"1px solid #13133a",borderRadius:8,padding:"8px 11px",color:"#e2e8f0",fontSize:13,fontFamily:"inherit",outline:"none"}}/>
        </div>
        <button className="btn bp" style={{marginTop:8}} onClick={saveKey}>{saved ? "✓ Guardada" : "Guardar API Key"}</button>
        {apiKey && <div style={{fontSize:11,color:"#374151",marginTop:8}}>✓ Key configurada — los botones de IA ya pueden generar contenido.</div>}
      </div>

      <div className="config-box">
        <h3>📅 Fecha de la masterclass</h3>
        <div className="f">
          <label>Selecciona el domingo de tu masterclass</label>
          <input type="date" value={input} onChange={e => setInput(e.target.value)}/>
        </div>
        <button className="btn bp" style={{marginTop:8}} onClick={apply}>Actualizar cronograma</button>
      </div>
      {cal && (
        <div className="card">
          <div className="ct">Cronograma calculado</div>
          <div className="dates-grid">
            {[
              {l:"🔥 Inicio choque",    v:fmtFull(cal.choqueInicio)},
              {l:"🎣 Inicio pauta",      v:fmtFull(cal.pautaInicio)},
              {l:"🎓 Masterclass",       v:fmtFull(cal.masterclass)},
              {l:"💰 Inicio ventas",     v:fmtFull(cal.ventasInicio)},
              {l:"🔒 Cierre precio",     v:fmtFull(cal.ventasCierre)},
              {l:"🎓 Acceso al curso",   v:fmtFull(cal.cursAcceso)},
            ].map((item,i) => (
              <div className="date-item" key={i}>
                <div className="dl">{item.l}</div>
                <div className="dv">{item.v}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Masterclass({ cal }) {
  const mc = cal ? fmtFull(cal.masterclass) : "la masterclass";
  return (
    <div className="pg">
      <div className="ph"><div className="pt">Masterclass 🎓</div><div className="ps">{mc} — estructura y guiones completos.</div></div>
      <div className="card glow">
        <div className="ct">Estructura (75 min)</div>
        <div className="tl">
          {[
            {t:"Apertura (10 min)",d:"Saluda mientras llega la gente. Di exactamente qué van a aprender. Genera expectativa."},
            {t:"Historia de conexión (10 min)",d:"Un momento real donde viste la diferencia entre uñas simples y uñas rentables."},
            {t:"Clave 1 del acabado (10 min)",d:"Primera enseñanza concreta. Algo que puedan aplicar esta semana."},
            {t:"Clave 2 del acabado (10 min)",d:"Segunda enseñanza. Muestra antes/después si puedes."},
            {t:"Clave 3 del acabado (10 min)",d:"La más impactante. Guárdala para el final."},
            {t:"Transición a la oferta (5 min)",d:"'Les mostré 3 claves. El método completo tiene todo esto...' — natural, sin salto brusco."},
            {t:"Presentación del Método (15 min)",d:"Qué incluye, acceso, precio especial con fecha de cierre exacta."},
            {t:"Preguntas y cierre (5 min)",d:"Responde dudas. Recuerda la fecha de cierre del precio."},
          ].map((item,i) => (
            <div className="tli" key={i}>
              <div className="tld" style={{borderColor:"#6d28d9"}}/>
              <div style={{fontSize:12,fontWeight:700,color:"#c4b5fd"}}>{item.t}</div>
              <div style={{fontSize:11,color:"#374151",marginTop:2,lineHeight:1.5}}>{item.d}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="ct">Guión de apertura</div>
        <AIBtn label="Generar guión de apertura" sys={SYS} user={`Fecha: ${mc}\nCrea el guión de los primeros 10 minutos de la masterclass 'De Uñas Simples a Uñas Rentables' de Seycare Nails. Saludo cálido, presentación breve, promesa de la clase, cómo arrancar. Natural, con autoridad, ecuatoriano real.`}/>
      </div>
      <div className="card">
        <div className="ct">Guión de presentación de la oferta</div>
        <AIBtn label="Generar guión de cierre y presentación" sys={SYS} user={`Fecha masterclass: ${mc}\nCrea el guión de 15 minutos para presentar el Método Uñas Rentables al final de la masterclass. Transición natural desde enseñanza a oferta, qué incluye el programa, acceso ${cal?fmtFull(cal.cursAcceso):"aprox 3 semanas después"}, precio especial hasta ${cal?fmtFull(cal.ventasCierre):"3 días después"}, respuesta a objeciones (precio, tiempo, fracaso anterior), cierre con urgencia real. Sin sonar a venta forzada.`}/>
      </div>
    </div>
  );
}

function Curso({ cursoDone, setCursoDone, cal }) {
  const curso = buildCurso(cal);
  const toggle = i => { const n=[...cursoDone]; n[i]=!n[i]; setCursoDone(n); };
  const done = cursoDone.filter(Boolean).length;
  const pct = Math.round((done/curso.length)*100);
  return (
    <div className="pg">
      <div className="ph"><div className="pt">Curso 🎬</div><div className="ps">Carril paralelo — graba mientras lanzas. Acceso: {cal ? fmtFull(cal.cursAcceso) : "~3 semanas post-masterclass"}.</div></div>
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{color:"#9333ea",fontWeight:800,fontSize:17}}>{done}/{curso.length} completadas</span>
          <span style={{fontSize:11,color:"#1f2937"}}>{pct}%</span>
        </div>
        <div className="pb" style={{marginTop:6}}><div className="pf" style={{width:`${pct}%`,background:"#6d28d9"}}/></div>
      </div>
      <div className="card">
        <div className="ct">Checklist de producción</div>
        {curso.map((t,i) => (
          <div className="ci" key={t.id}>
            <div className={`cb ${cursoDone[i]?"ck":""}`} onClick={() => toggle(i)}>
              {cursoDone[i] && <span style={{color:"#fff",fontSize:9}}>✓</span>}
            </div>
            <div style={{flex:1}}>
              <div className={`cl ${cursoDone[i]?"dn":""}`}>{t.tarea}</div>
              <div className="cm">
                <span className="tag" style={{background:"#0d0d28",color:"#6d28d9",fontSize:9}}>📅 {t.semana}</span>
                <span className="tag" style={{background:"#0d0d28",color:"#1f2937",fontSize:9}}>⏱ {t.mins}min</span>
              </div>
              {!cursoDone[i] && <div style={{fontSize:11,color:"#374151",marginTop:3,lineHeight:1.5}}>{t.guia}</div>}
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="ct">Mensaje de bienvenida al curso</div>
        <AIBtn label="Generar mensaje de bienvenida" sys={SYS} user={`Fecha de acceso al curso: ${cal?fmtFull(cal.cursAcceso):"próximamente"}\nCrea el mensaje de bienvenida al Método Uñas Rentables de Seycare Nails que se enviará el día del acceso por WhatsApp. Cálido, que celebre su decisión, que diga exactamente cómo empezar. Que se sientan en las mejores manos.`}/>
      </div>
    </div>
  );
}

function Copies() {
  const [tipo, setTipo] = useState("v1");
  const [fmt, setFmt] = useState("reel");
  const [tema, setTema] = useState("");
  const tipos = [
    {id:"v1",label:"V1 Viral",desc:"Dolor / deseo / rompe creencias"},
    {id:"v2",label:"V2 Valor",desc:"Enseñanza / autoridad / confianza"},
    {id:"v3",label:"V3 Venta",desc:"Registro / compra / urgencia"},
  ];
  return (
    <div className="pg">
      <div className="ph"><div className="pt">Copies IA ⚡</div><div className="ps">Genera cualquier contenido adicional.</div></div>
      <div className="card">
        <div className="ct">Tipo</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
          {tipos.map(t => <button key={t.id} className="pill-f" onClick={() => setTipo(t.id)}
            style={{borderColor:tipo===t.id?"#6d28d9":"#13133a",color:tipo===t.id?"#a855f7":"#374151",background:tipo===t.id?"#0f0820":"transparent"}}>
            {t.label}
          </button>)}
        </div>
        <div style={{fontSize:11,color:"#374151"}}>{tipos.find(t=>t.id===tipo)?.desc}</div>
      </div>
      <div className="card">
        <div className="ct">Formato y tema</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
          {["reel","historia","caption","WhatsApp","email"].map(f => <button key={f} className="pill-f" onClick={() => setFmt(f)}
            style={{borderColor:fmt===f?"#6d28d9":"#13133a",color:fmt===f?"#a855f7":"#374151",background:fmt===f?"#0f0820":"transparent"}}>
            {f}
          </button>)}
        </div>
        <div className="f">
          <label>¿Sobre qué tema?</label>
          <textarea value={tema} onChange={e=>setTema(e.target.value)} placeholder="Ej: 'anuncio que los registros están abiertos' / 'objeción: no tengo tiempo' / 'celebración post-masterclass'"/>
        </div>
        <AIBtn label={`Generar ${fmt} ${tipo.toUpperCase()}`} sys={SYS} user={`Tipo: ${tipo.toUpperCase()} — ${tipos.find(t=>t.id===tipo)?.desc}\nFormato: ${fmt}\nTema: ${tema}\n\nGenera el contenido completo listo para publicar. Reel: hook 3 seg + guión 35-40 seg + caption + hashtags. Historia: texto visual + hablado + CTA. Caption: texto + CTA + hashtags. WhatsApp: mensaje natural. Email: asunto + cuerpo. Sin intro genérica.`}/>
      </div>
    </div>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("hoy");
  const [mcDate, setMcDate] = useState(() => LS.get("mc_date", DEFAULT_MC));
  const [done, setDone] = useState(() => LS.get("v4_done", []));
  const [cursoDone, setCursoDone] = useState(() => LS.get("v4_curso", Array(8).fill(false)));

  const cal = mcDate ? buildCalendar(mcDate) : null;
  const plan = cal ? buildPlan(cal) : [];

  // Sincroniza done con el tamaño del plan
  useEffect(() => {
    if (plan.length > 0 && done.length !== plan.length) {
      const prev = done;
      const next = plan.map((_, i) => prev[i] || false);
      setDone(next);
    }
  }, [mcDate]);

  useEffect(() => { LS.set("mc_date", mcDate); }, [mcDate]);
  useEffect(() => { LS.set("v4_done", done); }, [done]);
  useEffect(() => { LS.set("v4_curso", cursoDone); }, [cursoDone]);

  const toggle = i => { const n=[...done]; n[i]=!n[i]; setDone(n); };

  const handleSetMcDate = (date) => {
    setMcDate(date);
    setDone(Array(24).fill(false));
  };

  const pct = plan.length ? Math.round((done.filter(Boolean).length / plan.length) * 100) : 0;
  const doneCount = done.filter(Boolean).length;

  const nav = [
    {id:"hoy",         ic:"🎯", label:"Hoy"},
    {id:"vision",      ic:"🗺️", label:"Visión global"},
    {id:"plan",        ic:"📋", label:"Plan completo"},
    {id:"masterclass", ic:"🎓", label:"Masterclass"},
    {id:"curso",       ic:"🎬", label:"Curso"},
    {id:"copies",      ic:"⚡", label:"Copies IA"},
    {id:"config",      ic:"⚙️", label:"Configuración"},
  ];

  const renderPage = () => {
    if (!cal && page !== "config") return (
      <div className="pg">
        <div className="ph"><div className="pt">Bienvenida 👋</div></div>
        <div className="card glow" style={{textAlign:"center",padding:28}}>
          <div style={{fontSize:28,marginBottom:10}}>📅</div>
          <div style={{fontSize:14,fontWeight:700,color:"#f1f5f9",marginBottom:6}}>Define la fecha de tu masterclass</div>
          <div style={{fontSize:12,color:"#374151",marginBottom:16}}>Todo el cronograma se calculará automáticamente.</div>
          <button className="btn bp" onClick={() => setPage("config")}>⚙️ Ir a Configuración</button>
        </div>
      </div>
    );
    if (page==="hoy")         return <Hoy plan={plan} done={done} toggle={toggle} cal={cal}/>;
    if (page==="vision")      return <Vision plan={plan} done={done} cal={cal}/>;
    if (page==="plan")        return <PlanCompleto plan={plan} done={done} toggle={toggle}/>;
    if (page==="masterclass") return <Masterclass cal={cal}/>;
    if (page==="curso")       return <Curso cursoDone={cursoDone} setCursoDone={setCursoDone} cal={cal}/>;
    if (page==="copies")      return <Copies/>;
    if (page==="config")      return <Configuracion mcDate={mcDate} setMcDate={handleSetMcDate} cal={cal}/>;
    return <Hoy plan={plan} done={done} toggle={toggle} cal={cal}/>;
  };

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <div className="sb">
          <div className="sb-logo">
            <h2>Seycare Launch</h2>
            <p>Método Uñas Rentables</p>
          </div>
          {cal && (
            <div className="sb-dates">
              <div className="row"><span className="lbl">🎓 Masterclass</span><span className="val">{fmtShort(cal.masterclass)}</span></div>
              <div className="row"><span className="lbl">🎓 Acceso curso</span><span className="val">{fmtShort(cal.cursAcceso)}</span></div>
              <div className="sub">⚙️ Cambia en Configuración</div>
            </div>
          )}
          <div className="ng">Navegación</div>
          {nav.map(n => (
            <button key={n.id} className={`nb ${page===n.id?"on":""}`} onClick={() => setPage(n.id)}>
              <span className="ic">{n.ic}</span><span>{n.label}</span>
            </button>
          ))}
          <div className="sb-prog">
            <div className="lbl">PROGRESO</div>
            <div className="pct">{pct}%</div>
            <div className="pb"><div className="pf" style={{width:`${pct}%`,background:"linear-gradient(90deg,#5b21b6,#9333ea)"}}/></div>
            <div className="sub">{doneCount}/{plan.length} tareas</div>
          </div>
        </div>
        <div className="main">{renderPage()}</div>
      </div>
    </>
  );
}
