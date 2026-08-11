/* ============================================================
   Mi Solicitud — arranque de la aplicación.
   ============================================================ */

import "./estilos/variables.css";
import "./estilos/app.css";
import "./estilos/impresion.css";

import { progresoSeccion } from "./datos/esquema.js";
import { repositorio } from "./datos/repositorio.js";
import { debounce, leerPrefs, escribirPrefs } from "./datos/almacen.js";
import { descargarRespaldo, leerArchivo, ErrorImportacion } from "./datos/portabilidad.js";
import { SECCIONES } from "./ui/secciones/index.js";
import { conectarFormulario, validarTodo } from "./ui/formulario.js";
import { generarRFC, generarCURP } from "./datos/claves.js";
import { obtenerPlantilla, avisosDeCobertura } from "./plantillas/registro.js";
import { esc } from "./plantillas/ayudas.js";

/* Estado vivo. Se muta desde el formulario y se persiste con debounce. */
let datos = null;
let prefs = leerPrefs();

const $ = (sel) => document.querySelector(sel);

/* ---------- Avisos ---------- */

function avisar(mensaje, tipo = "info", duracionMs = 0) {
    const contenedor = $("#avisos");
    const aviso = document.createElement("div");
    aviso.className = `aviso aviso--${tipo}`;
    aviso.innerHTML = `
        <span>${mensaje}</span>
        <button class="aviso__cerrar" type="button" aria-label="Cerrar">&times;</button>`;

    aviso.querySelector(".aviso__cerrar").addEventListener("click", () => aviso.remove());
    contenedor.appendChild(aviso);

    if (duracionMs > 0) setTimeout(() => aviso.remove(), duracionMs);
    return aviso;
}

/* ---------- Guardado ---------- */

function marcarEstado(texto, clase = "") {
    const el = $("#estado-guardado");
    el.textContent = texto;
    el.className = "estado-guardado" + (clase ? ` estado-guardado--${clase}` : "");
}

const guardarDiferido = debounce(async () => {
    const { ok } = await repositorio.guardar(datos);

    if (ok) {
        marcarEstado("Guardado ✓", "ok");
    } else {
        /* Safari privado, cuota llena o almacenamiento bloqueado.
           Hay que decirlo: seguir como si nada sería mentir. */
        marcarEstado("No se pudo guardar", "error");
        if (!document.querySelector(".aviso--error")) {
            avisar(
                "<strong>No se pueden guardar tus datos en este navegador.</strong> " +
                "Puede ser por el modo privado o porque el almacenamiento está lleno. " +
                "Usa <em>Respaldar</em> para no perder lo que llevas escrito.",
                "error"
            );
        }
    }
}, 700);

/* ---------- Progreso ---------- */

const MARCAS = { vacio: "○", parcial: "◐", completo: "●" };

function actualizarProgreso() {
    let completas = 0;

    for (const seccion of SECCIONES) {
        const { estado } = progresoSeccion(datos, seccion.id);
        const marca = document.querySelector(`[data-marca="${seccion.id}"]`);
        if (marca) {
            marca.textContent = MARCAS[estado];
            marca.className = `lateral__marca lateral__marca--${estado}`;
        }
        if (estado === "completo") completas++;
    }

    const porcentaje = Math.round((completas / SECCIONES.length) * 100);
    $("#barra-relleno").style.width = `${porcentaje}%`;
    $("#barra-progreso").setAttribute("aria-valuenow", String(porcentaje));
    $("#texto-progreso").textContent =
        porcentaje === 0 ? "Sin empezar"
            : porcentaje === 100 ? "¡Completa!"
                : `${completas} de ${SECCIONES.length} secciones`;
}

/* ---------- Render ---------- */

function pintarFormulario() {
    $("#formulario").innerHTML = SECCIONES.map(s => `
        <section class="seccion" id="seccion-${s.id}">
            <h2 class="seccion__titulo">${esc(s.titulo)}</h2>
            ${s.render(datos)}
        </section>`).join("");
}

function pintarLateral() {
    $("#lateral-lista").innerHTML = SECCIONES.map(s => `
        <li>
            <a class="lateral__enlace" href="#seccion-${s.id}">
                <span class="lateral__marca" data-marca="${s.id}">○</span>
                <span>${esc(s.titulo)}</span>
            </a>
        </li>`).join("");
}

/* ---------- Scroll-spy ---------- */

