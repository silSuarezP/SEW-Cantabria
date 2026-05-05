class NoticiasCantabria {
    constructor(selector) {
        this.contenedor = $(selector);
        // Usamos codetabs como proxy más estable para evitar errores 522 de AllOrigins
        // Canal 281 es el RSS válido de Europa Press Cantabria (XML)
        this.rssUrl = 'https://www.europapress.es/rss/rss.aspx?ch=281';
        this.apiUrl = 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(this.rssUrl);
        this.init();
    }

    init() {
        this.contenedor.html('<p>Cargando últimas noticias de Cantabria...</p>');
        this.cargarNoticias();
    }

    cargarNoticias() {
        $.ajax({
            url: this.apiUrl,
            method: 'GET',
            dataType: 'text', // Codetabs devuelve el texto plano del RSS
            success: (data) => {
                try {
                    const parser = new DOMParser();
                    const xml = parser.parseFromString(data, "text/xml");

                    // Comprobar errores de parseo
                    const parseError = xml.getElementsByTagName("parsererror");
                    if (parseError.length > 0) {
                        throw new Error("Error en el formato del RSS recibido");
                    }

                    const items = $(xml).find("item");
                    const noticias = [];

                    items.each(function () {
                        noticias.push({
                            title: $(this).find("title").text(),
                            link: $(this).find("link").text(),
                            pubDate: $(this).find("pubDate").text()
                        });
                    });

                    this.mostrarNoticias(noticias);
                } catch (e) {
                    this.mostrarError(e.message);
                }
            },
            error: (xhr, status, error) => {
                this.mostrarError(error || status);
            }
        });
    }

    mostrarNoticias(noticias) {
        if (!noticias || noticias.length === 0) {
            return this.mostrarError("No se encontraron noticias recientes.");
        }

        this.contenedor.empty();
        const lista = $('<ul>').css({
            'list-style-type': 'none',
            'padding': '0',
            'margin': '0'
        });

        // Mostrar un máximo de 5 noticias
        const maxNoticias = Math.min(5, noticias.length);
        for (let i = 0; i < maxNoticias; i++) {
            const item = noticias[i];

            const li = $('<li>').css({
                'background-color': '#0f3b39',
                'margin-bottom': '1rem',
                'padding': '1rem',
                'border-radius': '6px',
                'border-left': '4px solid #34d399',
                'box-shadow': '0 2px 5px rgba(0,0,0,0.2)',
                'transition': 'transform 0.2s ease'
            });

            const tituloLink = $('<a>').attr({
                'href': item.link,
                'target': '_blank'
            }).text(item.title).css({
                'text-decoration': 'none',
                'color': '#ffffff',
                'font-weight': 'bold',
                'font-size': '1.1rem'
            });

            const titulo = $('<h3>').css({ 'margin-top': '0', 'margin-bottom': '0.5rem' }).append(tituloLink);

            // Formatear fecha
            let strFecha = item.pubDate;
            try {
                const dateObj = new Date(item.pubDate);
                if (!isNaN(dateObj.getTime())) {
                    strFecha = dateObj.toLocaleString('es-ES', { 
                        day: '2-digit', 
                        month: '2-digit', 
                        year: 'numeric', 
                        hour: '2-digit', 
                        minute: '2-digit' 
                    });
                }
            } catch(e) {}

            const fechaInfo = $('<p>').html(`<strong>Publicado:</strong> ${strFecha}`).css({
                'color': '#9ca3af',
                'margin': '0',
                'font-size': '0.9rem'
            });

            li.append(titulo, fechaInfo);
            lista.append(li);
        }

        this.contenedor.append(lista);
    }

    mostrarError(err) {
        this.contenedor.html(`<p style="color:#ef4444; font-weight:bold;">Error: ${err || "No se pudieron cargar las noticias"}.</p>`);
        console.error("Error cargando noticias de Cantabria:", err);
    }
}

$(document).ready(() => {
    // Ubicación estructural: segundo article > primer div
    const contenedorNoticias = $('main section article:nth-of-type(2) div:first-of-type');
    if (contenedorNoticias.length > 0) {
        new NoticiasCantabria(contenedorNoticias);
    }
});
