import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { environment } from '../../../../environments/environment';
import { nombreCompleto } from '../../../shared/formatos';

// Datos del cliente de una solicitud registrada en mostrador.
export interface DatosCliente {
    tipo: 'registrado' | 'nuevo';
    id_usuario: string;
    nombre: string;
    apellidos: string;
    ci: string;
    telefono: string;
    direccion: string;
}

export const clienteVacio = (tipo: DatosCliente['tipo'] = 'registrado'): DatosCliente => ({
    tipo,
    id_usuario: '',
    nombre: '',
    apellidos: '',
    ci: '',
    telefono: '',
    direccion: ''
});

export const errorCliente = (c: DatosCliente): string => {
    const letras = /^[\p{L}]+(?:[ '’-][\p{L}]+)*$/u;

    if (c.tipo === 'registrado' && !c.id_usuario) {
        return 'Selecciona el cliente registrado.';
    }

    if (!letras.test(c.nombre.trim()) || !letras.test(c.apellidos.trim())) {
        return 'Escribe el nombre y los apellidos del cliente.';
    }

    if (c.ci && !/^\d{11}$/.test(c.ci)) {
        return 'El carné del cliente debe tener 11 dígitos.';
    }

    if (c.telefono && !/^\d{8}$/.test(c.telefono)) {
        return 'El teléfono del cliente debe tener 8 dígitos.';
    }

    return '';
};

interface Cliente {
    id_usuario: number;
    ci: string | null;
    direccion: string | null;
    usuario: { nombre: string; apellidos: string; telefono: string | null };
}

@Component({
    selector: 'app-datos-cliente',
    standalone: true,
    imports: [FormsModule],
    templateUrl: './datos-cliente.component.html',
    styleUrls: [
        '../../../shared/panel-lateral/panel-lateral.css',
        './datos-cliente.component.css'
    ]
})
export class DatosClienteComponent implements OnInit {

    private readonly http = inject(HttpClient);

    @Input({ required: true }) datos!: DatosCliente;
    @Output() datosChange = new EventEmitter<DatosCliente>();

    // Al elegir un cliente registrado se proponen sus datos como destinatario.
    @Output() elegido = new EventEmitter<DatosCliente>();

    readonly nombre = nombreCompleto;

    clientes = signal<Cliente[]>([]);
    error = signal('');

    ngOnInit(): void {
        this.http.get<{ clientes: Cliente[] }>(`${environment.apiUrl}/clientes`).subscribe({
            next: r => this.clientes.set(
                [...r.clientes].sort((a, b) =>
                    nombreCompleto(a.usuario).localeCompare(nombreCompleto(b.usuario), 'es')
                )
            ),
            error: () => this.error.set('No se pudo cargar la lista de clientes.')
        });
    }

    cambiarTipo(tipo: DatosCliente['tipo']): void {
        this.datos = clienteVacio(tipo);
        this.datosChange.emit(this.datos);
        this.elegido.emit(this.datos);
    }

    elegirCliente(id: string): void {
        const c = this.clientes().find(x => String(x.id_usuario) === id);

        this.datos = {
            tipo: 'registrado',
            id_usuario: id,
            nombre: c?.usuario.nombre ?? '',
            apellidos: c?.usuario.apellidos ?? '',
            ci: c?.ci ?? '',
            telefono: c?.usuario.telefono ?? '',
            direccion: c?.direccion ?? ''
        };
        this.datosChange.emit(this.datos);
        this.elegido.emit(this.datos);
    }
}
