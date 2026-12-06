import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    HttpClient,
    HttpErrorResponse,
    HttpHeaders
} from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, finalize, map, switchMap } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../../core/auth/auth.service';
import { IconoComponent } from '../../../../shared/icono/icono.component';

type Rol = 'administrador' | 'trabajador' | 'cliente';

interface UsuarioDetalle {
    id_usuario: number;
    nombre: string;
    apellidos: string;
    usuario: string;
    rol: Rol;
    telefono: string | null;
    cliente?: {
        id_cliente?: number;
        ci?: string | null;
        direccion?: string | null;
    } | null;
    trabajador?: {
        id_trabajador?: number;
        especialidad?: string | null;
        salario_mensual?: number | string | null;
    } | null;
}

interface UsuarioRespuesta {
    message?: string;
    usuario?: UsuarioDetalle;
}

interface FormularioUsuario {
    rol: Rol;
    nombre: string;
    apellidos: string;
    telefono: string;
    usuario: string;
    contrasena: string;
    confirmar: string;
    ci: string;
    direccion: string;
    especialidad: string;
    salario_mensual: string;
}

const ESPECIALIDADES = [
    { valor: 'poda', texto: 'Poda' },
    { valor: 'mantenimiento', texto: 'Mantenimiento' },
    { valor: 'siembra', texto: 'Siembra' },
    { valor: 'diseno', texto: 'Diseño' },
    { valor: 'entrega', texto: 'Entrega' },
    { valor: 'dependiente', texto: 'Dependiente' }
];

const RESUMEN_ROL: Record<Rol, string> = {
    administrador:
        'Gestiona productos, usuarios, servicios, compras y solicitudes. Tiene acceso total al sistema.',
    trabajador:
        'Atiende las solicitudes de su especialidad y consulta su pago del mes. El dependiente también gestiona las compras.',
    cliente:
        'Compra productos, agenda servicios y sigue el estado de sus pedidos y solicitudes.'
};

