/* =========================================================
   STARLIX · functions.js

   Índice
   1. Configuración
   2. Ayudantes (atajos, localStorage, textos, imágenes)
   3. Clases: Publicacion, Recurso, Proyecto, Post
   4. Datos (cargar y guardar)
   5. Partes comunes a todas las páginas
   6. Página: Inicio
   7. Página: Explorar
   8. Página: Recurso
   9. Página: Proyecto
   10. Página: Perfil
   11. Página: Comunidad
   12. Arranque
   ========================================================= */


/* ---------- 1. Configuración ---------- */

// Cada <body> dice qué página es: <body data-pagina="inicio">
let pagina = "";

// Todas las publicaciones creadas, para encontrarlas por su id
const registro = new Map();

// Pasos con los que empieza un proyecto nuevo
const PASOS_BASE = ["Buscar tutoriales", "Descargar plantillas", "Preparar materiales", "Registrar avances", "Compartir mi cosplay"];

// "Tono" del dibujo de colores que se muestra cuando no hay foto
const TONOS = [28, 195, 265, 330, 160, 5];
const TONOS_CATEGORIA = { Pelucas: 195, Maquillaje: 330, Props: 28, Costura: 265, "Fotografía": 160, Eventos: 5 };


/* ---------- 2. Ayudantes ---------- */

// Atajos para buscar elementos
const $ = (selector, dentro = document) => dentro.querySelector(selector);
const $$ = (selector, dentro = document) => dentro.querySelectorAll(selector);

// Muestra u oculta un elemento y, si se indica, actualiza el botón que lo controla
function mostrar(elemento, visible, boton) {
    elemento.classList.toggle("oculto", !visible);
    if (boton) {
        boton.setAttribute("aria-expanded", visible);
    }
}

function estaOculto(elemento) {
    return elemento.classList.contains("oculto");
}

// Icono relleno (activo) o de contorno (inactivo) de Font Awesome
function estiloIcono(activo) {
    return activo ? "fa-solid" : "fa-regular";
}

// --- localStorage: todo se guarda con el prefijo "starlix-" ---

function leer(clave, valorInicial) {
    try {
        const guardado = localStorage.getItem(`starlix-${clave}`);
        return guardado ? JSON.parse(guardado) : valorInicial;
    } catch (error) {
        return valorInicial;
    }
}

// Devuelve false si no se pudo guardar (por ejemplo, si no hay espacio)
function escribir(clave, valor) {
    try {
        localStorage.setItem(`starlix-${clave}`, JSON.stringify(valor));
        return true;
    } catch (error) {
        return false;
    }
}

// Listas de ids guardadas: "guardados", "megusta", "siguiendo"...
function estaEnLista(clave, id) {
    return leer(clave, []).includes(id);
}

// Agrega el id si no está, o lo quita si ya estaba. Devuelve si quedó dentro.
function alternarEnLista(clave, id) {
    const lista = leer(clave, []);
    const nueva = lista.includes(id) ? lista.filter((elemento) => elemento !== id) : [...lista, id];
    escribir(clave, nueva);
    return nueva.includes(id);
}

// --- Textos ---

