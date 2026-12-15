import { Injectable } from '@angular/core';
import { PaletteColor } from '../interfaces/util.interface';
import { Paginado } from '../interfaces/response.interface';
import Swal from 'sweetalert2/dist/sweetalert2.esm.all.js';
import { MESSAGE_ERROR_DEFAULT, TITLE_MODAL } from '../config/constants';

export interface PaginadoLink {
  url: string | null;
  label: string;
  page: number | null;
  active: boolean;
}

export interface PaginadoMeta {
  current_page: number;
  first_page_url: string;
  from: number;
  last_page: number;
  last_page_url: string;
  next_page_url: string | null;
  path: string | null;
  per_page: number;
  prev_page_url: string | null;
  to: number;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class UtilService {

  constructor() { }

  mostrar_alerta(mensaje: string, icono: 'success' | 'info' | 'warning' | 'error' = 'success', tiempo?: number): void {
    const autoTimer = tiempo ?? (icono === 'success' ? 1200 : 3500);
    Swal.fire({
      toast: true,
      position: 'top-end',
      title: mensaje,
      icon: icono,
      customClass: {
        popup: 'sigho-toast',
      },
      timer: autoTimer,
      timerProgressBar: autoTimer !== undefined,
      showConfirmButton: false,
    });
  }

  mostrar_error(mensaje?: string, tiempo?: number): void {
    this.mostrar_alerta(mensaje ?? MESSAGE_ERROR_DEFAULT, 'error', tiempo);
  }

  async solicitar_texto(opciones: {
    title: string;
    subtitulo?: string;
    placeholder?: string;
    valorInicial?: string;
    multilinea?: boolean;
    maxlength?: number;
    confirmButtonText?: string;
    cancelButtonText?: string;
  }): Promise<string | null> {
    const result = await Swal.fire({
      title: opciones.title,
      html: opciones.subtitulo
        ? `<div style="text-align:left;font-size:13px;color:#4b5563;margin-bottom:8px;">${opciones.subtitulo}</div>`
        : undefined,
      input: opciones.multilinea ? 'textarea' : 'text',
      inputValue: opciones.valorInicial ?? '',
      inputPlaceholder: opciones.placeholder ?? 'Ingrese las especificaciones...',
      inputAttributes: {
        maxlength: String(opciones.maxlength ?? 500),
        ...(opciones.multilinea ? { rows: '4', style: 'font-size: 13px; resize: vertical;' } : {}),
      },
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: opciones.confirmButtonText ?? 'Aceptar',
      cancelButtonText: opciones.cancelButtonText ?? 'Cancelar',
    });

    return result.isConfirmed && typeof result.value === 'string' ? result.value.trim() : null;
  }

  empty_page<T>(perPage: number): Paginado<T> {
    return {
      current_page: 1,
      data: [],
      first_page_url: '',
      from: 0,
      last_page: 1,
      last_page_url: '',
      links: [],
      next_page_url: '',
      path: null,
      per_page: perPage,
      prev_page_url: null,
      to: 0,
      total: 0,
    };
  }

  numero_fila(currentPage: number, perPage: number, index: number): number {
    return ((currentPage - 1) * perPage) + index + 1;
  }
  error_utils(errors: readonly string[] | null | undefined): string | null {
    return errors?.[0]?.trim() || null;
  }

  to_upper(value: unknown): string {
    return this.clear_null(value).toUpperCase();
  }

  to_lower(value: unknown): string {
    return this.clear_null(value).toLowerCase();
  }

  to_capitalized(value: unknown): string {
    const text = this.to_lower(value);
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
  }

  to_title_case(value: unknown): string {
    return this.clear_null(value)
      .split(/\s+/)
      .map(word => this.to_capitalized(word))
      .join(' ');
  }

  format_full_name(nombres: unknown,apellido_paterno: unknown = '',apellido_materno: unknown = '',prefijo: unknown = ''): string {

    const texto = this.clear_null(nombres);

    // Cuando llega una cadena completa separada por coma.
    if ( arguments.length === 1 &&texto.includes(',')) {

      const posicion = texto.indexOf(',');
      const apellidos = texto.slice(0, posicion).trim();
      const nombre = texto.slice(posicion + 1).trim();
      const prefijo_medico = apellidos.match(/^(Dr\.|Dra\.)\s+/i);

      return this.format_full_name(
        nombre, prefijo_medico? apellidos.slice(prefijo_medico[0].length):
        apellidos,'',prefijo_medico? prefijo_medico[1].toLowerCase() === 'dr.' ? 'Dr.' : 'Dra.': ''
      );
    }

    if (arguments.length === 1) return texto;

    // Formato existente para campos independientes.
    const apellidos = [this.to_upper(apellido_paterno),this.to_upper(apellido_materno)].filter(Boolean).join(' ');
    const nombre = this.to_title_case(nombres);
    const nombre_completo = [apellidos,nombre].filter(Boolean).join(', ');

    return [this.clear_null(prefijo),nombre_completo ].filter(Boolean).join(' ');
  }

  clear_null(value: unknown): string {
    return value == null ? '' : String(value).trim();
  }

  clear_number(value: unknown): number {
    if (value == null || value === '') {
      return 0;
    }

    const stringVal = String(value).replace(',', '.');
    const numericValue = Number(stringVal);
    return Number.isFinite(numericValue) ? numericValue : 0;
  }

  only_number_value(value: unknown): string {
    return this.clear_null(value).replace(/\D/g, '');
  }

  prevent_paste(event: ClipboardEvent): void {
    event.preventDefault();
  }

  format_number(value: unknown, decimals = 2): string {
    const fractionDigits = Math.max(0, decimals);
    return new Intl.NumberFormat('es-PE', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(this.clear_number(value));
  }

  format_currency_pen(value: unknown, decimals = 2): string {
    const fractionDigits = Math.max(0, decimals);
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(this.clear_number(value));
  }

  format_currency(value: unknown, currency = 'PEN', decimals = 2): string {
    if (currency === 'PEN') return this.format_currency_pen(value, decimals);
    const fractionDigits = Math.max(0, decimals);
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(this.clear_number(value));
  }

  situacion_badge_class(situacion: string): string {
    switch (this.to_upper(situacion)) {
      case 'ELIMINADA':
        return 'danger';
      case 'ATENDIDA':
        return 'success';
      case 'RESERVADA':
        return 'warning';
      case 'ANULADA':
        return 'primary';
      case 'FALTO':
        return 'danger';
      case 'CITA EN PROCESO':
        return 'info';
      case 'NO ATENDIDO':
        return 'danger';
      case 'PERSISTE':
        return 'success';
      case 'RESUELTO':
        return 'primary';
      case 'DESCARTADO':
        return 'danger';
      case 'MODIFICADO':
        return 'warning';
      default:
        return 'secondary';
    }
  }

  situacion_examen_badge_class(situacion: string): string {
    const valor = this.to_upper(situacion);

    if (
      [
        'PROCESADO',
        'PROCESADA',
        'COMPLETADO',
        'FINALIZADO',
        'VALIDADO',
        'ATENDIDO',
        'ATENDIDA',
        'INFORMADO',
        'RESULTADO FINAL',
        'EJECUTADA',
        'EJECUTADO',
        'FIRMADA',
        'FIRMADO',
        'ALTA MEDICA',
        'EGRESADA',
        'EGRESADO',
      ].some((item) => valor.includes(item))
    ) {
      return 'success';
    }

    if (
      [
        'EN PROCESO',
        'PROCESANDO',
        'RESULTADO PARCIAL',
        'PARCIALMENTE EJECUTADA',
        'ACEPTADA',
        'ACTIVA',
        'ACTIVO',
        'CONFIRMADA',
        'CONFIRMADO',
      ].some((item) => valor.includes(item))
    ) {
      return 'info';
    }

    if (
      [
        'PENDIENTE',
        'SOLICITADA',
        'SOLICITADO',
        'REGISTRADA',
        'REGISTRADO',
        'PROGRAMADO',
        'PROGRAMADA',
        'EN ESPERA',
      ].some((item) => valor.includes(item))
    ) {
      return 'warning';
    }

    if (
      [
        'ANULADO',
        'ANULADA',
        'CANCELADO',
        'CANCELADA',
        'RECHAZADO',
        'RECHAZADA',
        'SUSPENDIDO',
        'SUSPENDIDA',
        'VENCIDO',
        'VENCIDA',
        'FALLECIDO',
        'FALLECIDA',
      ].some((item) => valor.includes(item))
    ) {
      return 'danger';
    }

    return 'secondary';
  }

  format_dias(dias:number):string{
    return `${dias} ${dias === 1 ? 'día' : 'días'}`;
  }

  prevent_negative(event: KeyboardEvent): void {
    if (event.key === '-') {
      event.preventDefault();
    }
  }

  prevent_decimal(event: KeyboardEvent): void {
    if (event.key === '.') {
      event.preventDefault();
    }
  }

  only_number(event: KeyboardEvent):void{
    const allowedKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'Escape',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End'
    ];

    if (event.ctrlKey || event.metaKey || allowedKeys.includes(event.key)) {
      return;
    }

    if (event.key < '0' || event.key > '9') {
      event.preventDefault();
    }
  }

  only_number_decimal(event: KeyboardEvent,cant_decimal:number=2): void {
    const allowedKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'Escape',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End'
    ];

    if (event.ctrlKey || event.metaKey || allowedKeys.includes(event.key)) {
      return;
    }

    const input = event.target as HTMLInputElement;

    if (event.key === '.') {
      if (input.value.includes('.')) {
        event.preventDefault();
      }
      return;
    }

    if (event.key < '0' || event.key > '9') {
      event.preventDefault();
    }

    const punto = input.value.indexOf('.');

    if (punto !== -1) {
      const decimales = input.value.substring(punto + 1);

      if ( input.selectionStart === input.value.length && decimales.length >= cant_decimal ) {
        event.preventDefault();
      }
    }
  }

