/* ============================================================
   Esquema de la solicitud.

   Funciones puras, sin acceso al DOM ni a localStorage: se pueden
   probar, y servirían igual en un servidor si algún día hace falta.
   ============================================================ */

export const VERSION_ESQUEMA = 1;

/* Niveles de estudios. Cerrado a propósito: el formato clásico imprime
   un renglón fijo por nivel, mientras que el moderno los lista en orden
   cronológico. Los mismos datos tienen que servir a los dos. */
export const NIVELES_ESTUDIO = [
    { id: "primaria", nombre: "Primaria" },
    { id: "secundaria", nombre: "Secundaria" },
    { id: "bachillerato", nombre: "Bachillerato" },
    { id: "tecnica", nombre: "Carrera técnica" },
    { id: "profesional", nombre: "Profesional" },
    { id: "posgrado", nombre: "Posgrado" }
];

export const ESTADOS_CIVILES = [
    "Soltero(a)", "Casado(a)", "Unión libre", "Divorciado(a)", "Viudo(a)"
];

/* Entidades de nacimiento. Se usan para armar la CURP, así que los
   nombres deben coincidir con los del catálogo de claves. */
export const ENTIDADES = [
    "Aguascalientes", "Baja California", "Baja California Sur", "Campeche",
    "Chiapas", "Chihuahua", "Ciudad de México", "Coahuila", "Colima",
    "Durango", "Estado de México", "Guanajuato", "Guerrero", "Hidalgo",
    "Jalisco", "Michoacán", "Morelos", "Nayarit", "Nuevo León", "Oaxaca",
    "Puebla", "Querétaro", "Quintana Roo", "San Luis Potosí", "Sinaloa",
    "Sonora", "Tabasco", "Tamaulipas", "Tlaxcala", "Veracruz", "Yucatán",
    "Zacatecas", "Nacido en el extranjero"
];

/* ---------- Constructores ---------- */

