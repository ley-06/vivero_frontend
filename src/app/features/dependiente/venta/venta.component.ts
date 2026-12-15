import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { errorAgenda } from '../../../shared/agenda/agenda';
import { SelectorAgendaComponent } from '../../../shared/agenda/selector-agenda.component';
import { dinero, nombreCompleto, sinTildes, urlImagen } from '../../../shared/formatos';
import { IconoComponent } from '../../../shared/icono/icono.component';

interface Producto {
    id_producto: number;
    tipo: 'planta' | 'accesorio';
    nombre: string;
    descripcion: string | null;
    precio: number;
    imagen: string | null;
    imagen_url?: string | null;
    activo: boolean;
    planta?: Record<string, string | null> | null;
    accesorio?: { tamano: string | null } | null;
}

interface Cliente {
    id_usuario: number;
    ci: string | null;
    direccion: string | null;
    usuario: { nombre: string; apellidos: string; telefono: string | null };
}

interface Zona {
    id_servicio: number;
    nombre: string;
    costo: number;
}

const NOMBRE = /^[\p{L}]+(?:[ '’-][\p{L}]+)*$/u;

// Venta en mostrador en dos pasos: elegir productos y ticket de caja.
// La selección se conserva al filtrar y al volver del ticket.
@Component({
    selector: 'app-venta-mostrador',
    standalone: true,
    imports: [FormsModule, RouterLink, IconoComponent, SelectorAgendaComponent],
    templateUrl: './venta.component.html',
    styleUrls: [
        '../../admin/servicios/servicios-admin/servicios-admin.component.css',
        '../../../shared/lista/lista.css',
        './venta.component.css'
    ]
})
export class VentaMostradorComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);
    private readonly api = environment.apiUrl;

    readonly dinero = dinero;
    readonly nombre = nombreCompleto;

    paso = signal<'productos' | 'ticket'>('productos');
    error = signal('');
    guardando = signal(false);

    // ---------- Productos ----------
    productos = signal<Producto[]>([]);
    cargando = signal(true);
    texto = signal('');
    tipo = signal('');
    cantidades = signal(new Map<number, number>());

    visibles = computed(() => {
        const texto = sinTildes(this.texto());

        return this.productos().filter(p =>
            (!this.tipo() || p.tipo === this.tipo()) &&
            (!texto || sinTildes(`${p.nombre} ${p.descripcion ?? ''}`).includes(texto))
        );
    });

    lineas = computed(() =>
        this.productos()
            .filter(p => this.cantidades().has(p.id_producto))
            .map(p => {
                const cantidad = this.cantidades().get(p.id_producto)!;

                return { producto: p, cantidad, subtotal: p.precio * cantidad };
            })
    );

    unidades = computed(() => this.lineas().reduce((suma, l) => suma + l.cantidad, 0));
    totalProductos = computed(() => this.lineas().reduce((suma, l) => suma + l.subtotal, 0));

    // ---------- Ticket ----------
    clientes = signal<Cliente[]>([]);
    zonas = signal<Zona[]>([]);

    // '' = sin elegir, 'nuevo' o el id_usuario de un cliente.
    cliente = '';
    nuevo = { nombre: '', apellidos: '', ci: '', telefono: '', direccion: '' };

    conEntrega = false;
    zona = '';
    fechaEntrega = '';
    destinatario = { nombre: '', ci: '', telefono: '', direccion: '' };

    ngOnInit(): void {
        this.http.get<{ productos: Producto[] }>(`${this.api}/productos`).subscribe({
            next: r => {
                this.productos.set(r.productos.filter(p => p.activo));
                this.cargando.set(false);
            },
            error: (e: HttpErrorResponse) => {
                this.fallo(e);
                this.cargando.set(false);
            }
        });

        this.http.get<{ clientes: Cliente[] }>(`${this.api}/clientes`).subscribe({
            next: r => this.clientes.set(
                [...r.clientes].sort((a, b) =>
                    nombreCompleto(a.usuario).localeCompare(nombreCompleto(b.usuario), 'es')
                )
            ),
            error: (e: HttpErrorResponse) => this.fallo(e)
        });

        this.http
            .get<{ servicios: Zona[] }>(`${this.api}/servicios?tipo=entrega&activo=true`)
            .subscribe({
                next: r => this.zonas.set(r.servicios.map(s => ({
                    ...s,
                    nombre: s.nombre.replace(/^\s*Entrega\s*-\s*/i, '')
                }))),
                error: (e: HttpErrorResponse) => this.fallo(e)
            });
    }

    private fallo(error: HttpErrorResponse): void {
        this.error.set(error.error?.message ?? 'No se pudo conectar con el servidor.');
    }

    imagen(p: Producto): string | null {
        return urlImagen(this.api, p.imagen_url || p.imagen);
    }

    detalles(p: Producto): string {
        const datos = p.tipo === 'accesorio'
            ? [p.accesorio?.tamano && `Tamaño ${p.accesorio.tamano}`]
            : [
                p.planta?.['ubicacion'],
                p.planta?.['suelo'],
                p.planta?.['riego'] && `Riego ${p.planta['riego']}`,
                p.planta?.['area'] && `Área ${p.planta['area']}`,
                p.planta?.['proposito']
            ];

        return datos.filter(Boolean).join(' · ') || '—';
    }

    elegir(p: Producto, evento: Event): void {
        this.fijar(p.id_producto, (evento.target as HTMLInputElement).checked ? 1 : null);
    }

    cambiarCantidad(p: Producto, evento: Event): void {
        const campo = evento.target as HTMLInputElement;
        const cantidad = Math.min(99, Math.max(1, Math.trunc(Number(campo.value)) || 1));

        campo.value = String(cantidad);
        this.fijar(p.id_producto, cantidad);
    }

    private fijar(id: number, cantidad: number | null): void {
        const mapa = new Map(this.cantidades());

        if (cantidad === null) {
            mapa.delete(id);
        } else {
            mapa.set(id, cantidad);
        }

        this.cantidades.set(mapa);
        this.error.set('');
    }

    irAlTicket(): void {
        if (this.lineas().length === 0) {
            this.error.set('Elige al menos un producto.');
            return;
        }

        this.error.set('');
        this.paso.set('ticket');
    }

    volverAProductos(): void {
        this.error.set('');
        this.paso.set('productos');
    }

    get clienteElegido(): Cliente | undefined {
        return this.clientes().find(c => String(c.id_usuario) === this.cliente);
    }

    get costoEntrega(): number {
        const zona = this.zonas().find(z => String(z.id_servicio) === this.zona);

        return this.conEntrega && zona ? Number(zona.costo) : 0;
    }

    // Al elegir cliente o activar la entrega se proponen sus datos como destinatario.
    proponerDestinatario(): void {
        const elegido = this.clienteElegido;

        this.destinatario = this.cliente === 'nuevo'
            ? {
                nombre: `${this.nuevo.nombre} ${this.nuevo.apellidos}`.trim(),
                ci: this.nuevo.ci,
                telefono: this.nuevo.telefono,
                direccion: this.nuevo.direccion
            }
            : {
                nombre: nombreCompleto(elegido?.usuario),
                ci: elegido?.ci ?? '',
                telefono: elegido?.usuario.telefono ?? '',
                direccion: elegido?.direccion ?? ''
            };
    }

    private problema(): string {
        if (!this.cliente) {
            return 'Selecciona un cliente registrado o uno nuevo.';
        }

        if (this.cliente === 'nuevo') {
            const n = this.nuevo;

            if (!NOMBRE.test(n.nombre.trim()) || !NOMBRE.test(n.apellidos.trim())) {
                return 'Escribe el nombre y los apellidos del cliente.';
            }

            if (!/^\d{11}$/.test(n.ci)) {
                return 'El carné del cliente debe tener 11 dígitos.';
            }

            if (!/^\d{8}$/.test(n.telefono)) {
                return 'El teléfono del cliente debe tener 8 dígitos.';
            }

            if (!n.direccion.trim()) {
                return 'Escribe la dirección del cliente.';
            }
        }

        if (!this.conEntrega) {
            return '';
        }

        if (!this.zona) {
            return 'Selecciona el municipio de entrega.';
        }

        const fecha = errorAgenda(this.fechaEntrega);

        if (fecha) {
            return `Fecha de entrega: ${fecha}`;
        }

        const d = this.destinatario;

        if (!NOMBRE.test(d.nombre.trim().replace(/\s+/g, ' '))) {
            return 'Escribe el nombre de quien recibe.';
        }

        if (!/^\d{11}$/.test(d.ci)) {
            return 'El carné de quien recibe debe tener 11 dígitos.';
        }

        if (!/^\d{8}$/.test(d.telefono)) {
            return 'El teléfono de quien recibe debe tener 8 dígitos.';
        }

        if (d.direccion.trim().length < 5) {
            return 'Escribe la dirección de entrega.';
        }

        return '';
    }

    registrar(): void {
        const problema = this.problema();

        if (problema || this.guardando()) {
            this.error.set(problema);
            return;
        }

        const datos = {
            items: this.lineas().map(l => ({
                id_producto: l.producto.id_producto,
                cantidad: l.cantidad
            })),
            ...(this.cliente === 'nuevo'
                ? { cliente_nuevo: this.nuevo }
                : { id_usuario: Number(this.cliente) }),
            ...(this.conEntrega && {
                entrega: {
                    id_servicio: Number(this.zona),
                    fecha_programada: this.fechaEntrega,
                    nombre_destinatario: this.destinatario.nombre.trim().replace(/\s+/g, ' '),
                    ci_destinatario: this.destinatario.ci,
                    telefono_destinatario: this.destinatario.telefono,
                    direccion_servicio: this.destinatario.direccion.trim()
                }
            })
        };

        this.guardando.set(true);
        this.error.set('');

        this.http.post<{ message: string }>(`${this.api}/compras`, datos).subscribe({
            next: respuesta => {
                this.router.navigate(['/dependiente/compras'], {
                    state: { mensaje: respuesta.message }
                });
            },
            error: (e: HttpErrorResponse) => {
                this.guardando.set(false);
                this.fallo(e);
            }
        });
    }
}
