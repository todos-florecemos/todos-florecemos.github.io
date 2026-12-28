/* Prueba reglas.json con el emulador de Realtime Database y datos inventados.
   Cuentas de ensayo: visitante (sin sesión), alumno/familia (sesión anónima), otra cuenta de Google y maestra.

   Preparación (una vez, fuera del repositorio):
     mkdir /tmp/emu && cd /tmp/emu && npm init -y && npm i firebase @firebase/rules-unit-testing
     curl -o emu.jar https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v4.11.2.jar
     java -jar emu.jar --port 9000 &
   Correr:
     cp herramientas/firebase/probar_reglas.mjs /tmp/emu/ && node /tmp/emu/probar_reglas.mjs "$PWD/herramientas/firebase/reglas.json" */
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { ref, get, set, push, remove, update } from "firebase/database";

const env = await initializeTestEnvironment({
  projectId: "demo-tf", database: { host: "127.0.0.1", port: 9000, rules: readFileSync(process.argv[2], "utf8") }
});
const A = "AAAAAA", B = "BBBBBB", NO = "ZZZZZZ", N = "NNNNNN", AHORA = Date.now(), HORA = 3600e3;
const reg = { a: "trivia:x", m: "solo", ok: 1, tot: 2, s: 2, t: AHORA };
const estado = { p: "juegos.html", v: true, t: AHORA };
async function siembra(extra) {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (c) => set(ref(c.database()), Object.assign({
    perfiles: { [A]: { nivel: "primaria", fam: { x: "hola", t: 1 } }, [B]: { nivel: "primaria", e: "⭐" } },
    alumnos: { [A]: { nota: "secreto", ctx: ["x"] }, [B]: { nota: "otro" } },
    progreso: { [A]: { r1: reg }, [B]: { r1: reg } },
    alertas: { [A]: { k: { t: 1, m: "triste" } } },
    buzon: { m1: { t: 1, tema: "otro", m: "hola" } },
    privado: { x: 1 }, "privado-archivos": { x: { d: "a" } },
    "clase-ir": { [A]: { on: AHORA, h: AHORA + HORA } }, "clase-estado": { [A]: estado }
  }, extra)));
}
const maestra = env.authenticatedContext("cKbo06i8vFeYvzxUl22MKpvCML23").database();
const alumno = env.authenticatedContext("anonimo-1").database();
const intruso = env.authenticatedContext("google-ajeno", { email: "x@example.com" }).database();
const visita = env.unauthenticatedContext().database();
let bien = 0, mal = 0;
async function prueba(nombre, debe, fn) {
  try { await (debe ? assertSucceeds(fn()) : assertFails(fn())); bien++; } catch (e) { mal++; console.log("✗", nombre, String(e.message).slice(0, 120)); }
}
const lee = (db, r) => () => get(r ? ref(db, r) : ref(db)), pon = (db, r, v) => () => set(ref(db, r), v);

await siembra();
for (const [n, db] of [["visitante", visita], ["alumno o familia", alumno], ["otra cuenta de Google", intruso]]) {
  for (const r of ["alumnos", "alumnos/" + A, "alumnos/" + A + "/nota", "perfiles", "progreso", "alertas", "alertas/" + A, "buzon", "buzon/m1",
    "privado", "privado-archivos/x", "clase-ir", "clase-estado", "clase-estado/" + A, "resp-contexto", ""]) await prueba(`${n} no lee /${r}`, false, lee(db, r));
  for (const [r, v] of [["alumnos/" + A + "/nota", "x"], ["perfiles/" + A + "/nivel", "x"], ["perfiles/" + A, null], ["perfiles/" + B + "/e", "🌈"], ["perfiles/" + NO, { nivel: "x" }],
    ["progreso/" + A + "/r1", null], ["progreso/" + A + "/r1", reg], ["progreso/" + A, null], ["progreso/" + NO + "/q", reg], ["progreso/" + A + "/q", { a: 1 }],
    ["alertas/" + A + "/k", null], ["buzon/m1", null], ["buzon/m1/m", "cambiado"], ["clase-ir/" + A, null], ["clase-estado/" + B, estado], ["privado/x", 2],
    ["galeria/x", { t: 1 }], ["material/x", 1], ["juegos/m-abcd", { tipo: "trivia", titulo: "x", preguntas: [1] }]]) await prueba(`${n} no escribe /${r}`, false, pon(db, r, v));
}
await prueba("visitante no lee perfil", false, lee(visita, "perfiles/" + A));
await prueba("visitante no lee avance", false, lee(visita, "progreso/" + A));
await prueba("familia lee el avance con el código", true, lee(alumno, "progreso/" + A));
await prueba("familia lee el perfil con el código", true, lee(alumno, "perfiles/" + A));
await prueba("familia no lee avance de un código inexistente", false, lee(alumno, "progreso/" + NO));
await prueba("alumno pone su emoji", true, pon(alumno, "perfiles/" + A + "/e", "⭐"));
await prueba("alumno no lo cambia después", false, pon(alumno, "perfiles/" + A + "/e", "🌈"));
await prueba("alumno registra avance", true, pon(alumno, "progreso/" + A + "/q1", reg));
await prueba("alumno pide ayuda", true, () => push(ref(alumno, "alertas/" + A), { t: AHORA, m: "miedo" }));
await prueba("familia escribe al buzón", true, () => push(ref(alumno, "buzon"), { t: AHORA, tema: "otro", m: "una duda" }));
for (const r of ["alumnos", "perfiles", "progreso", "alertas", "buzon", "privado", "clase-ir", "clase-estado"]) await prueba("maestra lee " + r, true, lee(maestra, r));

