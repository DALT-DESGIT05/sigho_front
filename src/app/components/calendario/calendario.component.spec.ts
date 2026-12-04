import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EventClickArg, EventInput } from '@fullcalendar/core';
import { CalendarioComponent } from './calendario.component';

describe('CalendarioComponent', () => {
  let fixture: ComponentFixture<CalendarioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CalendarioComponent]
    }).compileComponents();
    fixture = TestBed.createComponent(CalendarioComponent);
    fixture.componentRef.setInput('opciones', { initialDate: '2026-11-01' });
  });

  it('shows every event on the same day and preserves selection metadata', async () => {
    const eventos: EventInput[] = Array.from({ length: 4 }, (_, indice) => ({
      id: String(indice),
      title: 'Turno',
      start: '2026-11-20',
      allDay: true,
      classNames: ['reserva-turno', indice < 2 ? 'reserva-turno--disponible' : 'reserva-turno--agotado'],
      extendedProps: { programacion: indice, disponible: indice < 2 }
    }));
    fixture.componentRef.setInput('eventos', eventos);
    let seleccion: EventClickArg | undefined;
    fixture.componentInstance.evento_seleccionado.subscribe(evento => { seleccion = evento; });
    fixture.detectChanges();
    await fixture.whenStable();

    const dia = fixture.nativeElement.querySelector('[data-date="2026-11-20"]');
    expect(dia.querySelectorAll('.reserva-turno').length).toBe(4);
    expect(dia.querySelector('.fc-daygrid-more-link')).toBeNull();
    expect(dia.querySelectorAll('.reserva-turno--disponible').length).toBe(2);
    expect(dia.querySelectorAll('.reserva-turno--agotado').length).toBe(2);
    dia.querySelector('.reserva-turno').click();
    expect(seleccion?.event.id).toBe('0');
    expect(seleccion?.event.extendedProps['programacion']).toBe(0);
  });

  it('keeps Spanish month navigation and updates input events', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.fc-toolbar-title').textContent).toContain('noviembre de 2026');
    expect(fixture.nativeElement.querySelector('.fc-today-button').textContent).toBe('Hoy');
    fixture.nativeElement.querySelector('.fc-next-button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.fc-toolbar-title').textContent).toContain('diciembre de 2026');
    fixture.nativeElement.querySelector('.fc-prev-button').click();
    fixture.componentRef.setInput('eventos', [{ title: 'Actualizado', start: '2026-11-20' }]);
    fixture.detectChanges();
    await fixture.whenStable();
     expect(fixture.nativeElement.querySelector('.calendario-evento__completo').textContent).toContain('Actualizado');
  });
});
