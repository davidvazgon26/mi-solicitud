/* ============================================================
   Generación de RFC y CURP a partir de los datos personales.

   IMPORTANTE — hasta dónde llega cada una:

   RFC: los 10 primeros caracteres son deterministas y se calculan con
        exactitud. Los 3 últimos (homoclave) los asigna el SAT con el
        algoritmo del Anexo III y NO se generan aquí: inventarlos daría
        un RFC incorrecto con apariencia de correcto.

   CURP: los 16 primeros caracteres son deterministas. El 17 es un
        dígito de homonimia que asigna RENAPO — no se deduce de los
        datos de la persona. Como el 18 (verificador) se calcula sobre
        los 17 anteriores, la CURP completa NO es calculable.
        Lo que se genera es un borrador que hay que cotejar con el
        documento oficial.

   Por eso ambos campos siguen siendo editables y la interfaz dice
   claramente que son sugerencias, no la clave oficial.
   ============================================================ */

/* Palabras que el SAT sustituye por no ser convenientes como RFC.
   Cuando las cuatro letras iniciales forman una de estas, la última
   se cambia por X. Lista del catálogo oficial. */
const PALABRAS_INCONVENIENTES = new Set([
    "BUEI", "BUEY", "CACA", "CACO", "CAGA", "CAGO", "CAKA", "CAKO",
    "COGE", "COGI", "COJA", "COJE", "COJI", "COJO", "COLA", "CULO",
    "FALO", "FETO", "GETA", "GUEI", "GUEY", "JOTO", "KACA", "KACO",
    "KAGA", "KAGO", "KAKA", "KAKO", "KOGE", "KOGI", "KOJA", "KOJE",
    "KOJI", "KOJO", "KOLA", "KULO", "LILO", "LOCA", "LOCO", "LOKA",
    "LOKO", "MAME", "MAMO", "MEAR", "MEAS", "MEON", "MIAR", "MION",
    "MOCO", "MOKO", "MULA", "MULO", "NACA", "NACO", "PEDA", "PEDO",
    "PENE", "PIPI", "PITO", "POPO", "PUTA", "PUTO", "QULO", "RATA",
    "ROBA", "ROBE", "ROBO", "RUIN", "SENO", "TETA", "VACA", "VAGA",
    "VAGO", "VAKA", "VUEI", "VUEY", "WUEI", "WUEY"
]);

/* Partículas que se ignoran al formar las claves: "DE LA CRUZ" → "CRUZ". */
const PARTICULAS = new Set([
    "DE", "DEL", "LA", "LAS", "LOS", "Y", "MC", "MAC", "VON", "VAN",
    "DA", "DAS", "DI", "DIE", "DD", "EL"
]);

/* Nombres tan comunes que se descartan si hay un segundo nombre:
   "MARIA GUADALUPE" toma la G, no la M. */
const NOMBRES_COMUNES = new Set(["MARIA", "MA", "MA.", "JOSE", "J", "J."]);

const ESTADOS_CURP = {
    "AGUASCALIENTES": "AS", "BAJA CALIFORNIA": "BC", "BAJA CALIFORNIA SUR": "BS",
    "CAMPECHE": "CC", "COAHUILA": "CL", "COLIMA": "CM", "CHIAPAS": "CS",
    "CHIHUAHUA": "CH", "CIUDAD DE MEXICO": "DF", "CDMX": "DF",
    "DISTRITO FEDERAL": "DF", "DURANGO": "DG", "GUANAJUATO": "GT",
    "GUERRERO": "GR", "HIDALGO": "HG", "JALISCO": "JC", "MEXICO": "MC",
    "ESTADO DE MEXICO": "MC", "EDOMEX": "MC", "MICHOACAN": "MN",
    "MORELOS": "MS", "NAYARIT": "NT", "NUEVO LEON": "NL", "OAXACA": "OC",
    "PUEBLA": "PL", "QUERETARO": "QT", "QUINTANA ROO": "QR",
    "SAN LUIS POTOSI": "SP", "SINALOA": "SL", "SONORA": "SR",
    "TABASCO": "TC", "TAMAULIPAS": "TS", "TLAXCALA": "TL",
    "VERACRUZ": "VZ", "YUCATAN": "YN", "ZACATECAS": "ZS",
    "NACIDO EN EL EXTRANJERO": "NE", "EXTRANJERO": "NE"
};

