# AutoStock Rent

## 1. Prerrequisitos

Antes de descargar e instalar el proyecto, el equipo debe contar con:

- GNU/Linux, preferentemente MiniOS o Debian.
- Node.js 22 o superior.
- npm.
- Git.
- Nginx.
- Ollama.
- Un modelo de IA instalado en Ollama.
- Acceso a Internet para descargar las dependencias.
- Permisos sudo.
- Herramientas curl y unzip.

### Verificación del entorno

```bash
node -v
npm -v
git --version
nginx -v
ollama --version
ollama list
```

### Modelos de Ollama

| Modelo | Tamaño | Uso |
|---|---:|---|
| carlos:latest | 986 MB | Modelo principal verificado |
| qwen2.5-coder:1.5b | 986 MB | Modelo alternativo |

El proyecto está configurado de forma predeterminada para utilizar
carlos:latest mediante Ollama local.

En otros equipos se puede instalar el modelo alternativo:

    ollama pull qwen2.5-coder:1.5b

Para utilizarlo, configurar OLLAMA_MODEL=qwen2.5-coder:1.5b
en el archivo server/.env y verificar sus respuestas.

## 2. Descripción del proyecto

AutoStock Rent es una aplicación web para la gestión de alquiler de
vehículos, desarrollada con Vue, Node.js, Express, Nginx y Ollama.

Permite administrar una flota, consultar la disponibilidad de vehículos,
registrar alquileres, calcular importes por día y gestionar devoluciones.

Incluye un asistente inteligente local especializado exclusivamente
en las operaciones y servicios de alquiler vehicular.

## 3. Catálogo inicial

| Marca | Modelo | Unidades | USD/día | Bs/día |
|---|---|---:|---:|---:|
| Suzuki | Alto | 5 | 18 | 180 |
| Kia | Picanto | 5 | 20 | 200 |
| Hyundai | Grand i10 | 5 | 22 | 220 |
| Suzuki | Swift | 5 | 25 | 250 |
| Toyota | Yaris | 5 | 28 | 280 |
| Total | | 25 | | |

Tipo de cambio interno fijo: 1 USD = 10 Bs.

Los vehículos y las tarifas son datos de demostración académica.

## 4. Funcionalidades

- Registro, consulta, edición y eliminación de vehículos (CRUD).
- Gestión de 25 unidades distribuidas en cinco modelos.
- Registro de alquileres y devoluciones.
- Control de disponibilidad y mantenimiento.
- Cálculo de tarifas según los días de alquiler.
- Conversión automática entre dólares y bolivianos.
- Historial de alquileres.
- Búsqueda, filtros y exportación CSV.
- Modo claro y oscuro.
- Diseño adaptable a diferentes tamaños de pantalla.
- Asistente inteligente mediante Ollama.
- Recomendaciones de vehículos según presupuesto.
- Restricción temática de las respuestas de IA.
- Persistencia local de los datos.

## 5. Tecnologías y arquitectura

| Tecnología | Función | Puerto |
|---|---|---:|
| Vue y Vite | Interfaz de usuario | 5173 |
| Nginx | Servidor web y proxy inverso | 8080 |
| Node.js y Express | API REST | 3000 |
| Ollama | Inteligencia artificial local | 11434 |

Vue y Nginx utilizan la misma API REST y comparten los registros
de vehículos y alquileres.

## 6. Instalación en MiniOS

Clonar el repositorio desde GitHub dentro de la carpeta proyectos.

```bash
mkdir -p ~/proyectos
cd ~/proyectos
git clone https://github.com/choquehuallpajuancarlos-commits/autostock-rent.git
cd autostock-rent
```

Verificar que Ollama se encuentre operativo:

```bash
ollama list
```

Ejecutar el instalador:

```bash
bash scripts/instalar-minios.sh
```

Este procedimiento instala las dependencias, ejecuta las pruebas,
compila Vue y configura los servicios mediante systemd y Nginx.

Si no se dispone del modelo carlos:latest, se puede configurar
otro modelo instalado mediante OLLAMA_MODEL en server/.env.

Una opción de modelo local es:

```bash
ollama pull qwen2.5-coder:1.5b
```

## 7. Acceso a la aplicación

Desde la máquina virtual:

- Vue: http://localhost:5173
- Nginx: http://localhost:8080

Desde Windows u otro equipo conectado a una red accesible,
utilizar la dirección IP de la máquina virtual.

Consultar la IP disponible:

```bash
ip -br addr
```

Ejemplo en una red local:

- http://192.168.56.101:5173
- http://192.168.56.101:8080

La dirección IP puede variar según la configuración de red.

## 8. Inteligencia artificial local

El asistente utiliza Ollama para interpretar consultas relacionadas
con AutoStock Rent.

Las respuestas se limitan a:

- Vehículos disponibles.
- Marcas y modelos del catálogo.
- Tarifas diarias.
- Cálculos por duración del alquiler.
- Recomendaciones según presupuesto.
- Funcionalidades del sistema.

La API controla el alcance de las consultas y calcula los importes
utilizando los datos reales del catálogo.

Ejemplos de consultas:

- ¿Cuánto cuesta alquilar un Toyota Yaris por tres días?
- Tengo 600 Bs para tres días, ¿qué autos puedo alquilar?
- ¿Cuántos vehículos están disponibles?

Las preguntas ajenas al dominio del proyecto deben ser rechazadas.

## 9. Pruebas y calidad del software

El proyecto cuenta con 11 pruebas automatizadas.

Se utilizó OpenCode con OpenRouter para ampliar las pruebas
unitarias y mejorar la presentación visual de la aplicación.

Ejecutar las pruebas:

```bash
npm test
```

Compilar Vue:

```bash
npm run build
```

Actualizar Nginx:

```bash
bash scripts/actualizar-nginx.sh
```

Verificar los servidores:

```bash
node scripts/verificar-puertos.mjs 127.0.0.1
```

## 10. Resultados de las pruebas

- 11 pruebas aprobadas.
- 0 pruebas fallidas.
- Compilación de Vue correcta.
- Configuración de Nginx validada.
- Puertos 5173 y 8080 operativos.
- Flota de 25 vehículos verificada.
- Conexión con Ollama local comprobada.

## 11. Consideraciones de seguridad

El sistema es un prototipo académico para redes de confianza.
No deben publicarse credenciales, archivos de configuración
privados ni información personal de clientes.

## 12. Información académica

Estudiante: Juan Carlos Choque Huallpa

Carrera: Ingeniería de Sistemas

Asignatura: Diseño Web II

Docente: Ing. Jared López Leaños

Universidad Privada Domingo Savio

Gestión 2026
