import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { environment } from '../../../../environments/environment';
import { dinero, fecha, fechaHora, hora, nombreCompleto } from '../../../shared/formatos';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ListaPaginada } from '../../../shared/lista/lista-paginada';
import {
    ESTADOS,
    Solicitud,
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

// Mismos valores por defecto que la API (COMISION_NORMAL, COMISION_TARDE, límite).
const COMISION_NORMAL = 10;
const COMISION_TARDE = 5;
const LIMITE_HORAS = 48;

@Component({
    selector: 'app-solicitudes-trabajador',
    standalone: true,
    imports: [IconoComponent, VentanaDetalleComponent],
    templateUrl: './solicitudes-trabajador.component.html',
    styleUrls: [
        '../../admin/servicios/servicios-admin/servicios-admin.component.css',
        '../../../shared/lista/lista.css'
    ]
})
export class SolicitudesTrabajadorComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiUrl}/solicitudes`;

    readonly estados = ESTADOS;
    readonly lista = new ListaPaginada<Solicitud>(textoBusqueda);

    readonly normal = COMISION_NORMAL;
    readonly tarde = COMISION_TARDE;
    readonly limite = LIMITE_HORAS;

    readonly dinero = dinero;
    readonly fecha = fecha;
    readonly hora = hora;
    readonly fechaHora = fechaHora;
    readonly nombre = nombreCompleto;
    readonly cliente = nombreCliente;
    readonly textoEstado = textoEstado;
    readonly estaAbierta = estaAbierta;

    cargando = signal(true);
    error = signal('');
    mensaje = signal('');
    errorAccion = signal('');

    vista = signal<Solicitud | null>(null);
    aCompletar = signal<Solicitud | null>(null);
    errorVentana = signal('');
    guardando = signal(false);

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.error.set('');

        // La API devuelve solo las asignadas a quien ha iniciado sesión.
        this.http.get<{ solicitudes: Solicitud[] }>(this.url).subscribe({
            next: respuesta => {
                this.lista.items.set(respuesta.solicitudes);
                this.cargando.set(false);
            },
            error: (error: HttpErrorResponse) => {
                this.error.set(error.error?.message ?? 'No se pudo conectar con el servidor.');
                this.cargando.set(false);
            }
        });
    }

    secciones(s: Solicitud): SeccionDetalle[] {
        return seccionesSolicitud(s);
    }

    comisionPrevista(s: Solicitud): number {
        return Math.round(Number(s.costo_servicio) * COMISION_NORMAL) / 100;
    }

    // Lo que ocurrirá si se completa ahora. El cálculo definitivo lo hace la API.
    prevision(s: Solicitud): { texto: string; incumplida: boolean } {
        let retraso = 0;

        if (s.fecha_programada) {
            const plazo = new Date(s.fecha_programada);
            plazo.setHours(24, 0, 0, 0);
            retraso = Math.max(0, (Date.now() - plazo.getTime()) / 3_600_000);
        }

        if (retraso > LIMITE_HORAS) {
            return {
                texto: `Han pasado más de ${LIMITE_HORAS} h: quedará incumplida, sin comisión y con descuento.`,
                incumplida: true
            };
        }

        const porcentaje = retraso === 0 ? COMISION_NORMAL : COMISION_TARDE;
        const importe = Math.round(Number(s.costo_servicio) * porcentaje) / 100;

        return {
            texto: `${retraso === 0 ? 'En fecha' : 'Con retraso'}: comisión del ${porcentaje} % = ${dinero(importe)}`,
            incumplida: false
        };
    }

    // Avisa de que ya está trabajando en ella.
    iniciar(solicitud: Solicitud): void {
        if (this.guardando()) {
            return;
        }

        this.guardando.set(true);
        this.errorAccion.set('');

        this.http
            .patch(`${this.url}/${solicitud.id_solicitud}/estado`, { estado: 'en_proceso' })
            .subscribe({
                next: () => {
                    this.guardando.set(false);
                    this.mensaje.set('La solicitud quedó en proceso.');
                    setTimeout(() => this.mensaje.set(''), 4000);
                    this.cargar();
                },
                error: (error: HttpErrorResponse) => {
                    this.guardando.set(false);
                    this.errorAccion.set(error.error?.message ?? 'No se pudo iniciar.');
                }
            });
    }

    abrirCompletar(solicitud: Solicitud): void {
        this.errorVentana.set('');
        this.aCompletar.set(solicitud);
    }

    completar(): void {
        const solicitud = this.aCompletar();

        if (!solicitud || this.guardando()) {
            return;
        }

        this.guardando.set(true);

        this.http
            .patch<{ message: string }>(`${this.url}/${solicitud.id_solicitud}/completar`, {})
            .subscribe({
                next: respuesta => {
                    this.guardando.set(false);
                    this.aCompletar.set(null);
                    this.mensaje.set(respuesta.message);
                    setTimeout(() => this.mensaje.set(''), 5000);
                    this.cargar();
                },
                error: (error: HttpErrorResponse) => {
                    this.guardando.set(false);
                    this.errorVentana.set(error.error?.message ?? 'No se pudo completar.');
                }
            });
    }
}
