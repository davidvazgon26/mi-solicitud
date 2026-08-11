/* ============================================================
   Constructores de campos del formulario.

   Devuelven cadenas de HTML. El atributo `name` es la RUTA dentro del
   objeto de datos ("personales.curp", "empleos.0.puesto"): con eso un
   único manejador sabe dónde escribir cada valor, sin registrar un
   listener por campo.
   ============================================================ */

import { esc } from "../plantillas/ayudas.js";

let contador = 0;
const nuevoIdCampo = () => `c${++contador}`;

/**
 * @param {object} o
 * @param {string} o.name       ruta en los datos
 * @param {string} o.etiqueta
 * @param {string} [o.tipo]     text | email | tel | date | month
 * @param {string} [o.valor]
 * @param {string} [o.ayuda]    texto pequeño bajo el campo
 * @param {string} [o.ancho]    "completo" | "medio" | "tercio"
 * @param {string} [o.inputmode]
 * @param {string} [o.autocomplete]
 * @param {number} [o.maxlength]
 * @param {string} [o.placeholder]
 * @param {string} [o.filtro]     descarta caracteres al escribir: telefono|importe|entero|mayusculas
 * @param {string} [o.valida]     comprueba al salir del campo: ver validacion.js
 * @param {string} [o.formatea]   reformatea al salir del campo
 * @param {string} [o.prefijo]    símbolo dentro del control (p. ej. "$")
 */
export function texto(o) {
    const id = nuevoIdCampo();
    const clases = `campo campo--${o.ancho || "medio"}`;

    const input = `
        <input
            class="campo__control${o.prefijo ? " campo__control--con-prefijo" : ""}"
            id="${id}"
            type="${o.tipo || "text"}"
            name="${esc(o.name)}"
            value="${esc(o.valor ?? "")}"
            ${o.inputmode ? `inputmode="${o.inputmode}"` : ""}
            ${o.autocomplete ? `autocomplete="${o.autocomplete}"` : ""}
            ${o.maxlength ? `maxlength="${o.maxlength}"` : ""}
            ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ""}
            ${o.filtro ? `data-filtro="${o.filtro}"` : ""}
            ${o.valida ? `data-valida="${o.valida}"` : ""}
            ${o.formatea ? `data-formatea="${o.formatea}"` : ""}
            aria-describedby="${id}-msg"
        >`;

    const control = o.prefijo
        ? `<div class="campo__envoltorio">
               <span class="campo__prefijo" aria-hidden="true">${esc(o.prefijo)}</span>
               ${input}
           </div>`
        : input;

    /* Botón de acción junto a la etiqueta (p. ej. "Armar desde mis datos"). */
    const accion = o.accion
        ? `<button class="campo__accion" type="button" data-accion="${esc(o.accion)}"
                   title="${esc(o.accionAyuda || "")}">${esc(o.accionTexto || "Generar")}</button>`
        : "";

    return `
    <div class="${clases}">
        <div class="campo__cabecera">
            <label class="campo__etiqueta" for="${id}">${esc(o.etiqueta)}</label>
            ${accion}
        </div>
        ${control}
        ${o.ayuda ? `<small class="campo__ayuda">${esc(o.ayuda)}</small>` : ""}
        <small class="campo__mensaje" id="${id}-msg" role="status"></small>
    </div>`;
}

export function area(o) {
    const id = nuevoIdCampo();
    return `
    <div class="campo campo--${o.ancho || "completo"}">
        <label class="campo__etiqueta" for="${id}">${esc(o.etiqueta)}</label>
        <textarea
            class="campo__control campo__control--area"
            id="${id}"
            name="${esc(o.name)}"
            rows="${o.filas || 2}"
            ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ""}
        >${esc(o.valor ?? "")}</textarea>
        ${o.ayuda ? `<small class="campo__ayuda">${esc(o.ayuda)}</small>` : ""}
    </div>`;
}

export function seleccion(o) {
    const id = nuevoIdCampo();
    const opciones = (o.opciones || []).map(op => {
        const valor = typeof op === "string" ? op : op.id;
        const texto = typeof op === "string" ? op : op.nombre;
        const sel = String(o.valor) === String(valor) ? " selected" : "";
        return `<option value="${esc(valor)}"${sel}>${esc(texto)}</option>`;
    }).join("");

    return `
    <div class="campo campo--${o.ancho || "medio"}">
        <label class="campo__etiqueta" for="${id}">${esc(o.etiqueta)}</label>
        <select class="campo__control" id="${id}" name="${esc(o.name)}">
            <option value="">— Elegir —</option>
            ${opciones}
        </select>
        ${o.ayuda ? `<small class="campo__ayuda">${esc(o.ayuda)}</small>` : ""}
    </div>`;
}

export function casilla(o) {
    const id = nuevoIdCampo();
    return `
    <div class="campo campo--${o.ancho || "medio"} campo--casilla">
        <input
            class="campo__casilla"
            id="${id}"
            type="checkbox"
            name="${esc(o.name)}"
            ${o.valor ? "checked" : ""}
        >
        <label class="campo__etiqueta campo__etiqueta--casilla" for="${id}">${esc(o.etiqueta)}</label>
    </div>`;
}

/** Fila de campos. Los hijos deciden su ancho. */
export const fila = (...campos) =>
    `<div class="fila">${campos.filter(Boolean).join("")}</div>`;

/** Subtítulo dentro de una sección. */
export const subtitulo = (texto) =>
    `<h3 class="subtitulo">${esc(texto)}</h3>`;
