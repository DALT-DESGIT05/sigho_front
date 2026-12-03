import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CheckComponent } from '../check/check.component';
import { FieldsetComponent } from './fieldset.component';

@Component({
  standalone: true,
  imports: [FieldsetComponent, ReactiveFormsModule, CheckComponent],
  template: `
    <app-fieldset titulo="Paciente" [collapsible]="true" [(collapsed)]="contraido" [disabled]="deshabilitado()">
      <span fieldset-legend>Datos clínicos</span>
      <button fieldset-actions type="button">Acción</button>
      <input value="Conservar" />
      <input class="control-nativo" [formControl]="texto" />
      <app-check label="Confirmado" [formControl]="confirmado" />
      <app-fieldset titulo="Anidado">Detalle</app-fieldset>
    </app-fieldset>
  `,
})
class FieldsetHostComponent {
  readonly contraido = signal(false);
  readonly deshabilitado = signal(false);
  readonly texto = new FormControl('Inicial', { nonNullable: true });
  readonly confirmado = new FormControl(false, { nonNullable: true });
}

describe('FieldsetComponent', () => {
  let fixture: ComponentFixture<FieldsetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldsetComponent, FieldsetHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(FieldsetComponent);
    fixture.detectChanges();
  });

  it('creates an expanded fieldset with the default configuration', () => {
    expect(fixture.componentInstance).toBeTruthy();
    const fieldset = fixture.nativeElement.querySelector('fieldset');
    expect(fieldset.classList.contains('app-fieldset--secondary')).toBe(true);
    expect(fieldset.classList.contains('app-fieldset--md')).toBe(true);
    expect(fieldset.classList.contains('app-fieldset--outline')).toBe(true);
    expect(fieldset.disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('legend').hidden).toBe(false);
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
    expect(fixture.nativeElement.querySelector('i')).toBeNull();
    expect(fixture.nativeElement.querySelector('.app-fieldset__body').hidden).toBe(false);
  });

  it('renders title, optional icon, palette, size, variant and custom classes', () => {
    fixture.componentRef.setInput('titulo', 'Programación médica');
    fixture.componentRef.setInput('icono', 'fa-solid fa-calendar-days');
    fixture.componentRef.setInput('color', 'fap');
    fixture.componentRef.setInput('size', 'sm');
    fixture.componentRef.setInput('variant', 'soft');
    fixture.componentRef.setInput('clases', 'contenedor');
    fixture.componentRef.setInput('body_class', 'contenido');
    fixture.componentRef.setInput('legend_class', 'encabezado');
    fixture.componentRef.setInput('legend_align', 'center');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('legend').textContent).toContain('Programación médica');
    expect(fixture.nativeElement.querySelector('i').classList.contains('fa-calendar-days')).toBe(true);
    const fieldset = fixture.nativeElement.querySelector('fieldset');
    for (const clase of ['app-fieldset--fap', 'app-fieldset--sm', 'app-fieldset--soft', 'app-fieldset--center', 'contenedor']) {
      expect(fieldset.classList.contains(clase)).toBe(true);
    }
    expect(fixture.nativeElement.querySelector('.contenido')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('legend.encabezado')).toBeTruthy();
  });

  it('keeps content visible when collapse is unavailable or the legend is hidden', () => {
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.app-fieldset__body').hidden).toBe(false);
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('show_legend', false);
    fixture.componentRef.setInput('titulo', 'Datos');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('legend').hidden).toBe(true);
    expect(fixture.nativeElement.querySelector('fieldset').getAttribute('aria-label')).toBe('Datos');
    expect(fixture.nativeElement.querySelector('.app-fieldset__body').hidden).toBe(false);
  });

  it('emits collapse changes and reflects external state in ARIA', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.detectChanges();
    const cambios: boolean[] = [];
    fixture.componentInstance.collapsed.subscribe((valor) => cambios.push(valor));
    const boton = fixture.nativeElement.querySelector('button');
    expect(boton.type).toBe('button');
    boton.click();
    fixture.detectChanges();
    expect(cambios).toEqual([true]);
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.querySelector('.app-fieldset__body').hidden).toBe(true);
    fixture.componentRef.setInput('collapsed', false);
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    boton.click();
    fixture.detectChanges();
    boton.click();
    fixture.detectChanges();
    expect(cambios).toEqual([true, true, false]);
  });

  it('sets native disabled and blocks the legend toggle explicitly', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('fieldset').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
    fixture.componentInstance.alternar();
    expect(fixture.componentInstance.collapsed()).toBe(false);
  });

  it('projects separate legend/actions slots and preserves nodes, values and nested content', () => {
    const host_fixture = TestBed.createComponent(FieldsetHostComponent);
    host_fixture.detectChanges();
    const raiz = host_fixture.nativeElement;
    const entrada = raiz.querySelector('input');
    entrada.value = 'Editado';
    expect(raiz.querySelector('legend [fieldset-legend]').textContent).toBe('Datos clínicos');
    expect(raiz.querySelector('.app-fieldset__actions [fieldset-actions]')).toBeTruthy();
    expect(raiz.querySelectorAll('fieldset').length).toBe(2);
    raiz.querySelector('.app-fieldset__toggle').click();
    host_fixture.detectChanges();
    expect(host_fixture.componentInstance.contraido()).toBe(true);
    expect(raiz.querySelector('input')).toBe(entrada);
    expect(entrada.value).toBe('Editado');
    host_fixture.componentInstance.contraido.set(false);
    host_fixture.detectChanges();
    expect(raiz.querySelector('.app-fieldset__body').hidden).toBe(false);
    expect(raiz.querySelector('input')).toBe(entrada);
  });

  it('preserves Reactive Forms and CVA bindings without changing Angular disabled state', () => {
    const host_fixture = TestBed.createComponent(FieldsetHostComponent);
    host_fixture.detectChanges();
    const host = host_fixture.componentInstance;
    const raiz = host_fixture.nativeElement;
    const entrada = raiz.querySelector('.control-nativo');
    entrada.value = 'Actualizado';
    entrada.dispatchEvent(new Event('input'));
    const check = raiz.querySelector('app-check input');
    check.click();
    host_fixture.detectChanges();
    expect(host.texto.value).toBe('Actualizado');
    expect(host.confirmado.value).toBe(true);
    host.contraido.set(true);
    host_fixture.detectChanges();
    expect(host.texto.value).toBe('Actualizado');
    expect(host.confirmado.value).toBe(true);
    expect(raiz.querySelector('app-check input')).toBe(check);
    host.deshabilitado.set(true);
    host_fixture.detectChanges();
    expect(entrada.matches(':disabled')).toBe(true);
    expect(check.matches(':disabled')).toBe(true);
    expect(host.texto.disabled).toBe(false);
    expect(host.confirmado.disabled).toBe(false);
  });
});
