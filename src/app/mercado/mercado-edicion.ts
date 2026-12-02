import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MercadoService } from './mercado.service';
import { Producto } from './producto';

@Component({
  selector: 'app-mercado-edicion',
  imports: [FormsModule],
  template: `
    <div class="mercado-acciones">
      @if (modo() === 'editar') {
        <form (ngSubmit)="guardar()" #form="ngForm">
          <label>Precio <input type="number" name="precio" [(ngModel)]="precio" min="0" step="0.01" required></label>
          <label>Stock <input type="number" name="stock" [(ngModel)]="stock" min="0" step="1" required></label>
          <button type="submit" [disabled]="form.invalid || ocupado()">Guardar cambios</button>
          <button type="button" [disabled]="ocupado()" (click)="modo.set(null)">Cancelar</button>
        </form>
      } @else if (modo() === 'eliminar') {
        <p>¿Eliminar {{ producto().title }} de la lista?</p>
        <button type="button" [disabled]="ocupado()" (click)="eliminar()">Confirmar eliminación</button>
        <button type="button" [disabled]="ocupado()" (click)="modo.set(null)">Cancelar</button>
      } @else {
        <button type="button" (click)="editar()">Editar</button>
        <button type="button" (click)="modo.set('eliminar'); error.set(''); mensaje.set('')">Eliminar</button>
      }
      @if (ocupado()) { <p role="status">Enviando solicitud…</p> }
      @if (error()) { <p role="alert">{{ error() }}</p> }
      @if (mensaje()) { <p role="status">{{ mensaje() }}</p> }
    </div>
  `,
})
export class MercadoEdicion {
  readonly producto = input.required<Producto>();
  readonly eliminado = output<string>();
  private readonly mercado = inject(MercadoService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly modo = signal<'editar' | 'eliminar' | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');
  protected precio = 0;
  protected stock = 0;

  protected editar() {
    this.precio = this.producto().price;
    this.stock = this.producto().stock;
    this.error.set('');
    this.mensaje.set('');
    this.modo.set('editar');
  }

  protected guardar() {
    if (!Number.isFinite(this.precio) || this.precio < 0 ||
        !Number.isInteger(this.stock) || this.stock < 0) return;
    const { id, price, stock } = this.producto();
    const cambios = {
      ...(this.precio !== price ? { price: this.precio } : {}),
      ...(this.stock !== stock ? { stock: this.stock } : {}),
    };
    if (!Object.keys(cambios).length) {
      this.modo.set(null);
      this.mensaje.set('No hay cambios para guardar.');
      return;
    }
    this.ocupado.set(true);
    this.error.set('');
    this.mercado.cambiar(id, cambios).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.mensaje.set('Cambios guardados en la lista.');
        this.modo.set(null);
        this.ocupado.set(false);
      },
      error: error => this.mostrarError(error),
    });
  }

  protected eliminar() {
    this.ocupado.set(true);
    this.error.set('');
    this.mercado.eliminar(this.producto().id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: respuesta => {
        if (!respuesta.isDeleted) {
          this.error.set('La API no confirmó la eliminación.');
          this.ocupado.set(false);
          return;
        }
        this.eliminado.emit(this.producto().title);
        this.modo.set(null);
        this.ocupado.set(false);
      },
      error: error => this.mostrarError(error),
    });
  }

  private mostrarError(error: unknown) {
    this.error.set(this.mercado.mensaje(error));
    this.ocupado.set(false);
  }
}
