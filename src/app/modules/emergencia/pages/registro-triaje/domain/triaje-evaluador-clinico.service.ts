import { Injectable, signal } from '@angular/core';
import { PaletteColor } from '../../../../../interfaces/util.interface';
import { CatalogoParametroClinico } from '../../../../../interfaces/emergencia/catalogo-emergencia.interface';
import {
  CODIGOS_CONDICION_LLEGADA,
  CODIGOS_PRIORIDAD,
  NivelPrioridadTriaje,
} from './triaje.constants';
import {
  NivelAlertaClinica,
  PROTOCOLO_TRIAJE_EMERGENCIA_ADULTOS,
  ProtocoloTriajeConfig,
  ReglaSignoVital,
} from './triaje-protocolo.config';

export interface SignosVitalesInput {
  temperatura?: string | number | null;
  paSistolica?: string | number | null;
  paDiastolica?: string | number | null;
  saturacion?: string | number | null;
  fc?: string | number | null;
  fr?: string | number | null;
  eva?: string | number | null;
  condicionLlegadaCodigo?: string | null;
  esPacienteNn?: boolean;
  parametrosClinicos?: readonly CatalogoParametroClinico[];
}

export interface AlertaClinicaSigno {
  parametro: string;
  valor: string;
  mensaje: string;
  color: PaletteColor | string;
}

export interface DecisionTriajeClinico {
  signos: {
    temperatura: NivelAlertaClinica;
    paSistolica: NivelAlertaClinica;
    paDiastolica: NivelAlertaClinica;
    saturacion: NivelAlertaClinica;
    fc: NivelAlertaClinica;
    fr: NivelAlertaClinica;
    eva: NivelAlertaClinica;
  };
  tieneCritico: boolean;
  tieneAlterado: boolean;
  todosNormales: boolean;
  prioridadSugerida: NivelPrioridadTriaje | null;
  prioridad1Bloqueada: boolean;
  alertasCriticas: AlertaClinicaSigno[];
}

@Injectable({
  providedIn: 'root',
})
export class TriajeEvaluadorClinicoService {
  private readonly protocoloActivo = signal<ProtocoloTriajeConfig>(
    PROTOCOLO_TRIAJE_EMERGENCIA_ADULTOS,
  );

  asignar_protocolo(protocolo: ProtocoloTriajeConfig): void {
    this.protocoloActivo.set(protocolo);
  }