// "Peluca Azul" -> "peluca azul" (sin mayúsculas ni tildes, para buscar)
function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Evita que un texto escrito por el usuario se interprete como HTML
function escapar(texto) {
    const reemplazos = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
    return String(texto).replace(/[&<>"']/g, (caracter) => reemplazos[caracter]);
}

// plural(1, "resultado", "resultados") -> "1 resultado"
function plural(cantidad, singular, varios) {
    return `${cantidad} ${cantidad === 1 ? singular : varios}`;
}

// 1500 -> "1.5k"
function formatearNumero(numero) {
    return numero >= 1000 ? `${(numero / 1000).toFixed(1).replace(".0", "")}k` : String(numero);
}

// 75 -> "1:15"
function formatearTiempo(segundos) {
    const horas = Math.floor(segundos / 3600);
    const minutos = Math.floor((segundos % 3600) / 60);
    const resto = String(Math.floor(segundos % 60)).padStart(2, "0");
    return horas > 0 ? `${horas}:${String(minutos).padStart(2, "0")}:${resto}` : `${minutos}:${resto}`;
}

// "1 h 20 min" -> 4800
function duracionEnSegundos(texto) {
    const horas = Number((texto.match(/(\d+)\s*h/) || [0, 0])[1]);
    const minutos = Number((texto.match(/(\d+)\s*min/) || [0, 0])[1]);
    return (horas * 60 + minutos) * 60;
}

// Fecha -> "hace 5 min", "ayer", "hace 3 días"...
function tiempoRelativo(fecha) {
    const minutos = Math.round((Date.now() - new Date(fecha)) / 60000);
    if (minutos < 1) return "ahora";
    if (minutos < 60) return `hace ${minutos} min`;

    const horas = Math.round(minutos / 60);
    if (horas < 24) return `hace ${horas} h`;

    const dias = Math.round(horas / 24);
    return dias === 1 ? "ayer" : `hace ${dias} días`;
}

// "proyecto" -> "proyecto-lx3k9a" (id único)
function generarId(texto) {
    const base = normalizar(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `${base}-${Date.now().toString(36)}`;
}

// --- Pequeños trozos de HTML ---

function generarEstrellas(valor) {
    const llenas = Math.round(valor);
    const estrellas = [1, 2, 3, 4, 5]
        .map((numero) => `<span class="${numero <= llenas ? "llena" : ""}">★</span>`)
        .join("");
    return `<span class="estrellas" role="img" aria-label="Valoración ${valor} de 5">${estrellas}</span>`;
}

// Foto real si existe; si no, un dibujo de colores con el tono indicado
function generarArte(imagen, tono, descripcion = "") {
    return imagen
        ? `<img class="imagen-real" src="${imagen}" alt="${escapar(descripcion)}">`
        : `<span class="arte" style="--tono: ${tono}"></span>`;
}

// --- Mensajes cortos ("tags") que aparecen sobre un elemento ---

const temporizadoresTag = new WeakMap();

function mostrarTag(contenedor, texto) {
    const anterior = contenedor.querySelector(":scope > .tag");
    if (anterior) anterior.remove();
    clearTimeout(temporizadoresTag.get(contenedor));

    if (getComputedStyle(contenedor).position === "static") {
        contenedor.style.position = "relative";
    }

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.setAttribute("role", "status");
    tag.textContent = texto;
    contenedor.appendChild(tag);

    temporizadoresTag.set(contenedor, setTimeout(() => tag.remove(), 2500));
}

async function copiarEnlace(boton, enlace) {
    try {
        await navigator.clipboard.writeText(new URL(enlace, location.href).href);
        mostrarTag(boton, "¡Enlace copiado!");
    } catch (error) {
        mostrarTag(boton, "No se pudo copiar el enlace");
    }
}

// Botones de borrar que piden un segundo toque.
// Devuelve true en el primer toque (cambia el texto) y false en el segundo.
function pideConfirmacion(boton, textoConfirmar) {
    if (boton.dataset.confirmar === "si") {
        return false;
    }
    boton.dataset.confirmar = "si";
    boton.textContent = textoConfirmar;
    return true;
}

// --- Imágenes ---

// Achica una foto para que entre en localStorage. Devuelve un texto "data:image/jpeg...".
function reducirImagen(archivo, ladoMaximo = 440, calidad = 0.8) {
    return new Promise((resolver, rechazar) => {
        if (!archivo.type.startsWith("image/")) {
            rechazar(new Error("El archivo no es una imagen"));
            return;
        }
        const lector = new FileReader();
        lector.onerror = rechazar;
        lector.onload = () => {
            const imagen = new Image();
            imagen.onerror = rechazar;
            imagen.onload = () => {
                const escala = Math.min(1, ladoMaximo / Math.max(imagen.width, imagen.height));
                const lienzo = document.createElement("canvas");
                lienzo.width = Math.round(imagen.width * escala);
                lienzo.height = Math.round(imagen.height * escala);
                lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
                resolver(lienzo.toDataURL("image/jpeg", calidad));
            };
            imagen.src = lector.result;
        };
        lector.readAsDataURL(archivo);
    });
}

// Cuando el usuario elige una foto en <input type="file">, la achica y llama a alCargar(imagen)
function alElegirImagen({ campo, ladoMaximo, calidad, alCargar }) {
    campo.addEventListener("change", async () => {
        const archivo = campo.files[0];
        campo.value = "";
        if (!archivo) return;

        let imagen;
        try {
            imagen = await reducirImagen(archivo, ladoMaximo, calidad);
        } catch (error) {
            mostrarTag(campo.closest("label"), "Elige un archivo de imagen");
            return;
        }
        alCargar(imagen);
    });
}


/* ---------- 3. Clases ---------- */

// Clase base: cualquier cosa que se muestra como tarjeta y puede recibir "me gusta"
class Publicacion {
    constructor(datos) {
        this.id = datos.id;
        this.titulo = datos.titulo;
        this.likes = datos.likes || 0;
        this.autor = datos.autor || "";
        this.tono = datos.tono ?? 28;
        this.imagen = datos.imagen || null;
        registro.set(this.id, this);
    }

    // Lo que cambia en cada clase hija
    get enlace() { return "index.html"; }
    get etiqueta() { return "Publicación"; }
    get subtitulo() { return this.etiqueta; }
    get imagenPrincipal() { return this.imagen; }

    get leGusta() {
        return estaEnLista("megusta", this.id);
    }

    get totalLikes() {
        return this.likes + (this.leGusta ? 1 : 0);
    }

    generarImagen() {
        return generarArte(this.imagenPrincipal, this.tono);
    }

    generarEstrellas() {
        return "";
    }

    generarBotonLike() {
        return `
            <button type="button" class="boton-like" data-like="${escapar(this.id)}" aria-pressed="${this.leGusta}" aria-label="Me gusta: ${escapar(this.titulo)}">
                <i class="${estiloIcono(this.leGusta)} fa-heart"></i><span>${formatearNumero(this.totalLikes)}</span>
            </button>
        `;
    }

    generarBotonGuardar() {
        const guardado = estaEnLista("guardados", this.id);
        return `
            <button type="button" class="boton-icono boton-guardar-mini" data-guardar="${escapar(this.id)}" aria-pressed="${guardado}" aria-label="Guardar ${escapar(this.titulo)}">
                <i class="${estiloIcono(guardado)} fa-bookmark"></i>
            </button>
        `;
    }

    // Imagen con etiqueta, igual en las dos tarjetas
    generarCabeceraTarjeta() {
        return `
            <a class="poster-imagen" href="${this.enlace}" tabindex="-1" aria-hidden="true">
                ${this.generarImagen()}
                <span class="poster-etiqueta">${escapar(this.etiqueta)}</span>
            </a>
        `;
    }

    // Tarjeta tipo póster (Explorar, carruseles)
    generarTarjeta() {
        const tarjeta = document.createElement("article");
        tarjeta.className = "poster";
        tarjeta.innerHTML = `
            ${this.generarCabeceraTarjeta()}
            ${this.generarBotonLike()}
            <div class="poster-info">
                ${this.generarEstrellas()}
                <h3><a href="${this.enlace}">${escapar(this.titulo)}</a></h3>
                <p>${escapar(this.subtitulo)}</p>
                <div class="tarjeta-autor"><span class="avatar"><i class="fa-solid fa-user"></i></span><span class="autor-nombre">${escapar(this.autor)}</span></div>
            </div>
        `;
        return tarjeta;
    }

    // Tarjeta de las pestañas del perfil
    generarTarjetaPerfil() {
        const tarjeta = document.createElement("article");
        tarjeta.className = "tarjeta-perfil";
        tarjeta.innerHTML = `
            ${this.generarCabeceraTarjeta()}
            ${this.generarBotonGuardar()}
            <div class="poster-info">
                <h3><a href="${this.enlace}">${escapar(this.titulo)}</a></h3>
                <div class="tarjeta-perfil-pie">
                    ${this.generarBotonLike()}
                    <button type="button" class="boton-icono" data-opciones="${escapar(this.id)}" aria-label="Más opciones" aria-expanded="false">
                        <i class="fa-solid fa-ellipsis"></i>
                    </button>
                </div>
            </div>
        `;
        return tarjeta;
    }
}

// Tutorial, plantilla, material o guía
class Recurso extends Publicacion {
    constructor(datos) {
        super(datos);
        this.tipo = datos.tipo;
        this.categoria = datos.categoria;
        this.tema = datos.tema;
        this.personaje = datos.personaje;
        this.duracion = datos.duracion;
        this.nivel = datos.nivel;
        this.valoracion = datos.valoracion;
        this.consejo = datos.consejo;
        this.tendencia = datos.tendencia;
        this.descripcion = datos.descripcion;
        this.materiales = datos.materiales;
        this.pasos = datos.pasos;
        this.totalComentarios = datos.totalComentarios;
        this.comentarios = datos.comentarios;
    }

    get enlace() { return `recurso.html?id=${encodeURIComponent(this.id)}`; }
    get etiqueta() { return this.tipo; }
    get subtitulo() { return `${this.categoria} · ${this.nivel}`; }

    // ¿Aparece la búsqueda (ya normalizada) en alguno de sus datos?
    coincideCon(busqueda) {
        const texto = normalizar(`${this.titulo} ${this.personaje} ${this.tipo} ${this.categoria} ${this.tema} ${this.autor}`);
        return texto.includes(busqueda);
    }

    generarEstrellas() {
        return generarEstrellas(this.valoracion);
    }

    // Tarjeta grande de "Recomendados" en el inicio
    generarRecomendado() {
        const tarjeta = document.createElement("article");
        tarjeta.className = "recomendado";
        tarjeta.innerHTML = `
            <a class="recomendado-imagen" href="${this.enlace}" tabindex="-1" aria-hidden="true">${this.generarImagen()}</a>
            <div class="recomendado-info">
                <span class="etiqueta">${escapar(this.tema)}</span>
                <h3><a href="${this.enlace}">${escapar(this.titulo)}</a></h3>
                ${this.generarEstrellas()}
                <p>${escapar(this.descripcion)}</p>
                <div class="datos">
                    <span><i class="fa-regular fa-clock"></i>${escapar(this.duracion)}</span>
                    <span>•</span>
                    <span>Nivel: ${escapar(this.nivel)}</span>
                </div>
                ${this.generarBotonGuardar()}
            </div>
        `;
        return tarjeta;
    }
}

// Proyecto de cosplay del usuario, con pasos y fotos de avance
class Proyecto extends Publicacion {
    constructor(datos) {
        super(datos);
        this.personaje = datos.personaje;
        this.portada = datos.portada;
        this.pasos = datos.pasos;
        this.avances = datos.avances;
    }

    get enlace() { return `proyecto.html?id=${encodeURIComponent(this.id)}`; }
    get etiqueta() { return "Proyecto"; }
    get subtitulo() { return `${this.personaje} · ${this.porcentaje}%`; }
    get imagenPrincipal() { return this.portada; }

    get completados() {
        return this.pasos.filter((paso) => paso.completado).length;
    }

    get porcentaje() {
        return this.pasos.length === 0 ? 0 : Math.round((this.completados / this.pasos.length) * 100);
    }

    // Objeto simple para guardar en localStorage
    aDatos() {
        const { id, titulo, personaje, likes, tono, portada, pasos, avances } = this;
        return { id, titulo, personaje, likes, tono, portada, pasos, avances };
    }
}

// Publicación del muro de la comunidad
class Post extends Publicacion {
    constructor(datos) {
        super({
            id: datos.id,
            titulo: `Publicación de ${datos.autor}`,
            likes: datos.likes,
            autor: datos.autor,
            imagen: datos.imagen,
            tono: TONOS_CATEGORIA[datos.categoria] ?? 28
        });
        this.fecha = datos.fecha;
        this.categoria = datos.categoria;
        this.texto = datos.texto;
        this.propio = datos.propio;
        this.comentarios = datos.comentarios;
    }

    get enlace() { return `comunidad.html#${this.id}`; }

    aDatos() {
        const { id, autor, fecha, categoria, texto, imagen, likes, propio, comentarios } = this;
        return { id, autor, fecha, categoria, texto, imagen, likes, propio, comentarios };
    }

    textoComentarios() {
        return plural(this.comentarios.length, "comentario", "comentarios");
    }

    generarComentarios() {
        return this.comentarios
            .map((comentario) => `<li><strong>${escapar(comentario.autor)}</strong>${escapar(comentario.texto)}</li>`)
            .join("");
    }

    generarHTML() {
        const opciones = this.propio ? `
            <div class="post-opciones">
                <button type="button" class="boton-icono" data-opciones-post aria-label="Más opciones" aria-expanded="false"><i class="fa-solid fa-ellipsis"></i></button>
            </div>
        ` : "";

        const post = document.createElement("article");
        post.className = "caja post";
        post.id = this.id;
        post.innerHTML = `
            <header class="post-cabecera">
                <span class="avatar ${this.propio ? "avatar-usuario" : ""}"><i class="fa-solid fa-user"></i></span>
                <div>
                    <strong>${escapar(this.autor)}</strong>
                    <small>${tiempoRelativo(this.fecha)} · <span class="post-categoria">${escapar(this.categoria)}</span></small>
                </div>
                ${opciones}
            </header>
            <p class="post-texto">${escapar(this.texto)}</p>
            <div class="post-imagen">${generarArte(this.imagen, this.tono, `Foto publicada por ${this.autor}`)}</div>
            <div class="post-acciones">
                ${this.generarBotonLike()}
                <button type="button" data-comentar aria-expanded="false"><i class="fa-regular fa-comment"></i><span>${this.textoComentarios()}</span></button>
                <button type="button" data-compartir><i class="fa-solid fa-share-nodes"></i>Compartir</button>
            </div>
            <section class="post-comentarios oculto">
                <ul>${this.generarComentarios()}</ul>
                <form>
                    <input type="text" maxlength="300" placeholder="Escribe un comentario..." aria-label="Escribe un comentario" required>
                    <button type="submit" class="boton">Enviar</button>
                </form>
            </section>
        `;
        return post;
    }
}


/* ---------- 4. Datos ---------- */

async function cargarDatos() {
    const respuesta = await fetch("data/datos.json");
    if (!respuesta.ok) {
        throw new Error(`No se pudieron cargar los datos (${respuesta.status})`);
    }
    return respuesta.json();
}

// Datos del JSON + cambios que el usuario hizo en su perfil
function obtenerUsuario(datos) {
    return { ...datos.usuario, ...leer("usuario", {}) };
}

// Proyectos y posts: si hay copia en localStorage se usa esa; si no, los del JSON
function cargarProyectos(datos) {
    return leer("proyectos", datos.proyectos).map((datosProyecto) => new Proyecto(datosProyecto));
}

function guardarProyectos(proyectos) {
    return escribir("proyectos", proyectos.map((proyecto) => proyecto.aDatos()));
}

function cargarPosts(datos) {
    return leer("publicaciones", datos.publicaciones).map((datosPost) => new Post(datosPost));
}

function guardarPosts(posts) {
    return escribir("publicaciones", posts.map((post) => post.aDatos()));
}


/* ---------- 5. Partes comunes a todas las páginas ---------- */

// Pone la foto del usuario en todos los avatares marcados con .avatar-usuario
function pintarAvatares(usuario) {
    $$(".avatar-usuario").forEach((avatar) => {
        const anterior = $("img", avatar);
        if (anterior) anterior.remove();

        if (usuario.avatar) {
            const foto = document.createElement("img");
            foto.src = usuario.avatar;
            foto.alt = "";
            avatar.appendChild(foto);
        }
    });
}

// Carrusel horizontal con flechas
function iniciarCarrusel(pista) {
    const carrusel = pista.closest(".carrusel");
    const anterior = $(".flecha-izquierda", carrusel);
    const siguiente = $(".flecha-derecha", carrusel);

    function actualizarFlechas() {
        anterior.disabled = pista.scrollLeft <= 4;
        siguiente.disabled = pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 4;
    }

    anterior.addEventListener("click", () => pista.scrollBy({ left: -pista.clientWidth * 0.8 }));
    siguiente.addEventListener("click", () => pista.scrollBy({ left: pista.clientWidth * 0.8 }));
    pista.addEventListener("scroll", actualizarFlechas, { passive: true });
    window.addEventListener("resize", actualizarFlechas);
    actualizarFlechas();
}

// Botones de "me gusta" y "guardar" de cualquier tarjeta, en cualquier página.
// Al tocar uno se actualizan todos los botones de la misma publicación.
function iniciarBotonesGlobales() {
    document.addEventListener("click", (evento) => {
        const botonLike = evento.target.closest("[data-like]");
        if (botonLike) {
            const publicacion = registro.get(botonLike.dataset.like);
            alternarEnLista("megusta", publicacion.id);

            $$(`[data-like="${CSS.escape(publicacion.id)}"]`).forEach((boton) => {
                boton.setAttribute("aria-pressed", publicacion.leGusta);
                $("i", boton).className = `${estiloIcono(publicacion.leGusta)} fa-heart`;
                $("span", boton).textContent = formatearNumero(publicacion.totalLikes);
            });
            return;
        }

        const botonGuardar = evento.target.closest("[data-guardar]");
        if (botonGuardar) {
            const id = botonGuardar.dataset.guardar;
            const guardado = alternarEnLista("guardados", id);

            $$(`[data-guardar="${CSS.escape(id)}"]`).forEach((boton) => {
                boton.setAttribute("aria-pressed", guardado);
                $("i", boton).className = `${estiloIcono(guardado)} fa-bookmark`;
            });
            mostrarTag(botonGuardar, guardado ? "Guardado" : "Quitado de guardados");
        }
    });
}

// En las páginas con imagen grande arriba, la barra se vuelve sólida al bajar
function iniciarCabecera() {
    if (!document.body.classList.contains("con-hero")) return;

    const barra = $(".navbar");
    const revisar = () => barra.classList.toggle("solida", scrollY > 40);
    window.addEventListener("scroll", revisar, { passive: true });
    revisar();
}

// Menú lateral (hamburguesa)
function iniciarMenu() {
    const menu = $("#menu-lateral");
    const fondo = $("#fondo-menu");
    const botonAbrir = $("#btn-menu");
    const botonCerrar = $("#btn-cerrar-menu");

    function mostrarMenu(visible) {
        menu.classList.toggle("abierto", visible);
        mostrar(fondo, visible);
        botonAbrir.setAttribute("aria-expanded", visible);

        // Mover el foco para que se pueda usar con teclado
        if (visible) {
            botonCerrar.focus();
        } else if (menu.contains(document.activeElement)) {
            botonAbrir.focus();
        }
    }

    botonAbrir.addEventListener("click", () => mostrarMenu(true));
    botonCerrar.addEventListener("click", () => mostrarMenu(false));
    fondo.addEventListener("click", () => mostrarMenu(false));
    menu.addEventListener("click", (evento) => {
        if (evento.target.closest("a")) mostrarMenu(false);
    });
    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape" && menu.classList.contains("abierto")) mostrarMenu(false);
    });

    // Resaltar la página actual en el menú
    $$(`[data-seccion="${pagina}"]`).forEach((enlace) => enlace.setAttribute("aria-current", "page"));
}

// Formulario de newsletter del pie de página
function iniciarNewsletter() {
    const formulario = $("#form-newsletter");
    const campoNombre = $("#newsletter-nombre");
    const campoCorreo = $("#newsletter-correo");
    const boton = $("button", formulario);

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const correo = campoCorreo.value.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
            mostrarTag(boton, "Escribe un correo válido");
            campoCorreo.focus();
            return;
        }

        const suscripciones = leer("suscripciones", []);
        if (suscripciones.some((suscripcion) => suscripcion.correo === correo)) {
            mostrarTag(boton, "Este correo ya está suscrito");
            return;
        }

        suscripciones.push({ nombre: campoNombre.value.trim(), correo, fecha: new Date().toISOString() });
        escribir("suscripciones", suscripciones);
        formulario.reset();
        mostrarTag(boton, "¡Gracias por suscribirte!");
    });
}

