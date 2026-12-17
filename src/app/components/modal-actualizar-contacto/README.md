# ModalActualizarContactoComponent

Modal para validar y comunicar un cambio de celular o correo. No accede a servicios ni persiste datos; el padre actualiza sus datos locales. Requiere la configuración habitual de `BsModalService`.

`abrir(tipo, persona_id, valor_actual)` recibe `celular` o `correo`, el identificador y el valor actual, que puede ser `null`. `cerrar()` cierra el modal. Tras confirmar, `actualizado` emite `{ persona_id, tipo, valor }`.

```html
<app-modal-actualizar-contacto (actualizado)="al_actualizar_contacto($event)" />
```

```ts
readonly modal_contacto = viewChild.required(ModalActualizarContactoComponent);

abrir_contacto(): void {
  this.modal_contacto().abrir('celular', 123, '987654321');
}

al_actualizar_contacto(contacto: ContactoActualizado): void {
  // Actualizar los datos locales del paciente correspondiente.
}
```
