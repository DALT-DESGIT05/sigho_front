import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InterconsultaPageComponent } from './interconsulta-page.component';

describe('InterconsultaPageComponent', () => {
  let component: InterconsultaPageComponent;
  let fixture: ComponentFixture<InterconsultaPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InterconsultaPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InterconsultaPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
