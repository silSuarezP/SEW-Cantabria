import xml.etree.ElementTree as ET
import os

def parse_rutas():
    # Cargar XML
    tree = ET.parse('rutas.xml')
    root = tree.getroot()
    ns = {'t': 'http://www.turismocantabria.es/rutas'}
    
    rutas = root.findall('t:ruta', ns)
    
    for i, ruta in enumerate(rutas):
        # Datos generales
        nombre = ruta.find('t:nombre', ns).text
        kml_filename = ruta.find('t:planimetria', ns).text
        svg_filename = ruta.find('t:altimetria', ns).text
        
        # Coordenadas
        coordenadas = []
        
        # Inicio
        inicio = ruta.find('t:coordenadas_inicio', ns)
        if inicio is not None:
            lon = float(inicio.find('t:longitud', ns).text)
            lat = float(inicio.find('t:latitud', ns).text)
            alt = float(inicio.find('t:altitud', ns).text)
            
            coordenadas.append({
                'lon': lon, 'lat': lat, 'alt': alt,
                'distancia': 0.0,
                'nombre': 'Inicio'
            })
        
        # Hitos
        distancia_acumulada = 0.0
        hitos_container = ruta.find('t:hitos', ns)
        if hitos_container is not None:
            hitos = hitos_container.findall('t:hito', ns)
            for hito in hitos:
                h_nombre = hito.find('t:nombre', ns).text
                coord = hito.find('t:coordenadas', ns)
                h_lon = float(coord.find('t:longitud', ns).text)
                h_lat = float(coord.find('t:latitud', ns).text)
                h_alt = float(coord.find('t:altitud', ns).text)
                
                dist_node = hito.find('t:distancia_anterior', ns)
                unidades = dist_node.attrib.get('unidades', 'metros')
                dist = float(dist_node.text)
                
                if unidades.lower() in ['km', 'kilometros', 'kilómetros']:
                    dist *= 1000.0
                    
                distancia_acumulada += dist
                
                coordenadas.append({
                    'lon': h_lon, 'lat': h_lat, 'alt': h_alt,
                    'distancia': distancia_acumulada,
                    'nombre': h_nombre
                })
            
        if kml_filename:
            generar_kml(kml_filename, nombre, coordenadas)
        if svg_filename:
            generar_svg(svg_filename, nombre, coordenadas)

def generar_kml(filename, ruta_nombre, coordenadas):
    kml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    kml += '<kml xmlns="http://www.opengis.net/kml/2.2">\n'
    kml += '  <Document>\n'
    kml += f'    <name>{ruta_nombre}</name>\n'
    kml += '    <Placemark>\n'
    kml += f'      <name>{ruta_nombre}</name>\n'
    kml += '      <LineString>\n'
    kml += '        <extrude>1</extrude>\n'
    kml += '        <tessellate>1</tessellate>\n'
    kml += '        <coordinates>\n'
    for c in coordenadas:
        kml += f"          {c['lon']},{c['lat']},{c['alt']}\n"
    kml += '        </coordinates>\n'
    kml += '      </LineString>\n'
    kml += '    </Placemark>\n'
    kml += '  </Document>\n'
    kml += '</kml>\n'
    
    with open(filename, 'w', encoding='utf-8') as f:
        f.write(kml)
    print(f"Generado KML: {filename}")

def generar_svg(filename, ruta_nombre, coordenadas):
    if not coordenadas:
        return
        
    width = 800
    height = 400
    margin = 50
    
    max_dist = coordenadas[-1]['distancia']
    if max_dist == 0:
        max_dist = 1
        
    alts = [c['alt'] for c in coordenadas]
    min_alt = min(0, min(alts))
    max_alt = max(alts)
    
    if max_alt == min_alt:
        max_alt += 10
        
    def get_x(dist):
        return margin + (dist / max_dist) * (width - 2*margin)
        
    def get_y(alt):
        return height - margin - ((alt - min_alt) / (max_alt - min_alt)) * (height - 2*margin)
        
    svg_points = []
    
    # Cerrar poli-línea: inicio en el fondo izquierdo
    svg_points.append(f"{get_x(0)},{height - margin}")
    
    # Puntos reales
    for c in coordenadas:
        x = get_x(c['distancia'])
        y = get_y(c['alt'])
        svg_points.append(f"{x},{y}")
        
    # Cerrar poli-línea: fin en el fondo derecho, y vuelta al inicio
    svg_points.append(f"{get_x(max_dist)},{height - margin}")
    svg_points.append(f"{get_x(0)},{height - margin}") # Cerrado completo
    
    svg = '<?xml version="1.0" encoding="UTF-8"?>\n'
    svg += f'<svg viewBox="0 0 {width} {height}" xmlns="http://www.w3.org/2000/svg">\n'
    svg += f'  <g>\n'
    svg += f'    <text x="{width/2}" y="30" text-anchor="middle" font-family="Arial" font-size="18" font-weight="bold">Perfil de Elevación: {ruta_nombre}</text>\n'
    
    # Ejes
    svg += f'    <!-- Ejes -->\n'
    svg += f'    <polyline points="{margin},{margin} {margin},{height-margin} {width-margin},{height-margin}" style="fill:none;stroke:black;stroke-width:2" />\n'
    
    # Textos de escala horizontales y verticales (obligatorios según el enunciado)
    svg += f'    <!-- Escala -->\n'
    svg += f'    <text x="{margin-10}" y="{margin}" text-anchor="end" font-family="Arial" font-size="12">{max_alt:.0f} m</text>\n'
    svg += f'    <text x="{margin-10}" y="{height-margin}" text-anchor="end" font-family="Arial" font-size="12">{min_alt:.0f} m</text>\n'
    svg += f'    <text x="{width-margin}" y="{height-margin+20}" text-anchor="middle" font-family="Arial" font-size="12">{max_dist:.0f} m</text>\n'
    svg += f'    <text x="{margin}" y="{height-margin+20}" text-anchor="middle" font-family="Arial" font-size="12">0 m</text>\n'

    # Polilínea principal (cerrada)
    svg += f'    <!-- Polilínea -->\n'
    points_str = " ".join(svg_points)
    svg += f'    <polyline points="{points_str}" style="fill:#38bdf8;stroke:#0a2524;stroke-width:2;opacity:0.7" />\n'
    
    # Puntos de Hitos (obligatorio textos señalando hitos)
    for c in coordenadas:
        x = get_x(c['distancia'])
        y = get_y(c['alt'])
        svg += f'    <circle cx="{x}" cy="{y}" r="4" fill="red" />\n'
        svg += f'    <text x="{x}" y="{y-10}" font-family="Arial" font-size="10" transform="rotate(-45 {x},{y-10})">{c["nombre"]}</text>\n'
        
    svg += f'  </g>\n'
    svg += '</svg>\n'
    
    with open(filename, 'w', encoding='utf-8') as f:
        f.write(svg)
    print(f"Generado SVG: {filename}")

if __name__ == '__main__':
    parse_rutas()
