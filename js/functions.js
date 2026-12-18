/* Variables */
const pagina = document.body.dataset.pagina;
const navbar = document.querySelector('.navbar');
const IMAGEN_BASE = 'img/fondo.png';
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];


/* Ayudantes */
const leer = (clave, valorInicial) => {
    try {
        const guardado = localStorage.getItem(`starlix-${clave}`);
        return guardado ? JSON.parse(guardado) : valorInicial;
    } catch (error) {
        return valorInicial;
    }
};

const guardar = (clave, valor) => {
    try {
        localStorage.setItem(`starlix-${clave}`, JSON.stringify(valor));
        return true;
    } catch (error) {
        mostrarAviso('No hay espacio para guardar');
        return false;
    }
};

const estaEnLista = (clave, id) => leer(clave, []).includes(id);

const alternarEnLista = (clave, id) => {
    const lista = leer(clave, []);
    const estaba = lista.includes(id);
    guardar(clave, estaba ? lista.filter((otro) => otro !== id) : [...lista, id]);
    return !estaba;
};

// Evita que el texto escrito se lea como HTML
const escapar = (texto) => String(texto)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const sinTildes = (texto) => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const plural = (cantidad, singular, varios) => `${cantidad} ${cantidad === 1 ? singular : varios}`;

const formatearNumero = (numero) => numero >= 1000 ? `${(numero / 1000).toFixed(1).replace('.0', '')}k` : String(numero);

const sumarPrecios = (materiales) => materiales.reduce((suma, material) => suma + material.precio, 0);

const tiempoRelativo = (fecha) => {
    const minutos = Math.round((Date.now() - new Date(fecha)) / 60000);
    if (minutos < 1) return 'ahora';
    if (minutos < 60) return `hace ${minutos} min`;

    const horas = Math.round(minutos / 60);
    if (horas < 24) return `hace ${horas} h`;

    const dias = Math.round(horas / 24);
    return dias === 1 ? 'ayer' : `hace ${dias} días`;
};

let temporizadorAviso;
const mostrarAviso = (texto) => {
    let aviso = document.querySelector('.aviso');
    if (!aviso) {
        aviso = document.createElement('p');
        aviso.className = 'aviso';
        aviso.setAttribute('role', 'status');
        document.body.appendChild(aviso);
    }
    aviso.textContent = texto;
    aviso.hidden = false;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => { aviso.hidden = true; }, 2500);
};

// Si la foto no carga, muestra fondo.png
const imagenHTML = (src, alt = '') =>
    `<img src="${src || IMAGEN_BASE}" alt="${escapar(alt)}" loading="lazy" onerror="this.onerror=null; this.src='${IMAGEN_BASE}'">`;

const contenidoAvatar = (foto) => foto ? `<img src="${foto}" alt="">` : '<i class="fa-solid fa-user"></i>';
const avatarHTML = (foto) => `<span class="avatar">${contenidoAvatar(foto)}</span>`;

const estrellasHTML = (valor) => {
    let estrellas = '';
    for (let numero = 1; numero <= 5; numero++) {
        estrellas += `<span class="${numero <= Math.round(valor) ? 'llena' : ''}">★</span>`;
    }
    return `<span class="estrellas" role="img" aria-label="Valoración ${valor} de 5">${estrellas}</span>`;
};

// Achica la foto para que quepa en localStorage
const leerImagen = (elemento, ladoMaximo, alCargar) => {
    elemento.addEventListener('change', (evento) => {
        const campo = evento.target;
        const archivo = campo.files && campo.files[0];
        campo.value = '';
        if (!archivo || !archivo.type.startsWith('image/')) return;

        const imagen = new Image();
        imagen.onload = () => {
            const escala = Math.min(1, ladoMaximo / Math.max(imagen.width, imagen.height));
            const lienzo = document.createElement('canvas');
            lienzo.width = Math.round(imagen.width * escala);
            lienzo.height = Math.round(imagen.height * escala);
            lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
            URL.revokeObjectURL(imagen.src);
            alCargar(lienzo.toDataURL('image/jpeg', 0.8));
        };
        imagen.src = URL.createObjectURL(archivo);
    });
};

const crearChips = (contenedor, nombres, alElegir) => {
    contenedor.innerHTML = nombres
        .map((nombre, indice) => `<button type="button" class="chip" data-valor="${escapar(nombre)}" aria-pressed="${indice === 0}">${escapar(nombre)}</button>`)
        .join('');

    contenedor.addEventListener('click', (evento) => {
        const chip = evento.target.closest('.chip');
        if (!chip) return;
        contenedor.querySelectorAll('.chip').forEach((otro) => otro.setAttribute('aria-pressed', otro === chip));
        alElegir(chip.dataset.valor);
    });
};


