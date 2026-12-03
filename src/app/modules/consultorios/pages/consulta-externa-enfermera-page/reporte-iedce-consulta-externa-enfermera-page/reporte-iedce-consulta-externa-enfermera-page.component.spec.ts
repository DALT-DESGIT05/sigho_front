import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReporteIedceConsultaExternaEnfermeraPageComponent } from './reporte-iedce-consulta-externa-enfermera-page.component';

describe('ReporteIedceConsultaExternaEnfermeraPageComponent', () => {
  let component: ReporteIedceConsultaExternaEnfermeraPageComponent;
  let fixture: ComponentFixture<ReporteIedceConsultaExternaEnfermeraPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReporteIedceConsultaExternaEnfermeraPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReporteIedceConsultaExternaEnfermeraPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
