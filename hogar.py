"""Mi perfil (alumno), Control parental y Tiempo juntos (familias).

build.py llama a registrar() y a paginas(). Contenido en contenido/hogar.yaml, lógica en estaticos/hogar.js
y estilos en estaticos/hogar.css.

- perfil.html: nombre (solo en el aparato, tf-mi-nombre), avatar (tf-avatar: fondo y accesorio que se gana
  con flores), jardín, insignias, logros de señas y letras, código y ajustes.
- control-parental.html: la familia escribe el nombre (solo en su aparato, tf-hijos) y el código que le dio
  la maestra. Lee perfiles/<C> y progreso/<C> (lectura con el código) y da un mensaje según cómo va.
- tiempo-juntos.html: cuestionario Nunca / A veces / Seguido. Solo en el aparato (tf-tiempo-juntos).
"""
import json

B = None
H = None
PAGINAS = ("perfil.html", "control-parental.html", "tiempo-juntos.html")
PRECARGA = ["perfil.html"]


def registrar(b):
    global B, H
    B = b
    H = b.cargar("hogar.yaml")
    alum = b.HUBS["alumnos.html"][3]
    if not any(t[0] == "perfil.html" for t in alum):
        alum.insert(1, ("perfil.html", "🙋", "Mi perfil", "Tu nombre, tu avatar, tu jardín y tus insignias.", "lavanda"))
    fam = b.HUBS["familias.html"][3]
    if not any(t[0] == "control-parental.html" for t in fam):
        fam.insert(0, ("control-parental.html", "👨‍👩‍👧", "Control parental", "Con el código de la maestra, vean cómo va su hijo o hija.", "menta"))
        fam.insert(1, ("tiempo-juntos.html", "🧸", "Tiempo juntos", "Un cuestionario para pensar en el tiempo que pasan con sus hijos.", "lavanda"))
    b.PADRE["perfil.html"] = "alumnos.html"
    b.PADRE["control-parental.html"] = "familias.html"
    b.PADRE["tiempo-juntos.html"] = "familias.html"
    # Muestran nombres o avances: no se proyectan en clase.
    b.PRIVADAS.update(PAGINAS)


def j(x):
    return json.dumps(x, ensure_ascii=False).replace("</", "<\\/")


def titulos():
    """Nombre de cada actividad para la lista que ve la familia."""
    t = {}
    for tipo, bancos in B.JUEGOS.items():
        for b in bancos:
            t[f"{tipo}:{b['id']}"] = b["titulo"]
    for l in B.LEO["lecciones"]:
        t[f"leo:{l['id']}"] = "¡Leo y escribo!: " + l["titulo"]
    for u in B.LSM["unidades"]:
        t[f"lsm:{u['n']}"] = f"Señas {u['n']}: {u['titulo']}"
    return t


def prefijos():
    """Para lo que no está en titulos(): nombre del tipo de juego o de la actividad de «Aprende jugando»."""
    p = {k: v[1] for k, v in B.TIPO_JUEGO.items()}
    p.update({"misiones": "Misión con la familia", "leo": "¡Leo y escribo!", "lsm": "Manos que hablan"})
    for a in B.aprender.ACTIVIDADES:
        p[a[0].replace(".html", "")] = a[2]
    return p


def recursos(*datos):
    return (f'<link rel="stylesheet" href="hogar.css?v={B.v("hogar.css")}">'
            + "<script>" + "".join(datos) + "</script>"
            + B.datos_js() + B.scripts_nube()
            + f'\n<script src="hogar.js?v={B.v("hogar.js")}" defer></script>')


