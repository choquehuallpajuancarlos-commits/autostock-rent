# AutoStock Rent: borrador IMRyD
## Introducción
Prototipo académico para gestionar una flota de cinco modelos económicos y alquileres diarios, con un asistente local limitado al negocio.
## Métodos
Vue 3/Vite (5173), Nginx (8080), API Express (3000), almacenamiento JSON local y Ollama (11434). La tarifa diaria por modelo se multiplica por los días; el cambio interno es 1 USD = 10 Bs. La flota inicial contiene cinco unidades por modelo.
## Resultados
Completar con capturas reales de MiniOS: flota de 25 unidades, alta de alquiler, prevención de duplicados, devolución, CRUD, cotizaciones en ambas monedas, rechazo de temas externos, pruebas y acceso 5173/8080 desde Windows. No declarar pruebas no ejecutadas.
## Discusión
El asistente local clasifica consultas y el servidor genera respuestas deterministas basadas en la flota. La aplicación no procesa pagos ni agenda reservas futuras; el prototipo utiliza datos ilustrativos y no tiene autenticación. Evaluar latencia con el modelo real y el equipo disponible.