function nuevoId() {
    /* crypto.randomUUID no existe en navegadores viejos ni sobre http://
       en algunos casos. El respaldo no necesita ser criptográfico: solo
       distinguir elementos de una lista. */
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

export function empleoVacio() {
    return {
        id: nuevoId(),
        empresa: "", giro: "", direccion: "", telefono: "",
        puesto: "", sueldoInicial: "", sueldoFinal: "",
        desde: "", hasta: "",
        jefeNombre: "", jefePuesto: "",
        motivoSeparacion: ""
    };
}

export function referenciaVacia() {
    return {
        id: nuevoId(),
        nombre: "", ocupacion: "", empresa: "",
        telefono: "", aniosConocerlo: ""
    };
}

export function estudioVacio(nivel) {
    return {
        id: nuevoId(),
        nivel: nivel || "primaria",
        institucion: "", ciudad: "",
        desde: "", hasta: "",
        titulo: "", cedula: "",
        terminado: false
    };
}

export function familiarVacio() {
    return {
        id: nuevoId(),
        parentesco: "", nombre: "", edad: "", ocupacion: "", viveConUsted: false
    };
}

/**
 * Solicitud en blanco. Todos los campos existen desde el inicio —
 * así el formulario nunca tiene que comprobar si una rama está definida.
 */
export function solicitudVacia() {
    return {
        _version: VERSION_ESQUEMA,
        _id: nuevoId(),
        _creado: new Date().toISOString(),
        _modificado: new Date().toISOString(),
        _nombrePerfil: "Mi solicitud",

        personales: {
            nombre: "", apellidoPaterno: "", apellidoMaterno: "",
            fechaNacimiento: "", lugarNacimiento: "", estadoNacimiento: "",
            nacionalidad: "Mexicana",
            estadoCivil: "", sexo: "",
            curp: "", rfc: "", nss: "",
            calle: "", numeroExterior: "", numeroInterior: "",
            colonia: "", municipio: "", estado: "", codigoPostal: "",
            telefono: "", celular: "", correo: "",
            linkedin: "", otraRed: ""
        },

        documentacion: {
            identificacion: "", numeroIdentificacion: "",
            licenciaConducir: "", tipoLicencia: "",
            cartillaMilitar: "", pasaporte: "",
            tieneVehiculo: false
        },

        salud: {
            estadoSalud: "", enfermedadesCronicas: "",
            alergias: "", practicaDeportes: "",
            fuma: false, bebeAlcohol: ""
        },

        /* Repetibles */
        escolaridad: [],
        empleos: [],
        referencias: [],
        familia: [],

        conocimientos: {
            idiomas: "", software: "", maquinasOficina: "",
            otrosConocimientos: ""
        },

        generales: {
            puestoSolicitado: "", sueldoDeseado: "",
            disponibilidadViajar: false, cambiarResidencia: false,
            disponibilidadHorario: "", fechaDisponible: "",
            personasDependientes: "", comoSeEntero: "",
            trabajaActualmente: false, puedeContactarEmpleoActual: false
        }
    };
}

/* ---------- Derivados ----------

   Se calculan al vuelo, NUNCA se guardan. La edad guardada queda mal al
   año siguiente, que es justo el problema que esta app viene a resolver:
   datos que se quedan viejos entre una solicitud y la siguiente.        */

export const derivados = {
    edad(datos) {
        const fecha = datos?.personales?.fechaNacimiento;
        if (!fecha) return "";

        const nac = new Date(fecha + "T00:00:00");
        if (isNaN(nac.getTime())) return "";

        const hoy = new Date();
        let edad = hoy.getFullYear() - nac.getFullYear();
        const mes = hoy.getMonth() - nac.getMonth();
        if (mes < 0 || (mes === 0 && hoy.getDate() < nac.getDate())) edad--;

        return edad >= 0 && edad < 130 ? String(edad) : "";
    },

    nombreCompleto(datos) {
        const p = datos?.personales || {};
        return [p.nombre, p.apellidoPaterno, p.apellidoMaterno]
            .filter(Boolean).join(" ").trim();
    },

    domicilioCompleto(datos) {
        const p = datos?.personales || {};
        const calle = [p.calle, p.numeroExterior].filter(Boolean).join(" ");
        const interior = p.numeroInterior ? `Int. ${p.numeroInterior}` : "";
        const partes = [calle, interior, p.colonia, p.municipio, p.estado]
            .filter(Boolean).join(", ");
        return p.codigoPostal ? `${partes}, C.P. ${p.codigoPostal}` : partes;
    }
};

/* ---------- Progreso ----------

   Cuántos campos de cada sección están llenos. Alimenta los indicadores
   de la navegación lateral: sin esto, 120 campos son un pozo sin fondo. */

const CAMPOS_POR_SECCION = {
    personales: ["nombre", "apellidoPaterno", "fechaNacimiento", "curp",
        "calle", "colonia", "municipio", "estado", "codigoPostal",
        "telefono", "correo"],
    documentacion: ["identificacion"],
    salud: ["estadoSalud"],
    conocimientos: ["idiomas", "software"],
    generales: ["puestoSolicitado", "sueldoDeseado"]
};

/**
 * @returns {{llenos:number, total:number, estado:'vacio'|'parcial'|'completo'}}
 */
export function progresoSeccion(datos, seccion) {
    /* Los repetibles se miden por si hay al menos un elemento con contenido. */
    if (Array.isArray(datos[seccion])) {
        const conDatos = datos[seccion].filter(item =>
            Object.entries(item).some(([k, v]) =>
                k !== "id" && typeof v === "string" && v.trim() !== ""
            )
        ).length;
        return {
            llenos: conDatos,
            total: Math.max(conDatos, 1),
            estado: conDatos === 0 ? "vacio" : "completo"
        };
    }

    const campos = CAMPOS_POR_SECCION[seccion] || [];
    const obj = datos[seccion] || {};
    const llenos = campos.filter(c => String(obj[c] ?? "").trim() !== "").length;

    return {
        llenos,
        total: campos.length,
        estado: llenos === 0 ? "vacio"
            : llenos === campos.length ? "completo"
                : "parcial"
    };
}
