
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { environment } from '../../../../../environments/environment';
import { IconoComponent } from '../../../../shared/icono/icono.component';

type TipoProducto = 'planta' | 'accesorio';

interface Producto {
  id_producto: number;
  tipo: TipoProducto;
  nombre: string;
  descripcion: string;
  precio: number | string;
  imagen?: string | null;
  imagen_url?: string | null;
  activo: boolean;
  planta?: {
    ubicacion?: string;
    suelo?: string;
    riego?: string;
    area?: string | number;
    proposito?: string;
  } | null;
  accesorio?: {
    tamano?: string;
  } | null;
}

interface RespuestaProducto {
  status: string;
  producto: Producto;
  message?: string;
}

@Component({
  selector: 'app-formulario-producto',
  standalone: true,
  imports: [CommonModule, FormsModule, IconoComponent],
  templateUrl: './formulario-producto.component.html',
  styleUrl: './formulario-producto.component.css'
})
export class FormularioProductoComponent implements OnInit {

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly apiUrl = `${environment.apiUrl}/productos`;

  cargando = signal(false);
  guardando = signal(false);
  errorFormulario = signal('');
  mensajeImagen = signal('');

  productoId: number | null = null;

  imagenSeleccionada: File | null = null;
  imagenActual: string | null = null;
  vistaPrevia: string | null = null;

  form = {
    tipo: 'planta' as TipoProducto,
    nombre: '',
    descripcion: '',
    precio: null as number | null,
    activo: true,

    // Datos de plantas
    ubicacion: '',
    suelo: '',
    riego: '',
    area: null as number | null,
    proposito: '',

    // Datos de accesorios
    tamano: ''
  };

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.productoId = Number(id);

      if (!Number.isInteger(this.productoId) || this.productoId <= 0) {
        this.errorFormulario.set('El identificador del producto no es válido.');
        return;
      }

