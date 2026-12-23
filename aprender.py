"""Aprende jugando: 9 actividades con versión para preescolar, primaria y secundaria.

build.py llama a registrar(modulo) antes de generar y a paginas() dentro de main().
Las páginas usan estaticos/aprende.js (nivel, voz, Lluvi, progreso) y estaticos/aprende.css.
El contenido largo está en contenido/elige.yaml, ciencia.yaml, zacatecas.yaml, musica.yaml y juegos-senas.yaml.
"""
import json
import shutil

B = None  # el módulo build, para usar pagina(), cabeza(), esc(), v()...

ACTIVIDADES = [
    ("elige.html", "🔀", "Cuentos para elegir", "Tú decides qué pasa. Cada camino trae una pregunta.", "lavanda"),
    ("trazar.html", "✍️", "Pizarra para trazar", "Letras, números, figuras y gráficas con el dedo.", "rosa"),
    ("mates.html", "🧮", "Matemáticas con material", "Bloques, regletas y la tiendita con monedas.", "amarillo"),
    ("tiempo.html", "🕒", "Reloj y calendario", "La hora, los días, los meses y mi día.", "cielo"),
    ("zacatecas.html", "⛰️", "Memorama de Zacatecas", "Memorama y rompecabezas de lo nuestro.", "durazno"),
    ("cuerpo.html", "🧍", "Mi cuerpo y mis emociones", "Toca el cuerpo y aprende su nombre y su seña.", "menta"),
    ("ciencia.html", "🔬", "Pequeños científicos", "Experimentos caseros paso a paso.", "cielo"),
    ("musica.html", "🎵", "Rincón de música", "Ritmos, canciones con señas y tu propio ritmo.", "rosa"),
    ("juegos-senas.html", "🤟", "Juegos de señas", "Adivina la seña y memorama con los videos de la maestra.", "lavanda"),
]
NIVELES_AP = [("preescolar", "🧸", "Preescolar"), ("primaria", "🎒", "Primaria"), ("secundaria", "🎧", "Secundaria")]
CONTENIDO_AP = {"elige": "elige.yaml", "ciencia": "ciencia.yaml", "zacatecas": "zacatecas.yaml", "musica": "musica.yaml"}


def registrar(b):
    """Agrega la puerta «Aprende jugando» a Alumnos y Maestros, y dice de quién cuelga cada página."""
    global B
    B = b
    tarjeta = ("aprende.html", "🧪", "Aprende jugando", "Cuentos para elegir, trazos, mates, reloj, música y más.", "amarillo")
    for hub in ("alumnos.html", "docentes.html"):
        lista = b.HUBS[hub][3]
        if not any(t[0] == "aprende.html" for t in lista):
            lista.insert(1 if hub == "alumnos.html" else 2, tarjeta)
    b.PADRE["aprende.html"] = "alumnos.html"
    for a in ACTIVIDADES:
        b.PADRE[a[0]] = "aprende.html"
    b.PADRE["juegos-senas.html"] = "lsm.html"
    b.NOMBRE_PAGINA["aprende.html"] = "Aprende jugando"


PRECARGA = ["aprende.html"] + [a[0] for a in ACTIVIDADES]


def j(x):
    return json.dumps(x, ensure_ascii=False).replace("</", "<\\/")


def selector_nivel():
    botones = "".join(f'<button type="button" data-ap-nivel="{k}" aria-pressed="false"><span aria-hidden="true">{e}</span> {t}</button>'
                      for k, e, t in NIVELES_AP)
    return (f'<div class="ap-nivel tarjeta"><p class="ap-nivel-txt"><strong>¿En qué nivel vas?</strong> '
            f'<span class="suave">Cambia las actividades para que sean un reto a tu medida.</span></p>'
            f'<div class="chips-filtro" role="group" aria-label="Nivel">{botones}</div></div>')


def solo(niveles, html):
    """Bloque que solo se ve en ciertos niveles (aprende.css lo oculta según el nivel elegido)."""
    return f'<div data-n="{niveles}">{html}</div>'