  evaluar(input: SignosVitalesInput): DecisionTriajeClinico {
    if (input.parametrosClinicos?.length) {
      return this.evaluar_desde_catalogo(input, input.parametrosClinicos);
    }

    const config = this.protocoloActivo();
    const alertasCriticas: AlertaClinicaSigno[] = [];

    const satNum = this.parse_numero(input.saturacion);
    const pasNum = this.parse_numero(input.paSistolica);
    const padNum = this.parse_numero(input.paDiastolica);
    const fcNum = this.parse_numero(input.fc);
    const frNum = this.parse_numero(input.fr);
    const tempNum = this.parse_numero(input.temperatura);
    const evaNum = this.parse_numero(input.eva);

    const satNivel = this.clasificar_signo(satNum, config.saturacion, (v) => {
      alertasCriticas.push({
        parametro: 'Sat. O₂',
        valor: `${v}%`,
        mensaje: config.saturacion.mensajeCritico(v),
        color: 'danger',
      });
    });

    const pasNivel = this.clasificar_signo(pasNum, config.pas, (v) => {
      alertasCriticas.push({
        parametro: 'PAS',
        valor: `${v} mmHg`,
        mensaje: config.pas.mensajeCritico(v),
        color: 'danger',
      });
    });

    const padNivel = this.clasificar_signo(padNum, config.pad, (v) => {
      alertasCriticas.push({
        parametro: 'PAD',
        valor: `${v} mmHg`,
        mensaje: config.pad.mensajeCritico(v),
        color: 'danger',
      });
    });

    const fcNivel = this.clasificar_signo(fcNum, config.fc, (v) => {
      alertasCriticas.push({
        parametro: 'FC',
        valor: `${v} lpm`,
        mensaje: config.fc.mensajeCritico(v),
        color: 'danger',
      });
    });

    const frNivel = this.clasificar_signo(frNum, config.fr, (v) => {
      alertasCriticas.push({
        parametro: 'FR',
        valor: `${v} rpm`,
        mensaje: config.fr.mensajeCritico(v),
        color: 'danger',
      });
    });

    const tempNivel = this.clasificar_signo(tempNum, config.temperatura, (v) => {
      alertasCriticas.push({
        parametro: 'Temp.',
        valor: `${v.toFixed(1)} °C`,
        mensaje: config.temperatura.mensajeCritico(v),
        color: 'danger',
      });
    });

    let evaNivel: NivelAlertaClinica = 'NO_INGRESADO';
    if (evaNum !== null) {
      if (config.eva.esCritico(evaNum)) {
        evaNivel = 'CRITICO';
        alertasCriticas.push({
          parametro: 'EVA',
          valor: `${evaNum}/10`,
          mensaje: 'Dolor extremo (EVA 9-10).',
          color: 'danger',
        });
      } else if (config.eva.esSevero(evaNum) || config.eva.esModerado(evaNum)) {
        evaNivel = 'ALTERADO';
      } else if (config.eva.esNormal(evaNum)) {
        evaNivel = 'NORMAL';
      }
    }

    const nivelesSignos = [
      satNivel,
      pasNivel,
      padNivel,
      fcNivel,
      frNivel,
      tempNivel,
      evaNivel,
    ];

    const ingresados = nivelesSignos.filter((n) => n !== 'NO_INGRESADO');
    const tieneCritico = nivelesSignos.some((n) => n === 'CRITICO');
    const tieneAlterado = nivelesSignos.some((n) => n === 'ALTERADO');
    const todosNormales = ingresados.length > 0 && ingresados.every((n) => n === 'NORMAL');

    let prioridadSugerida: NivelPrioridadTriaje | null = null;
    if (tieneCritico || input.esPacienteNn) {
      prioridadSugerida = CODIGOS_PRIORIDAD.I;
    } else if (
      evaNum !== null &&
      config.eva.esSevero(evaNum) ||
      (satNum !== null && satNum >= 90 && satNum <= 94) ||
      (pasNum !== null && pasNum >= 160 && pasNum <= 179) ||
      (tempNum !== null && tempNum >= 39.0 && tempNivel === 'ALTERADO')
    ) {
      prioridadSugerida = CODIGOS_PRIORIDAD.II;
    } else if (
      (evaNum !== null && config.eva.esModerado(evaNum)) ||
      tieneAlterado
    ) {
      prioridadSugerida = CODIGOS_PRIORIDAD.III;
    } else if (todosNormales) {
      prioridadSugerida = CODIGOS_PRIORIDAD.IV;
    }

    const vieneCaminando =
      String(input.condicionLlegadaCodigo ?? '')
        .trim()
        .toUpperCase() === CODIGOS_CONDICION_LLEGADA.CAMINANDO;

    const prioridad1Bloqueada =
      !input.esPacienteNn &&
      !tieneCritico &&
      (todosNormales || (vieneCaminando && !tieneCritico));

    return {
      signos: {
        temperatura: tempNivel,
        paSistolica: pasNivel,
        paDiastolica: padNivel,
        saturacion: satNivel,
        fc: fcNivel,
        fr: frNivel,
        eva: evaNivel,
      },
      tieneCritico,
      tieneAlterado,
      todosNormales,
      prioridadSugerida,
      prioridad1Bloqueada,
      alertasCriticas,
    };
  }

