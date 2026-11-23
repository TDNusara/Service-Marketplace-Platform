import api from './api';
import { ApiResponse, AuthResponse, User, Role } from '../types';

export const authService = {
  async register(data: { fullName: string; email: string; password: string; phoneNumber?: string; role: Role }) {
    const response = await api.post<ApiResponse<AuthResponse>>('/auth/register', data);
    return response.data;
  },

  async login(data: { email: string; password: string }) {
    const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', data);
    return response.data;
  },

  async getCurrentUser() {
    const response = await api.get<ApiResponse<User>>('/auth/me');
    return response.data;
  },
};
