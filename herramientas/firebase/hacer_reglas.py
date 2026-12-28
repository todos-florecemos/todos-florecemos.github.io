#!/usr/bin/env python3
"""Genera herramientas/firebase/reglas.json (reglas de Realtime Database).

    python3 herramientas/firebase/hacer_reglas.py

No edites reglas.json a mano: cambia este archivo y vuelve a correrlo.
Después copia TODO reglas.json en Firebase → Realtime Database → Reglas → Publicar.

Cómo está ordenado:
  1. Administradores (una sola lista).
  2. Piezas que se repiten (quién puede, cómo se revisa un dato).
  3. Las reglas, por tema: alumnos, clase en vivo, contenido público,
     familias, encuestas y lo privado de la maestra.

Para agregar otro administrador basta con sumarlo a ADMINISTRADORES.
"""

import json
from pathlib import Path

SALIDA = Path(__file__).with_name("reglas.json")

# ---------------------------------------------------------------------------
# 1. Administradores: pueden leer y escribir todo lo que no es público.
# ---------------------------------------------------------------------------
ADMINISTRADORES = {
    "cKbo06i8vFeYvzxUl22MKpvCML23": "la maestra",
    "6afXXU3HY3PcgrvGfLRp5sxh3Rx1": "el administrador del sitio",
}

# ---------------------------------------------------------------------------
# 2. Piezas que se repiten
# ---------------------------------------------------------------------------
CON_SESION = "auth != null"  # cualquier sesión, también la anónima de alumnos y familias
ES_ADMIN = "(" + " || ".join(f"auth.uid === '{u}'" for u in ADMINISTRADORES) + ")"
ADMIN = CON_SESION + " && " + ES_ADMIN
PUBLICO = True

CODIGO = "/^[A-Z0-9]{6}$/"  # código de alumno


def existe(*ruta):
    """root.child('a').child($b).exists(); las variables ($c) van sin comillas."""
    hijos = "".join(f".child({p})" if p.startswith("$") else f".child('{p}')" for p in ruta)
    return f"root{hijos}.exists()"


def y(*partes):
    return " && ".join(partes)


def o(*partes):
    return " || ".join(partes)


def entre_parentesis(texto):
    return f"({texto})"


def solo_crear(*condiciones):
    """Con sesión, solo si el dato aún no existe (no se puede cambiar ni borrar)."""
    return y(CON_SESION, "!data.exists()", *condiciones)


# Revisiones de un campo de newData -----------------------------------------
def campo(c):
    return f"newData.child('{c}')"


def tiene(*campos):
    lista = ", ".join(f"'{c}'" for c in campos)
    return f"newData.hasChildren([{lista}])"


def texto(c, maximo=None, minimo=None):
    reglas = [f"{campo(c)}.isString()"]
    if minimo is not None:
        reglas.append(f"{campo(c)}.val().length >= {minimo}")
    if maximo is not None:
        reglas.append(f"{campo(c)}.val().length <= {maximo}")
    return y(*reglas)


def numero(c):
    return f"{campo(c)}.isNumber()"


def booleano(c):
    return f"{campo(c)}.isBoolean()"


def uno_de(c, *opciones):
    return f"{campo(c)}.val().matches(/^({'|'.join(opciones)})$/)"


def opcional(c, regla):
    """Si el campo viene, debe cumplir la regla."""
    return entre_parentesis(o(f"!{campo(c)}.exists()", entre_parentesis(regla)))


def o_borrar(regla):
    """Permite borrar el nodo; si se escribe, debe cumplir la regla."""
    return o("!newData.exists()", entre_parentesis(regla))


def archivo(limite, prefijo=None):
    """{d: dataURL} de menos de `limite` caracteres."""
    reglas = [f"{campo('d')}.isString()"]
    if prefijo:
        reglas.append(f"{campo('d')}.val().beginsWith('{prefijo}')")
    reglas.append(f"{campo('d')}.val().length < {limite}")
    return o_borrar(y(*reglas))


# Atajos de permisos ---------------------------------------------------------
def solo_admin():
    return {".read": ADMIN, ".write": ADMIN}


def publico_escribe_admin(validar=None, clave="$id"):
    """Cualquiera lee; solo la maestra escribe cada elemento."""
    hijo = {".write": ADMIN}
    if validar:
        hijo[".validate"] = validar
    return {".read": PUBLICO, clave: hijo}


# ---------------------------------------------------------------------------
# 3. Reglas
# ---------------------------------------------------------------------------
ALUMNO_EXISTE = existe("perfiles", "$c")

