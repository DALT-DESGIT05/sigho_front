# Acciones de selección múltiple

`app-acciones-seleccion-multiple` presenta un contador y acciones configuradas por el consumidor. Es standalone, usa `ButtonComponent` y Font Awesome, y no depende de una tabla ni de servicios.

## Inputs

| Input | Tipo | Valor inicial |
| --- | --- | --- |
| `cantidad` | `number` | `0` |
| `texto_singular` / `texto_plural` | `string` | `seleccionado` / `seleccionados` |
| `mostrar_contador` | `boolean` | `true` |
| `acciones` | `readonly AccionSeleccionMultiple[]` | obligatorio |
| `size` | `ComponentSize` | `sm` |
| `disabled` | `boolean` | `false` |
| `procesando` | `boolean` | `false` |
| `alineacion` | `start` \| `center` \| `end` | `start` |
| `ocultar_sin_seleccion` | `boolean` | `false` |

Cada `AccionSeleccionMultiple` requiere `id` único y `label`. Admite `icon`, `color`, `variant`, `outlineHover`, `visible`, `disabled`, `loading`, `title`, `iconOnly` y `action` (preset `ButtonAction`). Los valores predeterminados de variante y hover son `solid` y `fill`; el color y el icono se resuelven según ButtonComponent. La etiqueta también proporciona el nombre accesible para botones de solo icono. El procesamiento general deshabilita todas las acciones; `loading` muestra el indicador de carga de la acción correspondiente.

El output `(accion)` emite el objeto `AccionSeleccionMultiple` elegido. Las acciones ocultas, deshabilitadas o en carga y las acciones durante el procesamiento general no emiten. No hay models. Actualizar las colecciones mediante nuevas referencias para que los signals detecten los cambios.

## Ejemplo de uso

Importar `AccionesSeleccionMultipleComponent` en el componente consumidor.

```ts
import { signal } from '@angular/core';
import { AccionesSeleccionMultipleComponent } from 'src/app/components/acciones-seleccion-multiple/acciones-seleccion-multiple.component';
import { AccionSeleccionMultiple } from 'src/app/interfaces/acciones-seleccion-multiple.interface';

readonly seleccionados = signal<string[]>([]);
readonly acciones: readonly AccionSeleccionMultiple[] = [
  { id: 'publicar', label: 'Publicar', icon: 'fa-solid fa-circle-check', color: 'success', variant: 'outline' },
  { id: 'despublicar', label: 'Despublicar', icon: 'fa-solid fa-eye-slash', color: 'warning', variant: 'outline' },
];

ejecutar_accion(accion: AccionSeleccionMultiple): void {
  // El consumidor decide qué hacer con accion.id y los registros seleccionados.
}
```

```html
<app-acciones-seleccion-multiple
  [cantidad]="seleccionados().length"
  texto_singular="seleccionada"
  texto_plural="seleccionadas"
  [acciones]="acciones"
  (accion)="ejecutar_accion($event)"
/>
```

Con `TableComponent`, el consumidor puede obtener la cantidad de sus propias claves seleccionadas o de `selectionChange.selectedKeys`; la barra no administra esas claves. Confirmaciones, permisos y operaciones corresponden al consumidor.