/* ---------- Utilidades ---------- */

/** Quita acentos y pasa a mayúsculas. La Ñ se conserva: cuenta como letra. */
function normalizar(texto) {
    return String(texto || "")
        .toUpperCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-ZÑ\s.]/g, "")
        .trim();
}

/** Quita partículas y devuelve la parte significativa. */
function limpiarApellido(apellido) {
    const partes = normalizar(apellido).split(/\s+/).filter(Boolean);
    const significativas = partes.filter(p => !PARTICULAS.has(p));
    return (significativas.length ? significativas : partes).join(" ");
}

/** Primer nombre útil: descarta María/José si hay otro después. */
function primerNombreUtil(nombres) {
    const partes = normalizar(nombres).split(/\s+/).filter(Boolean);
    if (partes.length === 0) return "";
    if (partes.length > 1 && NOMBRES_COMUNES.has(partes[0])) return partes[1];
    return partes[0];
}

/** Primera vocal interna (sin contar la inicial). */
function primeraVocalInterna(palabra) {
    const resto = palabra.slice(1);
    const m = resto.match(/[AEIOU]/);
    return m ? m[0] : "X";
}

/** Primera consonante interna (sin contar la inicial). La Ñ vale X. */
function primeraConsonanteInterna(palabra) {
    const resto = palabra.slice(1);
    const m = resto.match(/[BCDFGHJKLMNÑPQRSTVWXYZ]/);
    if (!m) return "X";
    return m[0] === "Ñ" ? "X" : m[0];
}

