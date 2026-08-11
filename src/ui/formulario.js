/* ============================================================
   Escritura de los datos desde el formulario.

   Un solo listener en el <form> con delegación de eventos: el atributo
   `name` es la ruta ("personales.curp", "empleos.0.puesto") y esta
   función sabe recorrerla. Con 120 campos, registrar un listener por
   campo sería desperdicio, y además así los campos que se añadan
   dinámicamente funcionan sin volver a registrar nada.
   ============================================================ */

import { empleoVacio, referenciaVacia, estudioVacio, NIVELES_ESTUDIO } from "../datos/esquema.js";
import { aplicarFiltro, validadores, formateadores, mensajesFiltro } from "./validacion.js";

/** Los niveles de estudio se direccionan por id, no por índice. */
const ES_NIVEL = new Set(NIVELES_ESTUDIO.map(n => n.id));

/**
 * Escribe un valor en la ruta indicada, creando lo que falte.
 * Muta `datos` a propósito: es el estado vivo de la aplicación.
 */
export function aplicarCambio(datos, ruta, valor) {
    const partes = ruta.split(".");

    /* Caso especial: escolaridad se indexa por nivel ("escolaridad.primaria.institucion")
       porque cada nivel es único, no una posición arbitraria de una lista. */
    if (partes[0] === "escolaridad" && ES_NIVEL.has(partes[1])) {
        const [, nivel, campo] = partes;
        let item = datos.escolaridad.find(x => x.nivel === nivel);
        if (!item) {
            item = estudioVacio(nivel);
            datos.escolaridad.push(item);
        }
        item[campo] = valor;
        return datos;
    }

    /* Repetibles por índice: "empleos.0.puesto" */
    if (partes.length === 3 && Array.isArray(datos[partes[0]])) {
        const [lista, indiceTexto, campo] = partes;
        const indice = parseInt(indiceTexto, 10);
        if (isNaN(indice) || indice < 0) return datos;

        const constructores = { empleos: empleoVacio, referencias: referenciaVacia };
        const crear = constructores[lista];

        while (datos[lista].length <= indice) {
            datos[lista].push(crear ? crear() : { id: `tmp-${datos[lista].length}` });
        }
        datos[lista][indice][campo] = valor;
        return datos;
    }

    /* Caso normal: "personales.curp" */
    let nodo = datos;
    for (let i = 0; i < partes.length - 1; i++) {
        if (nodo[partes[i]] === undefined || nodo[partes[i]] === null) {
            nodo[partes[i]] = {};
        }
        nodo = nodo[partes[i]];
    }
    nodo[partes[partes.length - 1]] = valor;
    return datos;
}

/** Extrae el valor de un control según su tipo. */
export function valorDe(control) {
    return control.type === "checkbox" ? control.checked : control.value;
}

/* ---------- Mensajes bajo el campo ---------- */

function mensajeDe(control) {
    const contenedor = control.closest(".campo");
    return contenedor?.querySelector(".campo__mensaje") || null;
}

function mostrarMensaje(control, texto, tipo) {
    const el = mensajeDe(control);
    if (!el) return;

    el.textContent = texto || "";
    el.className = "campo__mensaje" + (texto ? ` campo__mensaje--${tipo}` : "");
    control.classList.toggle("campo__control--error", tipo === "error");

    /* Los lectores de pantalla anuncian el error; un borde rojo solo
       no comunica nada a quien no ve. */
    if (tipo === "error") control.setAttribute("aria-invalid", "true");
    else control.removeAttribute("aria-invalid");
}

function limpiarMensaje(control) {
    mostrarMensaje(control, "", null);
}

/* Los avisos del filtro se borran solos: son un "eso no se puede
   teclear aquí", no un error que haya que resolver. */
const temporizadores = new WeakMap();

function avisoTemporal(control, texto) {
    mostrarMensaje(control, texto, "aviso");

    clearTimeout(temporizadores.get(control));
    temporizadores.set(control, setTimeout(() => {
        const el = mensajeDe(control);
        if (el?.classList.contains("campo__mensaje--aviso")) limpiarMensaje(control);
    }, 2600));
}

/**
 * Conecta el formulario al estado.
 * @param {HTMLFormElement} form
 * @param {object} datos      estado vivo (se muta)
 * @param {Function} alCambiar  callback tras cada cambio
 */
export function conectarFormulario(form, datos, alCambiar) {

    /* --- Al escribir: filtrar, guardar y avisar si se descartó algo --- */
    form.addEventListener("input", (evento) => {
        const control = evento.target;
        const ruta = control.name;
        if (!ruta) return;

        const filtro = control.dataset.filtro;
        if (filtro) {
            const seDescarto = aplicarFiltro(control, filtro);
            if (seDescarto) {
                const mensaje = mensajesFiltro[filtro];
                if (mensaje) avisoTemporal(control, mensaje);
            }
        }

        /* Mientras corrige, quitar el error anterior: mantenerlo mientras
           ya está arreglando el problema es ruido. */
        const el = mensajeDe(control);
        if (el?.classList.contains("campo__mensaje--error")) limpiarMensaje(control);

        aplicarCambio(datos, ruta, valorDe(control));
        alCambiar(ruta, control);
    });

    /* --- Al salir del campo: validar y dar formato --- */
    form.addEventListener("focusout", (evento) => {
        const control = evento.target;
        if (!control.name || control.type === "checkbox") return;

        const nombreFormato = control.dataset.formatea;
        if (nombreFormato && formateadores[nombreFormato]) {
            const formateado = formateadores[nombreFormato](control.value);
            if (formateado !== control.value) {
                control.value = formateado;
                aplicarCambio(datos, control.name, formateado);
                alCambiar(control.name, control);
            }
        }

        const nombreValidador = control.dataset.valida;
        if (nombreValidador && validadores[nombreValidador]) {
            const error = validadores[nombreValidador](control.value);
            if (error) mostrarMensaje(control, error, "error");
            else limpiarMensaje(control);
        }
    });

    /* `change` cubre <select> y casillas, que no siempre disparan `input`. */
    form.addEventListener("change", (evento) => {
        const control = evento.target;
        if (!control.name) return;
        if (control.tagName === "SELECT" || control.type === "checkbox") {
            aplicarCambio(datos, control.name, valorDe(control));
            alCambiar(control.name, control);
        }
    });
}

/**
 * Valida todo el formulario de una vez. Se usa antes de imprimir,
 * para no descubrir un teléfono a medias ya sobre el papel.
 * @returns {Array<{control, mensaje, etiqueta}>}
 */
export function validarTodo(form) {
    const errores = [];

    form.querySelectorAll("[data-valida]").forEach(control => {
        const validador = validadores[control.dataset.valida];
        if (!validador) return;

        const mensaje = validador(control.value);
        if (mensaje) {
            mostrarMensaje(control, mensaje, "error");
            errores.push({
                control,
                mensaje,
                etiqueta: control.closest(".campo")
                    ?.querySelector(".campo__etiqueta")?.textContent || control.name
            });
        }
    });

    return errores;
}
