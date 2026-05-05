class CarruselCantabria {
    constructor(contenedorElemento) {
        this.contenedor = $(contenedorElemento);
        // Requirement: "Las imágenes son archivos locales ubicados en la carpeta 'multimedia'"
        // Requirement: "Una de las imágenes debe ser el mapa de situación de la provincia"
        this.imagenes = [
            { src: "multimedia/mapa.jpg", desc: "Mapa de situación de Cantabria" },
            { src: "multimedia/santander.jpg", desc: "Bahía de Santander y Palacio de la Magdalena" },
            { src: "multimedia/picos_europa.jpg", desc: "Picos de Europa - Macizo Central" },
            { src: "multimedia/comillas.jpg", desc: "El Capricho de Gaudí en Comillas" },
            { src: "multimedia/santillana.jpg", desc: "Colegiata de Santillana del Mar" }
        ];
        this.indiceActual = 0;
        this.timer = null;
        this.init();
    }

    init() {
        const html = `
            <div style="position:relative; width:100%; height:450px; overflow:hidden; border-radius:8px; background-color:#000; box-shadow: 0 10px 20px rgba(0,0,0,0.5);">
                <img src="" alt="Carrusel Cantabria" style="width:100%; height:100%; object-fit:cover; transition: opacity 0.5s ease-in-out;">
                <div style="position:absolute; bottom:0; width:100%; background:rgba(5, 20, 19, 0.8); color:white; padding:15px; text-align:center; font-family:'Montserrat', sans-serif;">
                    <p style="margin:0; font-weight:600; font-size:1.1rem;"></p>
                </div>
                <button type="button" aria-label="Anterior" style="position:absolute; top:50%; left:15px; transform:translateY(-50%); background:rgba(32,163,139,0.9); color:white; border:none; border-radius:50%; width:45px; height:45px; font-size:1.5rem; cursor:pointer; z-index:10; display:flex; align-items:center; justify-content:center; transition: background 0.3s;">&#10094;</button>
                <button type="button" aria-label="Siguiente" style="position:absolute; top:50%; right:15px; transform:translateY(-50%); background:rgba(32,163,139,0.9); color:white; border:none; border-radius:50%; width:45px; height:45px; font-size:1.5rem; cursor:pointer; z-index:10; display:flex; align-items:center; justify-content:center; transition: background 0.3s;">&#10095;</button>
            </div>
        `;

        this.contenedor.html(html);
        this.actualizarUI();

        // Botón anterior
        this.contenedor.find('button').eq(0).on('click', () => {
            this.detener();
            this.cambiarImagen(-1);
            this.iniciarAutoplay();
        });

        // Botón siguiente
        this.contenedor.find('button').eq(1).on('click', () => {
            this.detener();
            this.cambiarImagen(1);
            this.iniciarAutoplay();
        });

        // Hover effect for buttons
        this.contenedor.find('button').hover(
            function() { $(this).css('background', '#34d399'); },
            function() { $(this).css('background', 'rgba(32,163,139,0.9)'); }
        );

        this.iniciarAutoplay();
    }

    iniciarAutoplay() {
        this.timer = setInterval(() => this.cambiarImagen(1), 4000);
    }

    detener() {
        if (this.timer) clearInterval(this.timer);
    }

    cambiarImagen(paso) {
        this.indiceActual = (this.indiceActual + paso + this.imagenes.length) % this.imagenes.length;
        this.actualizarUI();
    }

    actualizarUI() {
        const item = this.imagenes[this.indiceActual];
        const img = this.contenedor.find('img');
        const caption = this.contenedor.find('div > p');

        img.css('opacity', '0.3');
        setTimeout(() => {
            img.attr('src', item.src);
            img.attr('alt', item.desc);
            caption.text(item.desc);
            img.css('opacity', '1');
        }, 300);
    }
}

$(document).ready(() => {
    // Localización estructural: primer article del main, primer div
    const selector = $('main section article:first-of-type div:first-of-type');
    if (selector.length > 0) {
        new CarruselCantabria(selector);
    }
});