# CalendarioComponent

Selector: `app-calendario`. Calendario mensual standalone con FullCalendar, locale español,
semana desde el lunes y paleta institucional. Usa las dependencias FullCalendar ya instaladas.

Inputs:

- `eventos`: `EventInput[]`, vacío por defecto. Conserva identificadores, fechas y `extendedProps`.
- `opciones`: `CalendarOptions`, personalizaciones opcionales sobre los valores predeterminados.
  `eventos` y el callback de selección se administran mediante la API del componente.

Output: `evento_seleccionado`, de tipo oficial `EventClickArg`. Incluye `event.id`,
fechas, título y `event.extendedProps`, además del elemento y evento del navegador.
No expone models, consume servicios ni abre modales. El consumidor decide cómo actuar
ante eventos disponibles o agotados.

```html
<app-calendario
  [eventos]="eventosDisponibilidad"
  [opciones]="{ initialDate: '2026-11-01' }"
  (evento_seleccionado)="seleccionar_programacion($event)" />
```

Las clases compatibles `reserva-turno`, `reserva-turno--disponible` y
`reserva-turno--agotado` mantienen las barras verdes y rojas. No limita la cantidad
de eventos por día. Los eventos con hora muestran la hora; los eventos `allDay`
conservan su título sin inventar horarios. Requiere las variables globales `--palette-*`.
