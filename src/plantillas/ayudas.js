/* ============================================================
   Ayudas para escribir plantillas.

   Funciones puras: ninguna toca el DOM. Reciben datos y devuelven
   cadenas de HTML.
   ============================================================ */

/** Texto o alternativa. Evita que un campo vacío imprima "undefined". */
export const t = (valor, alterno = "") => {
    if (valor === null || valor === undefined) return alterno;
    const s = String(valor).trim();
    return s === "" ? alterno : s;
};

/** Renglón para rellenar a mano: un vacío debe verse como espacio en blanco. */
export const linea = (valor) => t(valor, "&nbsp;");

/** Sí / No a partir de un booleano. */
export const siNo = (valor) => (valor ? "Sí" : "No");

/**
 * Escapa HTML. OBLIGATORIO en todo dato que venga del usuario.
 * Sin esto, alguien que escriba `<script>` en su nombre ejecutaría
 * código al ver la vista previa.
 */
export function esc(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/** Escapa y aplica alternativa: lo que se usa en el 90% de los casos. */
export const e = (valor, alterno = "&nbsp;") => {
    const s = t(valor, "");
    return s === "" ? alterno : esc(s);
};

const MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
];

/** "2024-03" o "2024-03-15" → "marzo 2024". Los <input type=month> dan lo primero. */
export function mesAnio(valor) {
    const s = t(valor);
    if (!s) return "";
    const [anio, mes] = s.split("-");
    const i = parseInt(mes, 10) - 1;
    if (isNaN(i) || i < 0 || i > 11) return s;
    return `${MESES[i]} ${anio}`;
}

/** "2024-03-15" → "15 de marzo de 2024". */
export function fechaLarga(valor) {
    const s = t(valor);
    if (!s) return "";
    const [anio, mes, dia] = s.split("-");
    const i = parseInt(mes, 10) - 1;
    if (isNaN(i) || i < 0 || i > 11) return s;
    return `${parseInt(dia, 10)} de ${MESES[i]} de ${anio}`;
}

/** "enero 2020 — marzo 2024", o "enero 2020 — a la fecha". */
export function periodo(desde, hasta) {
    const d = mesAnio(desde);
    const h = mesAnio(hasta);
    if (!d && !h) return "";
    if (!h) return `${d} — a la fecha`;
    if (!d) return h;
    return `${d} — ${h}`;
}

/** Cantidad como moneda mexicana. Si no es número, se devuelve tal cual. */
export function moneda(valor) {
    const s = t(valor);
    if (!s) return "";
    const numero = Number(String(s).replace(/[^0-9.-]/g, ""));
    if (isNaN(numero)) return esc(s);
    return "$" + numero.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Une partes no vacías con un separador. */
export const unir = (partes, sep = ", ") => partes.filter(Boolean).join(sep);

/**
 * Filtra los elementos de un repetible que tienen algo escrito.
 * Evita imprimir bloques en blanco de filas que el usuario nunca llenó.
 */
export function conContenido(lista) {
    if (!Array.isArray(lista)) return [];
    return lista.filter(item =>
        Object.entries(item).some(([clave, valor]) =>
            clave !== "id" && typeof valor === "string" && valor.trim() !== ""
        )
    );
}