  private evaluar_desde_catalogo(
    input: SignosVitalesInput,
    parametros: readonly CatalogoParametroClinico[],
  ): DecisionTriajeClinico {
    const signos = {
      temperatura: this.nivel_desde_catalogo('TEMP', input.temperatura, parametros),
      paSistolica: this.nivel_desde_catalogo('PA', input.paSistolica, parametros),
      paDiastolica: this.nivel_desde_catalogo('PA', input.paDiastolica, parametros),
      saturacion: this.nivel_desde_catalogo('SATO2', input.saturacion, parametros),
      fc: this.nivel_desde_catalogo('FC', input.fc, parametros),
      fr: this.nivel_desde_catalogo('FR', input.fr, parametros),
      eva: this.nivel_desde_catalogo('EVA', input.eva, parametros),
    };
    const niveles = Object.values(signos);
    const ingresados = niveles.filter((nivel) => nivel !== 'NO_INGRESADO');
    const tieneCritico = niveles.some((nivel) => nivel === 'CRITICO');
    const tieneAlterado = niveles.some((nivel) => nivel === 'ALTERADO');
    const todosNormales = ingresados.length > 0 && ingresados.every((nivel) => nivel === 'NORMAL');
    const prioridadSugerida = tieneCritico || input.esPacienteNn
      ? CODIGOS_PRIORIDAD.I
      : tieneAlterado
        ? CODIGOS_PRIORIDAD.III
        : todosNormales
          ? CODIGOS_PRIORIDAD.IV
          : null;
    const alertasCriticas = this.alertas_criticas_desde_catalogo(input, parametros);

    return {
      signos,
      tieneCritico,
      tieneAlterado,
      todosNormales,
      prioridadSugerida,
      prioridad1Bloqueada: !input.esPacienteNn && !tieneCritico && todosNormales,
      alertasCriticas,
    };
  }

  private alertas_criticas_desde_catalogo(
    input: SignosVitalesInput,
    parametros: readonly CatalogoParametroClinico[],
  ): AlertaClinicaSigno[] {
    const valores: Array<{ codigo: string; etiqueta: string; valor: string | number | null | undefined }> = [
      { codigo: 'TEMP', etiqueta: 'Temp.', valor: input.temperatura },
      { codigo: 'PA', etiqueta: 'PAS', valor: input.paSistolica },
      { codigo: 'PA', etiqueta: 'PAD', valor: input.paDiastolica },
      { codigo: 'SATO2', etiqueta: 'Sat. O₂', valor: input.saturacion },
      { codigo: 'FC', etiqueta: 'FC', valor: input.fc },
      { codigo: 'FR', etiqueta: 'FR', valor: input.fr },
      { codigo: 'EVA', etiqueta: 'EVA', valor: input.eva },
    ];

    return valores.flatMap(({ codigo, etiqueta, valor }) => {
      if (valor === null || valor === undefined || String(valor).trim() === '') return [];
      const numero = Number(String(valor).replace(',', '.'));
      const parametro = parametros.find((item) => this.normalizar_codigo(item.codigo) === codigo);
      const alerta = parametro?.niveles_alerta.find((nivel) =>
        this.es_severidad_critica(nivel.severidad) &&
        nivel.genera_alerta !== false &&
        (nivel.valor_minimo === null || numero >= nivel.valor_minimo) &&
        (nivel.valor_maximo === null || numero <= nivel.valor_maximo),
      );
      return alerta
        ? [{
          parametro: etiqueta,
          valor: String(valor),
          mensaje: alerta.mensaje ?? alerta.nombre,
          color: this.color_catalogo(alerta.color),
        }]
        : [];
    });
  }

  private nivel_desde_catalogo(
    codigo: string,
    raw_value: string | number | null | undefined,
    parametros: readonly CatalogoParametroClinico[],
  ): NivelAlertaClinica {
    if (raw_value === null || raw_value === undefined || String(raw_value).trim() === '') {
      return 'NO_INGRESADO';
    }
    const value = Number(String(raw_value).replace(',', '.'));
    if (!Number.isFinite(value)) return 'NO_INGRESADO';
    const parametro = parametros.find((item) => this.normalizar_codigo(item.codigo) === codigo);
    if (!parametro) {
      return codigo === 'EVA' ? this.nivel_eva_respaldo(value) : 'NO_INGRESADO';
    }
    if (parametro.rangos_normales.some((rango) =>
      (rango.valor_minimo === null || value >= rango.valor_minimo) &&
      (rango.valor_maximo === null || value <= rango.valor_maximo))) {
      return 'NORMAL';
    }
    const alerta = parametro.niveles_alerta.find((nivel) =>
      (nivel.valor_minimo === null || value >= nivel.valor_minimo) &&
      (nivel.valor_maximo === null || value <= nivel.valor_maximo));
    if (!alerta) {
      return codigo === 'EVA' ? this.nivel_eva_respaldo(value) : 'NO_INGRESADO';
    }
    return this.es_severidad_critica(alerta.severidad) ? 'CRITICO' : 'ALTERADO';
  }