function activarScrollSpy() {
    const secciones = document.querySelectorAll(".seccion[id]");
    const enlaces = document.querySelectorAll(".lateral__enlace");
    if (!("IntersectionObserver" in window) || !secciones.length) return;

    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (!entrada.isIntersecting) return;
            const id = entrada.target.id;
            enlaces.forEach(enlace => {
                enlace.classList.toggle("is-active", enlace.getAttribute("href") === `#${id}`);
            });
        });
    }, { rootMargin: "-25% 0px -60% 0px" });

    secciones.forEach(s => observador.observe(s));
}

/* ---------- Impresión ---------- */

function imprimir() {
    const plantilla = obtenerPlantilla(prefs.plantilla);
    if (!plantilla) {
        avisar("No hay ningún formato disponible para imprimir.", "error", 6000);
        return;
    }

    /* Revisar los campos ANTES de imprimir: descubrir un teléfono
       incompleto ya sobre el papel es tarde. No bloquea —es un borrador
       del usuario, no un trámite— pero sí avisa. */
    const errores = validarTodo($("#formulario"));
    if (errores.length) {
        const lista = errores.slice(0, 4).map(x => esc(x.etiqueta)).join(", ");
        const resto = errores.length > 4 ? ` y ${errores.length - 4} más` : "";

        const aviso = avisar(
            `<strong>Revisa ${errores.length === 1 ? "este campo" : "estos campos"}:</strong> ` +
            `${lista}${resto}. ` +
            `<button class="boton" type="button" id="btn-ir-error">Ver</button> ` +
            `<button class="boton" type="button" id="btn-imprimir-igual">Imprimir así</button>`,
            "alerta"
        );

        aviso.querySelector("#btn-ir-error")?.addEventListener("click", () => {
            errores[0].control.scrollIntoView({ block: "center", behavior: "smooth" });
            errores[0].control.focus();
            aviso.remove();
        });

        aviso.querySelector("#btn-imprimir-igual")?.addEventListener("click", () => {
            aviso.remove();
            imprimirAhora(plantilla);
        });

        return;
    }

    imprimirAhora(plantilla);
}

function imprimirAhora(plantilla) {
    /* Avisar de lo que el formato no va a imprimir, ANTES de imprimirlo. */
    const avisos = avisosDeCobertura(plantilla, datos);
    avisos.forEach(a => avisar(esc(a.mensaje), "alerta", 9000));

    const area = $("#area-impresion");
    $("#previsualizacion").innerHTML = plantilla.render(datos);
    area.hidden = false;

    /* Un respiro para que el navegador aplique estilos antes del diálogo. */
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            window.print();
            /* Ocultar después de imprimir; onafterprint no dispara en todos
               los navegadores, así que también hay un respaldo por tiempo. */
            const ocultar = () => { area.hidden = true; };
            window.addEventListener("afterprint", ocultar, { once: true });
            setTimeout(ocultar, 1500);

            ofrecerRespaldo();
        });
    });
}

/* El momento en que alguien acepta hacer un respaldo es justo después
   de imprimir: ya consiguió lo que quería y está satisfecho. Un aviso
   antes se ignora. */
let respaldoOfrecido = false;
function ofrecerRespaldo() {
    if (respaldoOfrecido) return;
    respaldoOfrecido = true;

    setTimeout(() => {
        const aviso = avisar(
            "<strong>Guarda una copia de tus datos.</strong> Si limpias el navegador se " +
            "borrarán. Con el respaldo puedes recuperarlos aquí o en otro equipo. " +
            '<button class="boton" type="button" id="btn-respaldo-aviso">Descargar respaldo</button>',
            "alerta"
        );
        aviso.querySelector("#btn-respaldo-aviso")
            ?.addEventListener("click", () => { descargarRespaldo(datos); aviso.remove(); });
    }, 1800);
}

/* ---------- Tema ---------- */

function alternarTema() {
    const raiz = document.documentElement;
    let actual = raiz.getAttribute("data-theme");

    if (!actual) {
        actual = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }

    const nuevo = actual === "dark" ? "light" : "dark";
    raiz.setAttribute("data-theme", nuevo);

    try { localStorage.setItem("solemp:v1:tema", nuevo); } catch { /* sin persistir */ }
    prefs.tema = nuevo;
    escribirPrefs(prefs);
}

/* ---------- Armar CURP y RFC ---------- */

/* Ninguna de las dos se puede calcular completa: el SAT asigna la
   homoclave del RFC y RENAPO el dígito de homonimia de la CURP. Lo que
   se genera es un punto de partida, y hay que decirlo cada vez —
   presentarlo como definitivo llevaría a alguien a entregar una
   solicitud con una clave inventada. */