@Component({
    selector: 'app-formulario-usuario',
    standalone: true,
    imports: [FormsModule, RouterLink, IconoComponent],
    templateUrl: './formulario-usuario.component.html',
    styleUrl: './formulario-usuario.component.css'
})
export class FormularioUsuarioComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);

    private readonly apiUrl = environment.apiUrl;
    private readonly usuariosUrl = `${this.apiUrl}/usuarios`;

    readonly especialidades = ESPECIALIDADES;

    // Id del usuario que se edita (null = nuevo)
    idUsuario = signal<number | null>(null);
    editando = computed(() => this.idUsuario() !== null);

    cargando = signal(false);
    guardando = signal(false);
    error = signal('');

    verContrasena = signal(false);
    verConfirmar = signal(false);

    form: FormularioUsuario = this.formularioVacio();

    // Ids de las fichas (solo al editar)
    private idCliente: number | null = null;
    private idTrabajador: number | null = null;

    private formularioVacio(): FormularioUsuario {
        return {
            rol: 'cliente',
            nombre: '',
            apellidos: '',
            telefono: '',
            usuario: '',
            contrasena: '',
            confirmar: '',
            ci: '',
            direccion: '',
            especialidad: '',
            salario_mensual: ''
        };
    }

    ngOnInit(): void {
        const idParam = this.route.snapshot.paramMap.get('id');

        if (idParam === null) {
            return; // /admin/usuarios/nuevo
        }

        const id = Number(idParam);

        if (!Number.isInteger(id) || id <= 0) {
            this.error.set('Identificador de usuario no válido.');
            return;
        }

        this.idUsuario.set(id);
        this.cargarUsuario(id);
    }

    // =====================================================
    // PETICIONES
    // =====================================================

    private opciones(): { headers?: HttpHeaders } {
        const token = this.authService.obtenerToken();

        return token
            ? { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) }
            : {};
    }

    private mensajeError(error: unknown, porDefecto: string): string {
        if (error instanceof HttpErrorResponse) {
            if (error.status === 0) {
                return 'No se pudo conectar con el servidor. Comprueba que el backend esté funcionando.';
            }

            const mensaje = error.error?.message;

            if (typeof mensaje === 'string' && mensaje.trim() !== '') {
                return mensaje;
            }
        }

        return porDefecto;
    }

    private cargarUsuario(id: number): void {
        this.cargando.set(true);
        this.error.set('');

        this.http
            .get<UsuarioRespuesta | UsuarioDetalle>(`${this.usuariosUrl}/${id}`, this.opciones())
            .subscribe({
                next: respuesta => {
                    const usuario = (
                        'usuario' in respuesta && typeof respuesta.usuario === 'object'
                            ? respuesta.usuario
                            : respuesta
                    ) as UsuarioDetalle | undefined;

                    if (!usuario || !usuario.id_usuario) {
                        this.error.set('No se encontró el usuario solicitado.');
                        this.cargando.set(false);
                        return;
                    }

                    this.idCliente = usuario.cliente?.id_cliente ?? null;
                    this.idTrabajador = usuario.trabajador?.id_trabajador ?? null;

                    const salario = usuario.trabajador?.salario_mensual;

                    this.form = {
                        rol: usuario.rol,
                        nombre: usuario.nombre ?? '',
                        apellidos: usuario.apellidos ?? '',
                        telefono: usuario.telefono ?? '',
                        usuario: usuario.usuario ?? '',
                        contrasena: '',
                        confirmar: '',
                        ci: usuario.cliente?.ci ?? '',
                        direccion: usuario.cliente?.direccion ?? '',
                        especialidad: usuario.trabajador?.especialidad ?? '',
                        salario_mensual:
                            salario === null || salario === undefined || salario === ''
                                ? ''
                                : String(Number(salario))
                    };

                    this.cargando.set(false);
                },
                error: (error: unknown) => {
                    this.error.set(
                        this.mensajeError(error, 'No fue posible cargar el usuario.')
                    );
                    this.cargando.set(false);
                }
            });
    }

    // =====================================================
    // VISTA
    // =====================================================

    get iniciales(): string {
        const nombre = this.form.nombre.trim().charAt(0);
        const apellido = this.form.apellidos.trim().charAt(0);

        return `${nombre}${apellido}`.toUpperCase();
    }

    get etiquetaRol(): string {
        switch (this.form.rol) {
            case 'administrador': return 'Administrador';
            case 'trabajador': return 'Trabajador';
            default: return 'Cliente';
        }
    }

    get resumenRol(): string {
        return RESUMEN_ROL[this.form.rol];
    }

    alternarContrasena(): void {
        this.verContrasena.update(v => !v);
    }

    alternarConfirmar(): void {
        this.verConfirmar.update(v => !v);
    }

    // Solo números en CI, teléfono y salario
    soloNumeros(evento: Event, campo: 'ci' | 'telefono'): void {
        const entrada = evento.target as HTMLInputElement;
        const limpio = entrada.value.replace(/[^0-9]/g, '');

        entrada.value = limpio;
        this.form[campo] = limpio;
    }

    // =====================================================
    // VALIDACIÓN
    // =====================================================

    private validar(): string {
        const f = this.form;
        const patronNombre = /^[\p{L}]+(?: [\p{L}]+)*$/u;

        const nombre = f.nombre.trim();
        const apellidos = f.apellidos.trim();
        const usuario = f.usuario.trim();

        if (!nombre || !patronNombre.test(nombre)) {
            return 'El nombre solo puede contener letras y espacios.';
        }

        if (nombre.length > 60) {
            return 'El nombre no puede superar los 60 caracteres.';
        }

        if (!apellidos || !patronNombre.test(apellidos)) {
            return 'Los apellidos solo pueden contener letras y espacios.';
        }

        if (apellidos.length > 100) {
            return 'Los apellidos no pueden superar los 100 caracteres.';
        }

        if (f.telefono.trim() !== '' && !/^[0-9]{8}$/.test(f.telefono.trim())) {
            return 'El teléfono debe contener exactamente 8 dígitos numéricos.';
        }

        if (!usuario) {
            return 'El nombre de usuario es obligatorio.';
        }

        if (usuario.length > 50) {
            return 'El nombre de usuario no puede superar los 50 caracteres.';
        }

        if (!/^[\p{L}\p{N}_.-]+$/u.test(usuario)) {
            return 'El usuario solo puede contener letras, números, punto, guion y guion bajo.';
        }

        // Contraseña: obligatoria al crear, opcional al editar
        const hayContrasena = f.contrasena !== '' || f.confirmar !== '';

        if (!this.editando() || hayContrasena) {
            if (f.contrasena.length < 6 || f.contrasena.length > 15) {
                return 'La contraseña debe tener entre 6 y 15 caracteres.';
            }

            if (f.contrasena !== f.confirmar) {
                return 'Las contraseñas no coinciden.';
            }
        }

        if (f.rol === 'cliente') {
            if (f.ci.trim() !== '' && !/^[0-9]{11}$/.test(f.ci.trim())) {
                return 'El carné de identidad debe tener exactamente 11 dígitos numéricos.';
            }

            if (f.direccion.trim().length > 255) {
                return 'La dirección no puede superar los 255 caracteres.';
            }
        }

        if (f.rol === 'trabajador') {
            if (!f.especialidad) {
                return 'Selecciona la especialidad del trabajador.';
            }

            const salario = this.salario();

            if (f.salario_mensual.trim() !== '' && (salario === null || salario < 0)) {
                return 'Escribe un salario mensual válido (0 o mayor).';
            }
        }

        return '';
    }

    private nulo(valor: string): string | null {
        const texto = valor.trim();

        return texto === '' ? null : texto;
    }

    private salario(): number | null {
        const texto = this.form.salario_mensual.trim().replace(',', '.');

        if (texto === '') {
            return null;
        }

        const numero = Number(texto);

        return Number.isFinite(numero) ? numero : null;
    }

    // =====================================================
    // GUARDAR
    // =====================================================

    guardar(): void {
        if (this.guardando()) {
            return;
        }

        const problema = this.validar();

        if (problema) {
            this.error.set(problema);
            return;
        }

        this.error.set('');
        this.guardando.set(true);

        const peticion$ = this.editando()
            ? this.actualizar()
            : this.crear();

        peticion$
            .pipe(finalize(() => this.guardando.set(false)))
            .subscribe({
                next: mensaje => {
                    this.router.navigate(['/admin/usuarios'], {
                        state: { mensaje }
                    });
                },
                error: (error: unknown) => {
                    this.error.set(
                        this.mensajeError(
                            error,
                            'No fue posible guardar el usuario. Revisa los datos.'
                        )
                    );
                }
            });
    }

    private crear(): Observable<string> {
        const f = this.form;

        const datos: Record<string, unknown> = {
            rol: f.rol,
            nombre: f.nombre.trim(),
            apellidos: f.apellidos.trim(),
            usuario: f.usuario.trim(),
            contrasena: f.contrasena,
            telefono: this.nulo(f.telefono)
        };

        if (f.rol === 'cliente') {
            datos['ci'] = this.nulo(f.ci);
            datos['direccion'] = this.nulo(f.direccion);
        }

        if (f.rol === 'trabajador') {
            datos['especialidad'] = f.especialidad;
            datos['salario_mensual'] = this.salario();
        }

        return this.http
            .post<UsuarioRespuesta>(this.usuariosUrl, datos, this.opciones())
            .pipe(map(r => r.message ?? 'Usuario registrado correctamente'));
    }

    private actualizar(): Observable<string> {
        const f = this.form;
        const id = this.idUsuario()!;

        const datos: Record<string, unknown> = {
            nombre: f.nombre.trim(),
            apellidos: f.apellidos.trim(),
            usuario: f.usuario.trim(),
            telefono: this.nulo(f.telefono)
        };

        // La contraseña solo se envía si se escribió una nueva
        if (f.contrasena !== '') {
            datos['contrasena'] = f.contrasena;
        }

        return this.http
            .put<UsuarioRespuesta>(`${this.usuariosUrl}/${id}`, datos, this.opciones())
            .pipe(
                switchMap(respuesta => {
                    const mensaje = respuesta.message ?? 'Usuario actualizado correctamente';

                    // Datos de la ficha (cliente / trabajador)
                    if (f.rol === 'cliente' && this.idCliente) {
                        return this.http
                            .put(
                                `${this.apiUrl}/clientes/${this.idCliente}`,
                                { ci: this.nulo(f.ci), direccion: this.nulo(f.direccion) },
                                this.opciones()
                            )
                            .pipe(map(() => mensaje));
                    }

                    if (f.rol === 'trabajador' && this.idTrabajador) {
                        return this.http
                            .put(
                                `${this.apiUrl}/trabajadores/${this.idTrabajador}`,
                                { especialidad: f.especialidad, salario_mensual: this.salario() },
                                this.opciones()
                            )
                            .pipe(map(() => mensaje));
                    }

                    return new Observable<string>(observador => {
                        observador.next(mensaje);
                        observador.complete();
                    });
                })
            );
    }
}