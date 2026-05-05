class GestorRutasCantabria {
    constructor() {
        this.contenedor = $('main section article');
        this.xmlUrl = 'xml/rutas.xml';
        this.init();
    }

    init() {
        this.contenedor.html('<p>Cargando información interactiva de rutas turísticas...</p>');
        $.ajax({
            type: "GET",
            url: this.xmlUrl,
            dataType: "xml",
            success: (xml) => this.procesarXML(xml),
            error: (err) => this.mostrarError(err)
        });
    }

    // Método auxiliar para buscar nodos independientemente del prefijo de namespace
    buscarNodo(ctx, nombreEtiqueta) {
        return $(ctx).find('*').filter(function () {
            const nodeName = this.nodeName.toLowerCase();
            return nodeName === nombreEtiqueta || nodeName.endsWith(`:${nombreEtiqueta}`);
        });
    }

    procesarXML(xml) {
        this.contenedor.empty();

        const rutas = this.buscarNodo(xml, 'ruta');

        if (rutas.length === 0) {
            this.contenedor.html('<p>No se encontraron rutas en el catálogo XML.</p>');
            return;
        }

        rutas.each((i, rutaNode) => {
            const $ruta = $(rutaNode);

            const nombre = this.buscarNodo($ruta, 'nombre').first().text();
            const tipo = this.buscarNodo($ruta, 'tipo').first().text();
            const duracion = this.buscarNodo($ruta, 'duracion').first().text();
            const descripcion = this.buscarNodo($ruta, 'descripcion').first().text();
            const recomendacion = this.buscarNodo($ruta, 'recomendacion').first().text();
            const agencia = this.buscarNodo($ruta, 'agencia').first().text();

            // Planimetria y altimetria (rutas generadas por python)
            const kmlFile = this.buscarNodo($ruta, 'planimetria').first().text();
            const svgFile = this.buscarNodo($ruta, 'altimetria').first().text();

            // Creación de DOM
            const rutaDiv = $('<div>').css({
                'background-color': '#0a2524',
                'border': '1px solid #1a5c58',
                'padding': '1.5rem',
                'margin-bottom': '2.5rem',
                'border-radius': '8px',
                'box-shadow': '0 4px 6px rgba(0,0,0,0.3)'
            });

            rutaDiv.append(`<h3 style="color:#34d399; font-size:1.8rem; margin-top:0;">${nombre}</h3>`);

            const infoGrid = $('<div>').css({
                'display': 'grid',
                'grid-template-columns': '1fr',
                'gap': '1rem',
                'margin-bottom': '1rem',
                'background-color': '#0f3b39',
                'padding': '1rem',
                'border-radius': '6px'
            });
            infoGrid.append(`<p style="margin:0;"><strong>Tipo:</strong> ${tipo}</p>`);
            infoGrid.append(`<p style="margin:0;"><strong>Duración:</strong> ${duracion}</p>`);
            infoGrid.append(`<p style="margin:0;"><strong>Agencia:</strong> ${agencia}</p>`);
            infoGrid.append(`<p style="margin:0; color:#4ade80;"><strong>Recomendación:</strong> ${recomendacion}/10</p>`);

            rutaDiv.append(infoGrid);
            rutaDiv.append(`<p style="font-size:1.1rem; line-height:1.6;">${descripcion}</p>`);

            rutaDiv.append(`<h4 style="color:#38bdf8; border-bottom:1px solid #1a5c58; padding-bottom:0.5rem;">Cartografía Dinámica</h4>`);

            // Contenedor para Mapa
            // OpenLayers permite pasar un elemento HTML en la propiedad target, sin necesitar un String como ID
            const mapContainer = $('<div>').css({
                'width': '100%',
                'height': '400px',
                'border': '2px solid #20a38b',
                'border-radius': '8px',
                'background-color': '#e5e7eb'
            });
            rutaDiv.append(mapContainer);

            // Contenedor para SVG Altimetria
            rutaDiv.append(`<h4 style="color:#38bdf8; border-bottom:1px solid #1a5c58; padding-bottom:0.5rem; margin-top:1.5rem;">Perfil de Elevación</h4>`);
            const svgContainer = $('<div>').css({
                'width': '100%',
                'background-color': '#ffffff', // Fondo oscuro no vale si el SVG tiene ejes negros, lo ponemos blanco o gris muy claro
                'border-radius': '8px',
                'padding': '1rem',
                'overflow-x': 'auto',
                'box-sizing': 'border-box'
            });
            rutaDiv.append(svgContainer);

            this.contenedor.append(rutaDiv);

            // Usamos setTimeout para asegurar que el div contenedor del mapa está ya en el DOM
            setTimeout(() => {
                // Pasamos el Elemento DOM puro nativo contenedor
                this.renderizarMapaOpenLayers(mapContainer[0], `xml/${kmlFile}`);
            }, 200);

            // Cargar y mostrar SVG directamente en línea
            $.get(`xml/${svgFile}`, (svgData) => {
                const svgNode = svgData.documentElement || svgData; // Depende de la versión/navegador parseando XML
                $(svgNode).css({ 'width': '100%', 'height': 'auto', 'max-height': '400px' });
                svgContainer.append(svgNode);
            }, 'xml').fail(() => {
                svgContainer.html('<p style="color:red;">Error al cargar la altimetría SVG. ¿Ejecutaste el script de Python?</p>');
            });
        });
    }

    renderizarMapaOpenLayers(targetElement, kmlUrl) {
        // Inicializar el SDK de OpenLayers incrustado en rutas.html
        if (typeof ol === 'undefined') {
            console.error("OpenLayers no está cargado.");
            return;
        }

        const map = new ol.Map({
            target: targetElement,
            layers: [
                new ol.layer.Tile({
                    source: new ol.source.OSM()
                })
            ],
            view: new ol.View({
                center: ol.proj.fromLonLat([-3.8, 43.3]),
                zoom: 9
            })
        });

        // Capa KML
        const kmlLayer = new ol.layer.Vector({
            source: new ol.source.Vector({
                url: kmlUrl,
                format: new ol.format.KML({
                    extractStyles: true
                })
            }),
            style: new ol.style.Style({
                stroke: new ol.style.Stroke({
                    color: '#ff2200',
                    width: 4
                })
            })
        });

        map.addLayer(kmlLayer);

        // Hacer zoom para abarcar toda la ruta cuando el KML se cargue
        const source = kmlLayer.getSource();
        source.on('change', function (e) {
            if (source.getState() === 'ready') {
                const extent = source.getExtent();
                // Si el extent es válido, hacer zoom ('infinity' significa extent inválido)
                if (extent[0] !== Infinity && extent[0] !== -Infinity) {
                    map.getView().fit(extent, {
                        padding: [40, 40, 40, 40],
                        maxZoom: 15,
                        duration: 1000
                    });
                }
            }
        });
    }

    mostrarError(err) {
        this.contenedor.html('<div style="background:#ef4444; color:white; padding:1rem; border-radius:8px;"><h3>Error Crítico</h3><p>No se pudo cargar o procesar el catálogo de rutas XML.</p></div>');
        console.error("Error XML en rutas:", err);
    }
}

$(document).ready(() => {
    new GestorRutasCantabria();
});