/* Me gusta y guardar */
const botonLike = (id, likes) => {
    const activo = estaEnLista('megusta', id);
    return `
        <button type="button" class="boton-like" data-like="${id}" data-likes="${likes}" aria-pressed="${activo}" aria-label="Me gusta">
            <i class="${activo ? 'fa-solid' : 'fa-regular'} fa-heart"></i><span>${formatearNumero(likes + (activo ? 1 : 0))}</span>
        </button>`;
};

document.addEventListener('click', (evento) => {
    const like = evento.target.closest('[data-like]');
    if (like) {
        const activo = alternarEnLista('megusta', like.dataset.like);
        // Actualiza todos los botones con el mismo id
        document.querySelectorAll(`[data-like="${like.dataset.like}"]`).forEach((boton) => {
            boton.setAttribute('aria-pressed', activo);
            boton.querySelector('i').className = `${activo ? 'fa-solid' : 'fa-regular'} fa-heart`;
            boton.querySelector('span').textContent = formatearNumero(Number(boton.dataset.likes) + (activo ? 1 : 0));
        });
    }

    const botonGuardar = evento.target.closest('[data-guardar]');
    if (botonGuardar) {
        const activo = alternarEnLista('guardados', botonGuardar.dataset.guardar);
        botonGuardar.setAttribute('aria-pressed', activo);
        botonGuardar.querySelector('i').className = `${activo ? 'fa-solid' : 'fa-regular'} fa-bookmark`;
        mostrarAviso(activo ? 'Guardado' : 'Quitado de guardados');
    }
});


/* Cabecera */
const revisarBarra = () => navbar.classList.toggle('solida', window.scrollY > 40);
window.addEventListener('scroll', revisarBarra);
revisarBarra();

const botonVolver = document.querySelector('.boton-volver');
if (botonVolver) {
    botonVolver.addEventListener('click', (evento) => {
        // Vuelve atrás solo si venimos de Starlix
        if (document.referrer.startsWith(location.origin) && history.length > 1) {
            evento.preventDefault();
            history.back();
        }
    });
}


/* Tarjetas de tutoriales */
const enlaceTutorial = (tutorial) => `tutorial.html?id=${encodeURIComponent(tutorial.id)}`;

const subtituloTutorial = (tutorial) => `${tutorial.pieza || tutorial.tema} · ${tutorial.categoria}`;

const buscarTutorial = (tutoriales) => {
    const id = new URLSearchParams(location.search).get('id');
    return tutoriales.find((tutorial) => tutorial.id === id) || tutoriales[0];
};

const tarjetaTutorial = (tutorial) => `
    <article class="tarjeta">
        <a class="foto tarjeta-imagen" href="${enlaceTutorial(tutorial)}">
            ${imagenHTML(tutorial.imagen, tutorial.titulo)}
            <span class="tarjeta-etiqueta">${escapar(tutorial.tipo)}</span>
        </a>
        ${botonLike(tutorial.id, tutorial.likes)}
        <div class="tarjeta-info">
            ${estrellasHTML(tutorial.valoracion)}
            <h3><a href="${enlaceTutorial(tutorial)}">${escapar(tutorial.personaje)}</a></h3>
            <p>${escapar(subtituloTutorial(tutorial))}</p>
        </div>
    </article>`;

const mostrarPlantilla = (tutorial) => {
    const boton = document.querySelector('#btn-plantilla');
    if (tutorial.plantilla) {
        boton.href = tutorial.plantilla;
        boton.hidden = false;
    }
};


/* Publicaciones */
// Junta los posts guardados con los del JSON
const cargarPosts = (datos) => {
    const guardados = leer('publicaciones', []);
    const ids = guardados.map((post) => post.id);
    const nuevos = datos.publicaciones.filter((post) => !ids.includes(post.id));

    return [...guardados, ...nuevos]
        .map((post) => {
            const original = datos.publicaciones.find((otro) => otro.id === post.id) || {};
            return { ...post, imagen: post.imagen || original.imagen, origen: post.origen || original.origen };
        })
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
};

const guardarPosts = (posts) => guardar('publicaciones', posts);

const comentariosHTML = (comentarios) => comentarios
    .map((comentario) => `<li><strong>${escapar(comentario.autor)}</strong>${escapar(comentario.texto)}</li>`)
    .join('');