def maestros(texto):
    return (f'<details class="tarjeta ap-maestros"><summary><strong>Para maestros y familias</strong></summary>{texto}</details>')


def pag(archivo, titulo, emoji, intro, color, cuerpo, descripcion, js, datos=None):
    e = B.esc
    datos_js = f"<script>window.AP_DATOS={j(datos)};</script>" if datos is not None else ""
    scripts = (f'<link rel="stylesheet" href="aprende.css?v={B.v("aprende.css")}">' + B.datos_js() + datos_js
               + B.scripts_nube("aprende.js", *([js] if js else [])))
    return B.pagina(archivo, titulo, B.cabeza(emoji, titulo, intro, color) + cuerpo, descripcion, scripts=scripts)


def hub():
    e = B.esc
    tarjetas = "".join(
        f'<a class="seccion {c}" href="{h}"><span class="emoji" aria-hidden="true">{em}</span><strong>{e(t)}</strong><small>{e(x)}</small>'
        f'<span class="ap-hecho" data-ap-hecho="{h[:-5]}" hidden></span></a>' for h, em, t, x, c in ACTIVIDADES)
    cuerpo = (selector_nivel() + f'<div class="rejilla">{tarjetas}</div>'
              + maestros(
                  "<p>Cada actividad tiene tres versiones. No es la misma con más o menos dibujos: el reto cambia. "
                  "En preescolar se trabaja con imágenes, voz y pocas opciones; en primaria se lee, se calcula y se explica; "
                  "en secundaria hay que argumentar, usar datos y crear algo propio.</p>"
                  "<ul><li>Si un alumno de secundaria necesita empezar con la versión de primaria, está bien: el nivel se cambia arriba y se guarda en el celular.</li>"
                  "<li>Todas tienen botón 🔊 para escuchar, se pueden repetir sin castigo y Lluvi avisa con calma cuando algo no salió.</li>"
                  "<li>Funcionan sin internet una vez que se abrieron, menos los juegos de señas, que necesitan los videos. Al terminar una ronda se suma una flor al jardín del alumno.</li>"
                  "<li>Se pueden proyectar en el salón para hacerlas en grupo.</li></ul>"))
    return pag("aprende.html", "Aprende jugando", "🧪", "Nueve actividades para aprender con las manos, los ojos y los oídos. Elige tu nivel y empieza.",
               "amarillo", cuerpo, "Actividades interactivas para preescolar, primaria y secundaria: cuentos para elegir, trazos, matemáticas con material, reloj, Zacatecas, cuerpo y emociones, ciencia, música y señas.", None)


def elige(datos):
    cuerpo = (selector_nivel() + '<div id="elige"></div>'
              + maestros("<p>Las preguntas siguen los tres niveles de comprensión lectora: <strong>literal</strong> (lo que dice el texto), "
                         "<strong>inferencial</strong> (lo que se deduce) y <strong>crítico</strong> (qué opino y por qué). "
                         "En preescolar casi todas son literales y con dibujos; en secundaria hay preguntas abiertas para responder "
                         "como quieran: en voz alta, por escrito, en audio o con un dibujo.</p>"
                         "<p>Después de un final, invítelos a volver y tomar otro camino: comparar finales es una buena plática sobre consecuencias.</p>"))
    return pag("elige.html", "Cuentos para elegir", "🔀", "Tú decides qué hace cada personaje. En el camino hay preguntas para ver si entendiste.",
               "lavanda", cuerpo, "Cuentos interactivos donde el alumno elige qué pasa, con preguntas de comprensión literal, inferencial y crítica.", "elige.js", datos)


