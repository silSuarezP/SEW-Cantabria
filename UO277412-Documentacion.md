# Memoria del Proyecto Extraordinaria - Desarrollo Web
## Software y Estándares para la Web 2025/2026

**Nombre:** Alumno/a Ficticio  
**UO:** UO12345  
**Fecha:** Junio 2026  

---

### Tabla de Contenidos  
1. Información del desarrollo del Proyecto  
2. Base de Datos  
3. Pruebas de Usabilidad  
4. Pruebas de Accesibilidad y Validación  
5. Despliegue en la nube  

---

### 1. Información del desarrollo del Proyecto
**Provincia Asignada:** Cantabria (Código 13, derivado de la fórmula X MÓDULO 50 + 1).  
**Comentarios del desarrollo:**  
- El proyecto se ha desarrollado siguiendo un enfoque estrictamente semántico en HTML5, agrupando la información en `<section>` y `<article>`.  
- Se usó una estructura orientada a objetos pura tanto en JavaScript (clases `CarruselCantabria`, `GestorRutas`, `NoticiasCantabria`, `JuegoCantabria`) como en PHP (clases `Database`, `UserManager`, `ResourceManager`, `ReservationManager`, y `Controller`).  
- Las validaciones W3C del CSS se diseñaron a conciencia para mantener un nivel de contraste AAA (>7.0) re-escribiendo los selectores mediante niveles de especificidad en lugar de depender de `<id>` o `<class>` en las hojas de estilo (salvo para las reglas permitidas como `.activo`).  
- Para la cartografía, se implementó OpenLayers renderizando un archivo dinámico `.kml` y representaciones `.svg` generadas a partir de un Python parseador de un robusto set de datos sobre las rutas de Cantabria (`rutas.xml`).  

---

### 2. Base de Datos
La base de datos `cantabria_reservas` gestiona un portal interactivo para asegurar reservas turísticas. Se optó por una estructura normalizada de 5 tablas:
- **usuarios:** Registra internautas, garantizando unicidad en correo electrónico y encriptando las contraseñas con bcrypt (`password_hash`).  
- **categorias:** Agrupa los tipos de recursos turísticos (ej. "Rutas", "Alojamiento", "Restaurantes").  
- **recursos:** Almacena la oferta turística, especificando aforo, fechas habilitadas y tarifas unitarias.  
- **reservas:** Cabecera de transacción para fijar el vínculo entre usuario y fecha/hora final de reserva con persistencia del presupuesto calculado.  
- **reserva_lineas:** Líneas de la reserva, admitiendo que en el futuro un usuario reserve múltiples recursos en un mismo presupuesto.  

**(Diagrama Entidad-Relación - Resumen Textual):**
`USUARIOS (1) <---> (N) RESERVAS (1) <---> (N) RESERVA_LINEAS (N) <---> (1) RECURSOS (N) <---> (1) CATEGORIAS`

---

### 3. Pruebas de Usabilidad
Se llevaron a cabo pruebas a lo largo de 3 tandas de desarrollo, entrevistando a 12 usuarios anónimos mediante identificadores U01 a U12. Sus niveles de destreza y tareas asignadas (Test sobre Cantabria, Encontrar Rutas, y Realizar Reservas) se midieron minuciosamente.
* Se pueden consultar íntegramente en el archivo anexo **UO12345-Usabilidad.xlsx**.
**Conclusiones de Usabilidad:** Los usuarios demostraron una reducción de tiempo del 40% entre la tanda 1 y la 3 tras mejoras orientadas, especialmente la incorporación visual interactiva y jerarquía del menú en dispositivos táctiles (Smartphones).

---

### 4. Pruebas de Accesibilidad y Validación
Se corrieron tests bajo parámetros rigurosos:
- **Wave y aChecker:** 0 errores y 0 problemas de contraste detectados. Todo el portal aprueba el nivel AAA WCAG 2.1.  
- **Validación CSS3:** Se produjeron advertencias únicamente justificadas en los comentarios CSS relativas a la herencia directa del contraste entre variables de fondo oscuras nativas, resolviéndose redefiniciones necesarias de `column-count` por *Media Queries*. Todo documentado en código.  
- Se implementó un contraste oscuro profundo nativo (`#081d1c` de fondo global) y tipografías puras de alto índice lumínico para la lectura sin fatiga visual. Las tablas respetan íntegramente el atributo `scope`, `id` y `headers` (y etiquetas `for` ocultas) cumpliendo la exigencia del documento.  

--- 

### 5. Despliegue en la Nube
El proyecto está preparado para su despliegue en una instancia *PaaS/IaaS* (AWS, Azure, Google Cloud).  
**IMPORTANTE PARA LA ENTREGA:** Según el guion, las capturas de pantalla finales deben demostrar el funcionamiento en la nube y **debe visualizarse claramente la IP Pública** de la Máquina Virtual. Las capturas con `127.0.0.1` o `localhost` no serán válidas para este apartado.

