/* ============================================================
   Secciones del formulario.

   Cada una recibe los datos y devuelve HTML. El orden de este arreglo
   es el orden de la página y el de la navegación lateral.
   ============================================================ */

import { texto, area, seleccion, casilla, fila, subtitulo } from "../campos.js";
import { NIVELES_ESTUDIO, ESTADOS_CIVILES, ENTIDADES } from "../../datos/esquema.js";
import { derivados } from "../../datos/esquema.js";
import { esc } from "../../plantillas/ayudas.js";

/* ---------- Personales ---------- */

function personales(d) {
    const p = d.personales;
    const edad = derivados.edad(d);

    return `
    ${fila(
        texto({ name: "personales.nombre", etiqueta: "Nombre(s)", valor: p.nombre,
                autocomplete: "given-name", ancho: "tercio" }),
        texto({ name: "personales.apellidoPaterno", etiqueta: "Apellido paterno", valor: p.apellidoPaterno,
                autocomplete: "family-name", ancho: "tercio" }),
        texto({ name: "personales.apellidoMaterno", etiqueta: "Apellido materno", valor: p.apellidoMaterno,
                ancho: "tercio" })
    )}
    ${fila(
        texto({ name: "personales.fechaNacimiento", etiqueta: "Fecha de nacimiento", tipo: "date",
                valor: p.fechaNacimiento, autocomplete: "bday", ancho: "tercio",
                ayuda: edad ? `${edad} años — se calcula sola, nunca se queda vieja` : "" }),
        seleccion({ name: "personales.estadoNacimiento", etiqueta: "Estado de nacimiento",
                    valor: p.estadoNacimiento, opciones: ENTIDADES, ancho: "tercio",
                    ayuda: "Se usa para armar la CURP" }),
        texto({ name: "personales.nacionalidad", etiqueta: "Nacionalidad", valor: p.nacionalidad,
                ancho: "tercio" })
    )}
    ${fila(
        texto({ name: "personales.lugarNacimiento", etiqueta: "Ciudad de nacimiento",
                valor: p.lugarNacimiento, ancho: "medio", placeholder: "Guadalajara" })
    )}
    ${fila(
        seleccion({ name: "personales.estadoCivil", etiqueta: "Estado civil", valor: p.estadoCivil,
                    opciones: ESTADOS_CIVILES, ancho: "tercio" }),
        seleccion({ name: "personales.sexo", etiqueta: "Sexo", valor: p.sexo,
                    opciones: ["Femenino", "Masculino", "Prefiero no decirlo"], ancho: "tercio" })
    )}

    ${subtitulo("Claves oficiales")}
    <p class="nota-seccion">
        La CURP y el RFC se pueden armar a partir de tu nombre y fecha de nacimiento, pero
        <strong>ninguno de los dos se puede calcular completo</strong>: el SAT y RENAPO asignan
        los últimos caracteres. Úsalos como punto de partida y
        <strong>corrígelos con tu documento</strong>.
    </p>
    ${fila(
        texto({ name: "personales.curp", etiqueta: "CURP", valor: p.curp, maxlength: 18,
                ancho: "tercio", filtro: "mayusculas", valida: "curp",
                placeholder: "18 caracteres",
                accion: "curp", accionTexto: "Armar",
                accionAyuda: "Arma un borrador con tus datos. Verifícalo con tu documento." }),
        texto({ name: "personales.rfc", etiqueta: "RFC", valor: p.rfc, maxlength: 13,
                ancho: "tercio", filtro: "mayusculas", valida: "rfc",
                placeholder: "13 caracteres",
                accion: "rfc", accionTexto: "Armar",
                accionAyuda: "Arma los primeros 10 caracteres. La homoclave la asigna el SAT." }),
        texto({ name: "personales.nss", etiqueta: "NSS", valor: p.nss, maxlength: 11,
                inputmode: "numeric", filtro: "entero", valida: "nss",
                ancho: "tercio", ayuda: "Número de Seguridad Social" })
    )}

    ${subtitulo("Domicilio")}
    ${fila(
        texto({ name: "personales.calle", etiqueta: "Calle", valor: p.calle,
                autocomplete: "address-line1", ancho: "medio" }),
        texto({ name: "personales.numeroExterior", etiqueta: "Número exterior", valor: p.numeroExterior,
                ancho: "tercio" }),
        texto({ name: "personales.numeroInterior", etiqueta: "Interior", valor: p.numeroInterior,
                ancho: "tercio" })
    )}
    ${fila(
        texto({ name: "personales.colonia", etiqueta: "Colonia", valor: p.colonia,
                autocomplete: "address-level3", ancho: "medio" }),
        texto({ name: "personales.codigoPostal", etiqueta: "Código postal", valor: p.codigoPostal,
                inputmode: "numeric", maxlength: 5, autocomplete: "postal-code", ancho: "tercio",
                filtro: "entero", valida: "codigoPostal" })
    )}
    ${fila(
        texto({ name: "personales.municipio", etiqueta: "Municipio o alcaldía", valor: p.municipio,
                autocomplete: "address-level2", ancho: "medio" }),
        texto({ name: "personales.estado", etiqueta: "Estado", valor: p.estado,
                autocomplete: "address-level1", ancho: "medio" })
    )}

    ${subtitulo("Contacto")}
    ${fila(
        texto({ name: "personales.telefono", etiqueta: "Teléfono de casa", tipo: "tel", valor: p.telefono,
                inputmode: "tel", autocomplete: "home tel", ancho: "tercio",
                filtro: "telefono", valida: "telefono", placeholder: "55 1234 5678" }),
        texto({ name: "personales.celular", etiqueta: "Celular", tipo: "tel", valor: p.celular,
                inputmode: "tel", autocomplete: "mobile tel", ancho: "tercio",
                filtro: "telefono", valida: "telefono", placeholder: "55 1234 5678" }),
        texto({ name: "personales.correo", etiqueta: "Correo electrónico", tipo: "email", valor: p.correo,
                inputmode: "email", autocomplete: "email", ancho: "tercio", valida: "correo" })
    )}
    ${fila(
        texto({ name: "personales.linkedin", etiqueta: "LinkedIn", valor: p.linkedin,
                ancho: "medio", placeholder: "linkedin.com/in/…" }),
        texto({ name: "personales.otraRed", etiqueta: "Otra red o sitio", valor: p.otraRed, ancho: "medio" })
    )}`;
}

