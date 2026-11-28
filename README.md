# 🏙️ San Miguel El Juego

**San Miguel El Juego** es un mundo abierto 3D en tercera persona ambientado en el barrio real de **San Miguel, Buenos Aires**, construido con **Vite + Three.js + Web Audio API** y jugable tanto en **PC** como en **Mobile / iPad**.

- **Web en producción (Netlify):** https://sanmigueleljuego.netlify.app
- **Repositorio:** https://github.com/coco-0223/SanMiguelElJuego
- **Editor de Mapa 2D:** `/editor.html`

---

## 📦 ¿Cuánto pesa el proyecto?

Al ser 100% procedural (geometrías y texturas generadas por código sin archivos `.glb`/`.png` pesados), el juego es **extremadamente liviano**:

| Componente | Peso | Notas |
|---|---:|---|
| **Build de producción (`dist/`)** | **738.25 KB** (**~210 KB** gzip) | Lo único que descarga el navegador al entrar a Netlify (menos que una foto). |
| **Código fuente (`src/` total)** | **738.97 KB** (**440.54 KB** sin legacy) | 34 archivos JS/CSS activos + 1 JSON legacy. |
| **Wrapper Mobile (`mobile/` sin `node_modules`)** | **634.62 KB** | App Expo + íconos/assets. |
| **Dependencias locales (`node_modules/`)** | **220.22 MB** (solo local) | Vite, Three.js y Firebase SDK (nunca se suben a GitHub ni al navegador). |

---

## 📊 Peso de cada módulo (de menor a mayor)