const postHTML = (post, usuario) => `
    <article class="caja post" id="${post.id}">
        <header class="post-cabecera">
            ${avatarHTML(post.propio ? usuario.avatar : null)}
            <div>
                <strong>${escapar(post.autor)}</strong>
                <small>${tiempoRelativo(post.fecha)} · <span class="post-categoria">${escapar(post.categoria)}</span></small>
            </div>
            ${post.propio ? '<button type="button" class="boton-icono" data-eliminar aria-label="Eliminar publicación"><i class="fa-solid fa-trash"></i></button>' : ''}
        </header>
        <p class="post-texto">${escapar(post.texto)}</p>
        ${post.imagen ? `<div class="foto post-imagen">${imagenHTML(post.imagen, `Foto publicada por ${post.autor}`)}</div>` : ''}
        <div class="post-acciones">
            ${botonLike(post.id, post.likes)}
            <button type="button" data-comentar aria-expanded="false">
                <i class="fa-regular fa-comment"></i><span>${plural(post.comentarios.length, 'comentario', 'comentarios')}</span>
            </button>
        </div>
        <div class="post-comentarios" hidden>
            <ul>${comentariosHTML(post.comentarios)}</ul>
            <form>
                <input type="text" maxlength="300" placeholder="Escribe un comentario..." aria-label="Escribe un comentario" required>
                <button type="submit" class="boton">Enviar</button>
            </form>
        </div>
    </article>`;

const iniciarAccionesPosts = (lista, posts, usuario, repintar) => {
    lista.addEventListener('click', (evento) => {
        const articulo = evento.target.closest('.post');
        if (!articulo) return;

        const botonComentar = evento.target.closest('[data-comentar]');
        if (botonComentar) {
            const seccion = articulo.querySelector('.post-comentarios');
            seccion.hidden = !seccion.hidden;
            botonComentar.setAttribute('aria-expanded', !seccion.hidden);
            if (!seccion.hidden) seccion.querySelector('input').focus();
        }

        if (evento.target.closest('[data-eliminar]') && confirm('¿Seguro que quieres eliminar esta publicación?')) {
            const post = posts.find((otro) => otro.id === articulo.id);
            posts.splice(posts.indexOf(post), 1);
            guardarPosts(posts);
            repintar();
        }
    });

    lista.addEventListener('submit', (evento) => {
        evento.preventDefault();
        const articulo = evento.target.closest('.post');
        const post = posts.find((otro) => otro.id === articulo.id);
        const campo = evento.target.querySelector('input');
        const texto = campo.value.trim();
        if (texto === '') return;

        post.comentarios.push({ autor: usuario.nombre, texto });
        if (!guardarPosts(posts)) {
            post.comentarios.pop();
            return;
        }
        campo.value = '';
        articulo.querySelector('.post-comentarios ul').innerHTML = comentariosHTML(post.comentarios);
        articulo.querySelector('[data-comentar] span').textContent = plural(post.comentarios.length, 'comentario', 'comentarios');
    });
};


/* Creadores y eventos */
const iniciarCreadores = (creadores) => {
    const lista = document.querySelector('#lista-creadores');

    const pintar = () => {
        lista.innerHTML = creadores
            .map((creador) => {
                const sigue = estaEnLista('siguiendo', creador.id);
                return `
                    <li class="creador">
                        ${avatarHTML()}
                        <div><strong>${escapar(creador.nombre)}</strong><small>${escapar(creador.especialidad)}</small></div>
                        <button type="button" class="boton-seguir" data-seguir="${creador.id}" aria-pressed="${sigue}">${sigue ? 'Siguiendo' : 'Seguir'}</button>
                    </li>`;
            })
            .join('');
    };

    lista.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-seguir]');
        if (boton) {
            alternarEnLista('siguiendo', boton.dataset.seguir);
            pintar();
        }
    });

    pintar();
};

const iniciarEventos = (eventos) => {
    const lista = document.querySelector('#lista-eventos');
    const hoy = new Date().toISOString().slice(0, 10);
    const proximos = eventos
        .filter((evento) => evento.fecha >= hoy)
        .sort((a, b) => a.fecha.localeCompare(b.fecha));

    const pintar = () => {
        if (proximos.length === 0) {
            lista.innerHTML = '<li class="vacio">Por ahora no hay eventos disponibles.</li>';
            return;
        }
        lista.innerHTML = proximos
            .map((evento) => {
                const [, mes, dia] = evento.fecha.split('-').map(Number);
                const voy = estaEnLista('asistire', evento.id);
                return `
                    <li class="evento">
                        <span class="fecha-evento"><strong>${dia}</strong><span>${MESES[mes - 1]}</span></span>
                        <div>
                            <strong>${escapar(evento.titulo)}</strong>
                            <small>${escapar(evento.lugar)}</small>
                            <button type="button" class="boton-seguir" data-asistir="${evento.id}" aria-pressed="${voy}">${voy ? 'Asistiré' : 'Me interesa'}</button>
                        </div>
                    </li>`;
            })
            .join('');
    };

    lista.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-asistir]');
        if (boton) {
            alternarEnLista('asistire', boton.dataset.asistir);
            pintar();
        }
    });

    pintar();
};


