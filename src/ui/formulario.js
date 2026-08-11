/* ============================================================
   Escritura de los datos desde el formulario.

   Un solo listener en el <form> con delegación de eventos: el atributo
   `name` es la ruta ("personales.curp", "empleos.0.puesto") y esta
   función sabe recorrerla. Con 120 campos, registrar un listener por
   campo sería desperdicio, y además así los campos que se añadan
   dinámicamente funcionan sin volver a registrar nada.
   ============================================================ */

import { empleoVacio, referenciaVacia, estudioVacio, NIVELES_ESTUDIO } from "../datos/esquema.js";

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
    if (control.type === "checkbox") return control.checked;

    let valor = control.value;

    /* Normalizaciones que evitan que el usuario tenga que pensar en ellas. */
    const transform = control.dataset.transform;
    if (transform === "mayusculas") valor = valor.toUpperCase();

    return valor;
}

/**
 * Conecta el formulario al estado.
 * @param {HTMLFormElement} form
 * @param {object} datos      estado vivo (se muta)
 * @param {Function} alCambiar  callback tras cada cambio
 */
export function conectarFormulario(form, datos, alCambiar) {
    form.addEventListener("input", (evento) => {
        const control = evento.target;
        const ruta = control.name;
        if (!ruta) return;

        aplicarCambio(datos, ruta, valorDe(control));
        alCambiar(ruta, control);
    });

    /* `change` cubre los <select> y las casillas, que en algunos
       navegadores no disparan `input` de forma consistente. */
    form.addEventListener("change", (evento) => {
        const control = evento.target;
        if (!control.name) return;
        if (control.tagName === "SELECT" || control.type === "checkbox") {
            aplicarCambio(datos, control.name, valorDe(control));
            alCambiar(control.name, control);
        }
    });

    /* Al escribir en mayúsculas hay que devolver el cursor a su sitio:
       reasignar .value lo manda al final y hace imposible corregir en medio. */
    form.addEventListener("input", (evento) => {
        const control = evento.target;
        if (control.dataset.transform !== "mayusculas") return;

        const posicion = control.selectionStart;
        const mayus = control.value.toUpperCase();
        if (control.value !== mayus) {
            control.value = mayus;
            control.setSelectionRange(posicion, posicion);
        }
    });
}
