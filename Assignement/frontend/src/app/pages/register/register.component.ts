import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent implements OnInit {
  loading = false;
  serverError = '';
  teamLeads: User[] = [];

  form = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['employee', Validators.required],
    teamLeadId: [''],
  });

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.form.controls.role.valueChanges.subscribe((role) => {
      if (role === 'employee') {
        this.form.controls.teamLeadId.setValidators([]);
      } else {
        this.form.controls.teamLeadId.setValue('');
        this.form.controls.teamLeadId.clearValidators();
      }
      this.form.controls.teamLeadId.updateValueAndValidity();
    });
  }

  submit(): void {
    this.serverError = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    const value = this.form.getRawValue();

    this.auth
      .register({
        username: value.username!,
        email: value.email!,
        password: value.password!,
        role: value.role!,
        teamLeadId: value.teamLeadId || undefined,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.loading = false;
          this.serverError = err.error?.message || 'Registration failed';
        },
      });
  }
}