// Clase en vivo: inicio, fin por hora y fin a mano
await prueba("alumno avisa dónde está con clase vigente", true, pon(alumno, "clase-estado/" + A, estado));
await prueba("alumno borra su presencia", true, () => remove(ref(alumno, "clase-estado/" + A)));
await siembra({ "clase-ir": { [A]: { on: AHORA - 2 * HORA, h: AHORA - HORA } } });
await prueba("clase vencida: ya no puede avisar", false, pon(alumno, "clase-estado/" + A, estado));
await prueba("clase vencida: sí puede borrar su rastro", true, () => remove(ref(alumno, "clase-estado/" + A)));
await prueba("maestra termina la clase", true, () => remove(ref(maestra, "clase-ir/" + A)));
await prueba("sin clase no se registra presencia", false, pon(alumno, "clase-estado/" + A, estado));

// Cambio de código (revocar) y borrado, con los mismos pasos que nube.js
await siembra();
const RUTAS = ["alumnos", "progreso", "alertas", "perfiles"];
await prueba("maestra copia al código nuevo", true, async () => { for (const r of RUTAS) { const v = (await get(ref(maestra, r + "/" + A))).val(); await set(ref(maestra, r + "/" + N), v); } });
const borra = async (c) => { for (const r of ["clase-ir", "perfiles", "alumnos", "progreso", "alertas", "clase-estado"]) await remove(ref(maestra, r + "/" + c)); };
await prueba("maestra borra el código viejo", true, () => borra(A));
await prueba("código viejo: no lee avance", false, lee(alumno, "progreso/" + A));
await prueba("código viejo: no registra avance", false, pon(alumno, "progreso/" + A + "/q9", reg));
await prueba("código viejo: no pide ayuda", false, () => push(ref(alumno, "alertas/" + A), { t: 1, m: "miedo" }));
await prueba("código viejo: no pone emoji", false, pon(alumno, "perfiles/" + A + "/e", "⭐"));
await prueba("código nuevo: lee avance", true, lee(alumno, "progreso/" + N));
await prueba("código nuevo: no abre las notas", false, lee(alumno, "alumnos/" + N));
await prueba("maestra corrige un dato", true, () => update(ref(maestra, "alumnos/" + N), { nota: "corregida" }));
await borra(N);
const queda = JSON.stringify((await get(ref(maestra, "perfiles"))).val()) + JSON.stringify((await get(ref(maestra, "alumnos"))).val()) + JSON.stringify((await get(ref(maestra, "progreso"))).val()) + JSON.stringify((await get(ref(maestra, "alertas"))).val()) + JSON.stringify((await get(ref(maestra, "clase-estado"))).val());
await prueba("no queda rastro del alumno borrado", true, async () => { if (queda.includes(N) || queda.includes(A)) throw new Error(queda); });

console.log(`${bien} casos bien, ${mal} mal`);
await env.cleanup();
process.exit(mal ? 1 : 0);
