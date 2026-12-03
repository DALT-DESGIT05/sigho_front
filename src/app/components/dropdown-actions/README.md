# DropdownActionsComponent

Componente standalone global para acciones independientes de registros. Selector: `app-dropdown-actions`.
No está integrado en ninguna pantalla ni en TableComponent.

## API

| Input | Tipo | Predeterminado |
| --- | --- | --- |
| `actions` | `readonly DropdownAction[]` | Obligatorio |
| `icon` | `string` | `fa-solid fa-gear`; `''` oculta el icono |
| `texto` | `string` | `''` |
| `color` | `PaletteColor` | `'fap'` |
| `size` | `ComponentSize` | `'sm'` |
| `variant` | `ButtonVariant` | `'outline'` |
| `show_arrow` | `boolean` | `true` |
| `disabled` | `boolean` | `false` |
| `title` | `string` | `'Acciones'` |
| `aria_label` | `string` | `'Acciones'` |
| `align` | `'start' \| 'end'` | `'end'` |
| `menu_title` | `string` | `''` |
| `menu_width` | `string` | `''` (ancho del contenido); acepta longitud CSS |

Evento: `(action)` emite el objeto `DropdownAction` seleccionado, sin registro de tabla.
Los nombres nuevos usan snake_case, según las convenciones del repositorio.

`DropdownAction` se exporta desde el archivo del componente. Reutiliza mediante `Pick`
los campos `id`, `icon`, `color` y `title` de `TableRowAction<never>` y añade:

- `label: string`: etiqueta obligatoria.
- `visible?: boolean`: visible salvo `false`.
- `disabled?: boolean`: deshabilitada cuando es `true`.
- `separator?: boolean`: separador antes de la acción, salvo la primera visible.

Esta adaptación es necesaria porque los predicados de TableRowAction requieren una fila;
el desplegable recibe únicamente valores resueltos. Los identificadores deben ser únicos.
No se renderiza un menú vacío: el disparador queda deshabilitado.
Actualizar las acciones mediante nuevas referencias para que Signals detecte los cambios.

## Uso independiente

Importar `DropdownActionsComponent` en `imports` del consumidor standalone.

```ts
import { signal } from '@angular/core';
import {
  DropdownAction,
  DropdownActionsComponent,
} from './components/dropdown-actions/dropdown-actions.component';

readonly acciones = signal<readonly DropdownAction[]>([
  { id: 'ver', label: 'Ver detalle', icon: 'fa-solid fa-eye', color: 'info' },
  { id: 'imprimir', label: 'Imprimir', icon: 'fa-solid fa-print', color: 'fap', separator: true },
]);

seleccionar_accion(accion: DropdownAction): void {
  // Resolver la acción en el consumidor.
}
```

```html
<app-dropdown-actions
  [actions]="acciones()"
  texto="Opciones"
  menu_title="Acciones disponibles"
  (action)="seleccionar_accion($event)"
/>
```

Presentaciones: `icon=""` para texto y flecha; `[show_arrow]="false"` para
icono sin flecha; `texto` vacío para icono y flecha. El disparador usa `type="button"`
para no enviar formularios.

## Ejemplo de futura adaptación de TableComponent (no aplicado)

En el consumidor o futura implementación de la tabla, resolver los predicados antes de
pasar las acciones y conservar la fila en el manejador externo:

```ts
acciones_para_fila<T>(acciones: readonly TableRowAction<T>[], fila: T): DropdownAction[] {
  return acciones.map(accion => ({
    id: accion.id,
    label: accion.label ?? accion.title ?? accion.id,
    icon: accion.icon,
    color: accion.color,
    title: accion.title,
    visible: accion.visible?.(fila) ?? true,
    disabled: accion.disabled?.(fila) ?? false,
  }));
}

// En el receptor del evento, emitir TableActionEvent<T>:
// { action: accion.id, row: fila }
```

```html
<app-dropdown-actions
  [actions]="acciones_para_fila(acciones, fila)"
  (action)="ejecutar_accion({ action: $event.id, row: fila })"
/>
```

El ejemplo no resuelve los presets `ButtonAction`: si se usan, el consumidor deberá
resolver sus etiquetas e iconos antes de construir las acciones del menú.

## Dependencias y comportamiento

- Angular 22, Signals, CDK Menu y CDK Overlay instalados; Font Awesome global.
- CDK aporta posicionamiento con alternativas abajo/arriba e inicio/final, cierre exterior,
  exclusión de otros menús CDK, foco, Escape, Tab, flechas, Home/End y búsqueda por texto.
- Se cierra al desplazar la página o cualquier contenedor externo, incluso sin `cdkScrollable`.
  El scroll interno del menú se permite. El listener se libera con `DestroyRef`;
  las suscripciones y overlays de CDK se destruyen con sus directivas.
- Ancho limitado al viewport, altura limitada y scroll interno; respeta movimiento reducido.
- Se reutiliza el SCSS de ButtonComponent sin modificarlo. No se consume ButtonComponent
  porque no admite contenido proyectado ni atributos/directivas sobre su botón interno.
  Una futura mejora sería admitir un slot final y atributos ARIA del menú.
- IconLinkComponent representa enlaces/botones independientes y no ofrece semántica de menú.

## Paleta y configuración global

No se modificaron estilos globales. El CDK instalado carga automáticamente sus estilos
estructurales mediante `_CdkOverlayStyleLoader`; no hace falta añadir overlay-prebuilt.css.
No existían implementaciones de CDK Overlay en `src` al crear este componente.

Variables usadas directamente: `--palette-white`, `--palette-gray-200`,
`--palette-gray-400`, `--palette-gray-900`, `--palette-gray-text`,
`--palette-secondary-700`, `--palette-primary-fap`, `--palette-primary-fap-50`,
`--palette-primary-fap-200` y `--palette-{danger,success,warning,secondary,info,purple,fuchsia}-700`.
El SCSS reutilizado del botón utiliza además sus variables institucionales existentes
para tamaños y variantes. No existen tokens compartidos de radios, sombras o espaciado
en la paleta revisada; se usan medidas locales y una sombra derivada de la paleta.

## Límites de integración

El contenedor de Overlay tradicional utiliza z-index 1000. Los modales Bootstrap pueden
estar por encima y sus trampas de foco pueden excluir overlays externos. Antes de integrar
en modales, verificar el apilamiento y el foco con el modal concreto; cualquier ajuste global
requiere autorización y queda fuera de esta entrega. No se modifican modales existentes.

Se declaran animaciones de entrada/salida con `animate.enter`/`animate.leave`.
CDK puede retirar el portal y su contenedor antes de completar la salida visible;
la transición de cierre debe comprobarse en navegador durante la integración visual.
Las pruebas jsdom no validan geometría, capas ni animaciones reales.

## Validación realizada

- `ngc -p tsconfig.app.json --noEmit`: correcto, incluidos tipos y plantillas del componente sin integrar.
- `ng test --watch=false --include=src/app/components/dropdown-actions/dropdown-actions.component.spec.ts`:
  8 pruebas correctas (overlay externo, ARIA, visibilidad, selección, deshabilitado,
  exclusión de menús, scroll y Escape con devolución del foco).
- `ng build --configuration development`: correcto. Se ejecutó directamente el CLI
  para evitar el script prebuild de generación de imágenes ajeno a este desarrollo.
- Git muestra únicamente la nueva carpeta del componente como cambio.