// Campana de notificaciones (arriba en escritorio, abajo en móvil)
function iniciarNotificaciones(notificaciones) {
    const panel = $("#panel-notificaciones");
    const lista = $("#lista-notificaciones");
    const botones = $$(".btn-notificaciones");
    const insignias = $$(".insignia");

    function pintarNotificaciones() {
        const leidas = leer("notificaciones-leidas", []);

        lista.innerHTML = notificaciones
            .map((notificacion) => `
                <li class="notificacion ${leidas.includes(notificacion.id) ? "" : "nueva"}">
                    <a href="${notificacion.enlace}" data-notificacion="${notificacion.id}">
                        <span class="punto"></span>
                        <div><p>${escapar(notificacion.texto)}</p><small>${escapar(notificacion.tiempo)}</small></div>
                    </a>
                </li>
            `)
            .join("");

        const sinLeer = notificaciones.filter((notificacion) => !leidas.includes(notificacion.id)).length;
        insignias.forEach((insignia) => {
            insignia.textContent = sinLeer;
            mostrar(insignia, sinLeer > 0);
        });
    }

    function mostrarPanel(visible) {
        mostrar(panel, visible);
        botones.forEach((boton) => boton.setAttribute("aria-expanded", visible));
    }

    botones.forEach((boton) => {
        boton.addEventListener("click", (evento) => {
            evento.stopPropagation();
            mostrarPanel(estaOculto(panel));
        });
    });

    // Cerrar al hacer clic fuera o con Escape
    document.addEventListener("click", (evento) => {
        if (!panel.contains(evento.target)) mostrarPanel(false);
    });
    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape") mostrarPanel(false);
    });

    // Al abrir una notificación, queda marcada como leída
    lista.addEventListener("click", (evento) => {
        const enlace = evento.target.closest("[data-notificacion]");
        if (enlace && !estaEnLista("notificaciones-leidas", enlace.dataset.notificacion)) {
            alternarEnLista("notificaciones-leidas", enlace.dataset.notificacion);
        }
    });

    $("#btn-leer-todas").addEventListener("click", () => {
        escribir("notificaciones-leidas", notificaciones.map((notificacion) => notificacion.id));
        pintarNotificaciones();
    });

    pintarNotificaciones();
}


