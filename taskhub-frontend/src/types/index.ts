// TaskHub TypeScript Type Definitions

export type Role = 'CUSTOMER' | 'WORKER' | 'ADMIN';

export type OrderStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'REVISION_REQUESTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type WorkerApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type PaymentMethod = 'PAYHERE_SANDBOX' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'PAYPAL_SANDBOX' | 'WALLET_SANDBOX';
export type FileCategory = 'REQUIREMENT' | 'DELIVERABLE';
export type RevisionStatus = 'PENDING' | 'RESOLVED';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  pageNo: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  phoneNumber?: string;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  id: number;
  fullName: string;
  email: string;
  role: Role;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Service {
  id: number;
  title: string;
  description?: string;
  basePrice: number;
  deliveryTimeDays: number;
  isActive: boolean;
  categoryId: number;
  categoryName: string;
  createdAt: string;
  updatedAt?: string;
}

export interface WorkerProfile {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phoneNumber?: string;
  bio?: string;
  profileImageUrl?: string;
  skills: string[];
  experienceYears?: number;
  qualifications?: string;
  approvalStatus: WorkerApprovalStatus;
  rejectionReason?: string;
  isAvailable: boolean;
  averageRating: number;
  totalReviews: number;
  totalCompletedOrders: number;
  createdAt: string;
}

export interface WorkerService {
  id: number;
  serviceId: number;
  serviceTitle: string;
  categoryName: string;
  basePrice: number;
  customPrice?: number;
  effectivePrice: number;
  deliveryTimeDays: number;
  isActive: boolean;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  workerProfileId?: number;
  workerName?: string;
  workerEmail?: string;
  serviceId: number;
  serviceTitle: string;
  categoryName: string;
  requirements: string;
  price: number;
  status: OrderStatus;
  estimatedDeliveryDate?: string;
  completedAt?: string;
  submissionNotes?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderStatusHistory {
  id: number;
  fromStatus?: OrderStatus;
  toStatus: OrderStatus;
  changedByUserId: number;
  changedByName: string;
  changedByRole: string;
  comment?: string;
  timestamp: string;
}

export interface OrderDetails {
  order: Order;
  statusHistory: OrderStatusHistory[];
}

export interface OrderFile {
  id: number;
  orderId: number;
  originalFileName: string;
  fileType?: string;
  fileSize: number;
  fileCategory: FileCategory;
  uploadedByUserId: number;
  uploadedByName: string;
  downloadUrl: string;
  createdAt: string;
}

export interface Revision {
  id: number;
  orderId: number;
  revisionNumber: number;
  reason: string;
  requestedByUserId: number;
  requestedByName: string;
  status: RevisionStatus;
  resolvedAt?: string;
  createdAt: string;
}

export interface Payment {
  id: number;
  orderId: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  transactionId: string;
  amount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paidAt?: string;
  refundedAt?: string;
  failureReason?: string;
  createdAt: string;
}

export interface PayHereCheckoutInit {
  configured: boolean;
  sandbox: boolean;
  merchantId?: string;
  returnUrl?: string;
  cancelUrl?: string;
  notifyUrl?: string;
  orderId: string;
  items: string;
  currency: string;
  amount: string;
  hash?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryCountry?: string;
  custom1?: string;
  custom2?: string;
}

export interface RevisionRequest {
  reason: string;
}

export interface Review {
  id: number;
  orderId: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  workerProfileId: number;
  workerName: string;
  serviceTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}