def trazar():
    cuerpo = (selector_nivel() + """
<section class="tarjeta ap-trazar" id="trazar">
  <div class="chips-filtro ap-grupos" role="group" aria-label="Qué quieres trazar"></div>
  <div class="ap-lienzo-caja"><canvas id="lienzo" width="480" height="480" aria-label="Pizarra para trazar con el dedo"></canvas>
    <p class="ap-modelo" id="t-modelo" aria-live="polite"></p></div>
  <div class="ap-retro" id="t-retro" aria-live="polite"></div>
  <div class="botones centro">
    <button type="button" class="boton" id="t-revisar">✅ Ya terminé</button>
    <button type="button" class="boton sec" id="t-borrar">🧽 Borrar</button>
    <button type="button" class="boton sec" id="t-otro">➡️ Otro</button>
    <button type="button" class="voz" id="t-voz" aria-label="Escuchar qué trazar">🔊</button>
  </div>
  <div class="ap-opciones">
    <label><input type="checkbox" id="t-memoria"> 🧠 De memoria (la guía se esconde)</label>
    <label for="t-tol">✋ Ayuda para el trazo</label>
    <select id="t-tol"><option value="1">Mucha (trazo grueso)</option><option value="2" selected>Normal</option><option value="3">Poca (más preciso)</option></select>
  </div>
</section>"""
              + maestros("<ul><li>Preescolar: caminitos (líneas, curvas, zigzag), vocales, números del 1 al 10 y figuras.</li>"
                         "<li>Primaria: todo el abecedario, sílabas, palabras cortas y números hasta el 100.</li>"
                         "<li>Secundaria: polígonos, ángulos, rectas paralelas y perpendiculares, gráficas en el plano cartesiano y símbolos matemáticos.</li>"
                         "<li>Si al alumno le cuesta el movimiento fino, ponga <em>Mucha ayuda</em>: el camino se vuelve más ancho. Para otro reto, active <em>De memoria</em>.</li>"
                         "<li>Plan B sin pantalla: trazar en arena, con plastilina o en el aire con todo el brazo. "
                         "En Material está la ficha <a href=\"material/ficha-cuento-y-trazo.pdf\">Cuento y trazo</a>.</li></ul>"))
    return pag("trazar.html", "Pizarra para trazar", "✍️", "Sigue el camino con el dedo. Cuando termines, Lluvi te dice cómo quedó.",
               "rosa", cuerpo, "Pizarra para trazar letras, números, figuras geométricas y gráficas con el dedo, con revisión automática.", "trazar.js")


def mates():
    cuerpo = (selector_nivel() + """
<div class="chips-filtro ap-pestanas" role="tablist" aria-label="Material">
  <button type="button" role="tab" data-m="bloques" aria-pressed="true">🟦 Bloques</button>
  <button type="button" role="tab" data-m="regletas" aria-pressed="false">📏 Regletas</button>
  <button type="button" role="tab" data-m="tienda" aria-pressed="false">🛒 La tiendita</button>
</div>
<section class="tarjeta ap-mates" id="mates" aria-live="polite"></section>"""
              + maestros("<ul><li><strong>Bloques.</strong> Preescolar cuenta cubitos hasta 10. Primaria forma números hasta 999 con unidades, decenas y centenas y hace sumas. "
                         "Secundaria usa fichas algebraicas (x², x y 1, positivas y negativas) para representar y simplificar expresiones.</li>"
                         "<li><strong>Regletas.</strong> Preescolar busca la regleta que mide lo mismo. Primaria descompone números y multiplica. Secundaria trabaja fracciones con la regleta naranja como entero.</li>"
                         "<li><strong>La tiendita.</strong> Preescolar paga con monedas de $1, $2 y $5. Primaria paga y da cambio hasta $200. Secundaria calcula descuentos, IVA y presupuesto.</li>"
                         "<li>Primero con material de verdad (fichas, popotes, monedas de juguete), luego aquí, luego en el cuaderno: concreto, gráfico y abstracto.</li></ul>"))
    return pag("mates.html", "Matemáticas con material", "🧮", "Toca las piezas para ponerlas y quitarlas. Cuando creas que ya está, revisa.",
               "amarillo", cuerpo, "Material virtual de matemáticas: bloques de base 10, fichas algebraicas, regletas y una tiendita con monedas mexicanas.", "mates.js")