/* ---------- 6. Página: Inicio ---------- */

function iniciarInicio({ datos, recursos }) {
    // Números del héroe
    $("#dato-recursos").textContent = recursos.length;
    $("#dato-publicaciones").textContent = cargarPosts(datos).length;
    $("#dato-eventos").textContent = datos.eventos.length;

    // Frase
    const frase = datos.frases[0];
    $("#frase-inicio").textContent = `“${frase.texto}”`;
    $("#autor-frase").textContent = frase.autor;

    // Recomendados: los 2 tutoriales mejor valorados
    const recomendados = $("#lista-recomendados");
    recursos
        .filter((recurso) => recurso.tipo === "Tutorial")
        .sort((a, b) => b.valoracion - a.valoracion)
        .slice(0, 2)
        .forEach((recurso) => recomendados.appendChild(recurso.generarRecomendado()));

    // Tendencias: los 10 recursos con más "me gusta"
    const tendencias = $("#lista-tendencias");
    [...recursos]
        .sort((a, b) => b.likes - a.likes)
        .slice(0, 10)
        .forEach((recurso) => tendencias.appendChild(recurso.generarTarjeta()));
    iniciarCarrusel(tendencias);

    iniciarHero();
}

// Diapositivas del héroe: cambian solas cada 6 segundos
function iniciarHero() {
    const hero = $(".hero");
    const arteHero = $("#hero-arte");
    const diapositivas = $$(".hero-slide");
    const puntos = $$(".puntos button");
    const movimientoReducido = matchMedia("(prefers-reduced-motion: reduce)");
    let actual = 0;
    let intervalo = null;

    function mostrarDiapositiva(indice) {
        actual = indice;
        diapositivas.forEach((diapositiva, i) => diapositiva.classList.toggle("activo", i === indice));
        puntos.forEach((punto, i) => punto.setAttribute("aria-selected", i === indice));
        arteHero.style.setProperty("--tono", diapositivas[indice].dataset.tono);
    }

    function detener() {
        clearInterval(intervalo);
        intervalo = null;
    }

    function arrancar() {
        detener();
        if (!movimientoReducido.matches) {
            intervalo = setInterval(() => mostrarDiapositiva((actual + 1) % diapositivas.length), 6000);
        }
    }

    puntos.forEach((punto, indice) => {
        punto.addEventListener("click", () => {
            mostrarDiapositiva(indice);
            arrancar();
        });
    });

    // Pausar mientras el usuario está encima o usando el teclado dentro
    hero.addEventListener("mouseenter", detener);
    hero.addEventListener("mouseleave", arrancar);
    hero.addEventListener("focusin", detener);
    hero.addEventListener("focusout", arrancar);

    arrancar();
}


/* ---------- 7. Página: Explorar ---------- */

function iniciarExplorar({ recursos }) {
    const formulario = $("#form-busqueda");
    const buscador = $("#buscador");
    const botonFiltros = $("#btn-filtros");
    const panelFiltros = $("#panel-filtros");
    const filtroTipo = $("#filtro-tipo");
    const filtroNivel = $("#filtro-nivel");
    const filtroOrden = $("#filtro-orden");
    const chips = $("#chips");
    const chipsExtra = $("#chips-extra");
    const botonMas = $("#btn-mas-filtros");
    const estado = $("#estado");
    const resultados = $("#resultados");
    let categoria = "Todos";

    function mostrarChipsExtra(visible) {
        mostrar(chipsExtra, visible, botonMas);
        $("span", botonMas).textContent = visible ? "Menos filtros" : "Más filtros";
    }

    function marcarCategoria(nueva) {
        categoria = nueva;
        $$(".chip", chips).forEach((chip) => {
            const activo = chip.dataset.categoria === categoria;
            chip.classList.toggle("activo", activo);
            chip.setAttribute("aria-pressed", activo);
        });
    }

    function ordenar(lista) {
        const formas = {
            populares: (a, b) => b.totalLikes - a.totalLikes,
            valorados: (a, b) => b.valoracion - a.valoracion,
            alfabetico: (a, b) => a.titulo.localeCompare(b.titulo, "es")
        };
        const comparar = formas[filtroOrden.value];
        return comparar ? [...lista].sort(comparar) : lista;
    }

    function cumpleFiltros(recurso, busqueda) {
        return (categoria === "Todos" || recurso.categoria === categoria)
            && (filtroTipo.value === "" || recurso.tipo === filtroTipo.value)
            && (filtroNivel.value === "" || recurso.nivel === filtroNivel.value)
            && recurso.coincideCon(busqueda);
    }

    function mostrarResultados() {
        const busqueda = normalizar(buscador.value.trim());
        const filtrados = ordenar(recursos.filter((recurso) => cumpleFiltros(recurso, busqueda)));

        resultados.innerHTML = "";
        filtrados.forEach((recurso) => resultados.appendChild(recurso.generarTarjeta()));

        estado.textContent = filtrados.length === 0
            ? "No encontramos recursos con esos filtros. Prueba con otra palabra o limpia los filtros."
            : plural(filtrados.length, "resultado", "resultados");
    }

    // Filtros que llegan en la dirección: explorar.html?q=...&tipo=...&categoria=...
    const parametros = new URLSearchParams(location.search);
    buscador.value = parametros.get("q") || "";
    filtroTipo.value = parametros.get("tipo") || "";
    if (filtroTipo.value !== "") {
        mostrar(panelFiltros, true, botonFiltros);
    }
    const categoriaInicial = parametros.get("categoria");
    const selectorCategoria = `[data-categoria="${CSS.escape(categoriaInicial || "")}"]`;
    if (categoriaInicial && $(selectorCategoria, chips)) {
        marcarCategoria(categoriaInicial);
        if ($(selectorCategoria, chipsExtra)) mostrarChipsExtra(true);
    }

    // Eventos
    botonFiltros.addEventListener("click", () => mostrar(panelFiltros, estaOculto(panelFiltros), botonFiltros));
    botonMas.addEventListener("click", () => mostrarChipsExtra(estaOculto(chipsExtra)));

    chips.addEventListener("click", (evento) => {
        const chip = evento.target.closest(".chip");
        if (chip) {
            marcarCategoria(chip.dataset.categoria);
            mostrarResultados();
        }
    });

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        mostrarResultados();
    });

    buscador.addEventListener("input", mostrarResultados);
    [filtroTipo, filtroNivel, filtroOrden].forEach((filtro) => filtro.addEventListener("change", mostrarResultados));

    $("#btn-limpiar").addEventListener("click", () => {
        buscador.value = "";
        filtroTipo.value = "";
        filtroNivel.value = "";
        filtroOrden.value = "relevancia";
        marcarCategoria("Todos");
        mostrarResultados();
    });

    mostrarResultados();
}


/* ---------- 8. Página: Recurso ---------- */

function iniciarRecurso({ recursos, usuario }) {
    const id = new URLSearchParams(location.search).get("id");
    const recurso = recursos.find((r) => r.id === id) || recursos[0];

    pintarFicha(recurso);
    iniciarVideo(recurso);
    iniciarBotonesFicha(recurso);
    pintarRelacionados(recurso, recursos);
    iniciarComentariosRecurso(recurso, usuario);

    // Mostrar la ficha (antes se veía el mensaje "Cargando...")
    $("#estado").remove();
    $("#ficha").classList.remove("oculto");

    // "Leer más" solo hace falta si la descripción no entra completa
    const descripcion = $("#descripcion");
    if (descripcion.scrollHeight <= descripcion.clientHeight + 2) {
        $("#btn-leer-mas").classList.add("oculto");
    }
}

