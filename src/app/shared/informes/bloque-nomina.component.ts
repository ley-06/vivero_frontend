import { Component, Input } from '@angular/core';

import { dinero, fecha, fechaHora } from '../formatos';

export interface LineaNomina {
    id_solicitud: number;
    servicio: string | null;
    estado: string;
    fecha_programada: string | null;
    fecha_realizacion: string | null;
    costo_servicio: number;
    porcentaje_comision: number | null;
    comision: number;
    descuento: number;
    motivo: string | null;
    descuento_pendiente: boolean;
}

export interface PagoTrabajador {
    id_trabajador: number;
    nombre: string | null;
    especialidad: string | null;
    salario_mensual: number;
    comisiones: number;
    descuentos: number;
    total_a_pagar: number;
    resumen: { descuentos_pendientes: number };
    detalle: LineaNomina[];
}

export interface Reporte {
    mes: string;
    trabajadores: PagoTrabajador[];
    totales: { salarios: number; comisiones: number; descuentos: number; total_a_pagar: number };
}

export const ESPECIALIDADES: Record<string, string> = {
    poda: 'Poda',
    mantenimiento: 'Mantenimiento',
    siembra: 'Siembra',
    diseno: 'Diseño',
    entrega: 'Entrega',
    dependiente: 'Dependiente'
};

// Últimos 12 meses para los selectores: { valor: '2026-12', texto: 'Diciembre 2026' }.
export const ultimosMeses = (ahora = new Date()): { valor: string; texto: string }[] =>
    Array.from({ length: 12 }, (_, i) => {
        const d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
        const texto = d.toLocaleDateString('es', { month: 'long', year: 'numeric' }).replace(' de ', ' ');

        return {
            valor: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
            texto: texto.charAt(0).toUpperCase() + texto.slice(1)
        };
    });

// Pago de un trabajador en el mes: lo usan la nómina y "Mis ingresos".
@Component({
    selector: 'app-bloque-nomina',
    standalone: true,
    template: `
        <article class="tarjeta">
            <div class="persona">
                <span class="iniciales" aria-hidden="true">{{ iniciales }}</span>
                <div>
                    <h2>{{ pago.nombre }}</h2>
                    <p class="subtitulo">{{ especialidad }} · {{ pago.detalle.length }} servicio(s) cerrado(s)</p>
                </div>
                @if (pago.resumen.descuentos_pendientes) {
                    <span class="etiqueta mal">{{ pago.resumen.descuentos_pendientes }} descuento(s) pendiente(s)</span>
                }
            </div>

            <div class="cifras">
                <div class="casilla"><span>Salario mensual</span><strong>{{ dinero(pago.salario_mensual) }}</strong></div>
                <div class="casilla"><span>+ Comisiones</span><strong class="positivo">{{ dinero(pago.comisiones) }}</strong></div>
                <div class="casilla"><span>− Descuentos</span><strong class="negativo">{{ dinero(pago.descuentos) }}</strong></div>
                <div class="casilla total"><span>Total a pagar</span><strong>{{ dinero(pago.total_a_pagar) }}</strong></div>
            </div>

            @if (pago.detalle.length === 0) {
                <p class="vacio">Sin servicios cerrados este mes: solo se paga el salario base.</p>
            } @else {
                <div class="desplazable">
                    <table>
                        <thead>
                            <tr>
                                <th>Solicitud</th><th>Servicio</th><th>Programada</th><th>Realizada</th>
                                <th>Resultado</th><th class="num">Costo</th><th class="num">Comisión</th><th class="num">Descuento</th>
                            </tr>
                        </thead>
                        <tbody>
                            @for (l of pago.detalle; track l.id_solicitud) {
                                <tr>
                                    <td>#{{ l.id_solicitud }}</td>
                                    <td>{{ l.servicio }}</td>
                                    <td>{{ fecha(l.fecha_programada) }}</td>
                                    <td>{{ l.fecha_realizacion ? fechaHora(l.fecha_realizacion) : '—' }}</td>
                                    <td>
                                        @if (l.estado === 'incumplida') {
                                            <span class="etiqueta mal">Incumplida</span>
                                        } @else if (enFecha(l)) {
                                            <span class="etiqueta">En fecha · {{ l.porcentaje_comision }} %</span>
                                        } @else {
                                            <span class="etiqueta aviso">Con retraso · {{ l.porcentaje_comision }} %</span>
                                        }
                                    </td>
                                    <td class="num">{{ dinero(l.costo_servicio) }}</td>
                                    <td class="num positivo">{{ l.comision ? dinero(l.comision) : '—' }}</td>
                                    <td class="num negativo" [title]="l.motivo ?? ''">
                                        {{ l.descuento_pendiente ? 'Pendiente' : (l.descuento ? '− ' + dinero(l.descuento) : '—') }}
                                    </td>
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            }
        </article>
    `,
    styleUrls: ['./informes.css'],
    styles: [`
        .persona { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
        .persona > div { flex: 1; }
        .iniciales {
            display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%;
            background: #e5f4ed; color: #007149; font-weight: 700;
        }
        .cifras { margin-bottom: 14px; gap: 10px; }
        .casilla { padding: 10px 14px; border: 1px solid #e3ece6; border-radius: 10px; background: #f4f9f6; }
        .casilla span { display: block; color: #68796d; font-size: 12px; }
        .casilla strong { display: block; margin-top: 3px; font-size: 18px; }
        .total { border-color: #007149; background: #007149; }
        .total span, .total strong { color: #fff; }
    `]
})
export class BloqueNominaComponent {

    @Input({ required: true }) pago!: PagoTrabajador;

    readonly dinero = dinero;
    readonly fecha = fecha;
    readonly fechaHora = fechaHora;

    get iniciales(): string {
        return (this.pago.nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
    }

    get especialidad(): string {
        return ESPECIALIDADES[this.pago.especialidad ?? ''] ?? 'Sin especialidad';
    }

    // "En fecha" = se hizo antes de que acabara el día programado.
    enFecha(linea: LineaNomina): boolean {
        if (!linea.fecha_programada || !linea.fecha_realizacion) {
            return true;
        }

        const plazo = new Date(linea.fecha_programada);
        plazo.setHours(24, 0, 0, 0);

        return new Date(linea.fecha_realizacion) <= plazo;
    }
}
