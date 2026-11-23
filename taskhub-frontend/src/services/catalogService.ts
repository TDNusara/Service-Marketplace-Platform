import api from './api';
import { ApiResponse, Category, Service, PageResponse } from '../types';

export const catalogService = {
  async getCategories(activeOnly = false) {
    const response = await api.get<ApiResponse<Category[]>>(`/categories?activeOnly=${activeOnly}`);
    return response.data;
  },

  async createCategory(data: { name: string; description?: string; isActive?: boolean }) {
    const response = await api.post<ApiResponse<Category>>('/categories', data);
    return response.data;
  },

  async updateCategory(id: number, data: { name: string; description?: string; isActive?: boolean }) {
    const response = await api.put<ApiResponse<Category>>(`/categories/${id}`, data);
    return response.data;
  },

  async deleteCategory(id: number) {
    const response = await api.delete<ApiResponse<null>>(`/categories/${id}`);
    return response.data;
  },

  async getServices(params?: {
    keyword?: string;
    categoryId?: number;
    minPrice?: number;
    maxPrice?: number;
    isActive?: boolean;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: string;
  }) {
    const response = await api.get<ApiResponse<PageResponse<Service>>>('/services', { params });
    return response.data;
  },

  async getServiceById(id: number) {
    const response = await api.get<ApiResponse<Service>>(`/services/${id}`);
    return response.data;
  },

  async createService(data: {
    title: string;
    description?: string;
    basePrice: number;
    deliveryTimeDays: number;
    categoryId: number;
    isActive?: boolean;
  }) {
    const response = await api.post<ApiResponse<Service>>('/services', data);
    return response.data;
  },

  async updateService(
    id: number,
    data: {
      title: string;
      description?: string;
      basePrice: number;
      deliveryTimeDays: number;
      categoryId: number;
      isActive?: boolean;
    }
  ) {
    const response = await api.put<ApiResponse<Service>>(`/services/${id}`, data);
    return response.data;
  },

  async deleteService(id: number) {
    const response = await api.delete<ApiResponse<null>>(`/services/${id}`);
    return response.data;
  },
};