function pintarFicha(recurso) {
    document.title = `Starlix | ${recurso.titulo}`;

    $("#banner-ficha").innerHTML = recurso.generarImagen();
    $("#ficha-poster").innerHTML = recurso.generarImagen();
    $("#titulo").textContent = recurso.titulo;
    $("#tipo").textContent = `(${recurso.tipo})`;
    $("#generos").innerHTML = [recurso.categoria, recurso.tema, recurso.nivel]
        .map((genero) => `<span>${escapar(genero)}</span>`)
        .join("");
    $("#valoracion").innerHTML = `${recurso.generarEstrellas()}<span class="estrellas-texto">${recurso.valoracion.toFixed(1)}</span>`;

    $("#dato-tipo").textContent = recurso.tipo;
    $("#duracion").textContent = recurso.duracion;
    $("#nivel").textContent = recurso.nivel;
    $("#autor").textContent = recurso.autor;
    $("#personaje").textContent = recurso.personaje;
    $("#categoria").textContent = `${recurso.categoria} · ${recurso.tema}`;
    $("#texto-consejo").textContent = `“${recurso.consejo}”`;
    $("#autor-consejo").textContent = `Consejo de ${recurso.autor}`;

    $("#materiales").innerHTML = recurso.materiales
        .map((material) => `<li><i class="fa-solid fa-check"></i>${escapar(material)}</li>`)
        .join("");

    $("#pasos").innerHTML = recurso.pasos
        .map((paso, indice) => `<li><span class="numero">${indice + 1}</span><p>${escapar(paso)}</p></li>`)
        .join("");

    // Descripción con botón "Leer más / Leer menos"
    const descripcion = $("#descripcion");
    const botonLeerMas = $("#btn-leer-mas");
    descripcion.textContent = recurso.descripcion;
    botonLeerMas.addEventListener("click", () => {
        const recortada = descripcion.classList.toggle("recortada");
        botonLeerMas.textContent = recortada ? "Leer más" : "Leer menos";
        botonLeerMas.setAttribute("aria-expanded", !recortada);
    });
}

// Reproductor de video simulado: la barra avanza y muestra el tiempo
function iniciarVideo(recurso) {
    const video = $("#video");
    const arteVideo = $("#video-arte");
    const botonPlay = $("#btn-play");
    const iconoPlay = $("i", botonPlay);
    const progreso = $("#progreso-video");
    const tiempo = $("#tiempo-video");
    const total = duracionEnSegundos(recurso.duracion);
    let avance = 0;          // de 0 a 100
    let reproduccion = null; // intervalo activo mientras se reproduce

    if (recurso.imagenPrincipal) {
        arteVideo.outerHTML = recurso.generarImagen();
    } else {
        arteVideo.style.setProperty("--tono", recurso.tono);
    }

    function pintarTiempo() {
        progreso.style.width = `${avance}%`;
        tiempo.textContent = `${formatearTiempo(total * avance / 100)} / ${formatearTiempo(total)}`;
    }

    function pausar() {
        clearInterval(reproduccion);
        reproduccion = null;
        iconoPlay.className = "fa-solid fa-play";
        botonPlay.setAttribute("aria-label", "Reproducir");
    }

    function reproducir() {
        iconoPlay.className = "fa-solid fa-pause";
        botonPlay.setAttribute("aria-label", "Pausar");
        reproduccion = setInterval(() => {
            avance = Math.min(100, avance + 0.5);
            pintarTiempo();
            if (avance === 100) {
                pausar();
                avance = 0;
                mostrarTag(video, "Fin del video");
            }
        }, 60);
    }

    botonPlay.addEventListener("click", () => (reproduccion ? pausar() : reproducir()));

    $("#btn-pantalla").addEventListener("click", async (evento) => {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await video.requestFullscreen();
            }
        } catch (error) {
            mostrarTag(evento.currentTarget, "Pantalla completa no disponible");
        }
    });

    pintarTiempo();
}

// Botones "Guardar" y "Compartir" de la ficha
function iniciarBotonesFicha(recurso) {
    const botonGuardar = $("#btn-guardar");
    const botonCompartir = $("#btn-compartir");

    function pintarBotonGuardar() {
        const guardado = estaEnLista("guardados", recurso.id);
        botonGuardar.setAttribute("aria-pressed", guardado);
        $("i", botonGuardar).className = `${estiloIcono(guardado)} fa-bookmark`;
        $("span", botonGuardar).textContent = guardado ? "Guardado" : "Guardar";
    }

    botonGuardar.addEventListener("click", () => {
        alternarEnLista("guardados", recurso.id);
        pintarBotonGuardar();
    });

    botonCompartir.addEventListener("click", () => copiarEnlace(botonCompartir, recurso.enlace));

    pintarBotonGuardar();
}

// Primero los recursos parecidos (misma categoría, tipo o tema), después el resto
function pintarRelacionados(recurso, recursos) {
    const masLikes = (a, b) => b.likes - a.likes;
    const otros = recursos.filter((r) => r !== recurso);
    const esParecido = (r) => r.categoria === recurso.categoria || r.tipo === recurso.tipo || r.tema === recurso.tema;

    const parecidos = otros.filter(esParecido).sort(masLikes);
    const resto = otros.filter((r) => !esParecido(r)).sort(masLikes);

    const lista = $("#lista-relacionados");
    [...parecidos, ...resto]
        .slice(0, 10)
        .forEach((r) => lista.appendChild(r.generarTarjeta()));
    iniciarCarrusel(lista);
}

// Comentarios: los del JSON + los que escribe el usuario (guardados en localStorage)
function iniciarComentariosRecurso(recurso, usuario) {
    const clave = `comentarios-${recurso.id}`;
    const formulario = $("#form-comentario");
    const campo = $("#input-comentario");
    const lista = $("#lista-comentarios");

    function pintarComentarios() {
        const propios = leer(clave, []);
        const cantidad = recurso.totalComentarios + propios.length;
        $("#total-comentarios").textContent = cantidad;
        $("#dato-comentarios").textContent = cantidad;

        // Los propios van primero, del más nuevo al más viejo
        lista.innerHTML = [...propios].reverse().concat(recurso.comentarios)
            .map((comentario) => `
                <li>
                    <span class="avatar ${comentario.propio ? "avatar-usuario" : ""}"><i class="fa-solid fa-user"></i></span>
                    <div><strong>${escapar(comentario.autor)}</strong><p>${escapar(comentario.texto)}</p></div>
                </li>
            `)
            .join("");
        pintarAvatares(usuario);
    }

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const texto = campo.value.trim();
        if (texto === "") return;

        const propios = leer(clave, []);
        propios.push({ autor: usuario.nombre, texto, propio: true });
        if (!escribir(clave, propios)) {
            mostrarTag(formulario, "No se pudo guardar el comentario");
            return;
        }
        campo.value = "";
        pintarComentarios();
    });

    pintarComentarios();
}


/* ---------- 9. Página: Proyecto ---------- */

function iniciarProyecto({ datos }) {
    const proyectos = cargarProyectos(datos);
    const esNuevo = new URLSearchParams(location.search).has("nuevo");
    const proyecto = esNuevo ? crearProyecto(proyectos) : buscarProyecto(proyectos);

    if (!proyecto) {
        mostrarSinProyectos();
        return;
    }

    // Guarda todos los proyectos; si falla, avisa junto al elemento indicado
    function guardar(lugarDelAviso) {
        const exito = guardarProyectos(proyectos);
        if (!exito) mostrarTag(lugarDelAviso, "No hay espacio para guardar");
        return exito;
    }

    pintarDatosProyecto(proyecto);
    iniciarChecklist(proyecto, guardar);
    iniciarPortada(proyecto, guardar);
    iniciarAvances(proyecto, guardar);
    iniciarEdicionProyecto(proyecto, proyectos, guardar, esNuevo);
}