  max_number(event: KeyboardEvent,numero:number):void{
    const input = event.target as HTMLInputElement;

    const nuevoValor = input.value.substring(0, input.selectionStart ?? 0) + event.key + input.value.substring(input.selectionEnd ?? 0);

    if (Number(nuevoValor) > numero) {
      event.preventDefault();
    }
  }

  color_alerta(nombreColor: string): PaletteColor | null {
    const color = this.color_prioridad(nombreColor);
    if (color === 'red') return 'danger';
    if (color === 'green') return 'success';
    if (color === 'yellow' || color === 'orange') return 'warning';
    if (color === 'blue') return 'primary';
    return null;
  }

  color_prioridad(nombreColor: string): string {
    const color = this.to_upper(nombreColor);
    if (color === 'ROJO') return 'red';
    if (color === 'NARANJA') return 'orange';
    if (color === 'AMARILLO') return 'yellow';
    if (color === 'VERDE') return 'green';
    if (color === 'AZUL') return 'blue';
    return 'gray';
  }

  progress_bar_classes(color: PaletteColor): string {
    return `progress app-progress-bars app-progress-bars--${color} app-progress-bars--sm mt-1`;
  }

  temperature_status(_val: unknown, _min?: unknown, _max?: unknown): PaletteColor {
    return 'success';
  }

  systolic_status(_val: unknown, _min?: unknown, _max?: unknown): PaletteColor {
    return 'success';
  }

  diastolic_status(_val: unknown, _min?: unknown, _max?: unknown): PaletteColor {
    return 'success';
  }

  heart_rate_status(_val: unknown, _min?: unknown, _max?: unknown): PaletteColor {
    return 'success';
  }

  respiratory_rate_status(_val: unknown, _min?: unknown, _max?: unknown): PaletteColor {
    return 'success';
  }

  calculate_imc(peso: unknown, talla: unknown): string | null {
    const p = Number(peso);
    const t = Number(talla);
    if (!p || !t) {
      return null;
    }
    const metros = t > 3 ? t / 100 : t;
    return (p / (metros * metros)).toFixed(2);
  }

  imc_status(_imc: unknown): PaletteColor {
    return 'success';
  }

  imc_descripcion(_imc: unknown): string {
    return '';
  }

}