/* Inicio */
const iniciarInicio = (datos, usuario) => {
    const feed = document.querySelector('#feed');
    const botonVerMas = document.querySelector('#btn-ver-mas');
    const posts = cargarPosts(datos);
    let categoria = 'Todas';
    let origen = 'Todo';
    let cantidad = 6;

    const pintarFeed = () => {
        const visibles = posts.filter((post) =>
            (categoria === 'Todas' || post.categoria === categoria) && (origen === 'Todo' || post.origen === origen));

        feed.innerHTML = visibles.length === 0
            ? '<p class="vacio">Todavía no hay publicaciones con estos filtros. <a href="perfil.html">¡Sé la primera persona en publicar!</a></p>'
            : visibles.slice(0, cantidad).map((post) => postHTML(post, usuario)).join('');
        botonVerMas.hidden = cantidad >= visibles.length;
    };

    crearChips(document.querySelector('#categorias'), ['Todas', ...datos.categoriasComunidad], (valor) => {
        categoria = valor;
        cantidad = 6;
        pintarFeed();
    });

    crearChips(document.querySelector('#chips-origen'), ['Todo', ...datos.origenesComunidad], (valor) => {
        origen = valor;
        cantidad = 6;
        pintarFeed();
    });

    botonVerMas.addEventListener('click', () => {
        cantidad += 3;
        pintarFeed();
    });

    iniciarAccionesPosts(feed, posts, usuario, pintarFeed);
    pintarFeed();
    iniciarCreadores(datos.creadores);
    iniciarEventos(datos.eventos);
};


/* Tutoriales */
const iniciarTutoriales = (datos) => {
    const principales = datos.tutoriales.filter((tutorial) => tutorial.principal !== false);
    const buscador = document.querySelector('#buscador');
    const resultados = document.querySelector('#resultados');
    const estado = document.querySelector('#estado');
    let categoria = 'Todos';
    let pieza = 'Todas';

    const mostrarResultados = () => {
        const busqueda = sinTildes(buscador.value.trim());
        const filtrados = principales.filter((tutorial) => {
            const texto = sinTildes(`${tutorial.titulo} ${tutorial.personaje} ${tutorial.pieza} ${tutorial.categoria} ${tutorial.tema} ${tutorial.autor}`);
            return (categoria === 'Todos' || tutorial.categoria === categoria)
                && (pieza === 'Todas' || tutorial.pieza === pieza)
                && texto.includes(busqueda);
        });

        resultados.innerHTML = filtrados.map(tarjetaTutorial).join('');
        estado.textContent = filtrados.length === 0
            ? 'No encontramos tutoriales con esa búsqueda. Prueba con otra palabra o elige otro filtro.'
            : plural(filtrados.length, 'tutorial', 'tutoriales');
    };

    crearChips(document.querySelector('#chips-categoria'), ['Todos', 'Anime', 'Videojuegos', 'Series', 'Películas'], (valor) => {
        categoria = valor;
        mostrarResultados();
    });

    const piezas = [...new Set(principales.map((tutorial) => tutorial.pieza))].sort();
    crearChips(document.querySelector('#chips-pieza'), ['Todas', ...piezas], (valor) => {
        pieza = valor;
        mostrarResultados();
    });

    buscador.addEventListener('input', mostrarResultados);

    document.querySelector('#lista-populares').innerHTML = [...principales]
        .sort((a, b) => b.likes - a.likes)
        .slice(0, 5)
        .map((tutorial, indice) => `
            <li>
                <span class="ranking-numero">${indice + 1}</span>
                <a href="${enlaceTutorial(tutorial)}">
                    <strong>${escapar(tutorial.personaje)}</strong>
                    <small>${escapar(subtituloTutorial(tutorial))} · ${formatearNumero(tutorial.likes)} me gusta</small>
                </a>
            </li>`)
        .join('');

    mostrarResultados();
};


