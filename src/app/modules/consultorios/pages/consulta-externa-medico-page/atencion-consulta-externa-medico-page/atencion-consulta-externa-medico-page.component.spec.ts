import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AtencionConsultaExternaMedicoPageComponent } from './atencion-consulta-externa-medico-page.component';

describe('AtencionConsultaExternaMedicoPageComponent', () => {
  let component: AtencionConsultaExternaMedicoPageComponent;
  let fixture: ComponentFixture<AtencionConsultaExternaMedicoPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AtencionConsultaExternaMedicoPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AtencionConsultaExternaMedicoPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
