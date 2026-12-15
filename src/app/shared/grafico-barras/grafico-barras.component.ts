import { Component, Input, OnChanges } from '@angular/core';

import { dinero } from '../formatos';

export interface PuntoGrafico {
    etiqueta: string;
    ventas: number;
    servicios: number;
}

// Barras agrupadas (ventas y servicios) sobre un solo eje, con detalle al
// pasar el ratón o enfocar, leyenda y vista en tabla.
@Component({
    selector: 'app-grafico-barras',
    standalone: true,
    template: `
        <div class="leyenda">
            <span><i class="ventas"></i> Ventas (compras pagadas)</span>
            <span><i class="servicios"></i> Servicios (completados)</span>
            <button type="button" class="no-imprimir" (click)="enTabla = !enTabla">
                {{ enTabla ? 'Ver gráfico' : 'Ver tabla' }}
            </button>
        </div>

        @if (enTabla) {
            <table>
                <thead>
                    <tr><th>Período</th><th>Ventas</th><th>Servicios</th><th>Total</th></tr>
                </thead>
                <tbody>
                    @for (p of puntos; track p.etiqueta) {
                        <tr>
                            <td>{{ p.etiqueta }}</td>
                            <td>{{ dinero(p.ventas) }}</td>
                            <td>{{ dinero(p.servicios) }}</td>
                            <td>{{ dinero(p.ventas + p.servicios) }}</td>
                        </tr>
                    }
                </tbody>
            </table>
        } @else {
            <div class="grafico">
                <div class="eje" aria-hidden="true">
                    @for (marca of marcas; track marca) {
                        <span [style.bottom.%]="(marca / tope) * 100">{{ corto(marca) }}</span>
                    }
                </div>

                <div class="area">
                    <div class="plano" [style.min-width.px]="puntos.length * 44">
                        @for (marca of marcas; track marca) {
                            <div class="linea" [style.bottom.%]="(marca / tope) * 100"></div>
                        }

                        @for (p of puntos; track p.etiqueta; let i = $index) {
                            <div class="grupo" tabindex="0"
                                 [attr.aria-label]="p.etiqueta + ': ventas ' + dinero(p.ventas) + ', servicios ' + dinero(p.servicios)">
                                <div class="barra ventas" [style.height.%]="(p.ventas / tope) * 100"></div>
                                <div class="barra servicios" [style.height.%]="(p.servicios / tope) * 100"></div>

                                <div class="detalle" [class.izquierda]="i > puntos.length / 2" aria-hidden="true">
                                    <strong>{{ p.etiqueta }}</strong>
                                    <span><i class="ventas"></i> Ventas {{ dinero(p.ventas) }}</span>
                                    <span><i class="servicios"></i> Servicios {{ dinero(p.servicios) }}</span>
                                </div>
                                <small>{{ p.etiqueta }}</small>
                            </div>
                        }
                    </div>
                </div>
            </div>
        }
    `,
    styleUrl: './grafico-barras.component.css'
})
export class GraficoBarrasComponent implements OnChanges {

    @Input({ required: true }) puntos: PuntoGrafico[] = [];

    readonly dinero = dinero;

    enTabla = false;
    tope = 100;
    marcas: number[] = [];

    ngOnChanges(): void {
        const maximo = Math.max(1, ...this.puntos.flatMap(p => [p.ventas, p.servicios]));

        // Paso "redondo" (1, 2, 5 x 10^n) para cuatro divisiones.
        const bruto = maximo / 4;
        const base = Math.pow(10, Math.floor(Math.log10(bruto)));
        const paso = [1, 2, 2.5, 5, 10].map(f => f * base).find(v => v >= bruto)!;

        this.tope = paso * 4;
        this.marcas = [0, 1, 2, 3, 4].map(i => i * paso);
    }

    corto(valor: number): string {
        return valor >= 1000 ? `${+(valor / 1000).toFixed(1)}k` : String(+valor.toFixed(2));
    }
}