REGLAS = {
    # ===== Alumnos (cada alumno es un código de 6 caracteres) =====

    # perfiles/<C>: emoji, nivel, gustos, ajustes y tareas.
    # La maestra lista todos; con sesión se lee uno si se sabe el código.
    # El alumno solo puede poner su emoji (e) una vez.
    "perfiles": {
        ".read": ADMIN,
        "$c": {
            ".read": CON_SESION,
            ".write": ADMIN,
            ".validate": f"$c.matches({CODIGO})",
            "e": {
                ".write": solo_crear(ALUMNO_EXISTE),
                ".validate": "newData.isString() && newData.val().length <= 8",
            },
        },
    },

    # alumnos/<C>: contexto, gustos, nota, observaciones, metas, semáforo…
    # Datos sensibles: solo la maestra.
    "alumnos": solo_admin(),

    # progreso/<C>/<registro>: cada juego terminado.
    # La familia lo lee con el código (no puede listar códigos).
    # El alumno solo agrega registros nuevos; no los cambia ni borra.
    "progreso": {
        ".read": ADMIN,
        "$c": {
            ".read": y(CON_SESION, ALUMNO_EXISTE),
            ".write": ADMIN,
            "$r": {
                ".write": solo_crear(ALUMNO_EXISTE),
                ".validate": y(
                    tiene("a", "m", "ok", "tot", "s", "t"),
                    texto("a", maximo=60),
                    uno_de("m", "clase", "familia", "solo"),
                    numero("ok"),
                    numero("tot"),
                    numero("s"),
                    numero("t"),
                ),
            },
        },
    },

    # alertas/<C>/<k>: «necesito ayuda» del alumno. Solo la maestra las lee.
    "alertas": {
        ".read": ADMIN,
        "$c": {
            ".write": ADMIN,
            "$k": {
                ".write": solo_crear(ALUMNO_EXISTE),
                ".validate": y(tiene("t", "m"), numero("t"), texto("m", maximo=20)),
            },
        },
    },

    # ===== Control de clase en vivo =====

    # clase-ir/<C>: la orden de la maestra. El alumno lee la suya con su código.
    "clase-ir": {
        ".read": ADMIN,
        "$c": {
            ".read": PUBLICO,
            ".write": ADMIN,
            ".validate": y(f"$c.matches({CODIGO})", entre_parentesis(o_borrar(y(numero("on"), numero("h"))))),
        },
    },

    # clase-estado/<C>: dónde está el alumno. Lo escribe él solo mientras la clase
    # no ha llegado a su hora de fin (h) y puede borrarlo; solo la maestra lo lee.
    "clase-estado": {
        ".read": ADMIN,
        "$c": {
            ".write": y(CON_SESION, entre_parentesis(o(
                ES_ADMIN,
                y(ALUMNO_EXISTE, entre_parentesis(o(
                    "!newData.exists()",
                    "root.child('clase-ir').child($c).child('h').val() > now",
                ))),
            ))),
            ".validate": o_borrar(y(
                tiene("p", "t", "v"),
                texto("p", maximo=200),
                numero("t"),
                booleano("v"),
                opcional("ti", texto("ti", maximo=80)),
                opcional("f", booleano("f")),
                opcional("x", f"{campo('x')}.val() === 'cambia'"),
            )),
        },
    },

    # ===== Contenido público (lo lee cualquiera, lo cambia la maestra) =====

    # juegos/<m-…>: trivias hechas con el generador del panel.
    "juegos": publico_escribe_admin(y(
        "$id.matches(/^m-[a-z0-9]{4,20}$/)",
        tiene("tipo", "titulo", "preguntas"),
        texto("titulo", maximo=60),
    )),

    # material: lista de material que sube la maestra; archivos/<id>: el PDF.
    "material": {".read": PUBLICO, ".write": ADMIN},
    "archivos": publico_escribe_admin(archivo(3600000)),

    # galeria/<id>: datos de cada foto; galeria-img/<id>: la imagen (JPEG < 700 KB).
    "galeria": {".read": PUBLICO, ".write": ADMIN},
    "galeria-img": publico_escribe_admin(archivo(700000, "data:image/jpeg;base64,")),

    # ===== Familias =====

    # buzon/<k>: la familia deja un mensaje nuevo; solo la maestra lee y borra.
    "buzon": {
        ".read": ADMIN,
        "$k": {
            ".write": y(CON_SESION, entre_parentesis(o(
                ES_ADMIN,
                "!data.exists()",
            ))),
            ".validate": y(
                tiene("t", "tema", "m"),
                numero("t"),
                texto("tema", maximo=20),
                texto("m", minimo=3, maximo=800),
                opcional("c", texto("c", maximo=80)),
            ),
        },
    },

    # ===== Encuestas del análisis de contexto =====

    # encuestas-contexto/<id>: la encuesta (pública para poder contestarla).
    "encuestas-contexto": publico_escribe_admin(y(
        "$id.matches(/^[a-z0-9]{8,16}$/)",
        entre_parentesis(o_borrar(y(tiene("c", "p", "a"), uno_de("p", "docentes", "familias")))),
    )),

    # resp-contexto/<id>/<k>: respuestas anónimas; solo si la encuesta está abierta (a).
    "resp-contexto": {
        ".read": ADMIN,
        "$id": {
            ".write": ADMIN,
            "$k": {
                ".write": solo_crear("root.child('encuestas-contexto').child($id).child('a').val() === true"),
                ".validate": y(
                    tiene("r", "t"),
                    f"{campo('r')}.isString()",
                    f"{campo('r')}.val().matches(/^[0-5]{{12,30}}$/)",
                    numero("t"),
                ),
            },
        },
    },

    # ===== Solo la maestra =====

    # privado: Mi material, contexto, USICAMM, portafolio…
    "privado": solo_admin(),
    # privado-archivos/<id>: los archivos de lo anterior.
    "privado-archivos": {
        ".read": ADMIN,
        "$id": {".write": ADMIN, ".validate": archivo(3600000)},
    },
}


def main():
    SALIDA.write_text(json.dumps({"rules": REGLAS}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Listo: {SALIDA}")


if __name__ == "__main__":
    main()