// proyecto.html?nuevo=1 -> crea un proyecto vacío y cambia la dirección a su id
function crearProyecto(proyectos) {
    const proyecto = new Proyecto({
        id: generarId("proyecto"),
        titulo: "Nuevo proyecto",
        personaje: "Sin definir",
        likes: 0,
        tono: TONOS[proyectos.length % TONOS.length],
        portada: null,
        pasos: PASOS_BASE.map((texto) => ({ texto, completado: false })),
        avances: []
    });
    proyectos.unshift(proyecto);
    guardarProyectos(proyectos);
    history.replaceState(null, "", `proyecto.html?id=${proyecto.id}`);
    return proyecto;
}

// proyecto.html?id=... -> ese proyecto (o el primero si no existe)
function buscarProyecto(proyectos) {
    const id = new URLSearchParams(location.search).get("id");
    return proyectos.find((p) => p.id === id) || proyectos[0];
}

function mostrarSinProyectos() {
    const estado = $("#estado");
    $("#contenido-proyecto").classList.add("oculto");
    $("#nombre-proyecto").textContent = "Sin proyectos";
    $("#texto-personaje").textContent = "Crea tu primer proyecto para empezar a registrar tu progreso.";
    estado.classList.remove("oculto");
    estado.innerHTML = `<span class="vacio">Todavía no tienes proyectos. <a href="proyecto.html?nuevo=1">Crea tu primer proyecto</a>.</span>`;
}

// Nombre, personaje y foto principal
function pintarDatosProyecto(proyecto) {
    const fotoProyecto = $("#foto-proyecto");

    document.title = `Starlix | ${proyecto.titulo}`;
    $("#nombre-proyecto").textContent = proyecto.titulo;
    $("#personaje").textContent = proyecto.personaje;
    $("#arte-cabecera").style.setProperty("--tono", proyecto.tono);

    const anterior = $(".arte, .imagen-real", fotoProyecto);
    if (anterior) anterior.remove();
    fotoProyecto.insertAdjacentHTML("afterbegin", generarArte(proyecto.portada, proyecto.tono, `Foto de ${proyecto.titulo}`));
}

// Lista de pasos con casillas + barra, anillo y porcentaje de avance
function iniciarChecklist(proyecto, guardar) {
    const checklist = $("#checklist");
    const barra = $("#barra");
    const anillo = $("#anillo-valor");
    const circunferencia = 2 * Math.PI * 52; // el círculo del SVG tiene radio 52

    anillo.style.strokeDasharray = circunferencia;

    function pintarProgreso() {
        const porcentaje = proyecto.porcentaje;
        $("#barra-relleno").style.width = `${porcentaje}%`;
        barra.setAttribute("aria-valuenow", porcentaje);
        $("#porcentaje-barra").textContent = `${porcentaje}%`;
        $("#porcentaje-card").textContent = `${porcentaje}%`;
        anillo.style.strokeDashoffset = circunferencia * (1 - porcentaje / 100);
        $("#pasos-texto").textContent = `${proyecto.completados} de ${proyecto.pasos.length} pasos completados`;
        mostrar($("#felicitacion"), porcentaje === 100);
    }

    proyecto.pasos.forEach((paso) => {
        const item = document.createElement("li");
        item.innerHTML = `<label class="paso"><input type="checkbox" ${paso.completado ? "checked" : ""}><span>${escapar(paso.texto)}</span></label>`;

        const casilla = $("input", item);
        casilla.addEventListener("change", () => {
            paso.completado = casilla.checked;
            guardar(checklist);
            pintarProgreso();
        });
        checklist.appendChild(item);
    });

    pintarProgreso();
}

// Cambiar la foto principal del proyecto
function iniciarPortada(proyecto, guardar) {
    alElegirImagen({
        campo: $("#input-portada"),
        ladoMaximo: 700,
        alCargar: (imagen) => {
            const anterior = proyecto.portada;
            proyecto.portada = imagen;
            if (!guardar($("#foto-proyecto"))) {
                proyecto.portada = anterior; // no se pudo guardar: volver atrás
                return;
            }
            pintarDatosProyecto(proyecto);
        }
    });
}

// Galería de fotos de avance
function iniciarAvances(proyecto, guardar) {
    const avances = $("#avances");

    function pintarAvances() {
        avances.innerHTML = "";

        proyecto.avances.forEach((imagen, indice) => {
            const tarjeta = document.createElement("div");
            tarjeta.className = "avance";
            tarjeta.innerHTML = generarArte(imagen, proyecto.tono + indice * 35, `Avance ${indice + 1} de ${proyecto.titulo}`);

            // Solo las fotos reales se pueden eliminar
            if (imagen) {
                tarjeta.insertAdjacentHTML("beforeend", `<button type="button" class="boton-eliminar" aria-label="Eliminar avance ${indice + 1}"><i class="fa-solid fa-xmark"></i></button>`);
                $("button", tarjeta).addEventListener("click", () => {
                    proyecto.avances.splice(indice, 1);
                    guardar(avances);
                    pintarAvances();
                });
            }
            avances.appendChild(tarjeta);
        });

        // Último cuadro: botón para agregar una foto
        const agregar = document.createElement("label");
        agregar.className = "agregar-avance";
        agregar.innerHTML = `
            <i class="fa-solid fa-plus"></i>Agregar avance
            <input type="file" accept="image/*" aria-label="Agregar avance">
        `;
        alElegirImagen({
            campo: $("input", agregar),
            alCargar: (imagen) => {
                proyecto.avances.push(imagen);
                if (!guardar(agregar)) {
                    proyecto.avances.pop();
                    return;
                }
                pintarAvances();
            }
        });
        avances.appendChild(agregar);
    }

    pintarAvances();
}

// Formulario para cambiar nombre y personaje, y botón para eliminar el proyecto
function iniciarEdicionProyecto(proyecto, proyectos, guardar, esNuevo) {
    const botonEditar = $("#btn-editar");
    const formulario = $("#form-editar");
    const campoNombre = $("#input-nombre");
    const campoPersonaje = $("#input-personaje");
    const botonEliminar = $("#btn-eliminar-proyecto");

    function mostrarFormulario(visible) {
        mostrar(formulario, visible, botonEditar);

        // Reiniciar el botón de eliminar
        delete botonEliminar.dataset.confirmar;
        botonEliminar.textContent = "Eliminar proyecto";

        if (visible) {
            campoNombre.value = proyecto.titulo;
            campoPersonaje.value = proyecto.personaje;
            campoNombre.focus();
            campoNombre.select();
        }
    }

    botonEditar.addEventListener("click", () => mostrarFormulario(estaOculto(formulario)));
    $("#btn-cancelar").addEventListener("click", () => mostrarFormulario(false));

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        proyecto.titulo = campoNombre.value.trim() || proyecto.titulo;
        proyecto.personaje = campoPersonaje.value.trim() || proyecto.personaje;
        if (guardar(formulario)) {
            pintarDatosProyecto(proyecto);
            mostrarFormulario(false);
            mostrarTag(botonEditar, "Cambios guardados");
        }
    });

    botonEliminar.addEventListener("click", () => {
        if (pideConfirmacion(botonEliminar, "¿Seguro? Toca otra vez para eliminar")) return;

        proyectos.splice(proyectos.indexOf(proyecto), 1);
        guardarProyectos(proyectos);
        location.href = "perfil.html";
    });

    // Un proyecto recién creado abre el formulario para ponerle nombre
    if (esNuevo) mostrarFormulario(true);
}


/* ---------- 10. Página: Perfil ---------- */