  private es_severidad_critica(severidad: string | null): boolean {
    const valor = String(severidad ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toUpperCase();

    return ['ALTA', 'ALTO', 'CRITICA', 'CRITICO', 'CRITICAL'].includes(valor);
  }

  private normalizar_codigo(codigo: string | null | undefined): string {
    return String(codigo ?? '').trim().toUpperCase();
  }

  private nivel_eva_respaldo(valor: number): NivelAlertaClinica {
    if (valor >= 9) return 'CRITICO';
    if (valor >= 4) return 'ALTERADO';
    if (valor >= 0) return 'NORMAL';
    return 'NO_INGRESADO';
  }

  private color_catalogo(color: string | null): PaletteColor | string {
    const valor = String(color ?? '').trim();
    if (!valor) return 'danger';

    const normalizado = valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    return {
      rojo: 'var(--palette-danger)',
      red: 'var(--palette-danger)',
      amarillo: 'var(--palette-warning)',
      amarillo_naranja: 'var(--palette-warning)',
      yellow: 'var(--palette-warning)',
      verde: 'var(--palette-success)',
      green: 'var(--palette-success)',
      azul: 'var(--palette-info)',
      blue: 'var(--palette-info)',
    }[normalizado] ?? valor;
  }

  nivel_a_color(nivel: NivelAlertaClinica): PaletteColor {
    switch (nivel) {
      case 'CRITICO':
        return 'danger';
      case 'ALTERADO':
        return 'warning';
      case 'NORMAL':
        return 'success';
      case 'NO_INGRESADO':
      default:
        return 'secondary';
    }
  }

  calcular_imc(
    pesoRaw: string | number | null | undefined,
    tallaRaw: string | number | null | undefined,
  ): { imc: string; clasificacion: string; estado: PaletteColor } {
    const pesoLimpio = String(pesoRaw ?? '')
      .replace(',', '.')
      .trim();
    const tallaLimpia = String(tallaRaw ?? '')
      .replace(',', '.')
      .trim();

    const peso = Number(pesoLimpio);
    const talla = Number(tallaLimpia);

    if (!peso || !talla || peso < 0.5 || peso > 300) {
      return { imc: '', clasificacion: 'Sin clasificación', estado: 'secondary' };
    }

    const tallaEnMetros = talla > 3 ? talla / 100 : talla;
    if (tallaEnMetros < 0.25 || tallaEnMetros > 2.5) {
      return { imc: '', clasificacion: 'Sin clasificación', estado: 'secondary' };
    }

    const imcNum = peso / (tallaEnMetros * tallaEnMetros);
    if (!Number.isFinite(imcNum) || imcNum <= 0) {
      return { imc: '', clasificacion: 'Sin clasificación', estado: 'secondary' };
    }

    const imc = imcNum.toFixed(2);
    let clasificacion = 'Normal';
    let estado: PaletteColor = 'success';

    if (imcNum < 18.5) {
      clasificacion = 'Bajo peso';
      estado = 'warning';
    } else if (imcNum >= 25 && imcNum < 30) {
      clasificacion = 'Sobrepeso';
      estado = 'warning';
    } else if (imcNum >= 30 && imcNum < 35) {
      clasificacion = 'Obesidad I';
      estado = 'danger';
    } else if (imcNum >= 35 && imcNum < 40) {
      clasificacion = 'Obesidad II';
      estado = 'danger';
    } else if (imcNum >= 40) {
      clasificacion = 'Obesidad III (Mórbida)';
      estado = 'danger';
    }

    return { imc, clasificacion, estado };
  }

  private clasificar_signo(
    valor: number | null,
    regla: ReglaSignoVital,
    onCritico: (v: number) => void,
  ): NivelAlertaClinica {
    if (valor === null) {
      return 'NO_INGRESADO';
    }

    if (regla.esCritico(valor)) {
      onCritico(valor);
      return 'CRITICO';
    }

    if (regla.esNormal(valor)) {
      return 'NORMAL';
    }

    if (regla.esAlterado(valor)) {
      return 'ALTERADO';
    }

    return 'ALTERADO';
  }

  private parse_numero(raw: string | number | null | undefined): number | null {
    if (raw === null || raw === undefined) {
      return null;
    }

    const texto = String(raw).replace(',', '.').trim();
    if (texto === '') {
      return null;
    }

    const num = Number(texto);
    return Number.isFinite(num) ? num : null;
  }
}
