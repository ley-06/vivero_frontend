import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { environment } from '../../../../environments/environment';
import { dinero, fecha, fechaHora, hora, nombreCompleto } from '../../../shared/formatos';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ListaPaginada } from '../../../shared/lista/lista-paginada';
import {
    ESTADOS,
    Solicitud,
    descuentoPendiente,
    estaAbierta,
    nombreCliente,
    seccionesSolicitud,
    textoBusqueda,
    textoEstado
} from '../../../shared/solicitudes/solicitud';
import {
    SeccionDetalle,
    VentanaDetalleComponent
} from '../../../shared/ventana-detalle/ventana-detalle.component';

interface Candidato {
    id_trabajador: number;
    nombre: string;
    abiertas: number;
    ocupado: boolean;
}

@Component({
    selector: 'app-solicitudes-admin',
    standalone: true,
    imports: [IconoComponent, VentanaDetalleComponent],
    templateUrl: './solicitudes-admin.component.html',
    styleUrls: [
        '../servicios/servicios-admin/servicios-admin.component.css',
        '../../../shared/lista/lista.css'
    ]
})
export class SolicitudesAdminComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiUrl}/solicitudes`;

    readonly estados = ESTADOS;
    readonly lista = new ListaPaginada<Solicitud>(textoBusqueda);

    readonly dinero = dinero;
    readonly fecha = fecha;
    readonly hora = hora;
    readonly nombre = nombreCompleto;
    readonly cliente = nombreCliente;
    readonly textoEstado = textoEstado;
    readonly estaAbierta = estaAbierta;
    readonly descuentoPendiente = descuentoPendiente;

    cargando = signal(true);
    error = signal('');
    mensaje = signal('');
    errorAccion = signal('');

    pendientesDeDescuento = computed(
        () => this.lista.items().filter(descuentoPendiente).length
    );

    // Ventana "ver" (con asignación manual si quedó sin trabajador).
    vista = signal<Solicitud | null>(null);
    candidatos = signal<Candidato[] | null>(null);
    elegido = signal(0);

    // Ventana de descuento.
    aDescontar = signal<Solicitud | null>(null);
    monto = signal('');
    motivo = signal('');

    errorVentana = signal('');
    guardando = signal(false);

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.error.set('');

        this.http.get<{ solicitudes: Solicitud[] }>(this.url).subscribe({
            next: respuesta => {
                this.lista.items.set(respuesta.solicitudes);
                this.cargando.set(false);
            },
            error: (error: HttpErrorResponse) => {
                this.error.set(this.textoError(error));
                this.cargando.set(false);
            }
        });
    }

    verDetalle(solicitud: Solicitud): void {
        this.vista.set(solicitud);
        this.errorVentana.set('');
        this.candidatos.set(null);
        this.elegido.set(0);

        if (estaAbierta(solicitud) && !solicitud.trabajador) {
            this.http
                .get<{ candidatos: Candidato[] }>(`${this.url}/${solicitud.id_solicitud}/candidatos`)
                .subscribe({
                    next: respuesta => this.candidatos.set(respuesta.candidatos),
                    error: (error: HttpErrorResponse) => this.errorVentana.set(this.textoError(error))
                });
        }
    }

    secciones(s: Solicitud): SeccionDetalle[] {
        const campos = [
            { etiqueta: 'Trabajador', valor: nombreCompleto(s.trabajador?.usuario) || 'Sin asignar' },
            {
                etiqueta: 'Comisión',
                valor: s.estado === 'completado'
                    ? `${dinero(s.comision_trabajador)} (${s.porcentaje_comision} %)`
                    : '—'
            }
        ];

        if (s.estado === 'incumplida') {
            campos.push(
                { etiqueta: 'Plazo vencido', valor: fechaHora(s.fecha_incumplimiento) },
                {
                    etiqueta: 'Descuento',
                    valor: descuentoPendiente(s) ? 'Pendiente' : dinero(s.descuento_incumplimiento)
                },
                { etiqueta: 'Fecha del descuento', valor: fechaHora(s.fecha_descuento) },
                { etiqueta: 'Motivo', valor: s.motivo_incumplimiento || '—' }
            );
        }

        return [...seccionesSolicitud(s), { titulo: 'Trabajador y pago', campos }];
    }

    asignar(): void {
        const solicitud = this.vista();

        if (!solicitud || !this.elegido()) {
            return;
        }

        this.enviar(
            `${this.url}/${solicitud.id_solicitud}/trabajador`,
            { id_trabajador: this.elegido() },
            () => this.vista.set(null)
        );
    }

    elegirTrabajador(evento: Event): void {
        this.elegido.set(Number((evento.target as HTMLSelectElement).value));
    }

    cancelar(solicitud: Solicitud): void {
        if (!confirm(`¿Cancelar la solicitud #${solicitud.id_solicitud}? No se puede deshacer.`)) {
            return;
        }

        this.errorAccion.set('');

        this.http
            .patch<{ message: string }>(`${this.url}/${solicitud.id_solicitud}/cancelar`, {})
            .subscribe({
                next: respuesta => {
                    this.mensaje.set(respuesta.message);
                    setTimeout(() => this.mensaje.set(''), 4000);
                    this.cargar();
                },
                error: (error: HttpErrorResponse) => {
                    this.errorAccion.set(this.textoError(error));
                    this.cargar();
                }
            });
    }

    abrirDescuento(solicitud: Solicitud): void {
        this.aDescontar.set(solicitud);
        this.errorVentana.set('');
        this.monto.set(
            descuentoPendiente(solicitud) ? '' : String(solicitud.descuento_incumplimiento)
        );
        this.motivo.set(solicitud.motivo_incumplimiento ?? '');
    }

    escribirMonto(evento: Event): void {
        this.monto.set((evento.target as HTMLInputElement).value);
    }

    escribirMotivo(evento: Event): void {
        this.motivo.set((evento.target as HTMLTextAreaElement).value);
    }

    guardarDescuento(evento: Event): void {
        evento.preventDefault();

        const solicitud = this.aDescontar();
        const descuento = Number(this.monto());
        const motivo = this.motivo().trim();

        if (!solicitud) {
            return;
        }

        if (this.monto().trim() === '' || !(descuento >= 0)) {
            this.errorVentana.set('Escribe el monto a descontar (0 o mayor).');
            return;
        }

        if (motivo.length < 3) {
            this.errorVentana.set('Describe el motivo del descuento.');
            return;
        }

        this.enviar(
            `${this.url}/${solicitud.id_solicitud}/incumplimiento`,
            { descuento, motivo },
            () => this.aDescontar.set(null)
        );
    }

    private enviar(url: string, datos: object, alTerminar: () => void): void {
        this.guardando.set(true);
        this.errorVentana.set('');

        this.http.patch<{ message: string }>(url, datos).subscribe({
            next: respuesta => {
                this.guardando.set(false);
                alTerminar();
                this.mensaje.set(respuesta.message);
                setTimeout(() => this.mensaje.set(''), 4000);
                this.cargar();
            },
            error: (error: HttpErrorResponse) => {
                this.guardando.set(false);
                this.errorVentana.set(this.textoError(error));
            }
        });
    }

    private textoError(error: HttpErrorResponse): string {
        return error.error?.message ?? 'No se pudo conectar con el servidor.';
    }
}