/** "1990-06-15" → "900615" */
function fechaClave(fecha) {
    const m = String(fecha || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return m[1].slice(2) + m[2] + m[3];
}

/* ---------- RFC ---------- */

/**
 * Genera los 10 caracteres deterministas del RFC.
 * NO incluye la homoclave: la asigna el SAT y requiere su Anexo III.
 *
 * @returns {{clave:string, completo:boolean, motivo?:string}}
 */
export function generarRFC({ nombre, apellidoPaterno, apellidoMaterno, fechaNacimiento }) {
    const paterno = limpiarApellido(apellidoPaterno);
    const materno = limpiarApellido(apellidoMaterno);
    const pila = primerNombreUtil(nombre);
    const fecha = fechaClave(fechaNacimiento);

    if (!paterno || !pila) {
        return { clave: "", completo: false, motivo: "Falta el nombre o el apellido paterno." };
    }
    if (!fecha) {
        return { clave: "", completo: false, motivo: "Falta la fecha de nacimiento." };
    }

    let letras;

    if (!materno) {
        /* Sin apellido materno: dos letras del paterno y dos del nombre. */
        letras = paterno.slice(0, 2).padEnd(2, "X") + pila.slice(0, 2).padEnd(2, "X");
    } else if (paterno.replace(/\s/g, "").length <= 2) {
        /* Apellido de una o dos letras ("LI", "DE LA O"): se toma la
           inicial de cada apellido y las dos primeras del nombre. */
        letras = paterno[0] + materno[0] + pila.slice(0, 2).padEnd(2, "X");
    } else {
        letras = paterno[0] + primeraVocalInterna(paterno) + materno[0] + pila[0];
    }

    letras = letras.slice(0, 4).toUpperCase();

    /* Las palabras inconvenientes cambian su última letra por X. */
    if (PALABRAS_INCONVENIENTES.has(letras)) {
        letras = letras.slice(0, 3) + "X";
    }

    return {
        clave: letras + fecha,
        completo: false,   // faltan siempre los 3 de homoclave
        motivo: "Faltan los 3 caracteres de la homoclave, que asigna el SAT."
    };
}

/* ---------- CURP ---------- */

/* Dígito verificador: suma ponderada sobre el diccionario oficial. */
const DICCIONARIO_CURP = "0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";

function digitoVerificadorCURP(diecisiete) {
    let suma = 0;
    for (let i = 0; i < 17; i++) {
        const valor = DICCIONARIO_CURP.indexOf(diecisiete[i]);
        if (valor < 0) return null;
        suma += valor * (18 - i);
    }
    const residuo = suma % 10;
    return residuo === 0 ? "0" : String(10 - residuo);
}

/**
 * Genera un BORRADOR de CURP.
 *
 * Los 16 primeros caracteres son deterministas. El 17 es un dígito de
 * homonimia que asigna RENAPO y aquí se asume el más común (0 para
 * nacidos antes de 2000, A a partir de 2000), pero PUEDE SER OTRO.
 * Por eso siempre hay que cotejarla con el documento.
 *
 * @returns {{clave:string, completo:boolean, motivo:string}}
 */
export function generarCURP({ nombre, apellidoPaterno, apellidoMaterno, fechaNacimiento, sexo, estadoNacimiento }) {
    const paterno = limpiarApellido(apellidoPaterno);
    const materno = limpiarApellido(apellidoMaterno);
    const pila = primerNombreUtil(nombre);
    const fecha = fechaClave(fechaNacimiento);

    if (!paterno || !pila) {
        return { clave: "", completo: false, motivo: "Falta el nombre o el apellido paterno." };
    }
    if (!fecha) {
        return { clave: "", completo: false, motivo: "Falta la fecha de nacimiento." };
    }

    const letraSexo = /^F/i.test(sexo || "") ? "M" : /^M/i.test(sexo || "") ? "H" : "";
    if (!letraSexo) {
        return { clave: "", completo: false, motivo: "Falta el sexo." };
    }

    const claveEstado = ESTADOS_CURP[normalizar(estadoNacimiento)] || "";
    if (!claveEstado) {
        return {
            clave: "", completo: false,
            motivo: "Falta el estado de nacimiento, o no se reconoció. " +
                "Escríbelo completo, por ejemplo: Jalisco."
        };
    }

    /* 1-4: inicial y primera vocal interna del paterno, inicial del
       materno (X si no hay) e inicial del nombre. */
    let letras = paterno[0] + primeraVocalInterna(paterno) +
        (materno ? materno[0] : "X") + pila[0];

    if (PALABRAS_INCONVENIENTES.has(letras)) {
        letras = letras.slice(0, 3) + "X";
    }

    /* 14-16: primeras consonantes internas. */
    const consonantes = primeraConsonanteInterna(paterno) +
        (materno ? primeraConsonanteInterna(materno) : "X") +
        primeraConsonanteInterna(pila);

    /* 17: homonimia. Para nacidos desde 2000 es letra; antes, dígito.
       El valor real lo asigna RENAPO: este es solo el más frecuente. */
    const anio = parseInt(String(fechaNacimiento).slice(0, 4), 10);
    const homonimia = anio >= 2000 ? "A" : "0";

    const diecisiete = letras + fecha + letraSexo + claveEstado + consonantes + homonimia;
    const verificador = digitoVerificadorCURP(diecisiete);

    if (verificador === null) {
        return { clave: diecisiete, completo: false, motivo: "No se pudo calcular el dígito final." };
    }

    return {
        clave: diecisiete + verificador,
        completo: false,   // el 17 es una suposición: nunca se da por definitiva
        motivo: "El penúltimo carácter lo asigna RENAPO y aquí se supuso el más común. " +
            "Compárala con tu documento."
    };
}

/**
 * Compara una clave escrita con la generada, para avisar de diferencias
 * sin sobrescribir lo que el usuario capturó de su documento.
 * @returns {null|string} mensaje si difieren en la parte determinista
 */
export function compararConGenerado(escrito, generado, longitudDeterminista) {
    const a = String(escrito || "").toUpperCase().slice(0, longitudDeterminista);
    const b = String(generado || "").toUpperCase().slice(0, longitudDeterminista);

    if (!a || !b || a.length < longitudDeterminista) return null;
    if (a === b) return null;

    return `No coincide con lo que se deduce de tus datos (${b}…). ` +
        `Revisa que el nombre y la fecha estén bien escritos — o ignora esto si tu documento dice otra cosa.`;
}
