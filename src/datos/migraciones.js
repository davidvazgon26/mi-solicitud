/* ============================================================
   Migraciones del esquema.

   Regla: una migración solo AÑADE campos o los RENOMBRA. Nunca borra.
   Un campo que deja de usarse se queda huérfano y se ignora — cuesta
   unos bytes, no un bug. Borrar datos de alguien porque cambió el
   esquema es la peor forma de fallar.
   ============================================================ */

import { VERSION_ESQUEMA, solicitudVacia } from "./esquema.js";

export class ErrorVersionFutura extends Error {
    constructor(version) {
        super(
            `Estos datos vienen de una versión más nueva de la app (v${version}). ` +
            `Actualiza la página para poder abrirlos.`
        );
        this.name = "ErrorVersionFutura";
        this.version = version;
    }
}

/* Cada entrada transforma de la versión anterior a la suya.
   Ejemplo de cómo se verá la primera de verdad:

   2: (d) => ({
       ...d,
       personales: { ...d.personales, whatsapp: "" }
   }),
*/
const migraciones = {
    1: (d) => d
};

/**
 * Lleva unos datos a la versión actual del esquema.
 * @throws {ErrorVersionFutura} si vienen de una versión posterior.
 */
export function migrar(datos) {
    if (!datos || typeof datos !== "object") return solicitudVacia();

    let version = datos._version ?? 1;

    if (version > VERSION_ESQUEMA) throw new ErrorVersionFutura(version);

    let resultado = datos;
    while (version < VERSION_ESQUEMA) {
        version++;
        const migracion = migraciones[version];
        if (!migracion) {
            /* Hueco en la cadena: es un error de programación, no del usuario.
               Mejor devolver algo usable que reventar en su cara. */
            console.error(`Falta la migración a la versión ${version}`);
            break;
        }
        resultado = migracion(resultado);
    }

    return { ...resultado, _version: VERSION_ESQUEMA };
}

/**
 * Rellena las ramas que falten con las del esquema vacío.
 * Red de seguridad ante datos incompletos por una migración mal escrita
 * o por un archivo editado a mano.
 */
export function completar(datos) {
    const base = solicitudVacia();
    const resultado = { ...base, ...datos };

    for (const clave of Object.keys(base)) {
        const valorBase = base[clave];
        if (Array.isArray(valorBase)) {
            if (!Array.isArray(resultado[clave])) resultado[clave] = [];
        } else if (valorBase && typeof valorBase === "object") {
            resultado[clave] = { ...valorBase, ...(datos?.[clave] || {}) };
        }
    }

    /* El _id del esquema vacío es nuevo cada vez: conservar el original. */
    resultado._id = datos?._id || base._id;
    return resultado;
}
