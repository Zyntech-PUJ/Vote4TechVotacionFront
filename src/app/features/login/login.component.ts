import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  usuario = signal('');
  password = signal('');
  errorMsg = signal('');
  loading = signal(false);

  constructor(private authService: AuthService, private router: Router) {}

  volverAInicio(): void {
    this.router.navigate(['/']);
  }

  onSubmit(): void {
    if (!this.usuario() || !this.password()) {
      this.errorMsg.set('Por favor ingrese usuario y contraseña.');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set('');

    this.authService.login(this.usuario(), this.password()).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/configuracion']);
      },
      error: () => {
        this.loading.set(false);
        this.errorMsg.set('Credenciales inválidas. Intente de nuevo.');
      },
    });
  }
}
