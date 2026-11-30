import { AsignacionConsultorioPageComponent } from './asignacion-consultorio-page.component';
import { ComponentFixture, TestBed } from '@angular/core/testing';


describe('AsignacionConsultorioPageComponent', () => {
  let component: AsignacionConsultorioPageComponent;
  let fixture: ComponentFixture<AsignacionConsultorioPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsignacionConsultorioPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AsignacionConsultorioPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