function iniciarPerfil({ datos, recursos, usuario }) {
    const proyectos = cargarProyectos(datos);
    const propios = recursos.filter((recurso) => recurso.autor === datos.usuario.usuario);
    const panel = $("#panel-perfil");
    const pestanas = [...$$("[data-pestana]")];
    let pestanaActual = "proyectos";

    // --- Cabecera ---

    function pintarCabecera() {
        $("#perfil-nombre").textContent = usuario.nombre;
        $("#perfil-usuario").textContent = `@${usuario.usuario}`;
        $("#perfil-bio").textContent = usuario.bio;
        $("#total-publicaciones").textContent = proyectos.length + propios.length;
        $("#total-seguidores").textContent = formatearNumero(usuario.seguidores);
        $("#total-seguidos").textContent = usuario.seguidos + leer("siguiendo", []).length;
        pintarAvatares(usuario);
    }

    iniciarEdicionPerfil(usuario, () => {
        pintarCabecera();
        if (pestanaActual === "sobre") pintarPanel();
    });

    // --- Pestañas ---

    function generarGrilla(publicaciones) {
        const grilla = document.createElement("div");
        grilla.className = "grilla-perfil";
        publicaciones.forEach((publicacion) => grilla.appendChild(publicacion.generarTarjetaPerfil()));
        return grilla;
    }

    function pintarGrillaOVacio(lista, mensaje) {
        if (lista.length === 0) {
            panel.innerHTML = `<p class="vacio">${mensaje} <a href="explorar.html">Explorar recursos</a></p>`;
        } else {
            panel.appendChild(generarGrilla(lista));
        }
    }

    function pintarSobreMi() {
        const terminados = proyectos.filter((p) => p.porcentaje === 100).length;
        panel.innerHTML = `
            <div class="sobre-mi">
                <p>“${escapar(usuario.bio || "Sin biografía todavía.")}”</p>
                <dl>
                    <dt>Ciudad</dt><dd>${escapar(usuario.ciudad)}</dd>
                    <dt>En Starlix desde</dt><dd>${escapar(usuario.desde)}</dd>
                    <dt>Proyectos</dt><dd>${proyectos.length} (${plural(terminados, "terminado", "terminados")})</dd>
                </dl>
                <div class="lista-chips">${usuario.intereses.map((interes) => `<span class="etiqueta">${escapar(interes)}</span>`).join("")}</div>
            </div>
        `;
    }

    function pintarPanel() {
        const todas = [...proyectos, ...recursos];
        panel.innerHTML = "";
        panel.setAttribute("aria-labelledby", `tab-${pestanaActual}`);

        if (pestanaActual === "proyectos") {
            panel.appendChild(generarGrilla([...proyectos, ...propios]));
            panel.insertAdjacentHTML("beforeend", `
                <a class="boton boton-crear-proyecto" href="proyecto.html?nuevo=1"><i class="fa-solid fa-plus"></i>Crear nuevo proyecto</a>
            `);
        } else if (pestanaActual === "guardados") {
            const guardados = leer("guardados", []);
            pintarGrillaOVacio(todas.filter((p) => guardados.includes(p.id)), "Todavía no guardaste nada.");
        } else if (pestanaActual === "megusta") {
            pintarGrillaOVacio(todas.filter((p) => p.leGusta), "Todavía no te gusta ninguna publicación.");
        } else {
            pintarSobreMi();
        }
    }

    function existePestana(nombre) {
        return pestanas.some((pestana) => pestana.dataset.pestana === nombre);
    }

    function cambiarPestana(nueva) {
        pestanaActual = nueva;
        pestanas.forEach((pestana) => pestana.setAttribute("aria-selected", pestana.dataset.pestana === nueva));
        pintarPanel();
    }

    pestanas.forEach((pestana) => {
        pestana.addEventListener("click", () => {
            cambiarPestana(pestana.dataset.pestana);
            history.replaceState(null, "", `#${pestana.dataset.pestana}`);
        });
    });

    // perfil.html#guardados abre directamente esa pestaña
    window.addEventListener("hashchange", () => {
        const pestana = location.hash.slice(1);
        if (existePestana(pestana)) cambiarPestana(pestana);
    });

    // --- Menú "..." de cada tarjeta ---

    function cerrarMenus() {
        $$(".menu-opciones", panel).forEach((menu) => menu.remove());
        $$("[data-opciones]", panel).forEach((boton) => boton.setAttribute("aria-expanded", "false"));
    }

    function abrirMenu(botonOpciones) {
        const publicacion = registro.get(botonOpciones.dataset.opciones);
        const esProyecto = publicacion instanceof Proyecto;

        const menu = document.createElement("div");
        menu.className = "menu-opciones";
        menu.innerHTML = `
            <a href="${publicacion.enlace}">Abrir</a>
            <button type="button" data-copiar>Copiar enlace</button>
            ${esProyecto ? `<button type="button" class="boton-peligro" data-eliminar>Eliminar proyecto</button>` : ""}
        `;
        botonOpciones.setAttribute("aria-expanded", "true");
        botonOpciones.parentElement.appendChild(menu);

        $("[data-copiar]", menu).addEventListener("click", (evento) => {
            evento.stopPropagation();
            copiarEnlace(botonOpciones, publicacion.enlace);
            cerrarMenus();
        });

        if (esProyecto) {
            const botonEliminar = $("[data-eliminar]", menu);
            botonEliminar.addEventListener("click", (evento) => {
                evento.stopPropagation();
                if (pideConfirmacion(botonEliminar, "¿Seguro? Toca otra vez")) return;

                proyectos.splice(proyectos.indexOf(publicacion), 1);
                guardarProyectos(proyectos);
                pintarCabecera();
                pintarPanel();
            });
        }
    }

    panel.addEventListener("click", (evento) => {
        const botonOpciones = evento.target.closest("[data-opciones]");
        if (botonOpciones) {
            const estabaAbierto = botonOpciones.getAttribute("aria-expanded") === "true";
            cerrarMenus();
            if (!estabaAbierto) abrirMenu(botonOpciones);
            return;
        }
        if (!evento.target.closest(".menu-opciones")) cerrarMenus();
    });

    document.addEventListener("click", (evento) => {
        if (!panel.contains(evento.target)) cerrarMenus();
    });

    // --- Arranque ---
    const inicial = location.hash.slice(1);
    pintarCabecera();
    cambiarPestana(existePestana(inicial) ? inicial : "proyectos");
}

// Formulario para editar nombre, usuario y bio, y cambiar la foto de perfil
function iniciarEdicionPerfil(usuario, alGuardar) {
    const formulario = $("#form-perfil");
    const botonEditar = $("#btn-editar-perfil");
    const campoNombre = $("#input-nombre-perfil");
    const campoUsuario = $("#input-usuario");
    const campoBio = $("#input-bio");
    const campoAvatar = $("#input-avatar");

    function guardarUsuario() {
        return escribir("usuario", {
            nombre: usuario.nombre,
            usuario: usuario.usuario,
            bio: usuario.bio,
            avatar: usuario.avatar || null
        });
    }

    function mostrarFormulario(visible) {
        mostrar(formulario, visible, botonEditar);
        if (visible) {
            campoNombre.value = usuario.nombre;
            campoUsuario.value = usuario.usuario;
            campoBio.value = usuario.bio;
            campoNombre.focus();
        }
    }

    botonEditar.addEventListener("click", () => mostrarFormulario(estaOculto(formulario)));
    $("#btn-cancelar-perfil").addEventListener("click", () => mostrarFormulario(false));

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        usuario.nombre = campoNombre.value.trim() || usuario.nombre;
        usuario.usuario = campoUsuario.value.trim().replace(/^@/, "") || usuario.usuario;
        usuario.bio = campoBio.value.trim();

        if (!guardarUsuario()) {
            mostrarTag(botonEditar, "No se pudo guardar");
            return;
        }
        mostrarFormulario(false);
        mostrarTag(botonEditar, "Perfil actualizado");
        alGuardar();
    });

    alElegirImagen({
        campo: campoAvatar,
        ladoMaximo: 240,
        alCargar: (imagen) => {
            const anterior = usuario.avatar;
            usuario.avatar = imagen;
            if (!guardarUsuario()) {
                usuario.avatar = anterior;
                mostrarTag(campoAvatar.closest("label"), "No hay espacio para la foto");
                return;
            }
            pintarAvatares(usuario);
        }
    });
}


/* ---------- 11. Página: Comunidad ---------- */

function iniciarComunidad({ datos, usuario }) {
    iniciarMuro(datos, usuario);
    iniciarCreadores(datos.creadores);
    iniciarEventos(datos.eventos);

    // comunidad.html#post-id resalta esa publicación
    const destacado = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (destacado && destacado.classList.contains("post")) {
        destacado.classList.add("resaltado");
        destacado.scrollIntoView({ block: "center" });
    }
}

