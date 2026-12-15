import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';

import { dinero, fechaHora, nombreCompleto } from '../formatos';
import { EstadoSolicitud, textoEstado } from '../solicitudes/solicitud';
import {
    SeccionDetalle,
    VentanaDetalleComponent
} from '../ventana-detalle/ventana-detalle.component';
import { Compra, entregaDe, textoEstadoCompra } from './compra';

// Ventana "ver" de una compra: resumen, entrega y líneas.
@Component({
    selector: 'app-detalle-compra',
    standalone: true,
    imports: [VentanaDetalleComponent],
    template: `
        <app-ventana-detalle
            [titulo]="'Compra #' + compra.id_compra"
            [subtitulo]="cliente"
            icono="carrito"
            [secciones]="secciones"
            (cerrar)="cerrar.emit()">

            <h3>Productos</h3>

            <table>
                <thead>
                    <tr>
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Cant.</th>
                        <th>Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    @for (d of compra.detalles; track d.id_producto) {
                        <tr>
                            <td>{{ d.producto?.nombre }}</td>
                            <td>{{ dinero(d.total / d.cantidad) }}</td>
                            <td>{{ d.cantidad }}</td>
                            <td>{{ dinero(d.total) }}</td>
                        </tr>
                    }
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="3">Total en productos</td>
                        <td>{{ dinero(compra.total) }}</td>
                    </tr>
                </tfoot>
            </table>
        </app-ventana-detalle>
    `,
    styles: [`
        h3 { margin: 18px 0 8px; color: #007149; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th, td { padding: 8px 6px; border-bottom: 1px solid #edf2ee; text-align: right; }
        th:first-child, td:first-child { text-align: left; }
        th { color: #718078; font-size: 11px; text-transform: uppercase; }
        tfoot td { border-bottom: none; color: #007149; font-weight: 700; }
    `]
})
export class DetalleCompraComponent implements OnChanges {

    @Input({ required: true }) compra!: Compra;
    @Output() cerrar = new EventEmitter<void>();

    readonly dinero = dinero;

    cliente = '';
    secciones: SeccionDetalle[] = [];

    ngOnChanges(): void {
        const compra = this.compra;
        const entrega = entregaDe(compra);
        const unidades = compra.detalles.reduce((suma, d) => suma + d.cantidad, 0);

        this.cliente = nombreCompleto(compra.usuario);
        this.secciones = [
            {
                titulo: 'Resumen',
                campos: [
                    { etiqueta: 'Fecha de compra', valor: fechaHora(compra.fecha_gestion) },
                    { etiqueta: 'Estado', valor: textoEstadoCompra(compra.estado) },
                    { etiqueta: 'Teléfono del cliente', valor: compra.usuario?.telefono || '—' },
                    { etiqueta: 'Unidades', valor: String(unidades) }
                ]
            },
            ...(entrega ? [{
                titulo: 'Entrega a domicilio',
                campos: [
                    { etiqueta: 'Fecha programada', valor: fechaHora(entrega.fecha_programada) },
                    { etiqueta: 'Costo de la entrega', valor: dinero(entrega.costo_servicio) },
                    { etiqueta: 'Estado de la entrega', valor: textoEstado(entrega.estado as EstadoSolicitud) },
                    { etiqueta: 'Municipio', valor: entrega.municipio || '—' },
                    { etiqueta: 'Quién recibe', valor: entrega.nombre_destinatario || '—' },
                    { etiqueta: 'CI', valor: entrega.ci_destinatario || '—' },
                    { etiqueta: 'Teléfono', valor: entrega.telefono_destinatario || '—' },
                    { etiqueta: 'Dirección', valor: entrega.direccion_servicio || '—', ancho: true }
                ]
            }] : [])
        ];
    }
}
