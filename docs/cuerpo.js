/* Mi cuerpo y mis emociones: figura que se toca por partes (nombres, sentidos, órganos) y emociones por nivel. */
(function () {
  var caja = document.getElementById("cuerpo");
  if (!caja || !window.AP) return;
  var el = AP.el, mezcla = AP.mezcla, uno = AP.uno;
  var LSM_CUERPO = "https://abcsenas.com/categories/cuerpo-humano", LSM_SALUD = "https://abcsenas.com/categories/salud-y-enfermedad", LSM_EMO = "https://abcsenas.com/categories/emociones-y-estados";

  /* Cada parte: [id, nombre, niveles, texto para primaria, (órgano: sistema)] */
  var PARTES = [
    ["cabeza", "la cabeza", "pre pri", "Aquí está el cerebro, protegido por el cráneo."],
    ["cabello", "el cabello", "pre pri", "Protege la cabeza del sol y del frío."],
    ["ojos", "los ojos", "pre pri", "Con los ojos vemos: es el sentido de la vista."],
    ["nariz", "la nariz", "pre pri", "Con la nariz olemos: es el sentido del olfato. También respiramos por ella."],
    ["boca", "la boca", "pre pri", "Con la lengua sentimos los sabores: es el sentido del gusto."],
    ["orejas", "las orejas", "pre pri", "Con los oídos escuchamos: es el sentido del oído."],
    ["cuello", "el cuello", "pre pri", "Une la cabeza con el cuerpo y deja que la gires."],
    ["hombros", "los hombros", "pri", "Son articulaciones: permiten mover los brazos en círculo."],
    ["brazos", "los brazos", "pre pri", "Sirven para cargar, abrazar y alcanzar cosas."],
    ["codos", "los codos", "pri", "Articulación que dobla el brazo por la mitad."],
    ["munecas", "las muñecas", "pri", "Articulación que une la mano con el brazo."],
    ["manos", "las manos", "pre pri", "Con la piel de las manos sentimos texturas: es el sentido del tacto. ¡Y con ellas hablamos en señas!"],
    ["pecho", "el pecho", "pri", "Adentro están el corazón y los pulmones, protegidos por las costillas."],
    ["panza", "la panza", "pre pri", "Adentro están el estómago y los intestinos, que digieren la comida."],
    ["cintura", "la cintura", "pri", "La parte más delgada del tronco, arriba de la cadera."],
    ["piernas", "las piernas", "pre pri", "Nos sostienen y nos sirven para caminar, correr y brincar."],
    ["rodillas", "las rodillas", "pri", "Articulación que dobla la pierna. Por eso podemos sentarnos."],
    ["tobillos", "los tobillos", "pri", "Articulación que une el pie con la pierna."],
    ["pies", "los pies", "pre pri", "Nos dan equilibrio y cargan todo nuestro peso."],
    ["cerebro", "el cerebro", "sec", "Sistema nervioso. Recibe lo que sienten los sentidos, controla los movimientos y es donde pensamos, recordamos y sentimos emociones."],
    ["pulmones", "los pulmones", "sec", "Sistema respiratorio. Al inhalar meten oxígeno a la sangre; al exhalar sacan dióxido de carbono."],
    ["corazon", "el corazón", "sec", "Sistema circulatorio. Es un músculo que bombea la sangre a todo el cuerpo; late unas 100 mil veces al día."],
    ["higado", "el hígado", "sec", "Sistema digestivo. Produce la bilis, que ayuda a digerir las grasas, y limpia la sangre de sustancias dañinas."],
    ["estomago", "el estómago", "sec", "Sistema digestivo. Mezcla la comida con jugos gástricos y la va deshaciendo."],
    ["rinones", "los riñones", "sec", "Sistema urinario. Filtran la sangre y forman la orina con lo que el cuerpo ya no necesita."],
    ["intestinos", "los intestinos", "sec", "Sistema digestivo. El delgado absorbe los nutrientes de la comida; el grueso absorbe agua y forma el excremento."],
    ["vejiga", "la vejiga", "sec", "Sistema urinario. Guarda la orina hasta que vamos al baño."]
  ];
  var NIV = { preescolar: "pre", primaria: "pri", secundaria: "sec" };

  var FIG = '<svg viewBox="0 0 200 400" class="cu-fig" role="group" aria-label="Figura del cuerpo">' +
    '<g data-p="piernas"><rect x="70" y="212" width="26" height="140" rx="12" fill="#3a8fd1"/><rect x="104" y="212" width="26" height="140" rx="12" fill="#3a8fd1"/></g>' +
    '<g data-p="pies"><ellipse cx="78" cy="364" rx="20" ry="11" fill="#e0743a"/><ellipse cx="122" cy="364" rx="20" ry="11" fill="#e0743a"/></g>' +
    '<g data-p="brazos"><path d="M64 118 L42 182 L46 244 L58 244 L58 186 L76 132Z" fill="#f5c9a8"/><path d="M136 118 L158 182 L154 244 L142 244 L142 186 L124 132Z" fill="#f5c9a8"/></g>' +
    '<g data-p="manos"><circle cx="51" cy="258" r="13" fill="#f5c9a8"/><circle cx="149" cy="258" r="13" fill="#f5c9a8"/><path d="M42 266 l-4 10 M48 270 l-1 11 M55 270 l1 11 M61 266 l4 9 M158 266 l4 10 M152 270 l1 11 M145 270 l-1 11 M139 266 l-4 9" stroke="#e2a984" stroke-width="4" stroke-linecap="round"/></g>' +
    '<g data-p="cuello"><rect x="90" y="94" width="20" height="22" fill="#f5c9a8"/></g>' +
    '<g data-p="pecho"><path d="M62 118 Q100 106 138 118 L136 156 L64 156Z" fill="#ff7fa6"/></g>' +
    '<g data-p="panza"><path d="M64 156 L136 156 L134 200 L66 200Z" fill="#ff99b8"/></g>' +
    '<g data-p="cintura"><rect x="66" y="200" width="68" height="16" rx="4" fill="#8f66e0"/></g>' +
    '<g data-p="orejas"><ellipse cx="62" cy="62" rx="8" ry="12" fill="#f0b996"/><ellipse cx="138" cy="62" rx="8" ry="12" fill="#f0b996"/></g>' +
    '<g data-p="cabeza"><circle cx="100" cy="60" r="38" fill="#f5c9a8"/></g>' +
    '<g data-p="cabello"><path d="M62 56 C60 22 92 12 104 16 C130 18 142 36 138 56 C128 40 112 34 100 34 C86 34 72 42 62 56Z" fill="#6b4a33"/></g>' +
    '<g data-p="ojos"><circle cx="86" cy="58" r="5.5" fill="#3a3150"/><circle cx="114" cy="58" r="5.5" fill="#3a3150"/><circle cx="88" cy="56" r="1.8" fill="#fff"/><circle cx="116" cy="56" r="1.8" fill="#fff"/></g>' +
    '<g data-p="nariz"><path d="M100 62 Q96 72 100 74 Q104 74 104 72" stroke="#d99673" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="100" cy="70" r="7" fill="transparent"/></g>' +
    '<g data-p="boca"><path d="M88 80 Q100 92 112 80Z" fill="#c2405f"/></g>' +
    '<g data-p="hombros" class="cu-art"><circle cx="66" cy="120" r="9"/><circle cx="134" cy="120" r="9"/></g>' +
    '<g data-p="codos" class="cu-art"><circle cx="48" cy="184" r="8"/><circle cx="152" cy="184" r="8"/></g>' +
    '<g data-p="munecas" class="cu-art"><circle cx="52" cy="243" r="7"/><circle cx="148" cy="243" r="7"/></g>' +
    '<g data-p="rodillas" class="cu-art"><circle cx="83" cy="284" r="9"/><circle cx="117" cy="284" r="9"/></g>' +
    '<g data-p="tobillos" class="cu-art"><circle cx="83" cy="348" r="7"/><circle cx="117" cy="348" r="7"/></g>' +
    '<g class="cu-organos">' +
    '<g data-p="cerebro"><path d="M72 48 C70 28 90 20 100 24 C112 20 132 28 128 48 C124 56 76 56 72 48Z" fill="#f4a6b8" stroke="#c0607a" stroke-width="2"/><path d="M84 32 q6 6 0 12 M100 26 v24 M116 32 q-6 6 0 12" stroke="#c0607a" stroke-width="1.5" fill="none"/></g>' +
    '<g data-p="pulmones"><path d="M78 122 C66 130 66 156 72 162 L94 156 L94 124Z" fill="#f7b2c4" stroke="#c0607a" stroke-width="1.5"/><path d="M122 122 C134 130 134 156 128 162 L106 156 L106 124Z" fill="#f7b2c4" stroke="#c0607a" stroke-width="1.5"/></g>' +
    '<g data-p="corazon"><path d="M110 134 c0 -6 8 -8 10 -2 c2 -6 10 -4 10 2 c0 8 -10 14 -10 16 c0 -2 -10 -8 -10 -16Z" fill="#d32f4f"/></g>' +
    '<g data-p="higado"><path d="M70 160 C70 152 100 150 104 158 C102 170 84 172 70 168Z" fill="#9c4a3a"/></g>' +
    '<g data-p="estomago"><path d="M106 160 C118 154 130 160 126 172 C122 182 108 180 104 172Z" fill="#e8956a"/></g>' +
    '<g data-p="rinones"><ellipse cx="74" cy="178" rx="5" ry="9" fill="#a05050"/><ellipse cx="126" cy="178" rx="5" ry="9" fill="#a05050"/></g>' +
    '<g data-p="intestinos"><path d="M82 180 h36 v8 h-34 v8 h34 v8 h-36Z" fill="#f2b7a0" stroke="#c88068" stroke-width="1.5"/></g>' +
    '<g data-p="vejiga"><ellipse cx="100" cy="212" rx="9" ry="6" fill="#f6d36b"/></g>' +
    '</g></svg>';

  var EMOS = {
    preescolar: [["😊", "feliz", "Cuando juego con mis amigos."], ["😢", "triste", "Cuando se me pierde mi juguete."], ["😠", "enojado", "Cuando alguien me quita algo."],
      ["😨", "con miedo", "Cuando escucho un ruido muy fuerte."], ["😮", "sorprendido", "Cuando me dan un regalo que no esperaba."], ["😴", "cansado", "Cuando ya es hora de dormir."]],
    primaria: [["😊", "feliz", "Cuando logro algo que me costó trabajo."], ["😢", "triste", "Cuando un amigo se cambia de escuela."], ["😠", "enojado", "Cuando siento que algo no es justo."],
      ["😨", "con miedo", "Cuando estoy en un lugar oscuro o desconocido."], ["😬", "nervioso", "Antes de pasar al frente o de un examen."], ["😟", "preocupado", "Cuando alguien de mi familia está enfermo."],
      ["😌", "tranquilo", "Cuando descanso después de jugar."], ["😳", "con vergüenza", "Cuando me equivoco frente a todos."], ["🥱", "aburrido", "Cuando no tengo nada que hacer."]],
    secundaria: [
      ["😤", "frustración", "Mandíbula apretada, calor en la cara, manos tensas.", "Algo que quiero no está saliendo. Me avisa que necesito otro camino o un descanso.", "Pausa de 5 minutos, dividir la tarea en pasos chicos, pedir ayuda concreta.", ["cabeza", "manos"]],
      ["😰", "ansiedad", "Corazón acelerado, nudo en el estómago, respiración rápida.", "Mi cuerpo se prepara para un peligro que imagino. Me avisa que algo me importa.", "Respiración cuadrada, nombrar lo que sí puedo controlar, platicarlo con alguien de confianza.", ["corazon", "estomago", "pulmones"]],
      ["😳", "vergüenza", "Cara roja, ganas de esconderme, mirada hacia abajo.", "Siento que otros me juzgan. Me avisa que me importa lo que piensan de mí.", "Recordar que equivocarse es normal, hablar conmigo como le hablaría a un amigo.", ["cabeza"]],
      ["😔", "culpa", "Peso en el pecho, pensamientos que se repiten.", "Siento que hice algo que lastimó a alguien. Me ayuda a reparar.", "Reconocer lo que pasó, pedir una disculpa y pensar qué haría diferente.", ["pecho"]],
      ["😞", "decepción", "Cuerpo sin energía, hombros caídos.", "Esperaba algo que no pasó. Me ayuda a ajustar lo que espero.", "Darme permiso de sentirlo, buscar qué sí salió bien y qué intentar después.", ["pecho", "hombros"]],
      ["🤩", "entusiasmo", "Energía en todo el cuerpo, ganas de moverme, sonrisa.", "Algo me emociona y me da ganas de actuar.", "Aprovecharlo para empezar lo que me cuesta, contárselo a alguien.", ["corazon", "piernas"]],
      ["😌", "orgullo", "Pecho abierto, espalda derecha, sonrisa tranquila.", "Logré algo que valoro. Me motiva a seguir.", "Reconocer el esfuerzo, no solo el resultado, y agradecer a quien me ayudó.", ["pecho"]],
      ["🫂", "empatía", "Se me arruga la cara, siento algo de lo que siente el otro.", "Entiendo lo que vive otra persona. Me ayuda a acompañar.", "Escuchar sin juzgar, preguntar «¿cómo te ayudo?».", ["corazon", "cabeza"]]
    ]
  };
  var SITUACIONES = {
    preescolar: [["🎂", "Es tu cumpleaños y hay pastel.", "feliz"], ["🍦", "Se te cayó tu nieve al piso.", "triste"], ["⛈️", "Hay truenos muy fuertes.", "con miedo"], ["🎁", "Te dan un regalo sorpresa.", "sorprendido"], ["🛏️", "Jugaste todo el día y ya es de noche.", "cansado"], ["🧱", "Alguien tumbó tu torre de bloques.", "enojado"]],
    primaria: [["📝", "Mañana tienes examen de lo que menos entiendes.", "nervioso"], ["🏆", "Por fin te salió la tabla del 7.", "feliz"], ["🤒", "Tu abuelita está en el hospital.", "preocupado"], ["😂", "Se te cayó la charola en el comedor y todos voltearon.", "con vergüenza"], ["🌧️", "Está lloviendo y no puedes salir a jugar.", "aburrido"], ["🚫", "No te dejaron jugar aunque llegaste primero.", "enojado"]],
    secundaria: [["📱", "Llevas una hora intentando un ejercicio de mate y no sale.", "frustración"], ["🎤", "Mañana expones frente a todo el grupo y no dejas de pensar en eso.", "ansiedad"], ["💬", "Le contaste a otros un secreto de tu amigo y él se enteró.", "culpa"], ["🎟️", "Cancelaron el concierto al que ibas a ir con tus amigos.", "decepción"], ["🥇", "Tu equipo ganó el concurso de ciencias con un proyecto que tú propusiste.", "orgullo"], ["😢", "Tu compañera llora porque murió su mascota y sientes un nudo en la garganta.", "empatía"]]
  };

  var seccion = AP.pestanas("c", function () { pinta(); });
  var modo = "explorar", ronda = { ok: 0, hechos: 0 }, objetivo = null, intentos = 0;

  function partesNivel() { var n = NIV[AP.nivel()]; return PARTES.filter(function (p) { return p[2].split(" ").indexOf(n) >= 0; }); }
  function figura(organos) {
    var w = el("div", { class: "cu-figura" + (organos ? " ver-organos" : "") });
    w.innerHTML = FIG;
    var ids = partesNivel().map(function (p) { return p[0]; });
    w.querySelectorAll("[data-p]").forEach(function (g) {
      var ok = ids.indexOf(g.dataset.p) >= 0;
      if (!ok) { g.classList.add("cu-inactiva"); if (g.classList.contains("cu-art")) g.style.display = "none"; return; }
      var p = PARTES.filter(function (x) { return x[0] === g.dataset.p; })[0];
      g.setAttribute("tabindex", "0"); g.setAttribute("role", "button"); g.setAttribute("aria-label", p[1].replace(/^(el|la|los|las) /, ""));
      g.classList.add("cu-tocable");
    });
    return w;
  }
  function ficha(p) {
    var nombre = p[1].replace(/^(el|la|los|las) /, "");
    var txt = AP.nivel() === "preescolar" ? (/^(los|las) /.test(p[1]) ? "Estos son " : /^el /.test(p[1]) ? "Este es " : "Esta es ") + p[1] + "."
      : p[1][0].toUpperCase() + p[1].slice(1) + ". " + p[3];
    return { nombre: nombre, txt: txt };
  }

  function pintaCuerpo() {
    var n = AP.nivel(), sec = n === "secundaria";
    caja.textContent = "";
    caja.appendChild(el("div", { class: "chips-filtro" }, [
      el("button", { type: "button", "aria-pressed": String(modo === "explorar"), texto: "👆 Explorar", onclick: function () { modo = "explorar"; pinta(); } }),
      el("button", { type: "button", "aria-pressed": String(modo === "encuentra"), texto: "🎯 Encuentra la parte", onclick: function () { modo = "encuentra"; ronda = { ok: 0, hechos: 0 }; pinta(); } })
    ]));
    var fila = el("div", { class: "cu-fila" }), fig = figura(sec), info = el("div", { class: "cu-info", "aria-live": "polite" });
    fila.appendChild(fig); fila.appendChild(info);
    caja.appendChild(fila);
    if (modo === "explorar") {
      info.appendChild(el("p", { class: "ap-q", texto: sec ? "Toca un órgano para saber qué hace y a qué sistema pertenece." : "Toca una parte del cuerpo." }));
      if (sec) info.appendChild(el("p", { class: "suave", texto: "Repaso: corazón y vasos sanguíneos forman el sistema circulatorio; pulmones, el respiratorio; estómago, hígado e intestinos, el digestivo; riñones y vejiga, el urinario; el cerebro dirige el sistema nervioso." }));
    } else nuevoObjetivo(info);
    fig.addEventListener("click", function (e) { var g = e.target.closest(".cu-tocable"); if (g) toca(g, info, fig); });
    fig.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".cu-tocable")) { e.preventDefault(); toca(e.target.closest(".cu-tocable"), info, fig); } });
    caja.appendChild(el("div", { class: "botones" }, [el("a", { class: "boton sec chico", href: sec ? LSM_SALUD : LSM_CUERPO, target: "_blank", rel: "noopener", texto: "🤟 Ver las señas del cuerpo en video" })]));
    caja.appendChild(el("p", { class: "suave", texto: "En LSM varias partes del cuerpo se nombran señalándolas; otras tienen seña propia. Míralas en el video y repítelas frente a un espejo." }));
  }
  function toca(g, info, fig) {
    var p = PARTES.filter(function (x) { return x[0] === g.dataset.p; })[0], f = ficha(p);
    fig.querySelectorAll(".cu-sel").forEach(function (x) { x.classList.remove("cu-sel"); }); g.classList.add("cu-sel");
    if (modo === "explorar") {
      info.textContent = "";
      info.appendChild(el("h3", { texto: f.nombre[0].toUpperCase() + f.nombre.slice(1) }));
      info.appendChild(el("p", { texto: AP.nivel() === "preescolar" ? f.txt : p[3] }));
      info.appendChild(el("div", { class: "botones" }, [AP.botonVoz(f.txt, "Escuchar"), el("a", { class: "boton sec chico", href: AP.nivel() === "secundaria" ? LSM_SALUD : LSM_CUERPO, target: "_blank", rel: "noopener", texto: "🤟 Seña" })]));
      AP.hablar(AP.nivel() === "preescolar" ? f.nombre : f.txt);
      return;
    }
    var r = info.querySelector(".ap-retro");
    intentos++;
    if (p[0] === objetivo[0]) {
      ronda.hechos++; if (intentos === 1) ronda.ok++;
      AP.retro(r, AP.animo() + " " + (AP.nivel() === "secundaria" ? p[3] : f.txt), true);
      if (ronda.hechos >= 5) { var ok = ronda.ok; ronda = { ok: 0, hechos: 0 }; setTimeout(function () { AP.finRonda(caja, "cuerpo:partes-" + AP.nivel(), ok, 5, pinta, "¡Encontraste las 5!"); }, 1500); }
      else setTimeout(function () { nuevoObjetivo(info); fig.querySelectorAll(".cu-sel").forEach(function (x) { x.classList.remove("cu-sel"); }); }, 1700);
    } else AP.retro(r, "Esa es " + p[1].replace(/^(el|la|los|las) /, "") + ". " + (intentos > 1 ? "Pista: " + pista(objetivo) : "Busca otra vez."), false);
  }
  function pista(o) { return o[2] === "sec" ? o[3].split(".")[0] + "." : /cabeza|cabello|ojos|nariz|boca|orejas|cuello/.test(o[0]) ? "está en la cabeza o cerca." : /pies|piernas|rodillas|tobillos/.test(o[0]) ? "está en las piernas." : "está en el tronco o en los brazos."; }
  function nuevoObjetivo(info) {
    var l = partesNivel().filter(function (p) { return !objetivo || p[0] !== objetivo[0]; });
    objetivo = uno(l); intentos = 0;
    var sec = AP.nivel() === "secundaria";
    var q = sec ? "¿Qué órgano hace esto? Tócalo: «" + objetivo[3].split(". ").slice(1).join(". ") + "»" : "Toca " + objetivo[1] + ".";
    info.textContent = "";
    info.appendChild(el("p", { class: "ap-progreso suave", texto: "Reto " + (ronda.hechos + 1) + " de 5" }));
    info.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: q }), AP.botonVoz(q, "Escuchar")]));
    info.appendChild(el("div", { class: "ap-retro", "aria-live": "polite" }));
    if (AP.nivel() === "preescolar") AP.hablar(q);
  }

  /* ---------- emociones ---------- */
  function pintaEmociones() {
    var n = AP.nivel(), lista = EMOS[n];
    caja.textContent = "";
    caja.appendChild(el("div", { class: "chips-filtro" }, [
      el("button", { type: "button", "aria-pressed": String(modo === "explorar"), texto: "👆 Conocerlas", onclick: function () { modo = "explorar"; pinta(); } }),
      el("button", { type: "button", "aria-pressed": String(modo === "encuentra"), texto: "🤔 ¿Qué sentiría?", onclick: function () { modo = "encuentra"; ronda = { ok: 0, hechos: 0 }; pinta(); } }),
      el("button", { type: "button", "aria-pressed": String(modo === "hoy"), texto: "📓 ¿Cómo me siento hoy?", onclick: function () { modo = "hoy"; pinta(); } })
    ]));
    if (modo === "hoy") return hoy(lista);
    if (modo === "encuentra") return situacion(lista);
    var info = el("div", { class: "cu-info", "aria-live": "polite" }), fig = n === "secundaria" ? figura(true) : null;
    caja.appendChild(el("p", { class: "ap-q", texto: n === "secundaria" ? "Toca una emoción: verás dónde suele sentirse en el cuerpo, para qué sirve y qué ayuda." : "Toca una cara para escuchar cómo se llama." }));
    var rej = el("div", { class: "cu-emos" });
    lista.forEach(function (e) {
      rej.appendChild(el("button", { type: "button", class: "cu-emo", onclick: function () {
        rej.querySelectorAll(".cu-emo").forEach(function (x) { x.classList.remove("sel"); }); this.classList.add("sel");
        info.textContent = "";
        info.appendChild(el("h3", { texto: e[0] + " " + e[1][0].toUpperCase() + e[1].slice(1) }));
        var txt;
        if (n === "secundaria") {
          info.appendChild(el("p", {}, [el("strong", { texto: "En el cuerpo: " }), e[2]]));
          info.appendChild(el("p", {}, [el("strong", { texto: "Para qué sirve: " }), e[3]]));
          info.appendChild(el("p", {}, [el("strong", { texto: "Qué me ayuda: " }), e[4]]));
          txt = e[1] + ". En el cuerpo: " + e[2] + " Para qué sirve: " + e[3] + " Qué me ayuda: " + e[4];
          if (fig) { fig.querySelectorAll(".cu-brilla").forEach(function (x) { x.classList.remove("cu-brilla"); }); e[5].forEach(function (id) { var g = fig.querySelector('[data-p="' + id + '"]'); if (g) g.classList.add("cu-brilla"); }); }
        } else {
          txt = "Me siento " + e[1] + ". " + e[2];
          info.appendChild(el("p", { texto: "Me siento " + e[1] + ": «" + e[2] + "»" }));
          if (n === "primaria") info.appendChild(el("p", { class: "suave", texto: "¿Y tú? ¿Cuándo te has sentido " + e[1] + "? Cuéntalo o dibújalo." }));
        }
        info.appendChild(el("div", { class: "botones" }, [AP.botonVoz(txt, "Escuchar"), el("a", { class: "boton sec chico", href: LSM_EMO, target: "_blank", rel: "noopener", texto: "🤟 Seña" })]));
        AP.hablar(n === "preescolar" ? e[1] : txt);
      } }, [el("span", { "aria-hidden": "true", texto: e[0] }), el("small", { texto: e[1] })]));
    });
    caja.appendChild(rej);
    if (fig) { var f = el("div", { class: "cu-fila" }, [fig, info]); caja.appendChild(f); } else caja.appendChild(info);
    caja.appendChild(el("p", { class: "suave", texto: "En las señas de emociones la cara también habla. " }, []));
    caja.lastChild.appendChild(el("a", { href: "calma.html", texto: "¿Necesitas calmarte? Ve al rincón de calma." }));
  }
  function situacion(lista) {
    var n = AP.nivel(), s = uno(SITUACIONES[n]), r = el("div", { class: "ap-retro", "aria-live": "polite" });
    intentos = 0;
    var buena = lista.filter(function (e) { return e[1] === s[2]; })[0];
    var otras = mezcla(lista.filter(function (e) { return e[1] !== s[2]; })).slice(0, n === "preescolar" ? 2 : 3);
    caja.appendChild(el("p", { class: "ap-progreso suave", texto: "Situación " + (ronda.hechos + 1) + " de 5" }));
    caja.appendChild(el("p", { class: "ap-dibujo", "aria-hidden": "true", texto: s[0] }));
    var q = s[1] + " ¿Cómo te sentirías?";
    caja.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: q }), AP.botonVoz(q, "Escuchar")]));
    if (n === "preescolar") AP.hablar(q);
    var bs = el("div", { class: "cu-emos" });
    mezcla([buena].concat(otras)).forEach(function (e) {
      bs.appendChild(el("button", { type: "button", class: "cu-emo", onclick: function () {
        intentos++;
        if (e === buena) {
          this.classList.add("sel"); bs.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
          ronda.hechos++; if (intentos === 1) ronda.ok++;
          AP.retro(r, "Es lo más común sentir " + e[1] + (n === "secundaria" ? ". " + e[3] + " Qué ayuda: " + e[4] : ".") + " Cada quien puede sentir distinto, y está bien.", true);
          if (ronda.hechos >= 5) { var ok = ronda.ok; ronda = { ok: 0, hechos: 0 }; setTimeout(function () { AP.finRonda(caja, "cuerpo:emociones-" + n, ok, 5, pinta, "¡Conoces muy bien las emociones!"); }, n === "secundaria" ? 4000 : 2200); }
          else bs.parentNode.appendChild(el("div", { class: "botones centro" }, [el("button", { type: "button", class: "boton", texto: "➡️ Siguiente", onclick: function () { pinta(); } })]));
        } else { this.disabled = true; AP.retro(r, "Podría ser, pero piensa: ¿qué sentiría la mayoría de las personas? Prueba otra.", false); }
      } }, [el("span", { "aria-hidden": "true", texto: e[0] }), el("small", { texto: e[1] })]));
    });
    caja.appendChild(bs); caja.appendChild(r);
  }
  function hoy(lista) {
    var n = AP.nivel(), reg = AP.leer("tf-sentir", []), elegido = null, fuerza = 2, r = el("div", { class: "ap-retro", "aria-live": "polite" });
    caja.appendChild(el("p", { class: "tarjeta lavanda", texto: "🔒 Esto se guarda solo en este celular. No le llega a tu maestra. Si lo prestas, puedes borrarlo aquí abajo." }));
    caja.appendChild(el("p", { class: "ap-q", texto: "¿Cómo te sientes ahorita?" }));
    var bs = el("div", { class: "cu-emos" });
    lista.forEach(function (e) { bs.appendChild(el("button", { type: "button", class: "cu-emo", "aria-pressed": "false", onclick: function () { elegido = e; bs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); b.classList.remove("sel"); }); this.classList.add("sel"); this.setAttribute("aria-pressed", "true"); } }, [el("span", { "aria-hidden": "true", texto: e[0] }), el("small", { texto: e[1] })])); });
    caja.appendChild(bs);
    caja.appendChild(el("p", { texto: "¿Qué tan fuerte?" }));
    var fz = el("div", { class: "chips-filtro" });
    (n === "preescolar" ? [[1, "🔹 Poquito"], [2, "🔷 Medio"], [3, "🟦 Mucho"]] : [[1, "1 Poquito"], [2, "2"], [3, "3 Medio"], [4, "4"], [5, "5 Muchísimo"]]).forEach(function (x) {
      fz.appendChild(el("button", { type: "button", "aria-pressed": String(x[0] === fuerza), texto: x[1], onclick: function () { fuerza = x[0]; fz.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); this.setAttribute("aria-pressed", "true"); } }));
    });
    caja.appendChild(fz);
    caja.appendChild(el("div", { class: "botones" }, [el("button", { type: "button", class: "boton", texto: "💾 Guardar", onclick: function () {
      if (!elegido) { AP.retro(r, "Primero toca una cara.", false); return; }
      reg.unshift({ e: elegido[0], n: elegido[1], f: fuerza, t: Date.now() }); reg = reg.slice(0, 30); AP.guardar("tf-sentir", reg);
      var fuerte = fuerza >= (n === "preescolar" ? 3 : 4) && ["feliz", "tranquilo", "entusiasmo", "orgullo", "sorprendido"].indexOf(elegido[1]) < 0;
      AP.retro(r, "Gracias por decir cómo te sientes. " + (fuerte ? "Es algo fuerte: platícalo con un adulto de confianza o ve al rincón de calma." : "Todas las emociones están bien."), true);
      pintaRegistro();
    } }), el("a", { class: "boton sec", href: "calma.html", texto: "🍃 Rincón de calma" })]));
    caja.appendChild(r);
    var hist = el("div", { class: "cu-hist", "data-privado": "" }); caja.appendChild(hist);
    function pintaRegistro() {
      hist.textContent = "";
      if (!reg.length) return;
      hist.appendChild(el("h3", { texto: "Lo que he sentido" }));
      hist.appendChild(el("ul", { class: "cu-hist-l" }, reg.slice(0, 7).map(function (x) {
        return el("li", {}, [el("span", { "aria-hidden": "true", texto: x.e }), el("small", { texto: new Date(x.t).toLocaleDateString("es-MX", { weekday: "short", day: "numeric" }) + " · " + x.n + " (" + x.f + ")" })]);
      })));
      hist.appendChild(el("button", { type: "button", class: "boton sec chico", texto: "🗑️ Borrar mi registro", onclick: function () { reg = []; AP.guardar("tf-sentir", reg); pintaRegistro(); } }));
    }
    pintaRegistro();
  }

  function pinta() { if (seccion() === "emociones") pintaEmociones(); else pintaCuerpo(); }
  AP.alCambiarNivel(function () { modo = "explorar"; ronda = { ok: 0, hechos: 0 }; pinta(); });
  pinta();
})();
