import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { environment } from '../../../../environments/environment';
import { aTextoFecha } from '../../../shared/agenda/agenda';
import { dinero } from '../../../shared/formatos';
import {
    GraficoBarrasComponent,
    PuntoGrafico
} from '../../../shared/grafico-barras/grafico-barras.component';

interface Recaudacion {
    desde: string;
    hasta: string;
    agrupar: 'mes' | 'dia';
    totales: {
        ventas: number;
        servicios: number;
        total: number;
        compras_pagadas: number;
        servicios_completados: number;
        servicios_incumplidos: number;
    };
    serie: { periodo: string; ventas: number; servicios: number }[];
}

interface Puesto {
    posicion: number;
    nombre: string;
    tipo: string | null;
    cantidad: number;
    ingreso: number;
}

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

@Component({
    selector: 'app-estadisticas',
    standalone: true,
    imports: [FormsModule, GraficoBarrasComponent],
    templateUrl: './estadisticas.component.html',
    styleUrls: ['../../../shared/informes/informes.css', './estadisticas.component.css']
})
export class EstadisticasComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiUrl}/estadisticas`;

    readonly dinero = dinero;
    readonly rangos = [
        { valor: 'semana', texto: 'Semana', dias: 7 },
        { valor: 'mes', texto: 'Mes', dias: 30 },
        { valor: '3meses', texto: '3 meses', dias: 90 },
        { valor: 'anio', texto: 'Año', dias: 365 }
    ];

    // Por defecto, los últimos 12 meses.
    desde = aTextoFecha(new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1));
    hasta = aTextoFecha(new Date());
    agrupar: 'mes' | 'dia' = 'mes';

    datos = signal<Recaudacion | null>(null);
    puntos = signal<PuntoGrafico[]>([]);
    error = signal('');

    rango = signal('anio');
    productos = signal<Puesto[]>([]);
    servicios = signal<Puesto[]>([]);

    ngOnInit(): void {
        this.aplicar();
        this.verTop(this.rango());
    }

    get diasRango(): number {
        return this.rangos.find(r => r.valor === this.rango())!.dias;
    }

    aplicar(): void {
        this.error.set('');

        const parametros = { desde: this.desde, hasta: this.hasta, agrupar: this.agrupar };

        this.http
            .get<{ recaudacion: Recaudacion }>(`${this.url}/recaudacion`, { params: parametros })
            .subscribe({
                next: r => {
                    this.datos.set(r.recaudacion);
                    this.puntos.set(this.completar(r.recaudacion));
                },
                error: (e: HttpErrorResponse) => this.fallo(e)
            });
    }

    verTop(rango: string): void {
        this.rango.set(rango);

        const params = { rango, limite: 10 };

        this.http
            .get<{ productos: (Puesto & { unidades: number })[] }>(`${this.url}/top-productos`, { params })
            .subscribe({
                next: r => this.productos.set(r.productos.map(p => ({ ...p, cantidad: p.unidades }))),
                error: (e: HttpErrorResponse) => this.fallo(e)
            });

        this.http
            .get<{ servicios: (Puesto & { solicitudes: number })[] }>(`${this.url}/top-servicios`, { params })
            .subscribe({
                next: r => this.servicios.set(r.servicios.map(s => ({ ...s, cantidad: s.solicitudes }))),
                error: (e: HttpErrorResponse) => this.fallo(e)
            });
    }

    porcentaje(puesto: Puesto, lista: Puesto[]): number {
        return (puesto.cantidad / Math.max(1, lista[0]?.cantidad ?? 1)) * 100;
    }

    imprimir(): void {
        window.print();
    }

    // La API omite los períodos sin movimientos: se rellenan con cero.
    private completar(r: Recaudacion): PuntoGrafico[] {
        const porPeriodo = new Map(r.serie.map(f => [f.periodo, f]));
        const puntos: PuntoGrafico[] = [];
        const dia = new Date(`${r.desde}T00:00:00`);
        const fin = new Date(`${r.hasta}T00:00:00`);

        if (r.agrupar === 'mes') {
            dia.setDate(1);
        }

        // Tope de seguridad: algo más de un año por días.
        while (dia <= fin && puntos.length < 400) {
            const clave = aTextoFecha(dia).slice(0, r.agrupar === 'mes' ? 7 : 10);
            const fila = porPeriodo.get(clave);

            puntos.push({
                etiqueta: r.agrupar === 'mes'
                    ? `${MESES[dia.getMonth()]} ${String(dia.getFullYear()).slice(2)}`
                    : `${dia.getDate()} ${MESES[dia.getMonth()]}`,
                ventas: fila?.ventas ?? 0,
                servicios: fila?.servicios ?? 0
            });

            if (r.agrupar === 'mes') {
                dia.setMonth(dia.getMonth() + 1);
            } else {
                dia.setDate(dia.getDate() + 1);
            }
        }

        return puntos;
    }

    private fallo(error: HttpErrorResponse): void {
        this.error.set(error.error?.message ?? 'No se pudo conectar con el servidor.');
    }
}
