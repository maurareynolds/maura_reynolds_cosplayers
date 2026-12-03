document.addEventListener("DOMContentLoaded", async () => {
    const pagina = document.body.dataset.pagina;
    const registro = new Map();
    const temporizadores = new WeakMap();
    const PASOS_BASE = ["Buscar tutoriales", "Descargar plantillas", "Preparar materiales", "Registrar avances", "Compartir mi cosplay"];
    const TONOS = [28, 195, 265, 330, 160, 5];
    const TONOS_CATEGORIA = { Pelucas: 195, Maquillaje: 330, Props: 28, Costura: 265, "Fotografía": 160, Eventos: 5 };

    function leer(clave, valorInicial) {
        try {
            const guardado = localStorage.getItem(`starlix-${clave}`);
            return guardado ? JSON.parse(guardado) : valorInicial;
        } catch (error) {
            return valorInicial;
        }
    }

    function escribir(clave, valor) {
        try {
            localStorage.setItem(`starlix-${clave}`, JSON.stringify(valor));
            return true;
        } catch (error) {
            return false;
        }
    }

    function estaEnLista(clave, id) {
        return leer(clave, []).includes(id);
    }

    function alternarEnLista(clave, id) {
        const lista = leer(clave, []);
        const nueva = lista.includes(id) ? lista.filter((elemento) => elemento !== id) : [...lista, id];
        escribir(clave, nueva);
        return nueva.includes(id);
    }

    function normalizar(texto) {
        return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    }

    function escapar(texto) {
        const reemplazos = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
        return String(texto).replace(/[&<>"']/g, (caracter) => reemplazos[caracter]);
    }

    function formatearNumero(numero) {
        return numero >= 1000 ? `${(numero / 1000).toFixed(1).replace(".0", "")}k` : String(numero);
    }

    function formatearTiempo(segundos) {
        const horas = Math.floor(segundos / 3600);
        const minutos = Math.floor((segundos % 3600) / 60);
        const resto = String(Math.floor(segundos % 60)).padStart(2, "0");
        return horas > 0 ? `${horas}:${String(minutos).padStart(2, "0")}:${resto}` : `${minutos}:${resto}`;
    }

    function duracionEnSegundos(texto) {
        const horas = Number((texto.match(/(\d+)\s*h/) || [0, 0])[1]);
        const minutos = Number((texto.match(/(\d+)\s*min/) || [0, 0])[1]);
        return (horas * 60 + minutos) * 60;
    }

    function tiempoRelativo(fecha) {
        const minutos = Math.round((Date.now() - new Date(fecha)) / 60000);
        if (minutos < 1) {
            return "ahora";
        }
        if (minutos < 60) {
            return `hace ${minutos} min`;
        }
        const horas = Math.round(minutos / 60);
        if (horas < 24) {
            return `hace ${horas} h`;
        }
        const dias = Math.round(horas / 24);
        return dias === 1 ? "ayer" : `hace ${dias} días`;
    }

    function generarId(texto) {
        return `${normalizar(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;
    }

    function generarEstrellas(valor) {
        const llenas = Math.round(valor);
        const estrellas = [1, 2, 3, 4, 5]
            .map((numero) => `<span class="${numero <= llenas ? "llena" : ""}">★</span>`)
            .join("");
        return `<span class="estrellas" role="img" aria-label="Valoración ${valor} de 5">${estrellas}</span>`;
    }

    function mostrarTag(contenedor, texto) {
        const anterior = contenedor.querySelector(":scope > .tag");
        if (anterior) {
            anterior.remove();
        }
        clearTimeout(temporizadores.get(contenedor));

        if (getComputedStyle(contenedor).position === "static") {
            contenedor.style.position = "relative";
        }

        const tag = document.createElement("span");
        tag.className = "tag";
        tag.setAttribute("role", "status");
        tag.textContent = texto;
        contenedor.appendChild(tag);

        temporizadores.set(contenedor, setTimeout(() => tag.remove(), 2500));
    }

    async function copiarEnlace(boton, enlace) {
        try {
            await navigator.clipboard.writeText(new URL(enlace, location.href).href);
            mostrarTag(boton, "¡Enlace copiado!");
        } catch (error) {
            mostrarTag(boton, "No se pudo copiar el enlace");
        }
    }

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

    function generarArte(imagen, tono, descripcion = "") {
        return imagen
            ? `<img class="imagen-real" src="${imagen}" alt="${escapar(descripcion)}">`
            : `<span class="arte" style="--tono: ${tono}"></span>`;
    }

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

        get enlace() {
            return "index.html";
        }

        get etiqueta() {
            return "Publicación";
        }

        get subtitulo() {
            return this.etiqueta;
        }

        get imagenPrincipal() {
            return this.imagen;
        }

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
                    <i class="${this.leGusta ? "fa-solid" : "fa-regular"} fa-heart"></i><span>${formatearNumero(this.totalLikes)}</span>
                </button>
            `;
        }

        generarBotonGuardar() {
            const guardado = estaEnLista("guardados", this.id);
            return `
                <button type="button" class="boton-icono boton-guardar-mini" data-guardar="${escapar(this.id)}" aria-pressed="${guardado}" aria-label="Guardar ${escapar(this.titulo)}">
                    <i class="${guardado ? "fa-solid" : "fa-regular"} fa-bookmark"></i>
                </button>
            `;
        }

        generarTarjeta() {
            const tarjeta = document.createElement("article");
            tarjeta.className = "poster";
            tarjeta.innerHTML = `
                <a class="poster-imagen" href="${this.enlace}" tabindex="-1" aria-hidden="true">
                    ${this.generarImagen()}
                    <span class="poster-etiqueta">${escapar(this.etiqueta)}</span>
                </a>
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

        generarTarjetaPerfil() {
            const tarjeta = document.createElement("article");
            tarjeta.className = "tarjeta-perfil";
            tarjeta.innerHTML = `
                <a class="poster-imagen" href="${this.enlace}" tabindex="-1" aria-hidden="true">
                    ${this.generarImagen()}
                    <span class="poster-etiqueta">${escapar(this.etiqueta)}</span>
                </a>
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

        get enlace() {
            return `recurso.html?id=${encodeURIComponent(this.id)}`;
        }

        get etiqueta() {
            return this.tipo;
        }

        get subtitulo() {
            return `${this.categoria} · ${this.nivel}`;
        }

        coincideCon(busqueda) {
            const texto = normalizar(`${this.titulo} ${this.personaje} ${this.tipo} ${this.categoria} ${this.tema} ${this.autor}`);
            return texto.includes(busqueda);
        }

        generarEstrellas() {
            return generarEstrellas(this.valoracion);
        }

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

    class Proyecto extends Publicacion {
        constructor(datos) {
            super(datos);
            this.personaje = datos.personaje;
            this.portada = datos.portada;
            this.pasos = datos.pasos;
            this.avances = datos.avances;
        }

        get enlace() {
            return `proyecto.html?id=${encodeURIComponent(this.id)}`;
        }

        get etiqueta() {
            return "Proyecto";
        }

        get subtitulo() {
            return `${this.personaje} · ${this.porcentaje}%`;
        }

        get imagenPrincipal() {
            return this.portada;
        }

        get completados() {
            return this.pasos.filter((paso) => paso.completado).length;
        }

        get porcentaje() {
            return this.pasos.length === 0 ? 0 : Math.round((this.completados / this.pasos.length) * 100);
        }

        aDatos() {
            return {
                id: this.id,
                titulo: this.titulo,
                personaje: this.personaje,
                likes: this.likes,
                tono: this.tono,
                portada: this.portada,
                pasos: this.pasos,
                avances: this.avances
            };
        }
    }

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

        get enlace() {
            return `comunidad.html#${this.id}`;
        }

        aDatos() {
            return {
                id: this.id,
                autor: this.autor,
                fecha: this.fecha,
                categoria: this.categoria,
                texto: this.texto,
                imagen: this.imagen,
                likes: this.likes,
                propio: this.propio,
                comentarios: this.comentarios
            };
        }

        textoComentarios() {
            const total = this.comentarios.length;
            return `${total} ${total === 1 ? "comentario" : "comentarios"}`;
        }

        generarComentarios() {
            return this.comentarios
                .map((comentario) => `<li><strong>${escapar(comentario.autor)}</strong>${escapar(comentario.texto)}</li>`)
                .join("");
        }

        generarHTML() {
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
                    ${this.propio ? `
                        <div class="post-opciones">
                            <button type="button" class="boton-icono" data-opciones-post aria-label="Más opciones" aria-expanded="false"><i class="fa-solid fa-ellipsis"></i></button>
                        </div>
                    ` : ""}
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

    async function cargarDatos() {
        const respuesta = await fetch("data/datos.json");
        if (!respuesta.ok) {
            throw new Error(`No se pudieron cargar los datos (${respuesta.status})`);
        }
        return respuesta.json();
    }

    function obtenerUsuario(datos) {
        return { ...datos.usuario, ...leer("usuario", {}) };
    }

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

    function pintarAvatares(usuario) {
        document.querySelectorAll(".avatar-usuario").forEach((avatar) => {
            const anterior = avatar.querySelector("img");
            if (anterior) {
                anterior.remove();
            }
            if (usuario.avatar) {
                const foto = document.createElement("img");
                foto.src = usuario.avatar;
                foto.alt = "";
                avatar.appendChild(foto);
            }
        });
    }

    function pintarLike(boton, publicacion) {
        boton.setAttribute("aria-pressed", publicacion.leGusta);
        boton.querySelector("i").className = `${publicacion.leGusta ? "fa-solid" : "fa-regular"} fa-heart`;
        boton.querySelector("span").textContent = formatearNumero(publicacion.totalLikes);
    }

    function pintarGuardado(boton, guardado) {
        boton.setAttribute("aria-pressed", guardado);
        boton.querySelector("i").className = `${guardado ? "fa-solid" : "fa-regular"} fa-bookmark`;
    }

    function iniciarCarrusel(pista) {
        const carrusel = pista.closest(".carrusel");
        const anterior = carrusel.querySelector(".flecha-izquierda");
        const siguiente = carrusel.querySelector(".flecha-derecha");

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

    function iniciarBotonesGlobales() {
        document.addEventListener("click", (evento) => {
            const botonLike = evento.target.closest("[data-like]");
            if (botonLike) {
                const publicacion = registro.get(botonLike.dataset.like);
                alternarEnLista("megusta", publicacion.id);
                document.querySelectorAll("[data-like]").forEach((boton) => {
                    if (boton.dataset.like === publicacion.id) {
                        pintarLike(boton, publicacion);
                    }
                });
                return;
            }

            const botonGuardar = evento.target.closest("[data-guardar]");
            if (botonGuardar) {
                const id = botonGuardar.dataset.guardar;
                const guardado = alternarEnLista("guardados", id);
                document.querySelectorAll("[data-guardar]").forEach((boton) => {
                    if (boton.dataset.guardar === id) {
                        pintarGuardado(boton, guardado);
                    }
                });
                mostrarTag(botonGuardar, guardado ? "Guardado" : "Quitado de guardados");
            }
        });
    }

    function iniciarCabecera() {
        const barra = document.querySelector(".navbar");
        if (!document.body.classList.contains("con-hero")) {
            return;
        }
        const revisar = () => barra.classList.toggle("solida", scrollY > 40);
        window.addEventListener("scroll", revisar, { passive: true });
        revisar();
    }

    function iniciarMenu() {
        const menu = document.querySelector("#menu-lateral");
        const fondo = document.querySelector("#fondo-menu");
        const botonAbrir = document.querySelector("#btn-menu");
        const botonCerrar = document.querySelector("#btn-cerrar-menu");

        function mostrarMenu(visible) {
            menu.classList.toggle("abierto", visible);
            fondo.classList.toggle("oculto", !visible);
            botonAbrir.setAttribute("aria-expanded", visible);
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
            if (evento.target.closest("a")) {
                mostrarMenu(false);
            }
        });
        document.addEventListener("keydown", (evento) => {
            if (evento.key === "Escape" && menu.classList.contains("abierto")) {
                mostrarMenu(false);
            }
        });

        document.querySelectorAll(`[data-seccion="${pagina}"]`).forEach((enlace) => enlace.setAttribute("aria-current", "page"));
    }

    function iniciarNewsletter() {
        const formulario = document.querySelector("#form-newsletter");
        const campoNombre = document.querySelector("#newsletter-nombre");
        const campoCorreo = document.querySelector("#newsletter-correo");
        const boton = formulario.querySelector("button");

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

    function iniciarNotificaciones(notificaciones) {
        const panel = document.querySelector("#panel-notificaciones");
        const lista = document.querySelector("#lista-notificaciones");
        const botones = document.querySelectorAll(".btn-notificaciones");
        const insignias = document.querySelectorAll(".insignia");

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
                insignia.classList.toggle("oculto", sinLeer === 0);
            });
        }

        function mostrarPanel(visible) {
            panel.classList.toggle("oculto", !visible);
            botones.forEach((boton) => boton.setAttribute("aria-expanded", visible));
        }

        botones.forEach((boton) => {
            boton.addEventListener("click", (evento) => {
                evento.stopPropagation();
                mostrarPanel(panel.classList.contains("oculto"));
            });
        });

        document.addEventListener("click", (evento) => {
            if (!panel.contains(evento.target)) {
                mostrarPanel(false);
            }
        });

        document.addEventListener("keydown", (evento) => {
            if (evento.key === "Escape") {
                mostrarPanel(false);
            }
        });

        lista.addEventListener("click", (evento) => {
            const enlace = evento.target.closest("[data-notificacion]");
            if (enlace && !estaEnLista("notificaciones-leidas", enlace.dataset.notificacion)) {
                alternarEnLista("notificaciones-leidas", enlace.dataset.notificacion);
            }
        });

        document.querySelector("#btn-leer-todas").addEventListener("click", () => {
            escribir("notificaciones-leidas", notificaciones.map((notificacion) => notificacion.id));
            pintarNotificaciones();
        });

        pintarNotificaciones();
    }

    function iniciarInicio(datos, recursos) {
        document.querySelector("#dato-recursos").textContent = recursos.length;
        document.querySelector("#dato-publicaciones").textContent = cargarPosts(datos).length;
        document.querySelector("#dato-eventos").textContent = datos.eventos.length;

        const frase = datos.frases[0];
        document.querySelector("#frase-inicio").textContent = `“${frase.texto}”`;
        document.querySelector("#autor-frase").textContent = frase.autor;

        const recomendados = document.querySelector("#lista-recomendados");
        recursos
            .filter((recurso) => recurso.tipo === "Tutorial")
            .sort((a, b) => b.valoracion - a.valoracion)
            .slice(0, 2)
            .forEach((recurso) => recomendados.appendChild(recurso.generarRecomendado()));

        const tendencias = document.querySelector("#lista-tendencias");
        [...recursos]
            .sort((a, b) => b.likes - a.likes)
            .slice(0, 10)
            .forEach((recurso) => tendencias.appendChild(recurso.generarTarjeta()));
        iniciarCarrusel(tendencias);

        const hero = document.querySelector(".hero");
        const arteHero = document.querySelector("#hero-arte");
        const diapositivas = document.querySelectorAll(".hero-slide");
        const puntos = document.querySelectorAll(".puntos button");
        const movimientoReducido = matchMedia("(prefers-reduced-motion: reduce)");
        let actual = 0;
        let intervalo = null;

        function mostrarDiapositiva(indice) {
            actual = indice;
            diapositivas.forEach((diapositiva, i) => diapositiva.classList.toggle("activo", i === indice));
            puntos.forEach((punto, i) => punto.setAttribute("aria-selected", i === indice));
            arteHero.style.setProperty("--tono", diapositivas[indice].dataset.tono);
        }

        function detenerCarrusel() {
            clearInterval(intervalo);
            intervalo = null;
        }

        function iniciarCarruselHero() {
            detenerCarrusel();
            if (!movimientoReducido.matches) {
                intervalo = setInterval(() => mostrarDiapositiva((actual + 1) % diapositivas.length), 6000);
            }
        }

        puntos.forEach((punto, indice) => {
            punto.addEventListener("click", () => {
                mostrarDiapositiva(indice);
                iniciarCarruselHero();
            });
        });

        hero.addEventListener("mouseenter", detenerCarrusel);
        hero.addEventListener("mouseleave", iniciarCarruselHero);
        hero.addEventListener("focusin", detenerCarrusel);
        hero.addEventListener("focusout", iniciarCarruselHero);

        iniciarCarruselHero();
    }

    function iniciarExplorar(recursos) {
        const formulario = document.querySelector("#form-busqueda");
        const buscador = document.querySelector("#buscador");
        const botonFiltros = document.querySelector("#btn-filtros");
        const panelFiltros = document.querySelector("#panel-filtros");
        const filtroTipo = document.querySelector("#filtro-tipo");
        const filtroNivel = document.querySelector("#filtro-nivel");
        const filtroOrden = document.querySelector("#filtro-orden");
        const botonLimpiar = document.querySelector("#btn-limpiar");
        const chips = document.querySelector("#chips");
        const chipsExtra = document.querySelector("#chips-extra");
        const botonMas = document.querySelector("#btn-mas-filtros");
        const estado = document.querySelector("#estado");
        const resultados = document.querySelector("#resultados");
        let categoria = "Todos";

        function mostrarPanel(visible) {
            panelFiltros.classList.toggle("oculto", !visible);
            botonFiltros.setAttribute("aria-expanded", visible);
        }

        function mostrarChipsExtra(visible) {
            chipsExtra.classList.toggle("oculto", !visible);
            botonMas.setAttribute("aria-expanded", visible);
            botonMas.querySelector("span").textContent = visible ? "Menos filtros" : "Más filtros";
        }

        function marcarCategoria(nueva) {
            categoria = nueva;
            chips.querySelectorAll(".chip").forEach((chip) => {
                const activo = chip.dataset.categoria === categoria;
                chip.classList.toggle("activo", activo);
                chip.setAttribute("aria-pressed", activo);
            });
        }

        function ordenar(lista) {
            const copia = [...lista];
            if (filtroOrden.value === "populares") {
                return copia.sort((a, b) => b.totalLikes - a.totalLikes);
            }
            if (filtroOrden.value === "valorados") {
                return copia.sort((a, b) => b.valoracion - a.valoracion);
            }
            if (filtroOrden.value === "alfabetico") {
                return copia.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
            }
            return copia;
        }

        function mostrarResultados() {
            const busqueda = normalizar(buscador.value.trim());
            const filtrados = ordenar(recursos.filter((recurso) =>
                (categoria === "Todos" || recurso.categoria === categoria)
                && (filtroTipo.value === "" || recurso.tipo === filtroTipo.value)
                && (filtroNivel.value === "" || recurso.nivel === filtroNivel.value)
                && recurso.coincideCon(busqueda)
            ));

            resultados.innerHTML = "";
            filtrados.forEach((recurso) => resultados.appendChild(recurso.generarTarjeta()));

            estado.textContent = filtrados.length === 0
                ? "No encontramos recursos con esos filtros. Prueba con otra palabra o limpia los filtros."
                : `${filtrados.length} ${filtrados.length === 1 ? "resultado" : "resultados"}`;
        }

        const parametros = new URLSearchParams(location.search);
        buscador.value = parametros.get("q") || "";
        filtroTipo.value = parametros.get("tipo") || "";
        if (filtroTipo.value !== "") {
            mostrarPanel(true);
        }
        const categoriaInicial = parametros.get("categoria");
        if (categoriaInicial && chips.querySelector(`[data-categoria="${CSS.escape(categoriaInicial)}"]`)) {
            marcarCategoria(categoriaInicial);
            if (chipsExtra.querySelector(`[data-categoria="${CSS.escape(categoriaInicial)}"]`)) {
                mostrarChipsExtra(true);
            }
        }

        botonFiltros.addEventListener("click", () => mostrarPanel(panelFiltros.classList.contains("oculto")));
        botonMas.addEventListener("click", () => mostrarChipsExtra(chipsExtra.classList.contains("oculto")));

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
        filtroTipo.addEventListener("change", mostrarResultados);
        filtroNivel.addEventListener("change", mostrarResultados);
        filtroOrden.addEventListener("change", mostrarResultados);

        botonLimpiar.addEventListener("click", () => {
            buscador.value = "";
            filtroTipo.value = "";
            filtroNivel.value = "";
            filtroOrden.value = "relevancia";
            marcarCategoria("Todos");
            mostrarResultados();
        });

        mostrarResultados();
    }

    function iniciarRecurso(recursos, usuario) {
        const id = new URLSearchParams(location.search).get("id");
        const recurso = recursos.find((r) => r.id === id) || recursos[0];
        const clave = `comentarios-${recurso.id}`;

        document.title = `Starlix | ${recurso.titulo}`;
        document.querySelector("#banner-ficha").innerHTML = recurso.generarImagen();
        document.querySelector("#ficha-poster").innerHTML = recurso.generarImagen();
        document.querySelector("#titulo").textContent = recurso.titulo;
        document.querySelector("#tipo").textContent = `(${recurso.tipo})`;
        document.querySelector("#generos").innerHTML = [recurso.categoria, recurso.tema, recurso.nivel]
            .map((genero) => `<span>${escapar(genero)}</span>`)
            .join("");
        document.querySelector("#valoracion").innerHTML = `${recurso.generarEstrellas()}<span class="estrellas-texto">${recurso.valoracion.toFixed(1)}</span>`;
        document.querySelector("#dato-tipo").textContent = recurso.tipo;
        document.querySelector("#duracion").textContent = recurso.duracion;
        document.querySelector("#nivel").textContent = recurso.nivel;
        document.querySelector("#autor").textContent = recurso.autor;
        document.querySelector("#personaje").textContent = recurso.personaje;
        document.querySelector("#categoria").textContent = `${recurso.categoria} · ${recurso.tema}`;
        document.querySelector("#texto-consejo").textContent = `“${recurso.consejo}”`;
        document.querySelector("#autor-consejo").textContent = `Consejo de ${recurso.autor}`;

        document.querySelector("#materiales").innerHTML = recurso.materiales
            .map((material) => `<li><i class="fa-solid fa-check"></i>${escapar(material)}</li>`)
            .join("");

        document.querySelector("#pasos").innerHTML = recurso.pasos
            .map((paso, indice) => `<li><span class="numero">${indice + 1}</span><p>${escapar(paso)}</p></li>`)
            .join("");

        const descripcion = document.querySelector("#descripcion");
        const botonLeerMas = document.querySelector("#btn-leer-mas");
        descripcion.textContent = recurso.descripcion;
        botonLeerMas.addEventListener("click", () => {
            const recortada = descripcion.classList.toggle("recortada");
            botonLeerMas.textContent = recortada ? "Leer más" : "Leer menos";
            botonLeerMas.setAttribute("aria-expanded", !recortada);
        });

        const video = document.querySelector("#video");
        const arteVideo = document.querySelector("#video-arte");
        const botonPlay = document.querySelector("#btn-play");
        const progresoVideo = document.querySelector("#progreso-video");
        const tiempoVideo = document.querySelector("#tiempo-video");
        const total = duracionEnSegundos(recurso.duracion);
        let avance = 0;
        let reproduccion = null;

        if (recurso.imagenPrincipal) {
            arteVideo.outerHTML = recurso.generarImagen();
        } else {
            arteVideo.style.setProperty("--tono", recurso.tono);
        }

        function pintarTiempo() {
            progresoVideo.style.width = `${avance}%`;
            tiempoVideo.textContent = `${formatearTiempo(total * avance / 100)} / ${formatearTiempo(total)}`;
        }

        function detenerVideo() {
            clearInterval(reproduccion);
            reproduccion = null;
            botonPlay.querySelector("i").className = "fa-solid fa-play";
            botonPlay.setAttribute("aria-label", "Reproducir");
        }

        botonPlay.addEventListener("click", () => {
            if (reproduccion !== null) {
                detenerVideo();
                return;
            }
            botonPlay.querySelector("i").className = "fa-solid fa-pause";
            botonPlay.setAttribute("aria-label", "Pausar");
            reproduccion = setInterval(() => {
                avance = Math.min(100, avance + 0.5);
                pintarTiempo();
                if (avance === 100) {
                    detenerVideo();
                    avance = 0;
                    mostrarTag(video, "Fin del video");
                }
            }, 60);
        });

        document.querySelector("#btn-pantalla").addEventListener("click", async (evento) => {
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

        const botonGuardar = document.querySelector("#btn-guardar");

        function pintarBotonGuardar() {
            const guardado = estaEnLista("guardados", recurso.id);
            botonGuardar.setAttribute("aria-pressed", guardado);
            botonGuardar.querySelector("i").className = guardado ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark";
            botonGuardar.querySelector("span").textContent = guardado ? "Guardado" : "Guardar";
        }

        botonGuardar.addEventListener("click", () => {
            alternarEnLista("guardados", recurso.id);
            pintarBotonGuardar();
        });

        const botonCompartir = document.querySelector("#btn-compartir");
        botonCompartir.addEventListener("click", () => copiarEnlace(botonCompartir, recurso.enlace));

        const relacionados = document.querySelector("#lista-relacionados");
        const parecidos = recursos.filter((r) => r !== recurso && (r.categoria === recurso.categoria || r.tipo === recurso.tipo || r.tema === recurso.tema));
        const otros = recursos.filter((r) => r !== recurso && !parecidos.includes(r));
        [...parecidos.sort((a, b) => b.likes - a.likes), ...otros.sort((a, b) => b.likes - a.likes)]
            .slice(0, 10)
            .forEach((r) => relacionados.appendChild(r.generarTarjeta()));
        iniciarCarrusel(relacionados);

        const formulario = document.querySelector("#form-comentario");
        const campo = document.querySelector("#input-comentario");
        const lista = document.querySelector("#lista-comentarios");
        const totalComentarios = document.querySelector("#total-comentarios");
        const datoComentarios = document.querySelector("#dato-comentarios");

        function pintarComentarios() {
            const propios = leer(clave, []);
            const cantidad = recurso.totalComentarios + propios.length;
            totalComentarios.textContent = cantidad;
            datoComentarios.textContent = cantidad;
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
            if (texto === "") {
                return;
            }
            const propios = leer(clave, []);
            propios.push({ autor: usuario.nombre, texto, propio: true });
            if (!escribir(clave, propios)) {
                mostrarTag(formulario, "No se pudo guardar el comentario");
                return;
            }
            campo.value = "";
            pintarComentarios();
        });

        pintarBotonGuardar();
        pintarTiempo();
        pintarComentarios();
        document.querySelector("#estado").remove();
        document.querySelector("#ficha").classList.remove("oculto");

        if (descripcion.scrollHeight <= descripcion.clientHeight + 2) {
            botonLeerMas.classList.add("oculto");
        }
    }

    function iniciarProyecto(datos) {
        const proyectos = cargarProyectos(datos);
        const parametros = new URLSearchParams(location.search);
        const estado = document.querySelector("#estado");
        const contenido = document.querySelector("#contenido-proyecto");
        let proyecto;
        let esNuevo = false;

        if (parametros.has("nuevo")) {
            proyecto = new Proyecto({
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
            esNuevo = true;
        } else {
            proyecto = proyectos.find((p) => p.id === parametros.get("id")) || proyectos[0];
        }

        if (!proyecto) {
            contenido.classList.add("oculto");
            document.querySelector("#nombre-proyecto").textContent = "Sin proyectos";
            document.querySelector("#texto-personaje").textContent = "Crea tu primer proyecto para empezar a registrar tu progreso.";
            estado.classList.remove("oculto");
            estado.innerHTML = `<span class="vacio">Todavía no tienes proyectos. <a href="proyecto.html?nuevo=1">Crea tu primer proyecto</a>.</span>`;
            return;
        }

        const nombre = document.querySelector("#nombre-proyecto");
        const personaje = document.querySelector("#personaje");
        const arteCabecera = document.querySelector("#arte-cabecera");
        const fotoProyecto = document.querySelector("#foto-proyecto");
        const campoPortada = document.querySelector("#input-portada");
        const checklist = document.querySelector("#checklist");
        const barra = document.querySelector("#barra");
        const relleno = document.querySelector("#barra-relleno");
        const porcentajeBarra = document.querySelector("#porcentaje-barra");
        const porcentajeCard = document.querySelector("#porcentaje-card");
        const anillo = document.querySelector("#anillo-valor");
        const circunferencia = 2 * Math.PI * 52;
        const pasosTexto = document.querySelector("#pasos-texto");
        const felicitacion = document.querySelector("#felicitacion");
        const avances = document.querySelector("#avances");

        anillo.style.strokeDasharray = circunferencia;

        function guardar(contenedor) {
            const exito = guardarProyectos(proyectos);
            if (!exito) {
                mostrarTag(contenedor, "No hay espacio para guardar");
            }
            return exito;
        }

        function pintarDatos() {
            document.title = `Starlix | ${proyecto.titulo}`;
            nombre.textContent = proyecto.titulo;
            personaje.textContent = proyecto.personaje;
            arteCabecera.style.setProperty("--tono", proyecto.tono);
            const anterior = fotoProyecto.querySelector(".arte, .imagen-real");
            if (anterior) {
                anterior.remove();
            }
            fotoProyecto.insertAdjacentHTML("afterbegin", generarArte(proyecto.portada, proyecto.tono, `Foto de ${proyecto.titulo}`));
        }

        function pintarProgreso() {
            const porcentaje = `${proyecto.porcentaje}%`;
            relleno.style.width = porcentaje;
            barra.setAttribute("aria-valuenow", proyecto.porcentaje);
            porcentajeBarra.textContent = porcentaje;
            porcentajeCard.textContent = porcentaje;
            anillo.style.strokeDashoffset = circunferencia * (1 - proyecto.porcentaje / 100);
            pasosTexto.textContent = `${proyecto.completados} de ${proyecto.pasos.length} pasos completados`;
            felicitacion.classList.toggle("oculto", proyecto.porcentaje < 100);
        }

        proyecto.pasos.forEach((paso) => {
            const item = document.createElement("li");
            item.innerHTML = `<label class="paso"><input type="checkbox" ${paso.completado ? "checked" : ""}><span>${escapar(paso.texto)}</span></label>`;
            const casilla = item.querySelector("input");
            casilla.addEventListener("change", () => {
                paso.completado = casilla.checked;
                guardar(checklist);
                pintarProgreso();
            });
            checklist.appendChild(item);
        });

        campoPortada.addEventListener("change", async () => {
            const archivo = campoPortada.files[0];
            campoPortada.value = "";
            if (!archivo) {
                return;
            }
            try {
                const anterior = proyecto.portada;
                proyecto.portada = await reducirImagen(archivo, 700);
                if (!guardar(fotoProyecto)) {
                    proyecto.portada = anterior;
                    return;
                }
                pintarDatos();
            } catch (error) {
                mostrarTag(fotoProyecto, "Elige un archivo de imagen");
            }
        });

        const botonEditar = document.querySelector("#btn-editar");
        const formulario = document.querySelector("#form-editar");
        const campoNombre = document.querySelector("#input-nombre");
        const campoPersonaje = document.querySelector("#input-personaje");
        const botonEliminar = document.querySelector("#btn-eliminar-proyecto");
        let confirmarEliminacion = false;

        function mostrarFormulario(visible) {
            formulario.classList.toggle("oculto", !visible);
            botonEditar.setAttribute("aria-expanded", visible);
            confirmarEliminacion = false;
            botonEliminar.textContent = "Eliminar proyecto";
            if (visible) {
                campoNombre.value = proyecto.titulo;
                campoPersonaje.value = proyecto.personaje;
                campoNombre.focus();
                campoNombre.select();
            }
        }

        botonEditar.addEventListener("click", () => mostrarFormulario(formulario.classList.contains("oculto")));
        document.querySelector("#btn-cancelar").addEventListener("click", () => mostrarFormulario(false));

        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
            proyecto.titulo = campoNombre.value.trim() || proyecto.titulo;
            proyecto.personaje = campoPersonaje.value.trim() || proyecto.personaje;
            if (guardar(formulario)) {
                pintarDatos();
                mostrarFormulario(false);
                mostrarTag(botonEditar, "Cambios guardados");
            }
        });

        botonEliminar.addEventListener("click", () => {
            if (!confirmarEliminacion) {
                confirmarEliminacion = true;
                botonEliminar.textContent = "¿Seguro? Toca otra vez para eliminar";
                return;
            }
            proyectos.splice(proyectos.indexOf(proyecto), 1);
            guardarProyectos(proyectos);
            location.href = "perfil.html";
        });

        function pintarAvances() {
            avances.innerHTML = "";

            proyecto.avances.forEach((imagen, indice) => {
                const tarjeta = document.createElement("div");
                tarjeta.className = "avance";
                tarjeta.innerHTML = generarArte(imagen, proyecto.tono + indice * 35, `Avance ${indice + 1} de ${proyecto.titulo}`);
                if (imagen) {
                    tarjeta.insertAdjacentHTML("beforeend", `<button type="button" class="boton-eliminar" aria-label="Eliminar avance ${indice + 1}"><i class="fa-solid fa-xmark"></i></button>`);
                    tarjeta.querySelector("button").addEventListener("click", () => {
                        proyecto.avances.splice(indice, 1);
                        guardar(avances);
                        pintarAvances();
                    });
                }
                avances.appendChild(tarjeta);
            });

            const agregar = document.createElement("label");
            agregar.className = "agregar-avance";
            agregar.innerHTML = `
                <i class="fa-solid fa-plus"></i>Agregar avance
                <input type="file" accept="image/*" aria-label="Agregar avance">
            `;

            agregar.querySelector("input").addEventListener("change", async (evento) => {
                const archivo = evento.target.files[0];
                if (!archivo) {
                    return;
                }
                let imagen;
                try {
                    imagen = await reducirImagen(archivo);
                } catch (error) {
                    mostrarTag(agregar, "Elige un archivo de imagen");
                    return;
                }
                proyecto.avances.push(imagen);
                if (!guardar(agregar)) {
                    proyecto.avances.pop();
                    return;
                }
                pintarAvances();
            });

            avances.appendChild(agregar);
        }

        pintarDatos();
        pintarProgreso();
        pintarAvances();

        if (esNuevo) {
            mostrarFormulario(true);
        }
    }

    function iniciarPerfil(datos, recursos, usuario) {
        const proyectos = cargarProyectos(datos);
        const propios = recursos.filter((recurso) => recurso.autor === datos.usuario.usuario);
        const panel = document.querySelector("#panel-perfil");
        const pestanas = document.querySelectorAll("[data-pestana]");
        const formulario = document.querySelector("#form-perfil");
        const botonEditar = document.querySelector("#btn-editar-perfil");
        const campoNombre = document.querySelector("#input-nombre-perfil");
        const campoUsuario = document.querySelector("#input-usuario");
        const campoBio = document.querySelector("#input-bio");
        const campoAvatar = document.querySelector("#input-avatar");
        let pestanaActual = "proyectos";

        function guardarUsuario() {
            return escribir("usuario", {
                nombre: usuario.nombre,
                usuario: usuario.usuario,
                bio: usuario.bio,
                avatar: usuario.avatar || null
            });
        }

        function pintarCabecera() {
            document.querySelector("#perfil-nombre").textContent = usuario.nombre;
            document.querySelector("#perfil-usuario").textContent = `@${usuario.usuario}`;
            document.querySelector("#perfil-bio").textContent = usuario.bio;
            document.querySelector("#total-publicaciones").textContent = proyectos.length + propios.length;
            document.querySelector("#total-seguidores").textContent = formatearNumero(usuario.seguidores);
            document.querySelector("#total-seguidos").textContent = usuario.seguidos + leer("siguiendo", []).length;
            pintarAvatares(usuario);
        }

        function mostrarFormulario(visible) {
            formulario.classList.toggle("oculto", !visible);
            botonEditar.setAttribute("aria-expanded", visible);
            if (visible) {
                campoNombre.value = usuario.nombre;
                campoUsuario.value = usuario.usuario;
                campoBio.value = usuario.bio;
                campoNombre.focus();
            }
        }

        botonEditar.addEventListener("click", () => mostrarFormulario(formulario.classList.contains("oculto")));
        document.querySelector("#btn-cancelar-perfil").addEventListener("click", () => mostrarFormulario(false));

        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
            usuario.nombre = campoNombre.value.trim() || usuario.nombre;
            usuario.usuario = campoUsuario.value.trim().replace(/^@/, "") || usuario.usuario;
            usuario.bio = campoBio.value.trim();
            if (!guardarUsuario()) {
                mostrarTag(botonEditar, "No se pudo guardar");
                return;
            }
            pintarCabecera();
            mostrarFormulario(false);
            mostrarTag(botonEditar, "Perfil actualizado");
            if (pestanaActual === "sobre") {
                pintarPanel();
            }
        });

        campoAvatar.addEventListener("change", async () => {
            const archivo = campoAvatar.files[0];
            campoAvatar.value = "";
            if (!archivo) {
                return;
            }
            const etiqueta = campoAvatar.closest("label");
            try {
                const anterior = usuario.avatar;
                usuario.avatar = await reducirImagen(archivo, 240);
                if (!guardarUsuario()) {
                    usuario.avatar = anterior;
                    mostrarTag(etiqueta, "No hay espacio para la foto");
                    return;
                }
                pintarAvatares(usuario);
            } catch (error) {
                mostrarTag(etiqueta, "Elige un archivo de imagen");
            }
        });

        function generarGrilla(publicaciones) {
            const grilla = document.createElement("div");
            grilla.className = "grilla-perfil";
            publicaciones.forEach((publicacion) => grilla.appendChild(publicacion.generarTarjetaPerfil()));
            return grilla;
        }

        function generarVacio(mensaje) {
            return `<p class="vacio">${mensaje} <a href="explorar.html">Explorar recursos</a></p>`;
        }

        function pintarPanel() {
            panel.innerHTML = "";
            panel.setAttribute("aria-labelledby", `tab-${pestanaActual}`);
            const todas = [...proyectos, ...recursos];

            if (pestanaActual === "proyectos") {
                panel.appendChild(generarGrilla([...proyectos, ...propios]));
                panel.insertAdjacentHTML("beforeend", `
                    <a class="boton boton-crear-proyecto" href="proyecto.html?nuevo=1"><i class="fa-solid fa-plus"></i>Crear nuevo proyecto</a>
                `);
            } else if (pestanaActual === "guardados") {
                const guardados = leer("guardados", []);
                const lista = todas.filter((publicacion) => guardados.includes(publicacion.id));
                if (lista.length === 0) {
                    panel.innerHTML = generarVacio("Todavía no guardaste nada.");
                } else {
                    panel.appendChild(generarGrilla(lista));
                }
            } else if (pestanaActual === "megusta") {
                const lista = todas.filter((publicacion) => publicacion.leGusta);
                if (lista.length === 0) {
                    panel.innerHTML = generarVacio("Todavía no te gusta ninguna publicación.");
                } else {
                    panel.appendChild(generarGrilla(lista));
                }
            } else {
                const terminados = proyectos.filter((p) => p.porcentaje === 100).length;
                panel.innerHTML = `
                    <div class="sobre-mi">
                        <p>“${escapar(usuario.bio || "Sin biografía todavía.")}”</p>
                        <dl>
                            <dt>Ciudad</dt><dd>${escapar(usuario.ciudad)}</dd>
                            <dt>En Starlix desde</dt><dd>${escapar(usuario.desde)}</dd>
                            <dt>Proyectos</dt><dd>${proyectos.length} (${terminados} ${terminados === 1 ? "terminado" : "terminados"})</dd>
                        </dl>
                        <div class="lista-chips">${usuario.intereses.map((interes) => `<span class="etiqueta">${escapar(interes)}</span>`).join("")}</div>
                    </div>
                `;
            }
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

        function cerrarMenus() {
            panel.querySelectorAll(".menu-opciones").forEach((menu) => menu.remove());
            panel.querySelectorAll("[data-opciones]").forEach((boton) => boton.setAttribute("aria-expanded", "false"));
        }

        panel.addEventListener("click", (evento) => {
            const botonOpciones = evento.target.closest("[data-opciones]");
            if (botonOpciones) {
                const abierto = botonOpciones.getAttribute("aria-expanded") === "true";
                cerrarMenus();
                if (abierto) {
                    return;
                }
                const publicacion = registro.get(botonOpciones.dataset.opciones);
                const menu = document.createElement("div");
                menu.className = "menu-opciones";
                menu.innerHTML = `
                    <a href="${publicacion.enlace}">Abrir</a>
                    <button type="button" data-copiar>Copiar enlace</button>
                    ${publicacion instanceof Proyecto ? `<button type="button" class="boton-peligro" data-eliminar>Eliminar proyecto</button>` : ""}
                `;
                botonOpciones.setAttribute("aria-expanded", "true");
                botonOpciones.parentElement.appendChild(menu);

                menu.querySelector("[data-copiar]").addEventListener("click", (e) => {
                    e.stopPropagation();
                    copiarEnlace(botonOpciones, publicacion.enlace);
                    cerrarMenus();
                });

                const botonEliminar = menu.querySelector("[data-eliminar]");
                if (botonEliminar) {
                    botonEliminar.addEventListener("click", (e) => {
                        e.stopPropagation();
                        if (botonEliminar.dataset.confirmar !== "si") {
                            botonEliminar.dataset.confirmar = "si";
                            botonEliminar.textContent = "¿Seguro? Toca otra vez";
                            return;
                        }
                        proyectos.splice(proyectos.indexOf(publicacion), 1);
                        guardarProyectos(proyectos);
                        pintarCabecera();
                        pintarPanel();
                    });
                }
                return;
            }

            if (!evento.target.closest(".menu-opciones")) {
                cerrarMenus();
            }
        });

        document.addEventListener("click", (evento) => {
            if (!panel.contains(evento.target)) {
                cerrarMenus();
            }
        });

        window.addEventListener("hashchange", () => {
            const pestana = location.hash.slice(1);
            if ([...pestanas].some((boton) => boton.dataset.pestana === pestana)) {
                cambiarPestana(pestana);
            }
        });

        const inicial = location.hash.slice(1);
        pintarCabecera();
        cambiarPestana([...pestanas].some((pestana) => pestana.dataset.pestana === inicial) ? inicial : "proyectos");
    }

    function iniciarComunidad(datos, usuario) {
        const posts = cargarPosts(datos);
        const contenedorCategorias = document.querySelector("#categorias");
        const lista = document.querySelector("#lista-posts");
        const estado = document.querySelector("#estado-feed");
        const formulario = document.querySelector("#form-post");
        const campoTexto = document.querySelector("#texto-post");
        const campoFoto = document.querySelector("#foto-post");
        const selectorCategoria = document.querySelector("#categoria-post");
        const vistaPrevia = document.querySelector("#vista-previa");
        const imagenPrevia = document.querySelector("#img-previa");
        const botonPublicar = document.querySelector("#btn-publicar");
        let categoria = "Todas";
        let fotoPendiente = null;

        contenedorCategorias.innerHTML = ["Todas", ...datos.categoriasComunidad]
            .map((nombre) => `<button type="button" data-categoria="${escapar(nombre)}" aria-pressed="false"><i class="fa-solid fa-hashtag"></i>${escapar(nombre)}</button>`)
            .join("");

        selectorCategoria.innerHTML = datos.categoriasComunidad
            .map((nombre) => `<option value="${escapar(nombre)}">${escapar(nombre)}</option>`)
            .join("");

        function marcarCategoria(nueva) {
            categoria = nueva;
            contenedorCategorias.querySelectorAll("button").forEach((boton) => {
                const activo = boton.dataset.categoria === categoria;
                boton.classList.toggle("activo", activo);
                boton.setAttribute("aria-pressed", activo);
            });
        }

        function pintarPosts() {
            const visibles = posts.filter((post) => categoria === "Todas" || post.categoria === categoria);
            lista.innerHTML = "";
            visibles.forEach((post) => lista.appendChild(post.generarHTML()));
            estado.textContent = visibles.length === 0
                ? "Todavía no hay publicaciones en esta categoría. ¡Sé la primera persona en publicar!"
                : "";
            pintarAvatares(usuario);
        }

        contenedorCategorias.addEventListener("click", (evento) => {
            const boton = evento.target.closest("[data-categoria]");
            if (boton) {
                marcarCategoria(boton.dataset.categoria);
                pintarPosts();
            }
        });

        function quitarFoto() {
            fotoPendiente = null;
            imagenPrevia.src = "data:,";
            vistaPrevia.classList.add("oculto");
        }

        campoFoto.addEventListener("change", async () => {
            const archivo = campoFoto.files[0];
            campoFoto.value = "";
            if (!archivo) {
                return;
            }
            try {
                fotoPendiente = await reducirImagen(archivo, 900, 0.75);
                imagenPrevia.src = fotoPendiente;
                vistaPrevia.classList.remove("oculto");
            } catch (error) {
                mostrarTag(campoFoto.closest("label"), "Elige un archivo de imagen");
            }
        });

        document.querySelector("#btn-quitar-foto").addEventListener("click", quitarFoto);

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
            if (categoria !== "Todas" && categoria !== post.categoria) {
                marcarCategoria("Todas");
            }
            pintarPosts();
            mostrarTag(botonPublicar, "¡Publicado!");
        });

        lista.addEventListener("click", (evento) => {
            const articulo = evento.target.closest(".post");
            if (!articulo) {
                return;
            }
            const post = registro.get(articulo.id);

            const botonComentar = evento.target.closest("[data-comentar]");
            if (botonComentar) {
                const seccion = articulo.querySelector(".post-comentarios");
                const visible = seccion.classList.toggle("oculto") === false;
                botonComentar.setAttribute("aria-expanded", visible);
                if (visible) {
                    seccion.querySelector("input").focus();
                }
                return;
            }

            const botonCompartir = evento.target.closest("[data-compartir]");
            if (botonCompartir) {
                copiarEnlace(botonCompartir, post.enlace);
                return;
            }

            const botonOpciones = evento.target.closest("[data-opciones-post]");
            if (botonOpciones) {
                const contenedor = botonOpciones.parentElement;
                const existente = contenedor.querySelector(".menu-opciones");
                if (existente) {
                    existente.remove();
                    botonOpciones.setAttribute("aria-expanded", "false");
                    return;
                }
                const menu = document.createElement("div");
                menu.className = "menu-opciones";
                menu.innerHTML = `<button type="button" class="boton-peligro" data-eliminar-post>Eliminar publicación</button>`;
                contenedor.appendChild(menu);
                botonOpciones.setAttribute("aria-expanded", "true");
                return;
            }

            const botonEliminar = evento.target.closest("[data-eliminar-post]");
            if (botonEliminar) {
                if (botonEliminar.dataset.confirmar !== "si") {
                    botonEliminar.dataset.confirmar = "si";
                    botonEliminar.textContent = "¿Seguro? Toca otra vez";
                    return;
                }
                posts.splice(posts.indexOf(post), 1);
                guardarPosts(posts);
                pintarPosts();
            }
        });

        lista.addEventListener("submit", (evento) => {
            evento.preventDefault();
            const articulo = evento.target.closest(".post");
            const post = registro.get(articulo.id);
            const campo = evento.target.querySelector("input");
            const texto = campo.value.trim();
            if (texto === "") {
                return;
            }
            post.comentarios.push({ autor: usuario.nombre, texto });
            if (!guardarPosts(posts)) {
                post.comentarios.pop();
                mostrarTag(evento.target, "No se pudo guardar el comentario");
                return;
            }
            campo.value = "";
            articulo.querySelector(".post-comentarios ul").innerHTML = post.generarComentarios();
            articulo.querySelector("[data-comentar] span").textContent = post.textoComentarios();
        });

        const listaCreadores = document.querySelector("#lista-creadores");

        function pintarCreadores() {
            const siguiendo = leer("siguiendo", []);
            listaCreadores.innerHTML = datos.creadores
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

        listaCreadores.addEventListener("click", (evento) => {
            const boton = evento.target.closest("[data-seguir]");
            if (boton) {
                alternarEnLista("siguiendo", boton.dataset.seguir);
                pintarCreadores();
            }
        });

        const listaEventos = document.querySelector("#lista-eventos");

        function pintarEventos() {
            const asistire = leer("asistire", []);
            listaEventos.innerHTML = datos.eventos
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

        listaEventos.addEventListener("click", (evento) => {
            const boton = evento.target.closest("[data-asistir]");
            if (boton) {
                alternarEnLista("asistire", boton.dataset.asistir);
                pintarEventos();
            }
        });

        marcarCategoria("Todas");
        pintarPosts();
        pintarCreadores();
        pintarEventos();

        const destacado = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
        if (destacado && destacado.classList.contains("post")) {
            destacado.classList.add("resaltado");
            destacado.scrollIntoView({ block: "center" });
        }
    }

    iniciarMenu();
    iniciarCabecera();
    iniciarNewsletter();

    let datos;
    try {
        datos = await cargarDatos();
    } catch (error) {
        console.error(error);
        document.querySelector("main").innerHTML = `<div class="contenedor seccion"><p class="vacio">No se pudieron cargar los datos. Abre el sitio con Live Server para que funcione.</p></div>`;
        return;
    }

    const usuario = obtenerUsuario(datos);
    const recursos = datos.recursos.map((datosRecurso) => new Recurso(datosRecurso));

    iniciarNotificaciones(datos.notificaciones);
    iniciarBotonesGlobales();

    if (pagina === "inicio") {
        iniciarInicio(datos, recursos);
    } else if (pagina === "explorar") {
        iniciarExplorar(recursos);
    } else if (pagina === "recurso") {
        iniciarRecurso(recursos, usuario);
    } else if (pagina === "proyecto") {
        iniciarProyecto(datos);
    } else if (pagina === "perfil") {
        iniciarPerfil(datos, recursos, usuario);
    } else if (pagina === "comunidad") {
        iniciarComunidad(datos, usuario);
    }

    pintarAvatares(usuario);
});
