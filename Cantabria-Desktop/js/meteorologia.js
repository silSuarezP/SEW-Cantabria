class MeteorologiaCantabria {
    constructor() {
        // Coordenadas de Santander, Cantabria
        this.lat = 43.4647;
        this.lon = -3.8044;
        this.url = `https://api.open-meteo.com/v1/forecast?latitude=${this.lat}&longitude=${this.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FMadrid`;

        // Elementos DOM relativos
        this.contenedorActual = $('main section article:first-of-type div:first-of-type');
        this.contenedorPrevision = $('main section article:nth-of-type(2) div:first-of-type');

        this.init();
    }

    init() {
        this.contenedorActual.html('<p>Cargando datos meteorológicos locales...</p>');
        this.contenedorPrevision.html('<p>Cargando previsión para 7 días...</p>');
        this.cargarDatos();
    }

    cargarDatos() {
        $.ajax({
            url: this.url,
            method: 'GET',
            dataType: 'json',
            success: (data) => this.procesarDatos(data),
            error: (err) => this.mostrarError(err)
        });
    }

    procesarDatos(data) {
        this.mostrarTiempoActual(data.current);
        this.mostrarPrevisionSemanal(data.daily);
    }

    obtenerDescripcionClima(code) {
        const codigos = {
            0: 'Cielo despejado',
            1: 'Mayormente despejado',
            2: 'Parcialmente nublado',
            3: 'Nublado',
            45: 'Niebla',
            48: 'Niebla con escarcha',
            51: 'Llovizna ligera',
            53: 'Llovizna moderada',
            55: 'Llovizna densa',
            61: 'Lluvia leve',
            63: 'Lluvia moderada',
            65: 'Lluvia fuerte',
            71: 'Nevada ligera',
            73: 'Nevada moderada',
            75: 'Nevada fuerte',
            80: 'Chubascos leves',
            81: 'Chubascos moderados',
            82: 'Chubascos violentos',
            95: 'Tormenta',
            96: 'Tormenta con granizo leve',
            99: 'Tormenta con granizo fuerte'
        };
        return codigos[code] || 'Condición desconocida (' + code + ')';
    }

    mostrarTiempoActual(current) {
        const desc = this.obtenerDescripcionClima(current.weather_code);

        const html = `
            <div style="background-color: #0c3634; padding: 1.5rem; border-radius: 8px; border-left: 5px solid #38bdf8; display:flex; justify-content:space-around; align-items:center; flex-wrap:wrap; text-align:center;">
                <div>
                    <h3 style="margin:0; font-size:2.5rem; color:#4ade80;">${current.temperature_2m}°C</h3>
                    <p style="margin:0; color:#e5e7eb;">${desc}</p>
                </div>
                <div>
                    <p style="margin:5px 0;"><strong>Humedad:</strong> ${current.relative_humidity_2m}%</p>
                    <p style="margin:5px 0;"><strong>Viento:</strong> ${current.wind_speed_10m} km/h</p>
                </div>
            </div>
        `;
        this.contenedorActual.html(html);
    }

    mostrarPrevisionSemanal(daily) {
        const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        let html = '<div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem;">';

        for (let i = 0; i < daily.time.length; i++) {
            const fechaStr = daily.time[i];
            const dateObj = new Date(fechaStr);
            const nombreDia = diasSemana[dateObj.getDay()];

            const maxTemp = daily.temperature_2m_max[i];
            const minTemp = daily.temperature_2m_min[i];
            const precip = daily.precipitation_sum[i];
            const desc = this.obtenerDescripcionClima(daily.weather_code[i]);

            html += `
                <div style="background-color: #0a2524; padding: 1rem; border-radius: 8px; border: 1px solid #1a5c58; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #38bdf8;">${nombreDia}</h4>
                    <p style="margin: 0; font-size: 0.8rem; color: #9ca3af;">${fechaStr.split('-').reverse().join('/')}</p>
                    <p style="margin: 10px 0; font-weight: bold; font-size: 1.2rem;">
                        <span style="color: #f87171;">${maxTemp}°</span> / <span style="color: #60a5fa;">${minTemp}°</span>
                    </p>
                    <p style="margin: 5px 0; font-size: 0.85rem; height: 35px; overflow: hidden;" title="${desc}">${desc}</p>
                    <p style="margin: 0; font-size: 0.8rem; color: #60a5fa;">💧 ${precip} mm</p>
                </div>
            `;
        }

        html += '</div>';
        this.contenedorPrevision.html(html);
    }

    mostrarError(err) {
        this.contenedorActual.html('<p style="color:#ef4444;">Error consultando la API meteorológica.</p>');
        this.contenedorPrevision.html('');
        console.error("Error meteorología:", err);
    }
}

$(document).ready(() => {
    new MeteorologiaCantabria();
});
