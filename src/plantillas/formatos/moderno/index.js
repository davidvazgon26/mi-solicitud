/* ============================================================
   Formato "Moderno" — diseño propio.

   Sin límites artificiales: imprime todos los empleos y referencias
   que haya. Crece a las hojas que haga falta.
   ============================================================ */

import { e, esc, siNo, periodo, fechaLarga, moneda, unir, conContenido } from "../../ayudas.js";
import { derivados, NIVELES_ESTUDIO } from "../../../datos/esquema.js";
import css from "./plantilla.css?inline";

const nombreNivel = (id) =>
    NIVELES_ESTUDIO.find(n => n.id === id)?.nombre || id;

function campo(etiqueta, valor) {
    return `
        <div class="campo">
            <span class="campo__etiqueta">${esc(etiqueta)}</span>
            <span class="campo__valor">${e(valor)}</span>
        </div>`;
}

function seccion(titulo, contenido) {
    if (!contenido || !contenido.trim()) return "";
    return `
        <section class="bloque">
            <h2 class="bloque__titulo">${esc(titulo)}</h2>
            ${contenido}
        </section>`;
}

function encabezado(d) {
    const p = d.personales;
    const nombre = derivados.nombreCompleto(d) || "Solicitud de empleo";
    const contacto = unir([p.celular || p.telefono, p.correo], " · ");
    const puesto = d.generales.puestoSolicitado;

    return `
        <header class="encabezado">
            <h1 class="encabezado__nombre">${esc(nombre)}</h1>
            ${puesto ? `<p class="encabezado__puesto">Solicita: ${esc(puesto)}</p>` : ""}
            ${contacto ? `<p class="encabezado__contacto">${esc(contacto)}</p>` : ""}
        </header>`;
}

function datosPersonales(d) {
    const p = d.personales;
    const edad = derivados.edad(d);

    return seccion("Datos personales", `
        <div class="rejilla">
            ${campo("Fecha de nacimiento", fechaLarga(p.fechaNacimiento))}
            ${campo("Edad", edad ? `${edad} años` : "")}
            ${campo("Lugar de nacimiento", p.lugarNacimiento)}
            ${campo("Nacionalidad", p.nacionalidad)}
            ${campo("Estado civil", p.estadoCivil)}
            ${campo("CURP", p.curp)}
            ${campo("RFC", p.rfc)}
            ${campo("NSS", p.nss)}
        </div>
        <div class="campo campo--ancho">
            <span class="campo__etiqueta">Domicilio</span>
            <span class="campo__valor">${e(derivados.domicilioCompleto(d))}</span>
        </div>
        <div class="rejilla">
            ${campo("Teléfono", p.telefono)}
            ${campo("Celular", p.celular)}
            ${campo("Correo", p.correo)}
            ${p.linkedin ? campo("LinkedIn", p.linkedin) : ""}
        </div>`);
}

function escolaridad(d) {
    const items = conContenido(d.escolaridad);
    if (!items.length) return "";

    /* Orden por nivel, no por captura: leer un historial académico
       desordenado es incómodo. */
    const orden = NIVELES_ESTUDIO.map(n => n.id);
    const ordenados = items.slice().sort(
        (a, b) => orden.indexOf(a.nivel) - orden.indexOf(b.nivel)
    );

    return seccion("Escolaridad", `
        <table class="tabla">
            <thead>
                <tr><th>Nivel</th><th>Institución</th><th>Periodo</th><th>Documento</th></tr>
            </thead>
            <tbody>
                ${ordenados.map(x => `
                <tr>
                    <td>${esc(nombreNivel(x.nivel))}</td>
                    <td>${e(unir([x.institucion, x.ciudad], ", "))}</td>
                    <td>${e(periodo(x.desde, x.hasta))}</td>
                    <td>${e(x.titulo || (x.terminado ? "Terminado" : "Trunco"))}</td>
                </tr>`).join("")}
            </tbody>
        </table>`);
}

