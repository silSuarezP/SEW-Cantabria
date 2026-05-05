// Juego Tipo Test en ECMAScript PURO (sin jQuery)
class JuegoCantabria {
    constructor(contenedorElement) {
        // En lugar de pasar un string selector (que pudiese llevar un ID) pasamos el elemento directamente
        this.contenedor = contenedorElement;
        this.preguntas = [
            {
                pregunta: "¿Qué famoso faro se encuentra descendiendo casi 700 escalones en Santoña?",
                opciones: ["Faro de Cabo Mayor", "Faro de Ajo", "Faro del Caballo", "Faro de Suances", "Faro de Castro Urdiales"],
                correcta: 2
            },
            {
                pregunta: "¿Cuál es el postre tradicional de los valles del Pas elaborado con mantequilla?",
                opciones: ["Corbata", "Polka", "Quesada", "Sobao Pasiego", "Frisuelo"],
                correcta: 3
            },
            {
                pregunta: "¿Qué parque geológico destaca por sus 'Urros' y acantilados?",
                opciones: ["Costa Quebrada", "Parque de Cabárceno", "Picos de Europa", "Reserva del Saja", "Marismas de Santoña"],
                correcta: 0
            },
            {
                pregunta: "¿Qué ingrediente es la base fundamental del Cocido Montañés?",
                opciones: ["Garbanzos", "Lentejas", "Alubia Blanca", "Guisantes", "Habas"],
                correcta: 2
            },
            {
                pregunta: "¿Qué antigua vía ferroviaria se puede recorrer en bicicleta desde Astillero hasta Ontaneda?",
                opciones: ["Vía Verde del Besaya", "Vía Verde del Pas", "Ruta de los Foramontanos", "Senda del Nansa", "Camino Lebaniego"],
                correcta: 1
            },
            {
                pregunta: "¿Cuál es la capital de Cantabria?",
                opciones: ["Torrelavega", "Comillas", "Santander", "Laredo", "Potes"],
                correcta: 2
            },
            {
                pregunta: "¿Qué tipo de fortificación vigila la bahía de Santoña en la ruta del Faro?",
                opciones: ["Castillo de Argüeso", "Fuerte de San Martín", "Torre de Mogrovejo", "Palacio de Sobrellano", "Muralla Vieja"],
                correcta: 1
            },
            {
                pregunta: "¿Cuál de estos lugares es el inicio de la ruta de Costa Quebrada documentada en la web?",
                opciones: ["Playa de Cóbreces", "Playa de Somo", "Playa del Sardinero", "Playa de la Arnia", "Playa de Berria"],
                correcta: 3
            },
            {
                pregunta: "¿Qué valle cántabro es famoso por su Vía Verde de más de 30 km?",
                opciones: ["Valle del Pas", "Valle de Liébana", "Valle del Saja", "Valle de Campoo", "Valle de Cabuérniga"],
                correcta: 0
            },
            {
                pregunta: "¿Qué tipo de plato es el Sorropotún?",
                opciones: ["Un postre dulce", "Una ensalada típica", "Un guiso marinero", "Un asado de carne", "Un tipo de embutido"],
                correcta: 2
            }
        ];
        this.respuestasUsuario = new Array(10).fill(null);
        this.init();
    }

    init() {
        this.renderizarFormulario();
    }

