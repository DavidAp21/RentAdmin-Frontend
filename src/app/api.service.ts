import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
export type Row = Record<string, any>;
@Injectable({providedIn: 'root'})
export class ApiService {
  private http = inject(HttpClient);
  private base = 'http://localhost:8080/api';
  get token(): string { return sessionStorage.getItem('rentadmin.token') || ''; }
  get name(): string { return sessionStorage.getItem('rentadmin.name') || 'Administrador'; }
  private headers() { return new HttpHeaders({Authorization: `Bearer ${this.token}`}); }
  async login(username: string, password: string) {
    const result = await firstValueFrom(this.http.post<Row>(`${this.base}/auth/login`, {username,password}));
    if (!result['token']) throw new Error('El servidor no devolvió un token.');
    sessionStorage.setItem('rentadmin.token', result['token']);
    sessionStorage.setItem('rentadmin.name', result['nombres'] || username);
  }
  logout() { sessionStorage.removeItem('rentadmin.token'); sessionStorage.removeItem('rentadmin.name'); }
  list(path: string) { return firstValueFrom(this.http.get<Row[]>(`${this.base}/${path}`, {headers:this.headers()})); }
  dashboard() { return firstValueFrom(this.http.get<Row>(`${this.base}/dashboard`, {headers:this.headers()})); }
  save(path: string, data: Row, id: number | null) {
    const opts = {headers:this.headers()};
    return firstValueFrom(id === null ? this.http.post<Row>(`${this.base}/${path}`, data, opts) : this.http.put<Row>(`${this.base}/${path}/${id}`, data, opts));
  }
  remove(path: string, id: number) { return firstValueFrom(this.http.delete<void>(`${this.base}/${path}/${id}`, {headers:this.headers()})); }
}