/* ---------- Documentación ---------- */

function documentacion(d) {
    const x = d.documentacion;
    return `
    ${fila(
        seleccion({ name: "documentacion.identificacion", etiqueta: "Identificación oficial",
                    valor: x.identificacion, ancho: "medio",
                    opciones: ["INE / IFE", "Pasaporte", "Cédula profesional", "Otra"] }),
        texto({ name: "documentacion.numeroIdentificacion", etiqueta: "Número o folio",
                valor: x.numeroIdentificacion, ancho: "medio" })
    )}
    ${fila(
        seleccion({ name: "documentacion.licenciaConducir", etiqueta: "¿Tiene licencia de conducir?",
                    valor: x.licenciaConducir, opciones: ["Sí", "No"], ancho: "tercio" }),
        texto({ name: "documentacion.tipoLicencia", etiqueta: "Tipo de licencia", valor: x.tipoLicencia,
                ancho: "tercio", placeholder: "A, B, C, Federal…" }),
        texto({ name: "documentacion.pasaporte", etiqueta: "Pasaporte", valor: x.pasaporte, ancho: "tercio" })
    )}
    ${fila(
        texto({ name: "documentacion.cartillaMilitar", etiqueta: "Cartilla militar", valor: x.cartillaMilitar,
                ancho: "medio" }),
        casilla({ name: "documentacion.tieneVehiculo", etiqueta: "Cuento con vehículo propio",
                  valor: x.tieneVehiculo, ancho: "medio" })
    )}`;
}

/* ---------- Salud ---------- */

function salud(d) {
    const s = d.salud;
    return `
    ${fila(
        seleccion({ name: "salud.estadoSalud", etiqueta: "Estado de salud", valor: s.estadoSalud,
                    opciones: ["Excelente", "Bueno", "Regular"], ancho: "tercio" }),
        seleccion({ name: "salud.bebeAlcohol", etiqueta: "Consumo de alcohol", valor: s.bebeAlcohol,
                    opciones: ["No", "Ocasionalmente", "Socialmente"], ancho: "tercio" }),
        casilla({ name: "salud.fuma", etiqueta: "Fumo", valor: s.fuma, ancho: "tercio" })
    )}
    ${fila(
        texto({ name: "salud.practicaDeportes", etiqueta: "Deportes o pasatiempos",
                valor: s.practicaDeportes, ancho: "medio" }),
        texto({ name: "salud.alergias", etiqueta: "Alergias", valor: s.alergias, ancho: "medio" })
    )}
    ${area({ name: "salud.enfermedadesCronicas", etiqueta: "Padecimientos que debamos conocer",
             valor: s.enfermedadesCronicas,
             ayuda: "Opcional. Solo si es relevante para el puesto." })}`;
}

/* ---------- Escolaridad ---------- */

