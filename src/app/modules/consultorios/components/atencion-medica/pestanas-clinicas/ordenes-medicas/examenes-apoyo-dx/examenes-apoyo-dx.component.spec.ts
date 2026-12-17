import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ExamenesApoyoDxComponent } from './examenes-apoyo-dx.component';

describe('ExamenesApoyoDxComponent', () => {
  let component: ExamenesApoyoDxComponent;
  let fixture: ComponentFixture<ExamenesApoyoDxComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExamenesApoyoDxComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExamenesApoyoDxComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