      this.cargarProducto(this.productoId);
    }
  }

  get esEdicion(): boolean {
    return this.productoId !== null;
  }

  cambiarTipo(tipo: TipoProducto): void {
    this.form.tipo = tipo;
    this.errorFormulario.set('');
  }

  cargarProducto(id: number): void {
    this.cargando.set(true);
    this.errorFormulario.set('');

    this.http.get<RespuestaProducto>(`${this.apiUrl}/${id}`).subscribe({
      next: (respuesta) => {
        const p = respuesta.producto;

        if (!p) {
          this.errorFormulario.set('No se encontró el producto solicitado.');
          this.cargando.set(false);
          return;
        }

        this.form = {
          tipo: p.tipo,
          nombre: p.nombre ?? '',
          descripcion: p.descripcion ?? '',
          precio: Number(p.precio),
          activo: p.activo !== false,

          ubicacion: p.planta?.ubicacion ?? '',
          suelo: p.planta?.suelo ?? '',
          riego: p.planta?.riego ?? '',
          area: p.planta?.area != null ? Number(p.planta.area) : null,
          proposito: p.planta?.proposito ?? '',

          tamano: p.accesorio?.tamano ?? ''
        };

        this.imagenActual = p.imagen_url || p.imagen || null;

        if (this.imagenActual) {
          this.vistaPrevia = this.obtenerUrlImagen(this.imagenActual);
        }

        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorFormulario.set(
          error.error?.message || 'No fue posible cargar los datos del producto.'
        );
        this.cargando.set(false);
      }
    });
  }

  seleccionarImagen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];

    this.mensajeImagen.set('');

    if (!archivo) {
      return;
    }

    const formatosPermitidos = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp'
    ];

    if (!formatosPermitidos.includes(archivo.type)) {
      this.mensajeImagen.set('Selecciona una imagen JPG, PNG, GIF o WEBP.');
      input.value = '';
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      this.mensajeImagen.set('La imagen no puede superar los 5 MB.');
      input.value = '';
      return;
    }

    if (this.vistaPrevia?.startsWith('blob:')) {
      URL.revokeObjectURL(this.vistaPrevia);
    }

    this.imagenSeleccionada = archivo;
    this.vistaPrevia = URL.createObjectURL(archivo);
  }

  quitarImagen(): void {
    if (this.vistaPrevia?.startsWith('blob:')) {
      URL.revokeObjectURL(this.vistaPrevia);
    }

    this.imagenSeleccionada = null;
    this.vistaPrevia = null;
    this.imagenActual = null;
    this.mensajeImagen.set('');
  }

  validarFormulario(): boolean {
    this.errorFormulario.set('');

    if (!this.form.nombre.trim()) {
      this.errorFormulario.set('El nombre del producto es obligatorio.');
      return false;
    }

    if (this.form.nombre.trim().length < 2) {
      this.errorFormulario.set('El nombre debe tener al menos 2 caracteres.');
      return false;
    }

    if (!this.form.descripcion.trim()) {
      this.errorFormulario.set('La descripción es obligatoria.');
      return false;
    }

    if (
      this.form.precio === null ||
      !Number.isFinite(Number(this.form.precio)) ||
      Number(this.form.precio) < 0
    ) {
      this.errorFormulario.set('Introduce un precio válido, igual o superior a cero.');
      return false;
    }

    if (this.form.tipo === 'planta') {
      if (!this.form.ubicacion.trim()) {
        this.errorFormulario.set('Indica la ubicación de la planta.');
        return false;
      }

      if (!this.form.suelo.trim()) {
        this.errorFormulario.set('Indica el tipo de suelo.');
        return false;
      }

      if (!this.form.riego.trim()) {
        this.errorFormulario.set('Indica las necesidades de riego.');
        return false;
      }

      if (
        this.form.area === null ||
        !Number.isFinite(Number(this.form.area)) ||
        Number(this.form.area) <= 0
      ) {
        this.errorFormulario.set('Introduce un área válida mayor que cero.');
        return false;
      }

      if (!this.form.proposito.trim()) {
        this.errorFormulario.set('Indica el propósito de la planta.');
        return false;
      }
    }

    if (this.form.tipo === 'accesorio' && !this.form.tamano.trim()) {
      this.errorFormulario.set('Indica el tamaño del accesorio.');
      return false;
    }

    return true;
  }

  guardar(): void {
    if (this.guardando() || this.cargando()) {
      return;
    }

    if (!this.validarFormulario()) {
      return;
    }

    const datos: Record<string, unknown> = {
      tipo: this.form.tipo,
      nombre: this.form.nombre.trim(),
      descripcion: this.form.descripcion.trim(),
      precio: Number(this.form.precio),
      activo: this.form.activo
    };

    if (this.form.tipo === 'planta') {
      datos['planta'] = {
        ubicacion: this.form.ubicacion.trim(),
        suelo: this.form.suelo.trim(),
        riego: this.form.riego.trim(),
        area: Number(this.form.area),
        proposito: this.form.proposito.trim()
      };
    } else {
      datos['accesorio'] = {
        tamano: this.form.tamano.trim()
      };
    }

    this.guardando.set(true);
    this.errorFormulario.set('');

    const peticion = this.esEdicion
      ? this.http.put<RespuestaProducto>(`${this.apiUrl}/${this.productoId}`, datos)
      : this.http.post<RespuestaProducto>(this.apiUrl, datos);

    peticion.subscribe({
      next: (respuesta) => {
        const id = this.productoId ?? respuesta.producto?.id_producto;

        if (this.imagenSeleccionada && id) {
          this.subirImagen(id);
          return;
        }

        this.guardando.set(false);
        this.router.navigate(['/admin/productos'], {
          queryParams: {
            actualizado: this.esEdicion ? '1' : '0'
          }
        });
      },
      error: (error: HttpErrorResponse) => {
        this.errorFormulario.set(
          error.error?.message || 'No fue posible guardar el producto.'
        );
        this.guardando.set(false);
      }
    });
  }

  private subirImagen(id: number): void {
    if (!this.imagenSeleccionada) {
      return;
    }

    const datos = new FormData();
    datos.append('imagen', this.imagenSeleccionada);

    this.http.post(`${this.apiUrl}/${id}/imagen`, datos).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/admin/productos']);
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);
        this.errorFormulario.set(
          error.error?.message ||
          'El producto se guardó, pero no se pudo subir la imagen. Puedes intentarlo nuevamente editándolo.'
        );
      }
    });
  }

  cancelar(): void {
    if (this.vistaPrevia?.startsWith('blob:')) {
      URL.revokeObjectURL(this.vistaPrevia);
    }

    this.router.navigate(['/admin/productos']);
  }

  private obtenerUrlImagen(imagen: string): string {
    if (/^https?:\/\//i.test(imagen)) {
      return imagen;
    }

    const base = environment.apiUrl.replace(/\/api\/?$/, '');

    return `${base}/${imagen.replace(/^\/+/, '')}`;
  }
}
