import { TestBed } from '@angular/core/testing';
import { ContadorRegistrosComponent } from './contador-registros.component';

describe('ContadorRegistrosComponent', () => {
  it('actualiza valores y visibilidad al recibir una nueva colección', async () => {
    await TestBed.configureTestingModule({ imports: [ContadorRegistrosComponent] }).compileComponents();
    const fixture = TestBed.createComponent(ContadorRegistrosComponent);
    fixture.componentRef.setInput('contadores', [
      { id: 1, etiqueta: 'Total', valor: 0, icono: 'fa-solid fa-users' },
      { id: 2, etiqueta: 'Oculto', valor: 2, visible: false },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Total: 0');
    expect(fixture.nativeElement.textContent).not.toContain('Oculto');
    expect(fixture.nativeElement.querySelector('i.fa-users')).toBeTruthy();

    fixture.componentRef.setInput('contadores', [
      { id: 1, etiqueta: 'Total', valor: 5, indicador_circular: true, color: 'fap', tooltip: 'Detalle' },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Total: 5');
    expect(fixture.nativeElement.querySelector('app-status-circle')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[title="Detalle"]')).toBeTruthy();
  });
});