/* Tutorial */
const iniciarTutorial = (datos, usuario) => {
    const tutorial = buscarTutorial(datos.tutoriales);

    // Datos principales
    document.title = `Starlix | ${tutorial.titulo}`;
    document.querySelector('#titulo').textContent = tutorial.titulo;
    document.querySelector('#subtitulo').textContent = `${tutorial.tipo} · ${subtituloTutorial(tutorial)}`;
    document.querySelector('#valoracion').innerHTML = `${estrellasHTML(tutorial.valoracion)} ${tutorial.valoracion.toFixed(1)}`;
    document.querySelector('#ficha-poster').innerHTML = imagenHTML(tutorial.imagen, tutorial.titulo);
    document.querySelector('#autor').textContent = tutorial.autor;
    document.querySelector('#personaje').textContent = tutorial.personaje;
    document.querySelector('#categoria').textContent = subtituloTutorial(tutorial);
    document.querySelector('#btn-empezar').href = `elaboracion.html?id=${encodeURIComponent(tutorial.id)}`;
    mostrarPlantilla(tutorial);

    const botonGuardar = document.querySelector('#btn-guardar');
    const guardado = estaEnLista('guardados', tutorial.id);
    botonGuardar.dataset.guardar = tutorial.id;
    botonGuardar.setAttribute('aria-pressed', guardado);
    botonGuardar.querySelector('i').className = `${guardado ? 'fa-solid' : 'fa-regular'} fa-bookmark`;

    // Materiales y pasos
    document.querySelector('#materiales').innerHTML = tutorial.materiales
        .map((material) => `
            <li>
                <i class="fa-solid fa-check"></i>
                <span>${escapar(material.nombre)}</span>
                <strong>${material.precio === 0 ? 'Ya lo tienes' : `Bs ${material.precio}`}</strong>
            </li>`)
        .join('');
    document.querySelector('#total-materiales').textContent = `Bs ${sumarPrecios(tutorial.materiales)}`;

    document.querySelector('#pasos').innerHTML = tutorial.pasos
        .map((paso, indice) => `<li><span class="numero">${indice + 1}</span><p>${escapar(paso)}</p></li>`)
        .join('');

    const botonesPanel = document.querySelectorAll('[data-panel]');
    botonesPanel.forEach((boton) => {
        boton.addEventListener('click', () => {
            const abrir = boton.getAttribute('aria-expanded') !== 'true';
            botonesPanel.forEach((otro) => {
                const activo = abrir && otro === boton;
                otro.setAttribute('aria-expanded', activo);
                document.querySelector(`#${otro.dataset.panel}`).hidden = !activo;
            });
        });
    });

    // Comentarios
    const clave = `comentarios-${tutorial.id}`;
    const formulario = document.querySelector('#form-comentario');
    const campo = document.querySelector('#input-comentario');

    const pintarComentarios = () => {
        const todos = [...leer(clave, [])].reverse().concat(tutorial.comentarios);
        document.querySelector('#total-comentarios').textContent = todos.length;
        document.querySelector('#lista-comentarios').innerHTML = todos
            .map((comentario) => `
                <li>
                    ${avatarHTML(comentario.propio ? usuario.avatar : null)}
                    <div><strong>${escapar(comentario.autor)}</strong><p>${escapar(comentario.texto)}</p></div>
                </li>`)
            .join('');
    };

    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        const texto = campo.value.trim();
        if (texto === '') return;

        const propios = leer(clave, []);
        propios.push({ autor: usuario.nombre, texto, propio: true });
        if (guardar(clave, propios)) {
            campo.value = '';
            pintarComentarios();
        }
    });

    pintarComentarios();

    // Relacionados
    const pista = document.querySelector('#relacionados');
    const relacionados = datos.tutoriales.filter((otro) => otro !== tutorial && otro.grupo === tutorial.grupo);
    pista.innerHTML = relacionados.map(tarjetaTutorial).join('');
    pista.closest('section').hidden = relacionados.length === 0;

    document.querySelector('#flecha-izquierda').addEventListener('click', () => pista.scrollBy({ left: -pista.clientWidth * 0.8 }));
    document.querySelector('#flecha-derecha').addEventListener('click', () => pista.scrollBy({ left: pista.clientWidth * 0.8 }));
};


