/* ============================================================
   Acceso a localStorage.

   Todo va envuelto en try/catch: en Safari con navegación privada
   setItem LANZA excepción. Sin capturarla, la app se muere en cuanto
   el usuario teclea la primera letra.
   ============================================================ */

const PREFIJO = "solemp:v1:";
const CLAVE_INDICE = PREFIJO + "indice";
const CLAVE_PREFS = PREFIJO + "prefs";
const clavePerfil = (id) => `${PREFIJO}perfil:${id}`;

/* Estado del almacenamiento, para que la UI pueda avisar si no se puede
   guardar en vez de fingir que todo va bien. */
export const estadoAlmacen = {
    disponible: true,
    ultimoError: null
};

function leerJSON(clave) {
    try {
        const crudo = localStorage.getItem(clave);
        return crudo ? JSON.parse(crudo) : null;
    } catch (e) {
        /* JSON corrupto o almacenamiento bloqueado. No es recuperable
           desde aquí; quien llama decide qué hacer con el null. */
        console.warn(`No se pudo leer ${clave}:`, e);
        return null;
    }
}

function escribirJSON(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
        estadoAlmacen.disponible = true;
        estadoAlmacen.ultimoError = null;
        return true;
    } catch (e) {
        estadoAlmacen.disponible = false;
        estadoAlmacen.ultimoError = e;
        console.error(`No se pudo guardar ${clave}:`, e);
        return false;
    }
}

/* ---------- Índice de perfiles ---------- */

export function leerIndice() {
    return leerJSON(CLAVE_INDICE) || { perfiles: [], activo: null };
}

export function escribirIndice(indice) {
    return escribirJSON(CLAVE_INDICE, indice);
}

/* ---------- Perfiles ---------- */

export function leerPerfil(id) {
    return leerJSON(clavePerfil(id));
}

export function escribirPerfil(datos) {
    if (!escribirJSON(clavePerfil(datos._id), datos)) return false;

    /* Mantener el índice al día para poder listar sin cargar cada perfil. */
    const indice = leerIndice();
    const entrada = {
        id: datos._id,
        nombre: datos._nombrePerfil || "Sin nombre",
        modificado: datos._modificado
    };

    const i = indice.perfiles.findIndex(p => p.id === datos._id);
    if (i >= 0) indice.perfiles[i] = entrada;
    else indice.perfiles.push(entrada);

    if (!indice.activo) indice.activo = datos._id;

    return escribirIndice(indice);
}

export function borrarPerfil(id) {
    try {
        localStorage.removeItem(clavePerfil(id));
    } catch (e) {
        console.warn("No se pudo borrar el perfil:", e);
    }

    const indice = leerIndice();
    indice.perfiles = indice.perfiles.filter(p => p.id !== id);
    if (indice.activo === id) {
        indice.activo = indice.perfiles[0]?.id || null;
    }
    return escribirIndice(indice);
}

/* ---------- Preferencias ---------- */

export function leerPrefs() {
    return leerJSON(CLAVE_PREFS) || { plantilla: "moderno", tema: null };
}

export function escribirPrefs(prefs) {
    return escribirJSON(CLAVE_PREFS, prefs);
}

/* ---------- Utilidad ---------- */

/**
 * Retrasa la ejecución hasta que pasen `ms` sin nuevas llamadas.
 * Con esto el autoguardado escribe una vez al terminar de teclear,
 * no en cada tecla.
 */
export function debounce(fn, ms) {
    let temporizador;
    return function (...args) {
        clearTimeout(temporizador);
        temporizador = setTimeout(() => fn.apply(this, args), ms);
    };
}
