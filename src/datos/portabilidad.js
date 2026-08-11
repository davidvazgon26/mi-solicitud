/* ============================================================
   Exportar e importar los datos como archivo.

   Es la única forma de llevarse los datos a otro equipo mientras no
   haya cuentas, y también el respaldo contra el borrado de caché —
   que es la forma más probable de que alguien pierda su trabajo.
   ============================================================ */

import { VERSION_ESQUEMA } from "./esquema.js";
import { migrar, completar, ErrorVersionFutura } from "./migraciones.js";

const MARCA_FORMATO = "mi-solicitud-export";

export class ErrorImportacion extends Error {
    constructor(mensaje) {
        super(mensaje);
        this.name = "ErrorImportacion";
    }
}

/* ---------- Exportar ---------- */

export function construirExportacion(perfiles) {
    return {
        _formato: MARCA_FORMATO,
        _version: VERSION_ESQUEMA,
        _exportado: new Date().toISOString(),
        _app: location.origin,
        perfiles: Array.isArray(perfiles) ? perfiles : [perfiles]
    };
}

/* NFD separa cada letra acentuada en letra + diacrítico; el rango
   U+0300-U+036F son esos diacríticos, que se descartan. Escrito con
   escapes en lugar de caracteres literales para que no dependa de la
   codificación con que se guarde este archivo. */
const DIACRITICOS = /[\u0300-\u036f]/g;

function nombreArchivo(perfiles) {
    const primero = Array.isArray(perfiles) ? perfiles[0] : perfiles;
    const nombre = (primero?.personales?.nombre || "solicitud")
        .toLowerCase()
        .normalize("NFD").replace(DIACRITICOS, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 30) || "solicitud";

    const fecha = new Date().toISOString().slice(0, 10);
    return `${nombre}-${fecha}.json`;
}

/** Dispara la descarga del archivo de respaldo. */
export function descargarRespaldo(perfiles) {
    const contenido = JSON.stringify(construirExportacion(perfiles), null, 2);
    const blob = new Blob([contenido], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreArchivo(perfiles);
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    /* Liberar el objeto; sin esto el blob queda en memoria hasta recargar. */
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Importar ---------- */

/**
 * Valida y normaliza el contenido de un archivo de respaldo.
 * Lanza ErrorImportacion con un mensaje legible; nunca deja escapar
 * un error de JSON crudo a la interfaz.
 *
 * @returns {Array} perfiles migrados y completados
 */
export function leerExportacion(texto) {
    let objeto;
    try {
        objeto = JSON.parse(texto);
    } catch {
        throw new ErrorImportacion(
            "El archivo no es un JSON válido. ¿Seguro que es un respaldo de esta app?"
        );
    }

    if (!objeto || typeof objeto !== "object") {
        throw new ErrorImportacion("El archivo está vacío o dañado.");
    }

    if (objeto._formato !== MARCA_FORMATO) {
        throw new ErrorImportacion(
            "Este archivo no es un respaldo de Mi Solicitud. " +
            "Busca el archivo .json que descargaste desde esta app."
        );
    }

    if (!Array.isArray(objeto.perfiles) || objeto.perfiles.length === 0) {
        throw new ErrorImportacion("El respaldo no contiene ninguna solicitud.");
    }

    try {
        return objeto.perfiles.map(p => completar(migrar(p)));
    } catch (e) {
        if (e instanceof ErrorVersionFutura) {
            throw new ErrorImportacion(e.message);
        }
        throw new ErrorImportacion("No se pudo leer el contenido del respaldo.");
    }
}

/** Lee un File del input y devuelve los perfiles. */
export function leerArchivo(archivo) {
    return new Promise((resolver, rechazar) => {
        const lector = new FileReader();
        lector.onload = () => {
            try {
                resolver(leerExportacion(String(lector.result)));
            } catch (e) {
                rechazar(e);
            }
        };
        lector.onerror = () => rechazar(
            new ErrorImportacion("No se pudo leer el archivo.")
        );
        lector.readAsText(archivo);
    });
}