    renderizarFormulario() {
        this.contenedor.innerHTML = '';

        const intro = document.createElement('p');
        intro.textContent = "Responde a las 10 preguntas sobre los recursos turísticos y la gastronomía de Cantabria. Debes responder todas para obtener tu nota.";
        this.contenedor.appendChild(intro);

        const form = document.createElement('form');
        // Identificador de atributo alternativo o nulo. En este caso es mejor referenciarlo después en DOM sin IDs.
        form.setAttribute('name', 'form_juego');

        this.preguntas.forEach((p, idx) => {
            const fieldset = document.createElement('fieldset');
            fieldset.style.marginBottom = "1.5rem";
            fieldset.style.borderColor = "#20a38b";
            fieldset.style.borderRadius = "8px";
            fieldset.style.padding = "1rem";

            const legend = document.createElement('legend');
            legend.style.fontWeight = "bold";
            legend.style.color = "#34d399";
            legend.textContent = `Pregunta ${idx + 1}: ${p.pregunta}`;
            fieldset.appendChild(legend);

            p.opciones.forEach((opcion, optIdx) => {
                const label = document.createElement('label');
                label.style.display = "block";
                label.style.marginBottom = "0.5rem";
                label.style.cursor = "pointer";

                const input = document.createElement('input');
                input.type = "radio";
                input.name = `pregunta_${idx}`;
                input.value = optIdx;

                input.addEventListener('change', (e) => {
                    this.respuestasUsuario[idx] = parseInt(e.target.value);
                });

                label.appendChild(input);
                label.appendChild(document.createTextNode(` ${opcion}`));
                fieldset.appendChild(label);
            });

            form.appendChild(fieldset);
        });

        const btnContainer = document.createElement('div');
        btnContainer.style.textAlign = "center";
        btnContainer.style.marginTop = "2rem";

        const submitBtn = document.createElement('button');
        submitBtn.type = "button";
        submitBtn.textContent = "Evaluar Resultados";
        submitBtn.style.padding = "10px 25px";
        submitBtn.style.fontSize = "1.1rem";
        submitBtn.style.backgroundColor = "#20a38b";
        submitBtn.style.color = "#fff";
        submitBtn.style.border = "none";
        submitBtn.style.borderRadius = "5px";
        submitBtn.style.cursor = "pointer";
        submitBtn.style.fontWeight = "bold";

        submitBtn.addEventListener('click', () => this.evaluar());

        btnContainer.appendChild(submitBtn);
        form.appendChild(btnContainer);

        this.contenedor.appendChild(form);

        const resultadosDiv = document.createElement('div');
        // No usar IDs
        resultadosDiv.setAttribute('name', 'juego_resultados');
        resultadosDiv.style.marginTop = "2rem";
        resultadosDiv.style.textAlign = "center";
        resultadosDiv.style.fontSize = "1.5rem";
        resultadosDiv.style.fontWeight = "bold";
        this.contenedor.appendChild(resultadosDiv);
    }

    evaluar() {
        const fallos = this.respuestasUsuario.includes(null);
        if (fallos) {
            alert("Es obligatorio que respondas a todas las preguntas antes de poder ver la nota.");
            return;
        }

        let puntuacion = 0;
        this.preguntas.forEach((p, idx) => {
            const fieldset = this.contenedor.querySelectorAll('fieldset')[idx];

            // Marcar visualmente
            const radios = fieldset.querySelectorAll('input[type="radio"]');
            radios.forEach((radio, rIdx) => {
                const label = radio.parentElement;
                if (rIdx === p.correcta) {
                    label.style.color = "#4ade80"; // Verde para la correcta
                    label.style.fontWeight = "bold";
                } else if (radio.checked && rIdx !== p.correcta) {
                    label.style.color = "#ef4444"; // Rojo si se equivocó
                    label.style.textDecoration = "line-through";
                } else {
                    label.style.color = "inherit";
                    label.style.fontWeight = "normal";
                    label.style.textDecoration = "none";
                }
                radio.disabled = true; // Deshabilitar inputs tras evaluar
            });

            if (this.respuestasUsuario[idx] === p.correcta) {
                puntuacion++;
            }
        });

        const resDiv = this.contenedor.querySelector('div[name="juego_resultados"]');
        resDiv.innerHTML = `Puntuación Obtenida: <span style="color:${puntuacion >= 5 ? '#4ade80' : '#ef4444'}">${puntuacion} / 10</span>`;

        // Quitar el botón de submit para evitar doble envío
        const submitBtn = this.contenedor.querySelector('button');
        if (submitBtn) {
            submitBtn.style.display = 'none';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Seleccionar estructuralmente el div dentro del primer article
    const contenedor = document.querySelector('main section article:first-of-type div:first-of-type');
    new JuegoCantabria(contenedor);
});
