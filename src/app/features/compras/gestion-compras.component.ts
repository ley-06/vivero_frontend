import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { environment } from '../../../environments/environment';
import {
    Compra,
    ESTADOS_COMPRA,
    EstadoCompra,
    busquedaCompra,
    entregaDe,
    textoEstadoCompra
} from '../../shared/compras/compra';
import { DetalleCompraComponent } from '../../shared/compras/detalle-compra.component';
import { dinero, fecha, hora, nombreCompleto } from '../../shared/formatos';
import { IconoComponent } from '../../shared/icono/icono.component';
import { ListaPaginada } from '../../shared/lista/lista-paginada';

// Una sola lista para los dos perfiles: el administrador solo consulta;
// el dependiente además ve el total, cambia el estado y registra ventas.
@Component({
    selector: 'app-gestion-compras',
    standalone: true,
    imports: [RouterLink, IconoComponent, DetalleCompraComponent],
    templateUrl: './gestion-compras.component.html',
    styleUrls: [
        '../admin/servicios/servicios-admin/servicios-admin.component.css',
        '../../shared/lista/lista.css'
    ]
})
export class GestionComprasComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiUrl}/compras`;

    readonly esDependiente: boolean =
        inject(ActivatedRoute).snapshot.data['dependiente'] === true;

    readonly estados = ESTADOS_COMPRA;
    readonly lista = new ListaPaginada<Compra>(busquedaCompra);

    readonly dinero = dinero;
    readonly fecha = fecha;
    readonly hora = hora;
    readonly nombre = nombreCompleto;
    readonly entrega = entregaDe;
    readonly textoEstado = textoEstadoCompra;

    cargando = signal(true);
    error = signal('');
    mensaje = signal('');
    errorAccion = signal('');
    vista = signal<Compra | null>(null);
    guardando = signal(0);

    ngOnInit(): void {
        const aviso = (history.state as { mensaje?: string } | null)?.mensaje;

        if (aviso) {
            this.avisar(aviso);
        }

        this.cargar();
    }

    cargar(): void {
        this.error.set('');

        this.http.get<{ compras: Compra[] }>(this.url).subscribe({
            next: respuesta => {
                this.lista.items.set(respuesta.compras);
                this.cargando.set(false);
            },
            error: (error: HttpErrorResponse) => {
                this.error.set(error.error?.message ?? 'No se pudo conectar con el servidor.');
                this.cargando.set(false);
            }
        });
    }

    cambiarEstado(compra: Compra, evento: Event): void {
        const selector = evento.target as HTMLSelectElement;
        const estado = selector.value as EstadoCompra;

        if (
            estado === 'cancelada' &&
            !confirm('¿Cancelar la compra? Su entrega pendiente también se cancelará.')
        ) {
            selector.value = compra.estado;
            return;
        }

        this.errorAccion.set('');
        this.guardando.set(compra.id_compra);

        this.http.put(`${this.url}/${compra.id_compra}`, { estado }).subscribe({
            next: () => {
                this.guardando.set(0);
                this.avisar(`Compra #${compra.id_compra}: ${textoEstadoCompra(estado).toLowerCase()}.`);
                this.cargar();
            },
            error: (error: HttpErrorResponse) => {
                this.guardando.set(0);
                selector.value = compra.estado;
                this.errorAccion.set(error.error?.message ?? 'No se pudo cambiar el estado.');
            }
        });
    }

    private avisar(texto: string): void {
        this.mensaje.set(texto);
        setTimeout(() => this.mensaje.set(''), 4000);
    }
}