def tiempo(lsm):
    cuerpo = (selector_nivel() + """
<div class="chips-filtro ap-pestanas" role="tablist" aria-label="Sección">
  <button type="button" role="tab" data-s="reloj" aria-pressed="true">🕒 El reloj</button>
  <button type="button" role="tab" data-s="calendario" aria-pressed="false">📅 El calendario</button>
  <button type="button" role="tab" data-s="dia" aria-pressed="false">🌞 Mi día</button>
</div>
<section class="tarjeta ap-tiempo" id="tiempo" aria-live="polite"></section>"""
              + maestros("<ul><li>Preescolar: horas en punto, momentos del día, qué día sigue y el orden de la rutina con dibujos.</li>"
                         "<li>Primaria: y media, y cuarto, minutos de 5 en 5, cuánto dura algo, fechas y meses.</li>"
                         "<li>Secundaria: formato de 24 horas, duraciones que cruzan horas, husos horarios y cálculo de días entre fechas.</li>"
                         "<li>Las manecillas se mueven con el dedo o con los botones (para quien no puede arrastrar). "
                         "Los días y los meses tienen su seña en LSM.</li></ul>"))
    return pag("tiempo.html", "Reloj y calendario", "🕒", "Aprende a leer la hora, a usar el calendario y a organizar tu día.",
               "cielo", cuerpo, "Reloj interactivo y calendario para aprender la hora, los días, los meses, el formato de 24 horas y los husos horarios.", "tiempo.js", {"lsm": lsm})


def zacatecas(datos):
    cuerpo = (selector_nivel() + """
<div class="chips-filtro ap-pestanas" role="tablist" aria-label="Juego">
  <button type="button" role="tab" data-z="memorama" aria-pressed="true">🃏 Memorama</button>
  <button type="button" role="tab" data-z="rompecabezas" aria-pressed="false">🧩 Rompecabezas</button>
  <button type="button" role="tab" data-z="conoce" aria-pressed="false">📖 Conoce Zacatecas</button>
</div>
<section class="tarjeta ap-zac" id="zac" aria-live="polite"></section>"""
              + maestros("<ul><li>Memorama: en preescolar se juntan dibujos iguales; en primaria, el dibujo con su nombre; "
                         "en secundaria, cada lugar o tradición con un dato de su historia.</li>"
                         "<li>Rompecabezas: de 4 a 9 piezas en preescolar, hasta 16 en primaria y deslizante en secundaria (las piezas solo se mueven al hueco).</li>"
                         "<li>Al terminar aparece un dato del lugar para platicarlo. Pregunten quién ya fue, qué comió o qué le contaron en casa.</li></ul>"))
    return pag("zacatecas.html", "Memorama de Zacatecas", "⛰️", "Animales, lugares, comida y tradiciones de nuestro estado.",
               "durazno", cuerpo, "Memorama y rompecabezas de Zacatecas: la Bufa, la Catedral, el tamborazo, el asado de boda y la fauna del estado.", "zacatecas.js", datos)


def cuerpo_pag():
    cuerpo = (selector_nivel() + """
<div class="chips-filtro ap-pestanas" role="tablist" aria-label="Sección">
  <button type="button" role="tab" data-c="cuerpo" aria-pressed="true">🧍 Mi cuerpo</button>
  <button type="button" role="tab" data-c="emociones" aria-pressed="false">😊 Mis emociones</button>
</div>
<section class="tarjeta ap-cuerpo" id="cuerpo" aria-live="polite"></section>"""
              + maestros("<ul><li>Preescolar: partes externas del cuerpo y seis emociones básicas.</li>"
                         "<li>Primaria: más partes (codo, muñeca, tobillo…), los cinco sentidos y emociones en situaciones de la vida diaria.</li>"
                         "<li>Secundaria: órganos y sistemas del cuerpo, dónde se siente cada emoción en el cuerpo y emociones complejas, con estrategias para regularlas.</li>"
                         "<li>«¿Cómo me siento hoy?» se guarda solo en el celular. Si un alumno marca algo fuerte, platiquen; el botón «Necesito ayuda» de Mis actividades avisa a la maestra.</li>"
                         "<li>Las señas se ven en los videos de ABC Señas (manual «Manos que hablan»).</li></ul>"))
    return pag("cuerpo.html", "Mi cuerpo y mis emociones", "🧍", "Toca una parte del cuerpo o una emoción para escuchar su nombre y ver su seña.",
               "menta", cuerpo, "Figura interactiva del cuerpo humano con nombres, órganos y señas en LSM, y emociones explicadas para cada nivel.", "cuerpo.js")