def perfil():
    av = H["avatar"]
    datos = f"window.TF_HOGAR={j({'avatar': av, 'identidad': B.CONTEXTOS.get('identidad', []), 'niveles': B.NIVELES})};"
    cuerpo = (B.cabeza("🙋", "Mi perfil", "Aquí está todo lo tuyo: tu nombre, tu avatar, tu jardín y tus insignias.", "lavanda")
              + '<div id="perfil-app"><p class="suave">Cargando…</p></div>'
              + '<p class="tarjeta lavanda suave">🔒 Tu nombre se guarda solo en este aparato. No se sube a internet.</p>')
    return B.pagina("perfil.html", "Mi perfil", cuerpo, "Mi perfil: nombre, avatar, jardín e insignias del alumno.",
                    scripts=recursos(datos))


def control_parental():
    datos = f"window.TF_HOGAR={j({'estados': H['estados'], 'titulos': titulos(), 'prefijos': prefijos(), 'niveles': B.NIVELES})};"
    cuerpo = (B.cabeza("👨‍👩‍👧", "Control parental", "Vean cómo va su hijo o hija en clase, con el código que les dio la maestra.", "menta")
              + '<div id="familia-app"><p class="suave">Cargando…</p></div>'
              + '<details class="tarjeta"><summary><strong>🔒 ¿Qué se guarda y quién lo ve?</strong></summary><ul>'
              '<li>El nombre que escriban se queda solo en este celular. No se sube a internet y la maestra no lo ve.</li>'
              '<li>Con el código se leen las actividades que su hijo o hija terminó en el sitio: cuál, cuándo y cuántos aciertos tuvo.</li>'
              '<li>Aquí no salen las calificaciones de la escuela. Esas se piden a su maestra o maestro.</li>'
              '<li>Las notas de la maestra sobre su aprendizaje no salen aquí. Para eso, platiquen con ella.</li>'
              '<li>Si cambian de celular o le prestan este a alguien más, toquen «Quitar de este celular».</li></ul></details>'
              + '<section class="tarjeta lavanda hogar-enlace"><span class="emoji" aria-hidden="true">🧸</span><div>'
              '<h2>¿Cuánto tiempo pasamos juntos?</h2><p>La maestra hace su parte en la escuela, pero lo que pasa en casa también cuenta mucho. '
              'Contesten este cuestionario corto y reciban ideas para acompañar a su hijo o hija.</p>'
              '<a class="boton" href="tiempo-juntos.html">Contestar «Tiempo juntos»</a></div></section>')
    return B.pagina("control-parental.html", "Control parental", cuerpo,
                    "Control parental: con el código de la maestra, la familia ve el avance de su hija o hijo, recibe felicitaciones o consejos para estudiar en casa.",
                    scripts=recursos(datos))


def tiempo_juntos():
    t = H["tiempo"]
    datos = f"window.TF_TIEMPO={j(t)};"
    porque = "".join(f"<li>{B.esc(x)}</li>" for x in t["porque"])
    cuerpo = (B.cabeza("🧸", "Tiempo juntos", "La maestra no puede hacerlo todo sola. Lo que pasa en casa también ayuda a crecer.", "lavanda")
              + f'<section class="tarjeta durazno"><h2>¿Por qué importa?</h2><ul class="hogar-porque">{porque}</ul></section>'
              + '<section class="tarjeta"><h2>Contesten con sinceridad</h2><p>Lean cada frase y elijan <strong>Nunca</strong>, <strong>A veces</strong> o '
              '<strong>Seguido</strong>. No hay respuestas buenas ni malas, y nadie más las ve: se guardan solo en este celular.</p></section>'
              + '<div id="tiempo-app"></div>')
    return B.pagina("tiempo-juntos.html", "Tiempo juntos", cuerpo,
                    "Tiempo juntos: cuestionario para familias sobre el tiempo, las rutinas y el cariño que necesitan sus hijos para aprender.",
                    scripts=f'<link rel="stylesheet" href="hogar.css?v={B.v("hogar.css")}"><script>{datos}</script>'
                            f'<script src="hogar.js?v={B.v("hogar.js")}" defer></script>')


def paginas():
    return {"perfil.html": perfil(), "control-parental.html": control_parental(), "tiempo-juntos.html": tiempo_juntos()}
