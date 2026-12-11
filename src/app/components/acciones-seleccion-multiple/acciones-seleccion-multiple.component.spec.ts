import { TestBed } from '@angular/core/testing';
import { AccionesSeleccionMultipleComponent } from './acciones-seleccion-multiple.component';
import type { AccionSeleccionMultiple } from '../../interfaces/acciones-seleccion-multiple.interface';

describe('AccionesSeleccionMultipleComponent', () => {
  it('presenta las acciones visibles y emite solo acciones habilitadas', async () => {
    await TestBed.configureTestingModule({ imports: [AccionesSeleccionMultipleComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AccionesSeleccionMultipleComponent);
    const acciones: AccionSeleccionMultiple[] = [
      { id: 'activa', label: 'Activa' },
      { id: 'oculta', label: 'Oculta', visible: false },
      { id: 'carga', label: 'Carga', loading: true },
      { id: 'inactiva', label: 'Inactiva', disabled: true },
    ];
    const emitidas: AccionSeleccionMultiple[] = [];
    fixture.componentInstance.accion.subscribe((accion) => emitidas.push(accion));
    fixture.componentRef.setInput('acciones', acciones);
    fixture.componentRef.setInput('cantidad', 1);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('1 seleccionado');
    expect(fixture.nativeElement.textContent).not.toContain('Oculta');
    const botones = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    botones[0].click();
    botones[1].click();
    botones[2].click();
    expect(emitidas).toEqual([acciones[0]]);

    fixture.componentRef.setInput('procesando', true);
    fixture.detectChanges();
    botones[0].click();
    expect(emitidas.length).toBe(1);
    fixture.componentRef.setInput('cantidad', 0);
    fixture.componentRef.setInput('ocultar_sin_seleccion', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.acciones-seleccion')).toBeNull();
  });
});
