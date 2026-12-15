import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';

import { HORAS_DISPONIBLES, aTextoFecha, errorAgenda, esDiaDisponible } from './agenda';

// Calendario y hora para programar servicios y entregas.
// El valor es "AAAA-MM-DDTHH:mm", o '' mientras falte el día o la hora.
@Component({
    selector: 'app-selector-agenda',
    standalone: true,
    templateUrl: './selector-agenda.component.html',
    styleUrl: './selector-agenda.component.css'
})
export class SelectorAgendaComponent implements OnChanges {

    @Input() valor = '';
    @Output() valorChange = new EventEmitter<string>();

    readonly horas = HORAS_DISPONIBLES;
    readonly diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

    dia = '';
    hora = '';

    // Primer día del mes que se muestra.
    mes = this.primeroDeMes(new Date());

    ngOnChanges(): void {
        if (this.valor && !errorAgenda(this.valor)) {
            [this.dia, this.hora] = this.valor.split('T');
            this.mes = this.primeroDeMes(new Date(`${this.dia}T00:00:00`));
        } else if (!this.valor && this.dia && this.hora) {
            // El formulario se vació desde fuera.
            this.dia = '';
            this.hora = '';
        }
    }

    private primeroDeMes(fecha: Date): Date {
        return new Date(fecha.getFullYear(), fecha.getMonth(), 1);
    }

    get nombreMes(): string {
        const nombre = this.mes.toLocaleDateString('es', { month: 'long', year: 'numeric' });

        return nombre.charAt(0).toLocaleUpperCase('es') + nombre.slice(1);
    }

    get esMesActual(): boolean {
        return this.mes <= this.primeroDeMes(new Date());
    }

    // Huecos hasta el lunes y días del mes.
    get celdas(): (Date | null)[] {
        const huecos = (this.mes.getDay() + 6) % 7;
        const total = new Date(this.mes.getFullYear(), this.mes.getMonth() + 1, 0).getDate();

        return [
            ...Array<null>(huecos).fill(null),
            ...Array.from(
                { length: total },
                (_, i) => new Date(this.mes.getFullYear(), this.mes.getMonth(), i + 1)
            )
        ];
    }

    disponible(fecha: Date): boolean {
        return esDiaDisponible(fecha);
    }

    texto(fecha: Date): string {
        return aTextoFecha(fecha);
    }

    cambiarMes(paso: number): void {
        this.mes = new Date(this.mes.getFullYear(), this.mes.getMonth() + paso, 1);
    }

    elegirDia(fecha: Date): void {
        this.dia = aTextoFecha(fecha);
        this.emitir();
    }

    elegirHora(evento: Event): void {
        this.hora = (evento.target as HTMLSelectElement).value;
        this.emitir();
    }

    private emitir(): void {
        this.valor = this.dia && this.hora ? `${this.dia}T${this.hora}` : '';
        this.valorChange.emit(this.valor);
    }
}