/* Elaboración */
const iniciarElaboracion = (datos) => {
    const tutorial = buscarTutorial(datos.tutoriales);
    const clave = `elaboracion-${tutorial.id}`;
    const costoTotal = sumarPrecios(tutorial.materiales);

    const estado = {
        pasos: tutorial.pasos.map(() => false),
        materiales: tutorial.materiales.map(() => false),
        presupuesto: costoTotal,
        portada: null,
        avances: [],
        ...leer(clave, {}) // lo guardado reemplaza estos valores
    };
    if (estado.pasos.length !== tutorial.pasos.length) estado.pasos = tutorial.pasos.map(() => false);
    if (estado.materiales.length !== tutorial.materiales.length) estado.materiales = tutorial.materiales.map(() => false);

    const guardarEstado = () => guardar(clave, estado);

    // Textos de la portada
    const personaje = tutorial.personaje.replace(/\s*\(.*\)$/, '');
    document.title = `Starlix | Elaborando ${tutorial.titulo}`;
    document.querySelector('#elab-ceja').textContent = `Estoy elaborando la indumentaria de ${personaje}`;
    document.querySelector('#elab-titulo').textContent = tutorial.titulo;
    document.querySelector('#elab-personaje').textContent = `Personaje: ${tutorial.personaje} · Pieza: ${tutorial.pieza || tutorial.tema}`;
    document.querySelector('#btn-ver-tutorial').href = enlaceTutorial(tutorial);
    mostrarPlantilla(tutorial);

    // Foto del proyecto
    const foto = document.querySelector('#foto-proyecto');
    const pintarFoto = () => {
        const anterior = foto.querySelector('img');
        if (anterior) anterior.remove();
        foto.insertAdjacentHTML('afterbegin', imagenHTML(estado.portada || tutorial.imagen, tutorial.titulo));
    };

    leerImagen(document.querySelector('#input-foto'), 700, (imagen) => {
        const anterior = estado.portada;
        estado.portada = imagen;
        if (guardarEstado()) {
            pintarFoto();
        } else {
            estado.portada = anterior;
        }
    });
    pintarFoto();

    const crearCasilla = (lista, indice, contenido, alCambiar) => {
        const item = document.createElement('li');
        item.innerHTML = `<label class="paso"><input type="checkbox" ${lista[indice] ? 'checked' : ''}>${contenido}</label>`;
        item.querySelector('input').addEventListener('change', (evento) => {
            lista[indice] = evento.target.checked;
            guardarEstado();
            alCambiar();
        });
        return item;
    };

    // Pasos y progreso
    const anillo = document.querySelector('#anillo');
    const pintarProgreso = () => {
        const hechos = estado.pasos.filter(Boolean).length;
        const porcentaje = Math.round((hechos / estado.pasos.length) * 100);
        document.querySelector('#barra-pasos').style.width = `${porcentaje}%`;
        document.querySelector('#porcentaje-barra').textContent = `${porcentaje}%`;
        document.querySelector('#porcentaje-anillo').textContent = `${porcentaje}%`;
        anillo.style.setProperty('--porcentaje', porcentaje);
        document.querySelector('#pasos-texto').textContent = `${hechos} de ${estado.pasos.length} pasos completados`;
        document.querySelector('#felicitacion').hidden = porcentaje !== 100;
    };

    const checklist = document.querySelector('#checklist');
    tutorial.pasos.forEach((paso, indice) => {
        checklist.appendChild(crearCasilla(estado.pasos, indice,
            `<span><strong>Paso ${indice + 1}.</strong> ${escapar(paso)}</span>`, pintarProgreso));
    });
    pintarProgreso();

    // Materiales y presupuesto
    const campoPresupuesto = document.querySelector('#input-presupuesto');
    const barraPresupuesto = document.querySelector('#barra-presupuesto');

    const pintarPresupuesto = () => {
        const gastado = tutorial.materiales.reduce((suma, material, indice) => suma + (estado.materiales[indice] ? material.precio : 0), 0);
        const restante = estado.presupuesto - gastado;
        let porcentaje = gastado > 0 ? 100 : 0;
        if (estado.presupuesto > 0) porcentaje = Math.min(100, Math.round((gastado / estado.presupuesto) * 100));

        document.querySelector('#input-gastado').value = gastado;
        barraPresupuesto.style.width = `${porcentaje}%`;
        barraPresupuesto.classList.toggle('excedido', restante < 0);
        document.querySelector('#presupuesto-texto').textContent = restante >= 0
            ? `Te quedan Bs ${restante} de Bs ${estado.presupuesto}. Costo estimado de esta pieza: Bs ${costoTotal}.`
            : `Te pasaste Bs ${-restante} del presupuesto.`;
    };

    const listaMateriales = document.querySelector('#materiales');
    tutorial.materiales.forEach((material, indice) => {
        const precio = material.precio === 0 ? '<em>Ya lo tienes</em>' : `<strong>Bs ${material.precio}</strong>`;
        listaMateriales.appendChild(crearCasilla(estado.materiales, indice,
            `<span>${escapar(material.nombre)}</span>${precio}`, pintarPresupuesto));
    });

    campoPresupuesto.value = estado.presupuesto;
    campoPresupuesto.addEventListener('input', () => {
        estado.presupuesto = Number(campoPresupuesto.value) || 0;
        guardarEstado();
        pintarPresupuesto();
    });
    pintarPresupuesto();

    // Galería de avances
    const avances = document.querySelector('#avances');
    const pintarAvances = () => {
        avances.innerHTML = estado.avances
            .map((imagen, indice) => `
                <div class="foto avance">
                    ${imagenHTML(imagen, `Avance ${indice + 1}`)}
                    <button type="button" class="boton-eliminar" data-indice="${indice}" aria-label="Eliminar avance ${indice + 1}"><i class="fa-solid fa-xmark"></i></button>
                </div>`)
            .join('') + `
            <label class="agregar-avance">
                <i class="fa-solid fa-plus"></i>Agregar avance
                <input class="input-archivo" type="file" accept="image/*" aria-label="Agregar avance">
            </label>`;
    };

    avances.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-indice]');
        if (boton) {
            estado.avances.splice(Number(boton.dataset.indice), 1);
            guardarEstado();
            pintarAvances();
        }
    });

    leerImagen(avances, 440, (imagen) => {
        estado.avances.push(imagen);
        if (guardarEstado()) {
            pintarAvances();
        } else {
            estado.avances.pop();
        }
    });

    pintarAvances();
};


