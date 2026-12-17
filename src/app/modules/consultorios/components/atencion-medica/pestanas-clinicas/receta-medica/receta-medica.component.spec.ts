import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RecetaMedicaComponent } from './receta-medica.component';

describe('RecetaMedicaComponent', () => {
  let component: RecetaMedicaComponent;
  let fixture: ComponentFixture<RecetaMedicaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecetaMedicaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RecetaMedicaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
