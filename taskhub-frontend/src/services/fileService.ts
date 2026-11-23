import api from './api';
import { ApiResponse, OrderFile, FileCategory, Revision, RevisionRequest } from '../types';

export const fileService = {
  async uploadOrderFiles(orderId: number, files: File[], category: FileCategory) {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    formData.append('category', category);

    const response = await api.post<ApiResponse<OrderFile[]>>(`/orders/${orderId}/files`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async getOrderFiles(orderId: number) {
    const response = await api.get<ApiResponse<OrderFile[]>>(`/orders/${orderId}/files`);
    return response.data;
  },

  getDownloadUrl(fileId: number) {
    return `/api/orders/files/${fileId}/download`;
  },
};

export const revisionService = {
  async requestRevision(orderId: number, data: RevisionRequest) {
    const response = await api.post<ApiResponse<Revision>>(`/orders/${orderId}/revisions`, data);
    return response.data;
  },

  async getRevisions(orderId: number) {
    const response = await api.get<ApiResponse<Revision[]>>(`/orders/${orderId}/revisions`);
    return response.data;
  },
};
