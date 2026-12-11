# Contador de registros

`app-contador-registros` muestra contadores genéricos en una línea adaptable. Es standalone y utiliza `StatusCircleComponent` para los indicadores. No requiere servicios.

## Inputs

- `contadores` (obligatorio): colección `readonly ContadorRegistros[]`. Cada elemento requiere `id` único, `etiqueta` y `valor` (`number | string`); admite `color` (`PaletteColor`, por defecto `secondary`), `icono` (clases Font Awesome), `indicador_circular`, `visible` (por defecto `true`) y `tooltip` (atributo `title` nativo).
- `size`: `ComponentSize` (`xs`, `sm`, `md`, `lg`); por defecto `sm`.
- `separacion`: valor CSS de `gap`; por defecto `1rem`.

Al cambiar los datos, proporcione una nueva referencia de colección, por ejemplo mediante un `computed`. El componente no tiene outputs ni models.

```ts
import { computed, signal } from '@angular/core';
import { ContadorRegistrosComponent } from 'src/app/components/contador-registros/contador-registros.component';
import { ContadorRegistros } from 'src/app/interfaces/contador-registros.interface';

// Añadir ContadorRegistrosComponent a los imports del componente consumidor.
readonly publicadas = signal(10);
readonly contadores = computed<ContadorRegistros[]>(() => [
  { id: 'total', etiqueta: 'Total', valor: 14, icono: 'fa-regular fa-calendar-days' },
  { id: 'publicadas', etiqueta: 'Publicadas', valor: this.publicadas(), color: 'success', indicador_circular: true },
  { id: 'pendientes', etiqueta: 'Pendientes', valor: 14 - this.publicadas(), color: 'warning', indicador_circular: true },
]);
```

```html
<app-contador-registros [contadores]="contadores()" size="sm" separacion="1rem" />
```