function escolaridad(d) {
    /* Un bloque fijo por nivel: así el formato clásico puede imprimir
       renglones fijos y el moderno listarlos en orden. */
    return NIVELES_ESTUDIO.map((nivel, i) => {
        const est = d.escolaridad.find(x => x.nivel === nivel.id) || {};
        const base = `escolaridad.${nivel.id}`;

        return `
        <div class="grupo">
            <h3 class="subtitulo">${esc(nivel.nombre)}</h3>
            ${fila(
                texto({ name: `${base}.institucion`, etiqueta: "Institución",
                        valor: est.institucion, ancho: "medio" }),
                texto({ name: `${base}.ciudad`, etiqueta: "Ciudad", valor: est.ciudad, ancho: "medio" })
            )}
            ${fila(
                texto({ name: `${base}.desde`, etiqueta: "De", tipo: "month", valor: est.desde,
                        ancho: "tercio" }),
                texto({ name: `${base}.hasta`, etiqueta: "A", tipo: "month", valor: est.hasta,
                        ancho: "tercio" }),
                texto({ name: `${base}.titulo`, etiqueta: "Título o certificado", valor: est.titulo,
                        ancho: "tercio" })
            )}
            ${fila(
                casilla({ name: `${base}.terminado`, etiqueta: "Terminado", valor: est.terminado,
                          ancho: "medio" }),
                nivel.id === "profesional" || nivel.id === "posgrado"
                    ? texto({ name: `${base}.cedula`, etiqueta: "Cédula profesional",
                              valor: est.cedula, ancho: "medio" })
                    : ""
            )}
        </div>`;
    }).join("");
}

/* ---------- Empleos ---------- */

function empleos(d) {
    /* MVP: tres bloques fijos. Los repetibles dinámicos son Fase 3 —
       tres empleos cubren el caso normal y evitan escribir el módulo
       de añadir/quitar/reordenar antes de que la app funcione. */
    const total = 3;

    return Array.from({ length: total }, (_, i) => {
        const x = d.empleos[i] || {};
        const base = `empleos.${i}`;
        const etiqueta = i === 0 ? "Empleo más reciente" : `Empleo anterior ${i}`;

        return `
        <div class="grupo">
            <h3 class="subtitulo">${esc(etiqueta)}</h3>
            ${fila(
                texto({ name: `${base}.empresa`, etiqueta: "Empresa", valor: x.empresa, ancho: "medio" }),
                texto({ name: `${base}.giro`, etiqueta: "Giro", valor: x.giro, ancho: "medio",
                        placeholder: "Transporte, comercio…" })
            )}
            ${fila(
                texto({ name: `${base}.puesto`, etiqueta: "Puesto", valor: x.puesto, ancho: "medio" }),
                texto({ name: `${base}.telefono`, etiqueta: "Teléfono", tipo: "tel", valor: x.telefono,
                        inputmode: "tel", ancho: "medio",
                        filtro: "telefono", valida: "telefono", placeholder: "55 1234 5678" })
            )}
            ${fila(
                texto({ name: `${base}.desde`, etiqueta: "De", tipo: "month", valor: x.desde, ancho: "tercio" }),
                texto({ name: `${base}.hasta`, etiqueta: "A", tipo: "month", valor: x.hasta, ancho: "tercio",
                        ayuda: "Vacío si sigue ahí" }),
                texto({ name: `${base}.sueldoFinal`, etiqueta: "Último sueldo", valor: x.sueldoFinal,
                        inputmode: "decimal", ancho: "tercio", prefijo: "$",
                        filtro: "importe", valida: "importe", formatea: "importe" })
            )}
            ${fila(
                texto({ name: `${base}.jefeNombre`, etiqueta: "Jefe directo", valor: x.jefeNombre,
                        ancho: "medio" }),
                texto({ name: `${base}.jefePuesto`, etiqueta: "Puesto del jefe", valor: x.jefePuesto,
                        ancho: "medio" })
            )}
            ${texto({ name: `${base}.motivoSeparacion`, etiqueta: "Motivo de separación",
                      valor: x.motivoSeparacion, ancho: "completo" })}
        </div>`;
    }).join("");
}

/* ---------- Conocimientos ---------- */

