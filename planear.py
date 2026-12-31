"""Planeación rápida (planear.html): herramienta pública para maestros.

El maestro elige nivel, tema, duración y necesidades del grupo, y estaticos/planear.js arma la sesión
(inicio, desarrollo, cierre, juegos del sitio, fichas para imprimir, opciones DUA y ajustes).
El contenido está en contenido/planear.yaml; los ajustes por necesidad salen de docentes.yaml.
build.py llama a registrar(modulo) antes de generar y a paginas() dentro de main().
No guarda nada en la nube: la última elección queda en localStorage `tf-planear`.
"""
import json

B = None
P = {}
NIVELES_PL = [("preescolar", "🧸", "Preescolar"), ("primaria", "🎒", "Primaria"), ("secundaria", "🎧", "Secundaria")]
DURACIONES = [30, 45, 60, 90]
TIPO_EMOJI = {"memorama": "🎴", "trivia": "❓", "sopa": "🔤", "clasifica": "🧺", "ordena": "🔢", "cuenta": "🖐️",
              "misiones": "🏠", "vof": "⚖️", "camino": "🧭"}


def registrar(b):
    global B, P
    B = b
    P = b.cargar("planear.yaml")
    b.PADRE["planear.html"] = "docentes.html"
    b.NOMBRE_PAGINA["planear.html"] = "Planeación rápida"
    b.PERFIL_DE.setdefault("planear.html", "maestra")


def j(x):
    return json.dumps(x, ensure_ascii=False).replace("</", "<\\/")


def juego(jid, nivel=None, tema=""):
    tipo, i = jid.split(":", 1)
    nombre = B.nombre_juego(jid)
    b = next(x for x in B.JUEGOS[tipo] if x["id"] == i)
    if nivel and b.get("nivel", "todos") not in (nivel, "todos"):
        raise SystemExit(f"planear.yaml: {jid} es de {b['nivel']} y está en {tema}/{nivel}")
    return {"id": jid, "t": nombre, "e": b.get("emoji") or TIPO_EMOJI.get(tipo, "🎮")}


def datos():
    """Todo lo que necesita planear.js, ya revisado (si falta un juego, una ficha o una página, el build falla)."""
    fichas = {m["archivo"]: m["titulo"] for m in B.MATERIAL}
    paginas_ok = set(B.PADRE) | set(B.HUBS) | {"material.html", "dua.html", "juegos.html"}
    temas = []
    for t in P["temas"]:
        if t["campo"] not in P["campos"]:
            raise SystemExit(f"planear.yaml: campo {t['campo']} no existe ({t['id']})")
        niveles = {}
        for n, _, _ in NIVELES_PL:
            x = t["niveles"][n]
            for f in x.get("fichas") or []:
                if f not in fichas:
                    raise SystemExit(f"planear.yaml: la ficha {f} no está en material.yaml o es privada ({t['id']}/{n})")
            for h, _ in x.get("paginas") or []:
                if h.split("#")[0] not in paginas_ok:
                    raise SystemExit(f"planear.yaml: la página {h} no existe ({t['id']}/{n})")
            niveles[n] = {
                "p": x["proposito"], "i": x["inicio"], "d": x["desarrollo"], "c": x["cierre"], "ev": x["evidencia"],
                "j": [juego(i, n, t["id"]) for i in x.get("juegos") or []],
                "casa": juego(x["casa"], n, t["id"]) if x.get("casa") else None,
                "f": [{"u": "material/" + f, "t": fichas[f]} for f in x.get("fichas") or []],
                "pg": [{"u": h, "t": txt} for h, txt in x.get("paginas") or []],
            }
        temas.append({"id": t["id"], "e": t["emoji"], "t": t["titulo"], "campo": t["campo"], "dua": t["dua"], "n": niveles})
    necesidades = [{"id": n["id"], "e": n["emoji"], "t": n["titulo"], "aula": (n.get("aula") or [])[:2],
                    "ev": (n.get("evaluacion") or [])[:1]} for n in B.DOCENTES.get("necesidades", [])]
    return {"temas": temas, "campos": P["campos"], "siempre": P.get("siempre", []), "antes": P.get("antes", []), "registro": P.get("registro", []), "sinInternet": P.get("sin_internet", ""),
            "necesidades": necesidades, "niveles": [[k, e, t] for k, e, t in NIVELES_PL]}