function armarClave(tipo) {
    const p = datos.personales;
    const generador = tipo === "rfc" ? generarRFC : generarCURP;
    const resultado = generador(p);

    const control = document.querySelector(`[name="personales.${tipo}"]`);
    if (!control) return;

    if (!resultado.clave) {
        avisar(
            `<strong>No se puede armar ${tipo.toUpperCase()} todavía.</strong> ${esc(resultado.motivo)}`,
            "alerta", 7000
        );
        return;
    }

    /* Nunca sobrescribir en silencio: lo que ya está escrito puede
       venir del documento oficial, que siempre gana. */
    const actual = String(p[tipo] || "").trim();
    if (actual && actual.toUpperCase() !== resultado.clave.toUpperCase()) {
        const confirmado = confirm(
            `Ya tienes escrito: ${actual}\n` +
            `Lo armado con tus datos: ${resultado.clave}\n\n` +
            `¿Reemplazar lo que tienes?\n\n` +
            `Si lo copiaste de tu documento, mejor cancela: el documento manda.`
        );
        if (!confirmado) return;
    }

    control.value = resultado.clave;
    datos.personales[tipo] = resultado.clave;
    marcarEstado("Guardando…");
    actualizarProgreso();
    guardarDiferido();

    control.focus();
    control.setSelectionRange(resultado.clave.length, resultado.clave.length);

    avisar(
        `<strong>${tipo.toUpperCase()} armado: ${esc(resultado.clave)}</strong><br>` +
        `${esc(resultado.motivo)} <strong>Compáralo con tu documento antes de imprimir.</strong>`,
        "alerta", 12000
    );
}

/* ---------- Acciones ---------- */

function conectarAcciones() {
    /* Delegación: los botones se recrean al repintar el formulario. */
    $("#formulario").addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-accion]");
        if (boton) armarClave(boton.dataset.accion);
    });

    $("#btn-imprimir").addEventListener("click", imprimir);
    $("#btn-tema").addEventListener("click", alternarTema);

    $("#btn-respaldo").addEventListener("click", () => {
        descargarRespaldo(datos);
        avisar("Respaldo descargado. Guárdalo en un lugar seguro.", "exito", 5000);
    });

    $("#btn-restaurar").addEventListener("click", () => $("#archivo-respaldo").click());

    $("#archivo-respaldo").addEventListener("change", async (evento) => {
        const archivo = evento.target.files?.[0];
        if (!archivo) return;

        try {
            const perfiles = await leerArchivo(archivo);

            /* Nunca sobrescribir en silencio: lo que hay en pantalla puede
               ser trabajo de una hora. */
            const hayDatos = progresoSeccion(datos, "personales").llenos > 0;
            if (hayDatos) {
                const confirmado = confirm(
                    "Vas a reemplazar los datos que tienes en pantalla por los del respaldo.\n\n" +
                    "¿Continuar?"
                );
                if (!confirmado) return;
            }

            datos = perfiles[0];
            await repositorio.guardar(datos);
            await repositorio.activar(datos._id);

            pintarFormulario();
            actualizarProgreso();
            activarScrollSpy();
            avisar("Datos restaurados correctamente.", "exito", 5000);
        } catch (e) {
            const mensaje = e instanceof ErrorImportacion
                ? e.message
                : "No se pudo leer el archivo.";
            avisar(esc(mensaje), "error", 9000);
        } finally {
            /* Limpiar para poder recargar el mismo archivo otra vez. */
            evento.target.value = "";
        }
    });

    /* Ctrl+P debe imprimir la solicitud, no la interfaz del formulario. */
    window.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
            e.preventDefault();
            imprimir();
        }
    });
}

/* ---------- Arranque ---------- */

async function iniciar() {
    datos = await repositorio.obtenerActivo();

    pintarLateral();
    pintarFormulario();
    actualizarProgreso();
    activarScrollSpy();
    conectarAcciones();

    conectarFormulario($("#formulario"), datos, () => {
        marcarEstado("Guardando…");
        actualizarProgreso();
        guardarDiferido();
    });

    if (!repositorio.puedeGuardar()) {
        avisar(
            "<strong>Este navegador no permite guardar datos.</strong> Puedes llenar e " +
            "imprimir la solicitud, pero al cerrar la página se perderá. Usa " +
            "<em>Respaldar</em> antes de salir.",
            "alerta"
        );
    }
}

iniciar();
