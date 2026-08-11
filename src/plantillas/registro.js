/* ============================================================
   Registro de plantillas.

   Auto-descubrimiento con import.meta.glob de Vite: añadir un formato
   es crear una carpeta en formatos/ con su index.js. No hay que tocar
   este archivo ni importar nada a mano.

   Contrato que debe cumplir cada formato (formatos/<slug>/index.js):

     export const plantilla = {
         id:           slug estable — se guarda en preferencias
         nombre:       visible en la interfaz
         descripcion:  una línea
         campos:       qué secciones usa, para avisar de la cobertura
         limites:      { empleos: n, referencias: n } o {} si no hay
         render(datos) → HTML con una o más <section class="hoja">
     }
   ============================================================ */

const modulos = import.meta.glob("./formatos/*/index.js", { eager: true });

export const plantillas = new Map(
    Object.values(modulos)
        .filter(m => m && m.plantilla && m.plantilla.id)
        .map(m => [m.plantilla.id, m.plantilla])
);

export function obtenerPlantilla(id) {
    return plantillas.get(id) || plantillas.values().next().value || null;
}

export function listarPlantillas() {
    return Array.from(plantillas.values());
}

/**
 * Compara los datos con los límites de una plantilla para poder avisar
 * al usuario ANTES de que imprima y descubra que le faltan empleos.
 *
 * Convierte una limitación en información: es la razón de que existan
 * varios formatos.
 *
 * @returns {Array<{seccion, tiene, limite, mensaje}>}
 */
export function avisosDeCobertura(plantilla, datos) {
    const avisos = [];
    const limites = plantilla?.limites || {};

    const etiquetas = {
        empleos: ["empleo", "empleos"],
        referencias: ["referencia", "referencias"],
        escolaridad: ["estudio", "estudios"],
        familia: ["familiar", "familiares"]
    };

    for (const [seccion, limite] of Object.entries(limites)) {
        const tiene = Array.isArray(datos[seccion]) ? datos[seccion].length : 0;
        if (tiene > limite) {
            const [, plural] = etiquetas[seccion] || [seccion, seccion];
            avisos.push({
                seccion,
                tiene,
                limite,
                mensaje: `Este formato imprime ${limite} ${plural}. ` +
                    `Tienes ${tiene}; se imprimirán los ${limite} más recientes.`
            });
        }
    }

    return avisos;
}