// Publicaciones: filtro por categoría, crear, comentar, compartir y eliminar
function iniciarMuro(datos, usuario) {
    const posts = cargarPosts(datos);
    const categorias = $("#categorias");
    const lista = $("#lista-posts");
    const formulario = $("#form-post");
    const campoTexto = $("#texto-post");
    const selectorCategoria = $("#categoria-post");
    const vistaPrevia = $("#vista-previa");
    const imagenPrevia = $("#img-previa");
    const botonPublicar = $("#btn-publicar");
    let categoria = "Todas";
    let fotoPendiente = null;

    // --- Categorías ---

    categorias.innerHTML = ["Todas", ...datos.categoriasComunidad]
        .map((nombre) => `<button type="button" data-categoria="${escapar(nombre)}" aria-pressed="false"><i class="fa-solid fa-hashtag"></i>${escapar(nombre)}</button>`)
        .join("");

    selectorCategoria.innerHTML = datos.categoriasComunidad
        .map((nombre) => `<option value="${escapar(nombre)}">${escapar(nombre)}</option>`)
        .join("");

    function marcarCategoria(nueva) {
        categoria = nueva;
        $$("button", categorias).forEach((boton) => {
            const activo = boton.dataset.categoria === categoria;
            boton.classList.toggle("activo", activo);
            boton.setAttribute("aria-pressed", activo);
        });
    }

    function pintarPosts() {
        const visibles = posts.filter((post) => categoria === "Todas" || post.categoria === categoria);
        lista.innerHTML = "";
        visibles.forEach((post) => lista.appendChild(post.generarHTML()));
        $("#estado-feed").textContent = visibles.length === 0
            ? "Todavía no hay publicaciones en esta categoría. ¡Sé la primera persona en publicar!"
            : "";
        pintarAvatares(usuario);
    }

    categorias.addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-categoria]");
        if (boton) {
            marcarCategoria(boton.dataset.categoria);
            pintarPosts();
        }
    });

    // --- Crear publicación ---

    function quitarFoto() {
        fotoPendiente = null;
        imagenPrevia.src = "data:,";
        vistaPrevia.classList.add("oculto");
    }

    alElegirImagen({
        campo: $("#foto-post"),
        ladoMaximo: 900,
        calidad: 0.75,
        alCargar: (imagen) => {
            fotoPendiente = imagen;
            imagenPrevia.src = imagen;
            vistaPrevia.classList.remove("oculto");
        }
    });

    $("#btn-quitar-foto").addEventListener("click", quitarFoto);

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const texto = campoTexto.value.trim();
        if (texto === "") {
            campoTexto.focus();
            return;
        }

        const post = new Post({
            id: generarId("post"),
            autor: usuario.nombre,
            fecha: new Date().toISOString(),
            categoria: selectorCategoria.value,
            texto,
            imagen: fotoPendiente,
            likes: 0,
            propio: true,
            comentarios: []
        });

        posts.unshift(post);
        if (!guardarPosts(posts)) {
            posts.shift();
            mostrarTag(botonPublicar, "No hay espacio para publicar");
            return;
        }

        campoTexto.value = "";
        quitarFoto();
        // Si estaba filtrando otra categoría, volver a "Todas" para que se vea el post nuevo
        if (categoria !== "Todas" && categoria !== post.categoria) {
            marcarCategoria("Todas");
        }
        pintarPosts();
        mostrarTag(botonPublicar, "¡Publicado!");
    });

    // --- Botones dentro de cada publicación ---

    function alternarComentarios(articulo, boton) {
        const seccion = $(".post-comentarios", articulo);
        const visible = estaOculto(seccion);
        mostrar(seccion, visible, boton);
        if (visible) $("input", seccion).focus();
    }

    function alternarMenuPost(boton) {
        const contenedor = boton.parentElement;
        const existente = $(".menu-opciones", contenedor);
        if (existente) {
            existente.remove();
            boton.setAttribute("aria-expanded", "false");
            return;
        }
        const menu = document.createElement("div");
        menu.className = "menu-opciones";
        menu.innerHTML = `<button type="button" class="boton-peligro" data-eliminar-post>Eliminar publicación</button>`;
        contenedor.appendChild(menu);
        boton.setAttribute("aria-expanded", "true");
    }

    function eliminarPost(post, boton) {
        if (pideConfirmacion(boton, "¿Seguro? Toca otra vez")) return;
        posts.splice(posts.indexOf(post), 1);
        guardarPosts(posts);
        pintarPosts();
    }

    lista.addEventListener("click", (evento) => {
        const articulo = evento.target.closest(".post");
        if (!articulo) return;

        const post = registro.get(articulo.id);
        const boton = (selector) => evento.target.closest(selector);

        if (boton("[data-comentar]")) {
            alternarComentarios(articulo, boton("[data-comentar]"));
        } else if (boton("[data-compartir]")) {
            copiarEnlace(boton("[data-compartir]"), post.enlace);
        } else if (boton("[data-opciones-post]")) {
            alternarMenuPost(boton("[data-opciones-post]"));
        } else if (boton("[data-eliminar-post]")) {
            eliminarPost(post, boton("[data-eliminar-post]"));
        }
    });

    // Enviar un comentario
    lista.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const articulo = evento.target.closest(".post");
        const post = registro.get(articulo.id);
        const campo = $("input", evento.target);
        const texto = campo.value.trim();
        if (texto === "") return;

        post.comentarios.push({ autor: usuario.nombre, texto });
        if (!guardarPosts(posts)) {
            post.comentarios.pop();
            mostrarTag(evento.target, "No se pudo guardar el comentario");
            return;
        }
        campo.value = "";
        $(".post-comentarios ul", articulo).innerHTML = post.generarComentarios();
        $("[data-comentar] span", articulo).textContent = post.textoComentarios();
    });

    // --- Arranque ---
    marcarCategoria("Todas");
    pintarPosts();
}

// Creadores destacados con botón "Seguir"
function iniciarCreadores(creadores) {
    const lista = $("#lista-creadores");

    function pintarCreadores() {
        const siguiendo = leer("siguiendo", []);
        lista.innerHTML = creadores
            .map((creador) => {
                const sigue = siguiendo.includes(creador.id);
                return `
                    <li class="creador">
                        <span class="avatar"><i class="fa-solid fa-user"></i></span>
                        <div><strong>${escapar(creador.nombre)}</strong><small>${escapar(creador.especialidad)}</small></div>
                        <button type="button" class="boton-seguir" data-seguir="${escapar(creador.id)}" aria-pressed="${sigue}" aria-label="${sigue ? "Dejar de seguir" : "Seguir"} a ${escapar(creador.nombre)}">${sigue ? "Siguiendo" : "Seguir"}</button>
                    </li>
                `;
            })
            .join("");
    }

    lista.addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-seguir]");
        if (boton) {
            alternarEnLista("siguiendo", boton.dataset.seguir);
            pintarCreadores();
        }
    });

    pintarCreadores();
}

// Próximos eventos con botón "Me interesa"
function iniciarEventos(eventos) {
    const lista = $("#lista-eventos");

    function pintarEventos() {
        const asistire = leer("asistire", []);
        lista.innerHTML = eventos
            .map((evento) => {
                const fecha = new Date(`${evento.fecha}T12:00:00`);
                const mes = fecha.toLocaleDateString("es", { month: "short" }).replace(".", "");
                const va = asistire.includes(evento.id);
                return `
                    <li class="evento">
                        <span class="fecha-evento"><strong>${fecha.getDate()}</strong><span>${mes}</span></span>
                        <div>
                            <strong>${escapar(evento.titulo)}</strong>
                            <small>${escapar(evento.lugar)}</small>
                            <button type="button" class="boton-seguir" data-asistir="${escapar(evento.id)}" aria-pressed="${va}">${va ? "Asistiré" : "Me interesa"}</button>
                        </div>
                    </li>
                `;
            })
            .join("");
    }

    lista.addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-asistir]");
        if (boton) {
            alternarEnLista("asistire", boton.dataset.asistir);
            pintarEventos();
        }
    });

    pintarEventos();
}


/* ---------- 12. Arranque ---------- */

// Qué función prepara cada página
const PAGINAS = {
    inicio: iniciarInicio,
    explorar: iniciarExplorar,
    recurso: iniciarRecurso,
    proyecto: iniciarProyecto,
    perfil: iniciarPerfil,
    comunidad: iniciarComunidad
};

document.addEventListener("DOMContentLoaded", async () => {
    pagina = document.body.dataset.pagina;

    // Lo que no depende del JSON
    iniciarMenu();
    iniciarCabecera();
    iniciarNewsletter();

    let datos;
    try {
        datos = await cargarDatos();
    } catch (error) {
        console.error(error);
        $("main").innerHTML = `<div class="contenedor seccion"><p class="vacio">No se pudieron cargar los datos. Abre el sitio con Live Server para que funcione.</p></div>`;
        return;
    }

    const usuario = obtenerUsuario(datos);
    const recursos = datos.recursos.map((datosRecurso) => new Recurso(datosRecurso));

    iniciarNotificaciones(datos.notificaciones);
    iniciarBotonesGlobales();

    const iniciarPagina = PAGINAS[pagina];
    if (iniciarPagina) {
        iniciarPagina({ datos, recursos, usuario });
    }

    pintarAvatares(usuario);
});
