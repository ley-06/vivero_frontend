import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { environment } from '../../../../environments/environment';
import { dinero } from '../../../shared/formatos';
import {
    BloqueNominaComponent,
    Reporte,
    ultimosMeses
} from '../../../shared/informes/bloque-nomina.component';

@Component({
    selector: 'app-nomina',
    standalone: true,
    imports: [FormsModule, BloqueNominaComponent],
    templateUrl: './nomina.component.html',
    styleUrl: '../../../shared/informes/informes.css'
})
export class NominaComponent implements OnInit {

    private readonly http = inject(HttpClient);

    readonly dinero = dinero;
    readonly meses = ultimosMeses();

    mes = this.meses[0].valor;

    reporte = signal<Reporte | null>(null);
    error = signal('');
    trabajador = signal(0);

    visibles = computed(() =>
        (this.reporte()?.trabajadores ?? []).filter(
            t => !this.trabajador() || t.id_trabajador === this.trabajador()
        )
    );

    totales = computed(() => {
        const suma = (campo: 'salario_mensual' | 'comisiones' | 'descuentos' | 'total_a_pagar') =>
            this.visibles().reduce((total, t) => total + t[campo], 0);

        return {
            salarios: suma('salario_mensual'),
            comisiones: suma('comisiones'),
            descuentos: suma('descuentos'),
            pagar: suma('total_a_pagar')
        };
    });

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.error.set('');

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

    imprimir(): void {
        window.print();
    }
}
