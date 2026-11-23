import api from './api';
import { ApiResponse, PageResponse, WorkerProfile, WorkerService, WorkerApprovalStatus } from '../types';

export const workerService = {
  async getApprovedWorkers(params?: { page?: number; size?: number; sortBy?: string; sortDir?: string }) {
    const response = await api.get<ApiResponse<PageResponse<WorkerProfile>>>('/workers', { params });
    return response.data;
  },

  async getWorkerById(id: number) {
    const response = await api.get<ApiResponse<WorkerProfile>>(`/workers/${id}`);
    return response.data;
  },

  async getWorkerServices(id: number) {
    const response = await api.get<ApiResponse<WorkerService[]>>(`/workers/${id}/services`);
    return response.data;
  },

  async getMyProfile() {
    const response = await api.get<ApiResponse<WorkerProfile>>('/workers/me');
    return response.data;
  },

  async updateMyProfile(data: {
    bio?: string;
    profileImageUrl?: string;
    skills?: string[];
    experienceYears?: number;
    qualifications?: string;
    isAvailable?: boolean;
  }) {
    const response = await api.put<ApiResponse<WorkerProfile>>('/workers/me', data);
    return response.data;
  },

  async getMyServices() {
    const response = await api.get<ApiResponse<WorkerService[]>>('/workers/me/services');
    return response.data;
  },

  async addMyService(data: { serviceId: number; customPrice?: number; isActive?: boolean }) {
    const response = await api.post<ApiResponse<WorkerService>>('/workers/me/services', data);
    return response.data;
  },

  async removeMyService(serviceId: number) {
    const response = await api.delete<ApiResponse<null>>(`/workers/me/services/${serviceId}`);
    return response.data;
  },

  // Admin Worker Operations
  async getAdminWorkers(params?: { status?: WorkerApprovalStatus; page?: number; size?: number }) {
    const response = await api.get<ApiResponse<PageResponse<WorkerProfile>>>('/admin/workers', { params });
    return response.data;
  },

  async updateWorkerApproval(id: number, data: { status: WorkerApprovalStatus; rejectionReason?: string }) {
    const response = await api.put<ApiResponse<WorkerProfile>>(`/admin/workers/${id}/approval`, data);
    return response.data;
  },
};