/* Perfil */
const iniciarPerfil = (datos, usuario) => {
    const posts = cargarPosts(datos);
    const misPosts = () => posts.filter((post) => post.propio);

    // Cabecera del perfil
    const pintarCabecera = () => {
        document.querySelector('#perfil-nombre').textContent = usuario.nombre;
        document.querySelector('#perfil-usuario').textContent = `@${usuario.usuario}`;
        document.querySelector('#perfil-bio').textContent = usuario.bio;
        document.querySelector('#avatar-perfil').innerHTML = contenidoAvatar(usuario.avatar);
        document.querySelector('#total-publicaciones').textContent = misPosts().length;
        document.querySelector('#total-seguidores').textContent = formatearNumero(usuario.seguidores);
        document.querySelector('#total-seguidos').textContent = usuario.seguidos + leer('siguiendo', []).length;
    };

    // Mis publicaciones
    const listaPosts = document.querySelector('#mis-posts');
    const pintarMisPosts = () => {
        listaPosts.innerHTML = misPosts().map((post) => postHTML(post, usuario)).join('');
        document.querySelector('#sin-publicaciones').hidden = misPosts().length > 0;
        pintarCabecera();
    };
    iniciarAccionesPosts(listaPosts, posts, usuario, pintarMisPosts);

    // Editar perfil
    const formPerfil = document.querySelector('#form-perfil');
    const botonEditar = document.querySelector('#btn-editar');
    const campoNombre = document.querySelector('#input-nombre');
    const campoUsuario = document.querySelector('#input-usuario');
    const campoBio = document.querySelector('#input-bio');

    const guardarUsuario = () => guardar('usuario', {
        nombre: usuario.nombre,
        usuario: usuario.usuario,
        bio: usuario.bio,
        avatar: usuario.avatar || null
    });

    const abrirFormulario = (abrir) => {
        formPerfil.hidden = !abrir;
        botonEditar.setAttribute('aria-expanded', abrir);
        if (abrir) {
            campoNombre.value = usuario.nombre;
            campoUsuario.value = usuario.usuario;
            campoBio.value = usuario.bio;
            campoNombre.focus();
        }
    };

    botonEditar.addEventListener('click', () => abrirFormulario(formPerfil.hidden));
    document.querySelector('#btn-cancelar').addEventListener('click', () => abrirFormulario(false));

    formPerfil.addEventListener('submit', (evento) => {
        evento.preventDefault();
        usuario.nombre = campoNombre.value.trim() || usuario.nombre;
        usuario.usuario = campoUsuario.value.trim().replace(/^@/, '') || usuario.usuario;
        usuario.bio = campoBio.value.trim();
        if (guardarUsuario()) {
            abrirFormulario(false);
            pintarCabecera();
            mostrarAviso('Perfil actualizado');
        }
    });

    leerImagen(document.querySelector('#input-avatar'), 240, (imagen) => {
        const anterior = usuario.avatar;
        usuario.avatar = imagen;
        if (guardarUsuario()) {
            pintarMisPosts();
        } else {
            usuario.avatar = anterior;
        }
    });

    // Nueva publicación
    const formPost = document.querySelector('#form-post');
    const botonNueva = document.querySelector('#btn-nueva');
    const campoTexto = document.querySelector('#texto-post');
    const selectCategoria = document.querySelector('#categoria-post');
    const selectOrigen = document.querySelector('#origen-post');
    const vistaPrevia = document.querySelector('#vista-previa');
    let fotoPendiente = null;

    const opciones = (nombres) => nombres.map((nombre) => `<option>${escapar(nombre)}</option>`).join('');
    selectCategoria.innerHTML = opciones(datos.categoriasComunidad);
    selectOrigen.innerHTML = opciones(datos.origenesComunidad);

    const quitarFoto = () => {
        fotoPendiente = null;
        vistaPrevia.hidden = true;
    };

    botonNueva.addEventListener('click', () => {
        formPost.hidden = !formPost.hidden;
        botonNueva.setAttribute('aria-expanded', !formPost.hidden);
        if (!formPost.hidden) campoTexto.focus();
    });

    leerImagen(document.querySelector('#foto-post'), 900, (imagen) => {
        fotoPendiente = imagen;
        document.querySelector('#img-previa').src = imagen;
        vistaPrevia.hidden = false;
    });

    document.querySelector('#btn-quitar-foto').addEventListener('click', quitarFoto);

    formPost.addEventListener('submit', (evento) => {
        evento.preventDefault();
        const texto = campoTexto.value.trim();
        if (texto === '') {
            campoTexto.focus();
            return;
        }

        posts.unshift({
            id: `post-${Date.now()}`,
            autor: usuario.nombre,
            fecha: new Date().toISOString(),
            categoria: selectCategoria.value,
            origen: selectOrigen.value,
            texto,
            imagen: fotoPendiente,
            likes: 0,
            propio: true,
            comentarios: []
        });
        if (!guardarPosts(posts)) {
            posts.shift();
            return;
        }

        campoTexto.value = '';
        quitarFoto();
        formPost.hidden = true;
        botonNueva.setAttribute('aria-expanded', false);
        pintarMisPosts();
        mostrarAviso('¡Publicado!');
    });

    // Pestañas
    const pestanas = document.querySelectorAll('[data-pestana]');
    const panelPublicaciones = document.querySelector('#panel-publicaciones');
    const panelTutoriales = document.querySelector('#panel-tutoriales');

    const cambiarPestana = (nombre) => {
        pestanas.forEach((pestana) => pestana.setAttribute('aria-selected', pestana.dataset.pestana === nombre));
        panelPublicaciones.hidden = nombre !== 'publicaciones';
        panelTutoriales.hidden = nombre === 'publicaciones';
        if (nombre === 'publicaciones') return;

        const ids = leer(nombre, []); // la lista se llama igual que la pestaña
        const tutoriales = datos.tutoriales.filter((tutorial) => ids.includes(tutorial.id));
        const mensaje = nombre === 'guardados' ? 'Todavía no guardaste nada.' : 'Todavía no te gusta ningún tutorial.';

        panelTutoriales.innerHTML = tutoriales.length === 0
            ? `<p class="vacio">${mensaje} <a href="tutoriales.html">Ver tutoriales</a></p>`
            : `<div class="grilla">${tutoriales.map(tarjetaTutorial).join('')}</div>`;
    };

    pestanas.forEach((pestana) => {
        pestana.addEventListener('click', () => cambiarPestana(pestana.dataset.pestana));
    });

    pintarMisPosts();
    const inicial = location.hash.slice(1);
    cambiarPestana(inicial === 'guardados' || inicial === 'megusta' ? inicial : 'publicaciones');
};


