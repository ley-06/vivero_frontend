
import { Component, OnInit, inject } from '@angular/core';
import {
    FormBuilder,
    FormGroup,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
    HttpClient,
    HttpErrorResponse,
    HttpHeaders
} from '@angular/common/http';

import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../../core/auth/auth.service';
import { IconoComponent } from '../../../../shared/icono/icono.component';

type TipoServicio =
    | 'poda'
    | 'mantenimiento'
    | 'siembra'
    | 'diseno'
    | 'entrega';

interface Servicio {
    id_servicio: number;
    tipo: TipoServicio;
    nombre: string;
    costo: number | string;
    descripcion: string | null;
    activo: boolean;
}

interface RespuestaServicio {
    status?: string;
    message?: string;
    servicio?: Servicio;
}

@Component({
    selector: 'app-formulario-servicio',
    standalone: true,
    imports: [
        ReactiveFormsModule,
        RouterLink,
        IconoComponent
    ],
    templateUrl: './formulario-servicio.component.html',
    styleUrls: [
        '../../usuarios/formulario-usuario/formulario-usuario.component.css',
        './formulario-servicio.component.css'
    ]
})
export class FormularioServicioComponent implements OnInit {

    private readonly fb = inject(FormBuilder);
    private readonly http = inject(HttpClient);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);

    private readonly serviciosUrl = `${environment.apiUrl}/servicios`;

    form!: FormGroup;

    cargando = false;
    enviando = false;
    error: string | null = null;

    esEdicion = false;
    idServicio: number | null = null;

    readonly tipos: { valor: TipoServicio; etiqueta: string }[] = [
        { valor: 'poda', etiqueta: 'Poda' },
        { valor: 'mantenimiento', etiqueta: 'Mantenimiento' },
        { valor: 'siembra', etiqueta: 'Siembra' },
        { valor: 'diseno', etiqueta: 'Diseño' },
        { valor: 'entrega', etiqueta: 'Entrega' }
    ];

    ngOnInit(): void {
        this.form = this.fb.group({
            tipo: ['poda', Validators.required],
            nombre: ['', [
                Validators.required,
                Validators.maxLength(150)
            ]],
            costo: [null as number | null, [
                Validators.required,
                Validators.min(0)
            ]],
            descripcion: [''],
            activo: [true]
        });

        const idParam = this.route.snapshot.paramMap.get('id');

        if (idParam) {
            const id = Number(idParam);

            if (!Number.isInteger(id) || id <= 0) {
                this.error = 'El identificador del servicio no es válido.';
                return;
            }

            this.esEdicion = true;
            this.idServicio = id;
            this.cargarServicio(id);
        }
    }

    private opciones(): { headers?: HttpHeaders } {
        const token = this.authService.obtenerToken();

        return token
            ? {
                headers: new HttpHeaders({
                    Authorization: `Bearer ${token}`
                })
            }
            : {};
    }

    private obtenerMensajeError(
        error: unknown,
        mensajePorDefecto: string
    ): string {
        if (error instanceof HttpErrorResponse) {
            return error.error?.message ||
                error.error?.mensaje ||
                mensajePorDefecto;
        }

        return mensajePorDefecto;
    }

    cargarServicio(id: number): void {
        this.cargando = true;
        this.error = null;

        this.http.get<RespuestaServicio>(
            `${this.serviciosUrl}/${id}`,
            this.opciones()
        ).subscribe({
            next: (respuesta) => {
                const servicio = respuesta.servicio;

                if (!servicio) {
                    this.error = 'No se encontró el servicio solicitado.';
                    this.cargando = false;
                    return;
                }

                this.form.patchValue({
                    tipo: servicio.tipo,
                    nombre: servicio.nombre ?? '',
                    costo: Number(servicio.costo),
                    descripcion: servicio.descripcion ?? '',
                    activo: servicio.activo !== false
                });

                this.cargando = false;
            },
            error: (error: unknown) => {
                this.error = this.obtenerMensajeError(
                    error,
                    'No se pudo cargar el servicio.'
                );

                this.cargando = false;
            }
        });
    }

    get titulo(): string {
        return this.esEdicion
            ? 'Editar servicio'
            : 'Nuevo servicio';
    }

    get subtitulo(): string {
        return this.esEdicion
            ? 'Modifica los datos del servicio del catálogo.'
            : 'Registra un nuevo servicio en el catálogo del vivero.';
    }

    get textoBoton(): string {
        return this.esEdicion
            ? 'Guardar cambios'
            : 'Crear servicio';
    }

    onSubmit(): void {
        if (this.enviando || this.cargando) {
            return;
        }

        const problema = this.validar();

        if (problema) {
            this.error = problema;
            return;
        }

        this.enviando = true;
        this.error = null;

        const datos = {
            tipo: this.form.value.tipo as TipoServicio,
            nombre: String(this.form.value.nombre).trim(),
            costo: Number(this.form.value.costo),
            descripcion: String(
                this.form.value.descripcion ?? ''
            ).trim() || null,
            activo: Boolean(this.form.value.activo)
        };

        const peticion = this.esEdicion && this.idServicio
            ? this.http.put<RespuestaServicio>(
                `${this.serviciosUrl}/${this.idServicio}`,
                datos,
                this.opciones()
            )
            : this.http.post<RespuestaServicio>(
                this.serviciosUrl,
                datos,
                this.opciones()
            );

        peticion.subscribe({
            next: () => {
                this.enviando = false;

                this.router.navigate(['/admin/servicios'], {
                    state: {
                        mensaje: this.esEdicion
                            ? 'Servicio actualizado correctamente.'
                            : 'Servicio creado correctamente.'
                    }
                });
            },
            error: (error: unknown) => {
                this.error = this.obtenerMensajeError(
                    error,
                    'No fue posible guardar el servicio.'
                );

                this.enviando = false;
            }
        });
    }

    // Un solo aviso arriba, como en el formulario de usuario.
    private validar(): string {
        const { nombre, costo } = this.form.getRawValue();

        if (!String(nombre ?? '').trim()) {
            return 'El nombre del servicio es obligatorio.';
        }

        if (String(nombre).trim().length > 150) {
            return 'El nombre no puede superar los 150 caracteres.';
        }

        if (costo === null || costo === '' || !(Number(costo) >= 0)) {
            return 'Escribe un costo válido (0 o mayor).';
        }

        return '';
    }
}
