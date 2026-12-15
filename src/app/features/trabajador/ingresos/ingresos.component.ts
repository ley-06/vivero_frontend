import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { environment } from '../../../../environments/environment';
import {
    BloqueNominaComponent,
    Reporte,
    ultimosMeses
} from '../../../shared/informes/bloque-nomina.component';

@Component({
    selector: 'app-mis-ingresos',
    standalone: true,
    imports: [FormsModule, BloqueNominaComponent],
    template: `
        <section class="informe">
            <header>
                <div>
                    <h1>Mis ingresos</h1>
                    <p class="subtitulo">Detalle de tu pago del mes.</p>
                </div>

                <div class="filtros no-imprimir">
                    <label>
                        Mes
                        <select [(ngModel)]="mes" (ngModelChange)="cargar()">
                            @for (m of meses; track m.valor) {
                                <option [value]="m.valor">{{ m.texto }}</option>
                            }
                        </select>
                    </label>
                </div>
            </header>

            @if (error()) {
                <div class="error" role="alert">{{ error() }}</div>
            }

            <!-- La API devuelve solo a quien ha iniciado sesión. -->
            @for (t of reporte()?.trabajadores ?? []; track t.id_trabajador) {
                <app-bloque-nomina [pago]="t" />
            }
        </section>
    `,
    styleUrl: '../../../shared/informes/informes.css'
})
export class MisIngresosComponent implements OnInit {

    private readonly http = inject(HttpClient);

    readonly meses = ultimosMeses();
    mes = this.meses[0].valor;

    reporte = signal<Reporte | null>(null);
    error = signal('');

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.error.set('');
        this.reporte.set(null);

        this.http
            .get<{ reporte: Reporte }>(`${environment.apiUrl}/reportes/pago-trabajador`, {
                params: { mes: this.mes }
            })
            .subscribe({
                next: r => this.reporte.set(r.reporte),
                error: (e: HttpErrorResponse) =>
                    this.error.set(e.error?.message ?? 'No se pudo conectar con el servidor.')
            });
    }
}
