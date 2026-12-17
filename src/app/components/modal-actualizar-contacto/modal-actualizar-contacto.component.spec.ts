import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AlertDialogComponent } from '../alert-dialog/alert-dialog.component';
import { ModalActualizarContactoComponent } from './modal-actualizar-contacto.component';

describe('ModalActualizarContactoComponent', () => {
  it('valida y emite el contacto confirmado con el identificador', async () => {
    await TestBed.configureTestingModule({ imports: [ModalActualizarContactoComponent] }).compileComponents();
    const fixture = TestBed.createComponent(ModalActualizarContactoComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    const emitido = vi.fn();
    componente.actualizado.subscribe(emitido);
    componente.abrir('celular', 1, '123');
    await componente.actualizar();
    expect(componente.formulario.controls.valor.invalid).toBe(true);
    expect(emitido).not.toHaveBeenCalled();
    const alerta = fixture.debugElement.query(By.directive(AlertDialogComponent)).componentInstance as AlertDialogComponent;
    vi.spyOn(alerta, 'open').mockResolvedValue(true);
    componente.formulario.controls.valor.setValue('987654321');
    await componente.actualizar();
    expect(emitido).toHaveBeenCalledWith({ persona_id: 1, tipo: 'celular', valor: '987654321' });
  });
});
