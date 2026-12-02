import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReporteIedceConsultaExternaMedicoPageComponent } from './reporte-iedce-consulta-externa-medico-page.component';

describe('ReporteIedceConsultaExternaMedicoPageComponent', () => {
  let component: ReporteIedceConsultaExternaMedicoPageComponent;
  let fixture: ComponentFixture<ReporteIedceConsultaExternaMedicoPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReporteIedceConsultaExternaMedicoPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReporteIedceConsultaExternaMedicoPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