| # | Archivo | Peso | Qué hace |
|---:|---|---:|---|
| 1 | `src/firebase.js` | 0.78 KB | Inicialización de Firebase (`mi-casa-en-orden`) leyendo variables de entorno `VITE_FIREBASE_*`. |
| 2 | `src/timeSystem.js` | 1.68 KB | Reloj acelerado del barrio (Mañana, Tarde, Noche, Madrugada) y avance de horario. |
| 3 | `src/audio.js` | 3.07 KB | Efectos de sonido procedurales con Web Audio API (pasos, acciones, golpes, ambiente). |
| 4 | `src/data/livingWorldData.js` | 3.41 KB | Datos de comercios, precios, horarios y perfiles de vecinos de San Miguel. |
| 5 | `src/skySystem.js` | 4.30 KB | Sol visible con halo, Luna nocturna, 16 nubes low-poly livianas y sombras dinámicas que siguen al jugador. |
| 6 | `src/loot.js` | 4.93 KB | Sistema de ítems recolectables (comida, agua, vendas, madera, sogas, herramientas). |
| 7 | `src/streetLights.js` | 5.69 KB | Alumbrado público en todas las calles y avenidas con pool dinámico de 6 `PointLight` + halos en piso. |
| 8 | `src/buildings/viejoLobo.js` | 7.60 KB | Módulo 3D detallado de **Viejo Lobo Disco Bar** (piedra laja, toldo curvo, mandala, reja y carteles). |
| 9 | `src/redZoneBuilder.js` | 8.41 KB | Terrenos rojos construibles (`lot_norte`, `lot_espana`) para levantar estructuras propias. |
| 10 | `src/npcCharacter.js` | 8.66 KB | Personaje 3D articulado (esqueleto con animaciones `idle`, `walk`, `run`) usado por NPCs y el jugador. |
| 11 | `src/tribulatoVenues.js` | 9.29 KB | Orquestador de los 6 locales del **Corredor Tribulato** (Club Zone, Viejo Lobo, Kataco's, Pierina, Friend/Oh Bahía, Central de Sabores). |
| 12 | `src/simsInteriors.js` | 9.33 KB | Interiores estilo Los Sims con carga por proximidad (*lazy loading* + `dispose()`) y cutaway al abrir la puerta con `E`. |
| 13 | `src/estadioCASM.js` | 9.91 KB | **Estadio Malvinas Argentinas (C.A. San Miguel)**: cancha, 4 tribunas, tablero electrónico `0 - 0`, torres LED y pelota. |
| 14 | `src/kangarooGym.js` | 9.99 KB | **Kangaroo Fight & Fitness** (esquina Tribulato y Rosetti): ring elevado, pesas, cintas y entrenamiento de fuerza. |
| 15 | `src/zombies.js` | 10.94 KB | Sistema opcional de zombies (activable/desactivable con `P`), daño solo por contacto físico. |
| 16 | `src/vehicles.js` | 11.12 KB | Vehículos esculpidos de San Miguel (SUV, Hatchback, Sedán y Colectivos 440 LPGB / 163 Metropol) con física y luces. |
| 17 | `src/rosettiStreet.js` | 11.29 KB | Vereda y fachadas reales de **Calle Rosetti** (asfalto cuarteado, postes con cables, frentes Street View). |
| 18 | `src/buildings/clubZone.js` | 12.20 KB | Módulo 3D detallado de **Club Zone, The Club y Anexo Rojo** (Tribulato 105–169). |
| 19 | `src/architectureKit.js` | 12.38 KB | Kit reutilizable de detalles arquitectónicos (ventanas 3D, balcones, toldos, aires, carteles municipales, semáforos, paradas). |
| 20 | `src/livingWorld.js` | 12.39 KB | 24 vecinos con densidad dinámica según horario, comercios con stock, colisiones sólidas y esquive automático de autos. |
| 21 | `src/sanMiguelLandmarks.js` | 12.50 KB | Landmarks del barrio (Banco Nación, Esquina Turquesa, Rigel/La Fábrica, torres de 5 pisos). |
| 22 | `src/style.css` | 12.55 KB | Estilos del HUD, minimapa, menús, controles táctiles mobile y modales. |
| 23 | `src/sanMiguelBlock.js` | 13.43 KB | Trazado vial real de San Miguel (Roca y España curvas, Tribulato mano única, 8 calles transversales y funciones exactas de vereda/curva). |
| 24 | `src/footballMatch.js` | 13.77 KB | Partido de fútbol **7 vs 7 en vivo** (San Miguel vs Visitante), IA por equipos, modo jugador, pase/tiro/entrada y barra de correr. |
| 25 | `src/houses.js` | 13.96 KB | **Rosetti 1819 (Tu Casa)** y casas detalladas del barrio (se ocultan automáticamente si les ponés un edificio encima desde el Editor 2D). |
| 26 | `src/ui.js` | 14.10 KB | HUD principal, minimapa GPS rotativo, notificaciones, guía en vivo y barras de estado. |
| 27 | `src/osmMap.js` | 15.78 KB | *(Legacy)* Antiguo importador de OpenStreetMap (no activo). |
| 28 | `src/editor.js` | 17.05 KB | **Editor de Mapa 2D** con mapa real, veredas exactas, Drag & Drop, rotación `R` e Imán (`SHIFT`) paralelo a calles curvas. |
| 29 | `src/building.js` | 17.93 KB | Construcción táctica (puentes entre árboles/techos, escaleras, barricadas, trampas, recolectores de lluvia). |
| 30 | `src/player.js` | 17.98 KB | Controlador del jugador 3D (caminar, correr con `Shift`, saltar, trepar árboles, cámara en 3ra persona y detección de colisiones). |
| 31 | `src/world.js` | 18.00 KB | Ensamblador general del mundo, bosque norte, colisionadores y streamers. |
| 32 | `src/rocioCarniceria.js` | 26.79 KB | **Rocío Carnicería & Granja** completa e ingresable (mostradores, precios, carbón, huevos y loot). |
| 33 | `src/iconicBuildings.js` | 40.18 KB | Los 5 edificios icónicos (**Catedral con interior caminable**, **Casa Municipal**, **Hospital Larcade**, **Estación San Miguel** con tren y **Colegio C.A.S.M.**). |
| 34 | `src/main.js` | 49.15 KB | Bucle principal del juego, controles PC/Mobile, cámara de autos, modal Reloj/Clima (`T`) y modo Partido de Fútbol. |
| 35 | `src/data/sanMiguel.json` | 298.43 KB | *(Legacy)* Snapshot viejo de calles OSM (no usado en el build). |

---

## ✨ Características Principales

- **Mapa real de San Miguel:** Centrado en **Rosetti 1819**, entre **Julio A. Roca**, **Calle España** (con su curva real al sur de Malnatti) y **Av. Concejal Tribulato** (doble ancho, mano única), desde **Dorrego** (y el Bosque al norte) hasta **Serrano**.
- **Edificios Icónicos y Locales Reales:** Catedral Santuario San Miguel Arcángel (con interior completo caminable), Casa Municipal (con banderas animadas), Hospital Larcade (con ambulancia y balizas), Estación San Miguel (Línea San Martín con tren en movimiento), Colegio C.A.S.M., Rocío Carnicería & Granja, Kangaroo Gym, Club Zone & The Club, Viejo Lobo, Kataco's, Pierina, Friend & Oh Bahía y Central de Sabores.
- **Estadio Malvinas Argentinas + Fútbol 7 vs 7:** Partido en vivo entre San Miguel (Verde) y Visitante (Azul). Al pisar el césped podés sumarte a jugar con controles dedicados (Pase, Patear al arco, Entrada y barra de correr).
- **Vehículos Conducibles:** Autos estacionados y colectivos (440 LPGB / 163 Metropol) con cámara de seguimiento automática, luces (`L`), balizas (`X`), freno (`Espacio`) y NPCs que esquivan los autos automáticamente.
- **Reloj, Clima y Cielo Dinámico (`T`):** Editor en vivo de hora y clima (Despejado / Lluvia), Sol y Luna visibles, nubes low-poly, sombras dinámicas que siguen al jugador y alumbrado público automático de noche.
- **Editor de Mapa 2D (`/editor.html`):** Arrastrá y rotá (`R`) cualquier edificio icónico sobre el mapa real; manteniendo **`SHIFT`** se activa el imán que los pega paralelos a la vereda (incluso en calles curvas) y oculta automáticamente las casas genéricas que queden debajo.
- **Controles PC y Mobile/iPad:** Joystick flotante izquierdo, cámara deslizando arriba a la derecha y pad de gestos abajo a la derecha (Tap = Saltar/Pase, Arriba = `E`/Patear, Derecha = Construir, Abajo = Acción/Entrada), sin zoom accidental.

---

## 🎮 Controles Rápidos (PC)

- **`WASD` + `Shift`:** Moverse / Correr
- **`Espacio`:** Saltar *(en partido: Pase)*
- **`E`:** Interactuar / Subir-bajar de autos / Abrir puertas *(en partido: Patear al arco)*
- **`Click`:** Acción principal *(en partido: Entrada / Quite)*
- **`T`:** Abrir editor de **Reloj y Clima**
- **`B`:** Menú de construcción
- **`P`:** Activar / desactivar zombies
- **`L` / `X`:** Luces / Balizas del auto

---

## 🛠️ Comandos de Desarrollo

```bash
npm install          # Instalar dependencias
npm run dev          # Levantar servidor local (http://localhost:5173)
npm run build        # Compilar versión de producción en dist/
```