function conocimientos(d) {
    const c = d.conocimientos;
    return `
    ${area({ name: "conocimientos.idiomas", etiqueta: "Idiomas", valor: c.idiomas, filas: 2,
             placeholder: "Inglés — lectura técnica, conversación básica" })}
    ${area({ name: "conocimientos.software", etiqueta: "Software y sistemas", valor: c.software, filas: 2,
             placeholder: "Excel avanzado, SAP, AutoCAD…" })}
    ${fila(
        texto({ name: "conocimientos.maquinasOficina", etiqueta: "Equipo que sabe manejar",
                valor: c.maquinasOficina, ancho: "medio" }),
        texto({ name: "conocimientos.otrosConocimientos", etiqueta: "Otros conocimientos",
                valor: c.otrosConocimientos, ancho: "medio" })
    )}`;
}

/* ---------- Referencias ---------- */

function referencias(d) {
    const total = 3;

    return Array.from({ length: total }, (_, i) => {
        const x = d.referencias[i] || {};
        const base = `referencias.${i}`;

        return `
        <div class="grupo">
            <h3 class="subtitulo">Referencia ${i + 1}</h3>
            ${fila(
                texto({ name: `${base}.nombre`, etiqueta: "Nombre completo", valor: x.nombre, ancho: "medio" }),
                texto({ name: `${base}.telefono`, etiqueta: "Teléfono", tipo: "tel", valor: x.telefono,
                        inputmode: "tel", ancho: "medio",
                        filtro: "telefono", valida: "telefono", placeholder: "55 1234 5678" })
            )}
            ${fila(
                texto({ name: `${base}.ocupacion`, etiqueta: "Ocupación", valor: x.ocupacion, ancho: "tercio" }),
                texto({ name: `${base}.empresa`, etiqueta: "Dónde trabaja", valor: x.empresa, ancho: "tercio" }),
                texto({ name: `${base}.aniosConocerlo`, etiqueta: "Años de conocerlo",
                        valor: x.aniosConocerlo, inputmode: "numeric", ancho: "tercio",
                        maxlength: 2, filtro: "entero", valida: "anios", placeholder: "5" })
            )}
        </div>`;
    }).join("");
}

/* ---------- Generales ---------- */

function generales(d) {
    const g = d.generales;
    return `
    ${fila(
        texto({ name: "generales.puestoSolicitado", etiqueta: "Puesto que solicita",
                valor: g.puestoSolicitado, ancho: "medio" }),
        texto({ name: "generales.sueldoDeseado", etiqueta: "Sueldo deseado", valor: g.sueldoDeseado,
                inputmode: "decimal", ancho: "medio", prefijo: "$",
                filtro: "importe", valida: "importe", formatea: "importe",
                ayuda: "Mensual, en pesos" })
    )}
    ${fila(
        texto({ name: "generales.fechaDisponible", etiqueta: "Disponible a partir de", tipo: "date",
                valor: g.fechaDisponible, ancho: "medio" }),
        texto({ name: "generales.disponibilidadHorario", etiqueta: "Horario disponible",
                valor: g.disponibilidadHorario, ancho: "medio",
                placeholder: "Tiempo completo, turnos…" })
    )}
    ${fila(
        casilla({ name: "generales.disponibilidadViajar", etiqueta: "Disponible para viajar",
                  valor: g.disponibilidadViajar, ancho: "medio" }),
        casilla({ name: "generales.cambiarResidencia", etiqueta: "Puedo cambiar de residencia",
                  valor: g.cambiarResidencia, ancho: "medio" })
    )}
    ${fila(
        casilla({ name: "generales.trabajaActualmente", etiqueta: "Trabajo actualmente",
                  valor: g.trabajaActualmente, ancho: "medio" }),
        casilla({ name: "generales.puedeContactarEmpleoActual",
                  etiqueta: "Pueden contactar a mi empleo actual",
                  valor: g.puedeContactarEmpleoActual, ancho: "medio" })
    )}
    ${fila(
        texto({ name: "generales.personasDependientes", etiqueta: "Personas que dependen de mí",
                valor: g.personasDependientes, inputmode: "numeric", ancho: "medio",
                maxlength: 2, filtro: "entero" }),
        texto({ name: "generales.comoSeEntero", etiqueta: "¿Cómo se enteró de la vacante?",
                valor: g.comoSeEntero, ancho: "medio" })
    )}`;
}

/* ---------- Registro de secciones ---------- */

export const SECCIONES = [
    { id: "personales", titulo: "Datos personales", render: personales },
    { id: "documentacion", titulo: "Documentación", render: documentacion },
    { id: "salud", titulo: "Salud", render: salud },
    { id: "escolaridad", titulo: "Escolaridad", render: escolaridad },
    { id: "empleos", titulo: "Experiencia laboral", render: empleos },
    { id: "conocimientos", titulo: "Conocimientos", render: conocimientos },
    { id: "referencias", titulo: "Referencias", render: referencias },
    { id: "generales", titulo: "Datos generales", render: generales }
];
