# Starlix

Comunidad de cosplay de La Paz para aprender con tutoriales, ahorrar en materiales, registrar el avance de tus proyectos y compartirlos.

## Páginas

| Página | Qué hace |
|---|---|
| `index.html` | Inicio: portada, accesos rápidos, publicaciones de la comunidad con filtros, creadores destacados y próximos eventos |
| `tutoriales.html` | Buscador y filtros por categoría y pieza, tutoriales más populares |
| `tutorial.html?id=...` | Ficha del tutorial: datos, materiales con precios, paso a paso, comentarios y tutoriales relacionados |
| `elaboracion.html?id=...` | Mi elaboración: pasos con progreso, materiales y presupuesto, foto y galería de avances |
| `perfil.html` | Perfil: editar datos y foto, mis publicaciones, guardados y me gusta |
| `tiendas.html` | Dónde comprar pelucas, accesorios y materiales en La Paz, con precios estimados |
| `eventos.html` | Quedadas, talleres y ferias de cosplay |

## Cómo está hecho

- **HTML:** todas las páginas comparten la misma cabecera y la misma portada (`img/portada.png`).
- **CSS:** `css/styles.css`. Los colores, fuentes y medidas están en `:root`. Responsive con media queries a 1200, 960 y 768 px.
- **JavaScript:** `js/functions.js`, con funciones flecha. Cada página tiene `data-pagina` en el `<body>` y solo se ejecuta la parte que le toca.
- **Datos:** el contenido sale de `data/datos.json` y se carga con `fetch`.
- **localStorage:** guarda los me gusta, guardados, comentarios, publicaciones, avance de los proyectos y el perfil.

## Paleta

| Variable | Color |
|---|---|
| `--amarillo` | `#F2C230` |
| `--naranja` | `#F2921D` |
| `--rojo` | `#F24F13` |
| `--acento` | `#C93A08` |
| `--morado` | `#46334F` |

## Imágenes

- `img/portada.png`: portada de arriba de todas las páginas.
- `img/fondo.png`: se ve mientras carga una foto o si no hay foto.
- `img/Imagenes index/` y `img/imagenes tutoriales/`: fotos de las publicaciones y de los tutoriales.

Para cambiar una foto, guárdala en `img/` y escribe su ruta en el campo `"imagen"` de `data/datos.json`.

## Cómo abrirlo

Como usa `fetch`, necesita un servidor: abre la carpeta en VS Code y usa **Live Server** sobre `index.html`. También funciona publicado en GitHub Pages.