function empleos(d) {
    const items = conContenido(d.empleos);
    if (!items.length) return "";

    return seccion("Experiencia laboral", items.map(x => `
        <article class="empleo">
            <div class="empleo__cabecera">
                <h3 class="empleo__puesto">${e(x.puesto, "Puesto no especificado")}</h3>
                <span class="empleo__periodo">${e(periodo(x.desde, x.hasta), "")}</span>
            </div>
            <p class="empleo__empresa">${e(unir([x.empresa, x.giro], " · "), "")}</p>
            <div class="rejilla rejilla--compacta">
                ${x.telefono ? campo("Teléfono", x.telefono) : ""}
                ${x.jefeNombre ? campo("Jefe directo", unir([x.jefeNombre, x.jefePuesto], ", ")) : ""}
                ${x.sueldoFinal ? campo("Último sueldo", moneda(x.sueldoFinal)) : ""}
                ${x.motivoSeparacion ? campo("Motivo de separación", x.motivoSeparacion) : ""}
            </div>
        </article>`).join(""));
}

function conocimientos(d) {
    const c = d.conocimientos;
    const hay = [c.idiomas, c.software, c.maquinasOficina, c.otrosConocimientos]
        .some(v => String(v || "").trim() !== "");
    if (!hay) return "";

    return seccion("Conocimientos", `
        <div class="rejilla">
            ${c.idiomas ? campo("Idiomas", c.idiomas) : ""}
            ${c.software ? campo("Software", c.software) : ""}
            ${c.maquinasOficina ? campo("Equipo de oficina", c.maquinasOficina) : ""}
            ${c.otrosConocimientos ? campo("Otros", c.otrosConocimientos) : ""}
        </div>`);
}

function referencias(d) {
    const items = conContenido(d.referencias);
    if (!items.length) return "";

    return seccion("Referencias personales", `
        <table class="tabla">
            <thead>
                <tr><th>Nombre</th><th>Ocupación</th><th>Teléfono</th><th>Tiempo de conocerlo</th></tr>
            </thead>
            <tbody>
                ${items.map(x => `
                <tr>
                    <td>${e(x.nombre)}</td>
                    <td>${e(unir([x.ocupacion, x.empresa], " · "))}</td>
                    <td>${e(x.telefono)}</td>
                    <td>${e(x.aniosConocerlo ? `${x.aniosConocerlo} años` : "")}</td>
                </tr>`).join("")}
            </tbody>
        </table>`);
}

function generales(d) {
    const g = d.generales;
    const hay = Object.values(g).some(v =>
        typeof v === "string" ? v.trim() !== "" : v === true
    );
    if (!hay) return "";

    return seccion("Datos generales", `
        <div class="rejilla">
            ${g.sueldoDeseado ? campo("Sueldo deseado", moneda(g.sueldoDeseado)) : ""}
            ${g.fechaDisponible ? campo("Disponible a partir de", fechaLarga(g.fechaDisponible)) : ""}
            ${g.disponibilidadHorario ? campo("Horario", g.disponibilidadHorario) : ""}
            ${campo("Disponible para viajar", siNo(g.disponibilidadViajar))}
            ${campo("Cambiar de residencia", siNo(g.cambiarResidencia))}
            ${g.personasDependientes ? campo("Personas que dependen de mí", g.personasDependientes) : ""}
        </div>`);
}

function firma() {
    return `
        <div class="firma">
            <div class="firma__linea"></div>
            <p class="firma__texto">Firma del solicitante</p>
        </div>`;
}

export const plantilla = {
    id: "moderno",
    nombre: "Moderno",
    descripcion: "Diseño limpio, sin límite de empleos ni referencias. " +
        "Crece a las hojas que haga falta.",
    campos: ["personales", "escolaridad", "empleos", "conocimientos",
        "referencias", "generales"],
    limites: {},          // sin límites: por eso existe este formato
    papel: "carta",
    css,

    render(datos) {
        const cuerpo = [
            encabezado(datos),
            datosPersonales(datos),
            escolaridad(datos),
            empleos(datos),
            conocimientos(datos),
            referencias(datos),
            generales(datos),
            firma()
        ].filter(Boolean).join("");

        /* Una sola hoja lógica: el navegador la parte donde toque
           respetando las reglas break-inside de la hoja de estilos. */
        return `<section class="hoja hoja--fluida" data-hoja="1">${cuerpo}</section>`;
    }
};
