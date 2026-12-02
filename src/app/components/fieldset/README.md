# FieldsetComponent

Agrupa contenido de cualquier módulo mediante `fieldset` y `legend` nativos. Selector: `app-fieldset`. Standalone, OnPush y señales; importar `FieldsetComponent` desde `./fieldset.component` en el consumidor. No requiere servicios ni dependencias adicionales.

## API

| Propiedad | Tipo | Predeterminado |
| --- | --- | --- |
| `titulo` | `string` | `''` |
| `icono` | `string` (clases Font Awesome) | `''` |
| `color` | `PaletteColor` | `'secondary'` |
| `size` | `ComponentSize`: `xs`, `sm`, `md`, `lg` | `'md'` |
| `variant` | `'outline' \| 'soft'` | `'outline'` |
| `show_legend` | `boolean` | `true` |
| `collapsible` | `boolean` | `false` |
| `collapsed` | `ModelSignal<boolean>` | `false` |
| `disabled` | `boolean` | `false` |
| `body_class` | `string` | `''` |
| `clases` | `string` (fieldset) | `''` |
| `legend_class` | `string` | `''` |
| `legend_align` | `'start' \| 'center' \| 'end'` | `'start'` |

`collapsedChange: boolean` es el evento generado por `model()`. Admite `[collapsed]`, `(collapsedChange)` y `[(collapsed)]`. Las escrituras externas no emiten el evento; la interacción del usuario sí. Los nombres nuevos usan snake_case, excepto el evento Angular generado por el modelo.

Colores: `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `purple`, `fuchsia`, `fap`. Reutiliza `PaletteColor` y `ComponentSize` de `util.interface.ts`. `outline` tiene fondo blanco y borde institucional; `soft` usa el tono `50` de la misma paleta. El tamaño cambia el espaciado y la tipografía del legend, sin imponer tamaño a los controles proyectados.

## Ejemplos

```html
<app-fieldset titulo="Datos generales">
  <p>Información del paciente</p>
</app-fieldset>

<app-fieldset titulo="Programación médica" icono="fa-solid fa-calendar-days" color="fap" size="sm">
  <!-- Controles existentes o HTML nativo -->
</app-fieldset>

<app-card-general titulo="Datos de Consulta">
  <app-fieldset
    titulo="Antecedentes clínicos"
    color="fap"
    variant="soft"
    [collapsible]="true"
    [(collapsed)]="antecedentes_contraidos">
    <span fieldset-legend>Información adicional</span>
    <app-badge fieldset-actions texto="3 registros" clases="primary-fap" />
    <p>Contenido clínico</p>
  </app-fieldset>
</app-card-general>
```

Importar también los componentes usados en cada ejemplo. No se integra automáticamente en ninguna página.

La proyección sin selector corresponde al cuerpo. `[fieldset-legend]` agrega contenido al título y `[fieldset-actions]` reserva un espacio para botones o badges. Para sustituir visualmente el título, dejar `titulo` vacío y proyectar el texto; el botón usa entonces el nombre accesible «Expandir/Contraer sección». Las acciones quedan separadas del botón de contracción y no cambian su estado.

## Accesibilidad y comportamiento

- El legend nativo identifica el grupo. Usar un título descriptivo. Si `show_legend` es falso, `titulo` se usa como `aria-label` y el cuerpo permanece visible para evitar contenido inaccesible.
- El botón de contracción es nativo, con `type="button"`, `aria-expanded`, nombre accesible y foco visible. Se activa mediante Enter, Espacio o clic. Se utiliza un botón local porque `ButtonComponent` no expone `aria-expanded` en su botón interno; no se modifica el componente existente.
- La contracción usa `hidden`, sin destruir nodos, componentes ni valores. No cambia la participación en validación o envío de los campos ocultos.
- El indicador tiene una transición breve que se desactiva con movimiento reducido. El cuerpo se oculta inmediatamente para evitar recortes temporales de desplegables.
- Si `collapsible` es falso, el cuerpo permanece visible incluso con `collapsed=true`; se conserva el modelo para cuando se vuelva a habilitar la contracción.
- Los estilos locales restauran `float: none` y ancho automático del legend frente al reset de Bootstrap. Admiten grupos anidados, textos largos y contenedores estrechos.

## Formularios y límites

El componente no representa un valor, no implementa CVA ni modifica formularios. La proyección conserva la vinculación de Reactive Forms, Signal Forms y controles CVA del consumidor (select, input-date, auto-complete, text-area, check y otros).

`disabled` establece el atributo nativo del fieldset y bloquea explícitamente su botón de contracción. El navegador deshabilita controles HTML descendientes, con la excepción nativa de los elementos del primer legend: las acciones proyectadas allí deben recibir su propio estado disabled si corresponde. No modifica `FormControl.disabled`, validación ni valores Angular. Para deshabilitar completamente un formulario o controles CVA con overlays o eventos propios, gestionar también su estado en el consumidor; un fieldset no garantiza desactivar controles personalizados ni paneles renderizados fuera del grupo.

No se recorta el cuerpo con `overflow: hidden/auto`, para permitir menús y autocompletados. Para tablas anchas, envolver la tabla en `.table-responsive` dentro del contenido. El ancho de elementos proyectados con medidas fijas sigue siendo responsabilidad del consumidor.

## Análisis y validación

Se revisaron CardGeneralComponent (slots y clases del cuerpo), ButtonComponent (API y limitación ARIA), AlertComponent, BadgeComponent y ModalComponent (señales, colores, tamaños y composición), `util.interface.ts`, `UtilService`, estilos globales, utilidades y reset de Bootstrap. No se encontró un fieldset compartido previo. `UtilService` no se inyecta: sus métodos de texto, números, alertas, validación y dominio no son necesarios para agrupar contenido. No se duplicaron utilidades ni se agregaron variables CSS.

Pruebas: `npx ng test --watch=false --include=src/app/components/fieldset/fieldset.component.spec.ts`.
Compilación: `npx ng build`.

Resultado de validación: 7 pruebas aprobadas y compilación de producción exitosa. Se verificó la integración con un FormControl nativo y CheckComponent CVA, la conservación de valores y la diferencia entre disabled nativo y Angular. La compilación mantiene avisos del proyecto sobre presupuestos de bundles/estilos, dependencias CommonJS y selectores del CSS global; no presenta avisos del nuevo componente. En PowerShell con scripts deshabilitados, usar `npx.cmd`.