/* Tiendas */
const tiendaHTML = (tienda) => {
    const enLinea = tienda.tipo === 'En línea';
    const ubicacion = enLinea
        ? tienda.zona
        : [tienda.calle, `Zona ${tienda.zona}, La Paz`].filter(Boolean).join(' · ');

    return `
        <article class="caja tienda">
            <header class="tienda-cabecera">
                <span class="tienda-icono"><i class="fa-solid ${enLinea ? 'fa-mobile-screen' : 'fa-store'}"></i></span>
                <div>
                    <h3>${escapar(tienda.nombre)}</h3>
                    <p class="tienda-zona"><i class="fa-solid ${enLinea ? 'fa-globe' : 'fa-location-dot'}"></i>${escapar(ubicacion)}</p>
                    <p class="tienda-tipo">${escapar(tienda.tipo)}</p>
                </div>
            </header>

            <p class="tienda-etiqueta">Qué puedes encontrar</p>
            <ul class="tienda-productos">
                ${tienda.vende.map((cosa) => `<li><i class="fa-solid fa-check"></i>${escapar(cosa)}</li>`).join('')}
            </ul>

            <p class="tienda-etiqueta">Precios estimados</p>
            <ul class="tienda-precios">
                ${tienda.precios.map((precio) => `<li><span>${escapar(precio.producto)}</span><strong>Bs ${escapar(precio.precio)}</strong></li>`).join('')}
            </ul>
            <p class="nota">Precios aproximados, pueden variar.</p>
        </article>`;
};

const iniciarTiendas = (datos) => {
    const lista = document.querySelector('#lista-tiendas');

    const pintar = (categoria) => {
        lista.innerHTML = datos.tiendas
            .filter((tienda) => categoria === 'Todas' || tienda.categorias.includes(categoria))
            .map(tiendaHTML)
            .join('');
    };

    crearChips(document.querySelector('#chips-tiendas'), ['Todas', ...datos.categoriasTiendas], pintar);
    pintar('Todas');
};


/* Arranque */
fetch('data/datos.json')
    .then((respuesta) => respuesta.json())
    .then((datos) => {
        const usuario = { ...datos.usuario, ...leer('usuario', {}) };

        if (pagina === 'inicio') iniciarInicio(datos, usuario);
        if (pagina === 'tutoriales') iniciarTutoriales(datos);
        if (pagina === 'tutorial') iniciarTutorial(datos, usuario);
        if (pagina === 'elaboracion') iniciarElaboracion(datos);
        if (pagina === 'perfil') iniciarPerfil(datos, usuario);
        if (pagina === 'tiendas') iniciarTiendas(datos);
        if (pagina === 'eventos') iniciarEventos(datos.eventos);
    })
    .catch((error) => {
        console.error(error);
        document.querySelector('.portada').insertAdjacentHTML('afterend',
            '<div class="contenedor seccion"><p class="vacio">No se pudieron cargar los datos. Abre el sitio con Live Server para que funcione.</p></div>');
    });
