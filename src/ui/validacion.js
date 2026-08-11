/* ============================================================
   Validación y normalización de campos.

   Dos capas, y hacen cosas distintas:

   1. FILTRO — descarta los caracteres que no tienen sentido en el campo
      mientras se escribe. No estorba: quien teclea una letra en el
      teléfono simplemente no la ve aparecer.

   2. AVISO — cuando el filtro tuvo que quitar algo, o cuando lo escrito
      no acaba de ser válido, se explica por qué. Sin esto el campo
      "no responde" y parece roto.

   Filtrar sin avisar es peor que no filtrar: el usuario cree que su
   teclado falla.
   ============================================================ */

/* ---------- Filtros ----------
   Reciben el texto tecleado y devuelven el texto permitido. */

export const filtros = {

    /* Teléfonos: dígitos, espacios y guiones. También paréntesis y "+",
       que aparecen en números con lada o internacionales. */
    telefono(valor) {
        return valor.replace(/[^0-9\s\-()+]/g, "");
    },

    /* Importes: dígitos, un punto decimal y las comas de millares.
       El símbolo de pesos lo pone la interfaz, no se teclea. */
    importe(valor) {
        let limpio = valor.replace(/[^0-9.,]/g, "");

        /* Un solo punto decimal: el segundo y siguientes se descartan. */
        const partes = limpio.split(".");
        if (partes.length > 2) {
            limpio = partes[0] + "." + partes.slice(1).join("");
        }
        return limpio;
    },

    /* Enteros sin signo: años de conocer a alguien, dependientes, CP. */
    entero(valor) {
        return valor.replace(/[^0-9]/g, "");
    },

    mayusculas(valor) {
        return valor.toUpperCase();
    }
};

/* ---------- Validadores ----------
   Devuelven null si está bien, o un mensaje explicando qué falta.
   Se ejecutan al salir del campo, no mientras se escribe: corregir a
   alguien en mitad de una palabra es molesto e inútil. */

export const validadores = {

    telefono(valor) {
        const digitos = valor.replace(/\D/g, "");
        if (digitos.length === 0) return null;          // vacío es válido
        if (digitos.length < 7) {
            return "Parece incompleto: un teléfono suele tener al menos 7 dígitos.";
        }
        if (digitos.length > 15) {
            return "Demasiados dígitos para un número telefónico.";
        }
        return null;
    },

    importe(valor) {
        if (!valor.trim()) return null;
        const numero = Number(valor.replace(/,/g, ""));
        if (isNaN(numero)) return "Escribe solo la cantidad, por ejemplo 12500.50";
        if (numero < 0) return "La cantidad no puede ser negativa.";
        return null;
    },

    anios(valor) {
        if (!valor.trim()) return null;
        const n = Number(valor);
        if (isNaN(n)) return "Escribe solo el número de años.";
        if (n > 99) return "¿Seguro? Escribe solo los años, por ejemplo 5.";
        return null;
    },

    curp(valor) {
        const v = valor.trim();
        if (!v) return null;
        if (v.length !== 18) return `La CURP tiene 18 caracteres; llevas ${v.length}.`;
        if (!/^[A-Z]{4}\d{6}[HM][A-Z]{5}[0-9A-Z]\d$/.test(v)) {
            return "El formato no corresponde a una CURP. Revísala en tu identificación.";
        }
        return null;
    },

    rfc(valor) {
        const v = valor.trim();
        if (!v) return null;
        if (v.length !== 12 && v.length !== 13) {
            return "El RFC tiene 12 caracteres (empresa) o 13 (persona física).";
        }
        return null;
    },

    nss(valor) {
        const v = valor.trim();
        if (!v) return null;
        if (v.length !== 11) return `El NSS tiene 11 dígitos; llevas ${v.length}.`;
        return null;
    },

    codigoPostal(valor) {
        const v = valor.trim();
        if (!v) return null;
        if (v.length !== 5) return `El código postal tiene 5 dígitos; llevas ${v.length}.`;
        return null;
    },

    correo(valor) {
        const v = valor.trim();
        if (!v) return null;
        /* Comprobación deliberadamente laxa: validar correos con expresión
           regular estricta rechaza direcciones legítimas. Solo se busca
           detectar el olvido evidente. */
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
            return "Revisa el correo: parece que le falta algo (nombre@dominio.com).";
        }
        return null;
    }
};

/* ---------- Formato al salir del campo ----------
   Se aplica en blur, nunca mientras se escribe: reformatear bajo los
   dedos mueve el cursor y hace imposible corregir. */

export const formateadores = {

    /* 12500.5 → 12,500.50 — se guarda tal cual y así se imprime. */
    importe(valor) {
        const v = valor.trim();
        if (!v) return v;

        const numero = Number(v.replace(/,/g, ""));
        if (isNaN(numero)) return v;

        return numero.toLocaleString("es-MX", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }
};

/**
 * Aplica el filtro conservando la posición del cursor.
 *
 * Reasignar .value manda el cursor al final. Si alguien corrige el
 * tercer dígito de su teléfono, el cursor salta al final y escribe en
 * el lugar equivocado. Hay que restaurarlo descontando lo eliminado.
 *
 * @returns {boolean} true si el filtro quitó algo (para poder avisar)
 */
export function aplicarFiltro(control, nombreFiltro) {
    const filtro = filtros[nombreFiltro];
    if (!filtro) return false;

    const original = control.value;
    const filtrado = filtro(original);

    if (original === filtrado) return false;

    const posicion = control.selectionStart ?? filtrado.length;
    const quitadosAntes = original.slice(0, posicion).length -
        filtro(original.slice(0, posicion)).length;

    control.value = filtrado;

    const nueva = Math.max(0, posicion - quitadosAntes);
    try {
        control.setSelectionRange(nueva, nueva);
    } catch {
        /* Algunos tipos de input no admiten setSelectionRange. */
    }

    return true;
}

/** Mensaje corto para explicar qué acaba de descartar el filtro. */
export const mensajesFiltro = {
    telefono: "Solo números, espacios y guiones.",
    importe: "Solo números. El símbolo $ se agrega solo.",
    entero: "Solo números.",
    mayusculas: null   // pasar a mayúsculas no necesita explicación
};