def pagina_planear():
    e = B.esc
    d = datos()
    niv = "".join(f'<button type="button" data-pl-nivel="{k}" aria-pressed="false"><span aria-hidden="true">{em}</span> {t}</button>'
                  for k, em, t in NIVELES_PL)
    temas = "".join(
        f'<button type="button" class="pl-tema" data-pl-tema="{e(t["id"])}" aria-pressed="false"><span class="emoji" aria-hidden="true">{t["e"]}</span>'
        f'<strong>{e(t["t"])}</strong><small>{e(P["campos"][t["campo"]][1])}</small></button>' for t in d["temas"])
    dur = "".join(f'<button type="button" data-pl-min="{m}" aria-pressed="{"true" if m == 45 else "false"}">{m} min</button>' for m in DURACIONES)
    nec = "".join(f'<label class="pl-nec"><input type="checkbox" value="{e(n["id"])}"> <span aria-hidden="true">{n["e"]}</span> {e(n["t"])}</label>'
                  for n in d["necesidades"])
    cuerpo = (B.cabeza("⚡", "Planeación rápida", P["intro"], "amarillo")
              + '<section class="tarjeta pl-form no-imprimir" aria-labelledby="pl-paso1">'
              f'<h2 id="pl-paso1"><span class="pl-num" aria-hidden="true">1</span> ¿Con qué nivel trabajas?</h2>'
              f'<div class="chips-filtro" role="group" aria-label="Nivel">{niv}</div>'
              '<h2><span class="pl-num" aria-hidden="true">2</span> ¿Qué tema toca?</h2>'
              f'<div class="pl-temas" role="group" aria-label="Tema">{temas}</div>'
              '<h2><span class="pl-num" aria-hidden="true">3</span> ¿Cuánto dura la clase?</h2>'
              f'<div class="chips-filtro" role="group" aria-label="Duración">{dur}</div>'
              '<details class="pl-necesidades"><summary><span class="pl-num" aria-hidden="true">4</span> '
              '<strong>¿Tienes alumnos con alguna de estas necesidades?</strong> <small class="suave">(opcional)</small></summary>'
              '<p class="suave">Marca las que haya en tu grupo y la sesión incluirá ajustes para ellas. No se guarda ningún dato de alumnos.</p>'
              f'<div class="pl-nec-lista">{nec}</div></details>'
              '<p class="botones centro"><button type="button" class="boton" id="pl-armar">⚡ Armar mi sesión</button></p>'
              '<p class="pl-falta suave" id="pl-falta" aria-live="polite"></p></section>'
              '<noscript><p class="tarjeta">Esta herramienta necesita JavaScript. Mientras, revisa <a href="dua.html">DUA</a> y <a href="material.html">Material</a>.</p></noscript>'
              '<div id="pl-resultado" aria-live="polite"></div>'
              '<section class="tarjeta lavanda no-imprimir"><h2>💡 Antes de usarla</h2><ul>'
              '<li>Es un punto de partida. Tú conoces a tu grupo: cambia, quita o agrega lo que haga falta con el botón «Editar».</li>'
              '<li>Los juegos se pueden proyectar o jugar en grupo desde tu celular. No tienen reloj y dejan intentar otra vez sin castigo.</li>'
              '<li>Los campos formativos son los del Plan de Estudio 2022. Ajusta el propósito al contenido y al PDA de tu programa sintético.</li>'
              '<li>Para revisar tu planeación completa, usa la <a href="material/lista-cotejo-dua.pdf" download>lista de cotejo DUA</a> '
              'y la sección <a href="dua.html#maestros">Cómo planear una clase con DUA</a>.</li></ul></section>')
    scripts = f"<script>window.TF_PLANEAR={j(d)};</script>" + f'<script src="planear.js?v={B.v("planear.js")}"></script>'
    return B.pagina("planear.html", "Planeación rápida", cuerpo,
                    "Arma en un minuto una sesión inclusiva para preescolar, primaria o secundaria: inicio, desarrollo y cierre, "
                    "juegos para proyectar, fichas para imprimir y opciones DUA por tema.", scripts=scripts)


def paginas():
    return {"planear.html": pagina_planear()}
