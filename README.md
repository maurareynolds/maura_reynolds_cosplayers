# Starlix

Comunidad de cosplay para encontrar inspiración, seguir tutoriales, descargar plantillas, registrar el progreso de tus proyectos y compartirlos.

## Pantallas

| Página | Qué hace |
|---|---|
| `index.html` | Inicio: héroe con carrusel y buscador, accesos rápidos, recomendados, frase y tendencias en carrusel |
| `explorar.html` | Búsqueda en vivo, filtros por categoría, tipo, nivel y orden |
| `recurso.html?id=...` | Ficha del tutorial o plantilla: datos, valoración, video, materiales, pasos, consejo, relacionados y comentarios |
| `proyecto.html?id=...` | Mi proyecto: pasos con progreso, anillo de avance, foto y galería de avances |
| `perfil.html` | Perfil: editar datos y foto, Mis proyectos, Guardados, Me gusta y Sobre mí |
| `comunidad.html` | Publicaciones con foto, comentarios, me gusta, creadores destacados y eventos |

## Requisitos

- **Variables:** la paleta, las sombras y las fuentes están en `:root` de `css/estilos.css` (`--amarillo`, `--naranja`, `--rojo`, `--lavanda`, `--morado`, `--titulos`, `--cuerpo`...).
- **Componentes:** navbar, menú lateral, panel de notificaciones, botones, chips, tarjetas tipo póster, carrusel, formularios y pie de página, iguales en todas las páginas.
- **Responsive:** escritorio, tableta y móvil con media queries a 1200, 960 y 768 px. En móvil aparece la barra de navegación inferior.
- **Datos con JSON:** todo el contenido sale de `data/datos.json` y se carga con `fetch`. Las clases `Publicacion`, `Recurso`, `Proyecto` y `Post` generan el HTML.
- **Persistencia:** guardados, me gusta, comentarios, proyectos y perfil se guardan con `localStorage`.

## Paleta

| Variable | Color |
|---|---|
| `--amarillo` | `#F2C230` |
| `--naranja` | `#F2921D` |
| `--rojo` | `#F24F13` |
| `--lavanda` | `#8082A6` |
| `--morado` | `#46334F` |

## Cómo abrirlo

Por usar `fetch`, el sitio necesita un servidor local: abre la carpeta en VS Code y usa **Live Server** sobre `index.html`. También funciona publicado en GitHub Pages.

## Imágenes

Cada recurso tiene un campo `"imagen"` en `data/datos.json`. Si está vacío se muestra una ilustración con la paleta de la marca; para usar una foto, guárdala en `img/` y escribe su ruta, por ejemplo `"imagen": "img/peluca.jpg"`.