def ciencia(datos):
    cuerpo = (selector_nivel() + '<div id="ciencia"></div>'
              + maestros("<ul><li>Cada experimento tiene tres versiones: en preescolar se observa y se predice con dibujos; en primaria se compara y se explica; "
                         "en secundaria se plantea una hipótesis, se controlan variables y se mide.</li>"
                         "<li>Primero se predice y después se hace: equivocarse en la predicción es parte de la ciencia.</li>"
                         "<li>Todos los materiales son de casa. Lo que lleva vinagre, limón o bicarbonato se hace con un adulto y sin probar nada.</li>"
                         "<li>La hoja de registro se imprime desde cada experimento.</li></ul>"))
    return pag("ciencia.html", "Pequeños científicos", "🔬", "Experimentos con cosas de la casa. Primero adivina qué va a pasar y luego compruébalo.",
               "cielo", cuerpo, "Experimentos caseros para preescolar, primaria y secundaria con pasos en pictogramas: flota o se hunde, germinar un frijol, col morada y más.", "ciencia.js", datos)


def musica(datos):
    cuerpo = (selector_nivel() + """
<div class="chips-filtro ap-pestanas" role="tablist" aria-label="Sección">
  <button type="button" role="tab" data-mu="ritmo" aria-pressed="true">👏 Eco de ritmos</button>
  <button type="button" role="tab" data-mu="crea" aria-pressed="false">🥁 Crea tu ritmo</button>
  <button type="button" role="tab" data-mu="xilo" aria-pressed="false">🎹 Xilófono</button>
  <button type="button" role="tab" data-mu="escucha" aria-pressed="false">👂 Escucha y adivina</button>
  <button type="button" role="tab" data-mu="canciones" aria-pressed="false">🤟 Canciones con señas</button>
</div>
<section class="tarjeta ap-musica" id="musica" aria-live="polite"></section>
<p class="suave centro">Los sonidos se hacen en el celular: no gastan datos. Cada golpe también se ve en la pantalla y vibra si el celular puede.</p>"""
              + maestros("<ul><li>Eco de ritmos: Lluvi toca un ritmo y el alumno lo repite. Preescolar con golpes parejos; primaria con negras, corcheas y silencios; "
                         "secundaria con compases de 3 y síncopas, y también leyendo el ritmo sin escucharlo antes.</li>"
                         "<li>Crea tu ritmo: secuenciador de 4, 8 o 16 pasos. En secundaria pueden armar la base de una canción que les guste.</li>"
                         "<li>Escucha y adivina: fuerte y suave, agudo y grave, sube o baja, mayor o menor, marcha o vals.</li>"
                         "<li>Para alumnos sordos o con hipoacusia, cada sonido se ve (Lluvi brinca) y el celular vibra. Las canciones traen las palabras con seña.</li></ul>"))
    return pag("musica.html", "Rincón de música", "🎵", "Escucha, repite ritmos, toca el xilófono y canta con señas.",
               "rosa", cuerpo, "Rincón de música: eco de ritmos, secuenciador, xilófono, juegos de escucha y canciones con señas en LSM.", "musica.js", datos)


