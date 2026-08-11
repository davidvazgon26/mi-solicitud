# Mi Solicitud

Llena tu solicitud de empleo **una vez**, guárdala e imprímela cuantas veces necesites.

🔗 **[mi-solicitud.vercel.app](https://mi-solicitud.vercel.app)**

---

## El problema

En México es común que pidan la solicitud de empleo en formato de papelería: se compra en blocks
y se llena a mano. Quien busca trabajo acaba escribiendo los mismos datos una y otra vez —
nombre, CURP, RFC, tres empleos anteriores, tres referencias— y los vuelve a perder entre una
solicitud y la siguiente.

Esta aplicación permite capturarlos una sola vez y reimprimirlos siempre que haga falta.

## 🔒 Privacidad

**Tus datos nunca salen de tu navegador.** No hay servidor, ni base de datos, ni cuentas, ni
analítica.

Y no hay que creerlo por fe:

- Abre las herramientas de desarrollo (<kbd>F12</kbd>), ve a la pestaña **Red** y llena el
  formulario. **No verás ninguna petición con tus datos.**
- Desconéctate de internet: la aplicación sigue funcionando.
- El [código es público](https://github.com/davidvazgon26/mi-solicitud) y puedes leerlo entero.
- La cabecera `Content-Security-Policy` declara `connect-src 'none'`: **el navegador bloquea**
  cualquier intento de enviar datos, aunque el código quisiera hacerlo.

Como la aplicación nunca recibe información personal, no hay tratamiento de datos en términos de
la LFPDPPP. No hay nada que resguardar porque no hay nada que se recabe.

⚠️ La otra cara: si limpias la caché del navegador, **los datos se pierden**. Por eso existe el
botón de respaldo — descarga un archivo `.json` que puedes restaurar aquí o en otro equipo.

## Desarrollo

Requiere **Node 18 o superior**.

```bash
npm install
npm run dev      # servidor local
npm run build    # compila a dist/
npm run preview  # revisa lo compilado
```

## Estructura

```
src/
├── datos/          Esquema, migraciones, almacenamiento y portabilidad
├── ui/             Formulario, campos y secciones
├── plantillas/     Motor de formatos de impresión
│   └── formatos/   Uno por carpeta — se descubren solos
└── estilos/        Variables, interfaz e impresión
```

## Decisiones técnicas

**Sin framework.** El proyecto es un formulario grande y un motor de plantillas: sin estado
compartido complejo, sin tiempo real, sin rutas. Un framework cobraría su peso sin devolver nada,
y su encapsulación de estilos pelearía justo con `@media print`, que es el corazón del proyecto.
Solo hay una dependencia, y es de desarrollo: Vite.

**La edad no se guarda, se calcula.** Guardarla haría que la solicitud quedara mal al año
siguiente — exactamente el problema que la aplicación viene a resolver.

**Los formatos son módulos, no configuración.** Cada uno vive en `src/plantillas/formatos/<slug>/`
y se registra solo con `import.meta.glob`. Añadir uno nuevo es crear una carpeta.

**El esquema está versionado.** Los datos guardados llevan dentro su `_version` y se migran solos
al abrirlos. Las migraciones solo añaden o renombran campos, nunca borran: perder datos de alguien
porque cambió el esquema es la peor forma de fallar.

**El repositorio tiene interfaz asíncrona** aunque `localStorage` sea síncrono. Es lo que
permitiría añadir un backend más adelante escribiendo otro módulo con la misma forma, sin tocar
la interfaz.

**Impresión con CSS, no con una librería de PDF.** `@page { margin: 0 }` y hojas de 8.5×11
pulgadas producen, vía "Guardar como PDF" del navegador, un PDF con **texto vectorial
seleccionable y buscable**. Las librerías que capturan el DOM como imagen (`jsPDF.html()`,
`html2pdf`) generan PDFs que ningún ATS puede indexar y que un lector de pantalla no puede leer.

⚠️ Firefox puede imprimir sus propias cabeceras y pies pese a `@page { margin: 0 }`; depende de
que se desmarque "Encabezados y pies de página" en su diálogo. No es controlable desde CSS.

## Licencia

MIT

---

Proyecto personal de código abierto. **No está asociado a ninguna marca de papelería** ni a
ningún fabricante de formatos impresos. Los formatos incluidos son de diseño propio.
