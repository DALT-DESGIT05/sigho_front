import { AtencionConsultaExternaEnfermeraPageComponent } from './atencion-consulta-externa-enfermera-page.component';
import { ComponentFixture, TestBed } from '@angular/core/testing';


describe('AtencionConsultaExternaEnfermeraPageComponent', () => {
  let component: AtencionConsultaExternaEnfermeraPageComponent;
  let fixture: ComponentFixture<AtencionConsultaExternaEnfermeraPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AtencionConsultaExternaEnfermeraPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AtencionConsultaExternaEnfermeraPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
