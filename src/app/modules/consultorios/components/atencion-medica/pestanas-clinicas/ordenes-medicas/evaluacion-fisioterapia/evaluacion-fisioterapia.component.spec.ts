import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EvaluacionFisioterapiaComponent } from './evaluacion-fisioterapia.component';

describe('EvaluacionFisioterapiaComponent', () => {
  let component: EvaluacionFisioterapiaComponent;
  let fixture: ComponentFixture<EvaluacionFisioterapiaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EvaluacionFisioterapiaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EvaluacionFisioterapiaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