def juegos_senas():
    """Adivina la seña y memorama. Solo usa señas con video de la maestra (`v` en lsm.yaml)."""
    d = B.cargar("juegos-senas.yaml")
    con_video = {x["v"]: x["p"] for u in B.LSM["unidades"] for x in u["senas"] if x.get("v")}
    usadas = set(d["senas"]) | {v for g in d["parecidas"] + d["chocan"] for v in g} | {v for f in d["frases"] for v in f["v"]}
    if usadas - set(con_video):
        raise SystemExit(f"juegos-senas.yaml: no hay video en lsm.yaml para {sorted(usadas - set(con_video))}")
    datos = {"senas": [{"v": v, "p": p, **(d["senas"].get(v) or {})} for v, p in con_video.items()],
             "parecidas": d["parecidas"], "chocan": d["chocan"], "frases": d["frases"]}
    cuerpo = (selector_nivel() + """
<div class="chips-filtro ap-pestanas" role="tablist" aria-label="Juego">
  <button type="button" role="tab" data-js="adivina" aria-pressed="true">🔍 Adivina la seña</button>
  <button type="button" role="tab" data-js="memorama" aria-pressed="false">🃏 Memorama</button>
</div>
<section class="tarjeta" id="juego-senas"></section>
<p class="suave centro">¿Quieres repasar antes? Mira las señas de <a href="lsm-1.html">saludos y cortesía</a>, de <a href="lsm-2.html">personas y pronombres</a> y de <a href="lsm-3.html">la escuela</a>.</p>"""
              + maestros("<ul><li>Adivina la seña: en preescolar se ve la seña y se elige entre tres dibujos. En primaria se elige la palabra entre señas que se parecen, "
                         "y a veces al revés: se busca el video. En secundaria también hay pistas de cuándo se usa cada seña y frases de dos o tres señas seguidas.</li>"
                         "<li>Memorama: en preescolar se juntan dos señas iguales; en primaria, la seña con su palabra; en secundaria, la seña con una pista de su uso. "
                         "Las cartas no se voltean solas: se quedan abiertas hasta que el alumno toca otra.</li>"
                         "<li>Después de cada acierto, pida que hagan la seña. En grupo, proyecte el video y que todos contesten con las manos antes de tocar la respuesta.</li>"
                         "<li>Los videos no tienen sonido y necesitan internet. El botón «Más lento» ayuda a ver la forma de la mano.</li></ul>"))
    return pag("juegos-senas.html", "Juegos de señas", "🤟", "Mira a la maestra Pamela, adivina qué dice y encuentra las parejas.",
               "lavanda", cuerpo, "Juegos de Lengua de Señas Mexicana con video: adivina la seña y memorama para preescolar, primaria y secundaria.", "juegos-senas.js", datos)


def paginas():
    contenido = {k: B.cargar(f) for k, f in CONTENIDO_AP.items()}
    # Señas de días y meses (unidad 5 del manual LSM) para el calendario.
    lsm, senas = {}, {}
    for u in B.LSM["unidades"]:
        for x in u["senas"]:
            if x.get("u") or x.get("v"):
                # Primero el video de la maestra (senas/<v>.mp4); si no hay, el de ABC Señas.
                senas.setdefault(x["p"].strip("¿?").lower(), f'senas/{x["v"]}.mp4' if x.get("v") else x["u"])
                if u["n"] == 5 and x.get("u"):
                    lsm[x["p"]] = x["u"]
    contenido["musica"]["senas"] = senas
    # Fotos de Zacatecas (cuando las haya): contenido/zacatecas/ → docs/zacatecas/
    origen = B.CONTENIDO / "zacatecas"
    if origen.exists():
        shutil.copytree(origen, B.SALIDA / "zacatecas", dirs_exist_ok=True)
    return {
        "aprende.html": hub(), "elige.html": elige(contenido["elige"]), "trazar.html": trazar(), "mates.html": mates(),
        "tiempo.html": tiempo(lsm), "zacatecas.html": zacatecas(contenido["zacatecas"]), "cuerpo.html": cuerpo_pag(),
        "ciencia.html": ciencia(contenido["ciencia"]), "musica.html": musica(contenido["musica"]),
        "juegos-senas.html": juegos_senas(),
    }
