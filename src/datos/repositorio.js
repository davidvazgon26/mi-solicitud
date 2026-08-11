/* ============================================================
   Repositorio de solicitudes.

   La interfaz es ASÍNCRONA aunque localStorage sea síncrono. No es
   ceremonia: es lo que permite que el día que exista un backend basta
   con escribir otro módulo con esta misma forma y cambiar el import.
   Si la interfaz llamara a localStorage directamente, habría que tocar
   cada punto de la aplicación.
   ============================================================ */

import { solicitudVacia } from "./esquema.js";
import { migrar, completar } from "./migraciones.js";
import * as almacen from "./almacen.js";

export const repositorio = {

    /** Lista ligera de perfiles, sin cargar los datos completos. */
    async listar() {
        const indice = almacen.leerIndice();
        return indice.perfiles.slice().sort((a, b) =>
            String(b.modificado).localeCompare(String(a.modificado))
        );
    },

    /** Devuelve el perfil migrado y completado, o null si no existe. */
    async obtener(id) {
        const crudo = almacen.leerPerfil(id);
        if (!crudo) return null;
        return completar(migrar(crudo));
    },

    /** El perfil activo, o uno nuevo si todavía no hay ninguno. */
    async obtenerActivo() {
        const indice = almacen.leerIndice();

        if (indice.activo) {
            const datos = await this.obtener(indice.activo);
            if (datos) return datos;
        }

        /* Ni activo ni recuperable: empezar en limpio. No se guarda
           todavía — no hay que ocupar almacenamiento por una visita. */
        return solicitudVacia();
    },

    async guardar(datos) {
        const aGuardar = { ...datos, _modificado: new Date().toISOString() };
        const ok = almacen.escribirPerfil(aGuardar);
        return { ok, datos: aGuardar };
    },

    async borrar(id) {
        return almacen.borrarPerfil(id);
    },

    async activar(id) {
        const indice = almacen.leerIndice();
        indice.activo = id;
        return almacen.escribirIndice(indice);
    },

    /** true si se puede escribir (falso en Safari privado, por ejemplo). */
    puedeGuardar() {
        return almacen.estadoAlmacen.disponible;
    }
};
