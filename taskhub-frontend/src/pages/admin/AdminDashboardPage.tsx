import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { workerService } from '../../services/workerService';
import { catalogService } from '../../services/catalogService';
import { orderService } from '../../services/orderService';
import { paymentService } from '../../services/paymentService';
import { WorkerProfile, Category, Service, Order, Payment, WorkerApprovalStatus } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { ActionDialogConfig, ActionDialogModal } from '../../components/ActionDialogModal';
import {
  Users,
  ShieldCheck,
  FolderTree,
  Hammer,
  ListOrdered,
  CreditCard,
  Check,
  X,
  Plus,
  Trash2,
  Banknote,
  AlertCircle
} from 'lucide-react';

type AdminTab = 'WORKERS' | 'CATEGORIES' | 'SERVICES' | 'ORDERS' | 'PAYMENTS';

const PATH_TO_TAB: Record<string, AdminTab> = {
  '/admin/dashboard': 'WORKERS',
  '/admin/workers': 'WORKERS',
  '/admin/categories': 'CATEGORIES',
  '/admin/services': 'SERVICES',
  '/admin/orders': 'ORDERS',
  '/admin/payments': 'PAYMENTS',
};

const TAB_TO_PATH: Record<AdminTab, string> = {
  WORKERS: '/admin/workers',
  CATEGORIES: '/admin/categories',
  SERVICES: '/admin/services',
  ORDERS: '/admin/orders',
  PAYMENTS: '/admin/payments',
};

export const AdminDashboardPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>(PATH_TO_TAB[location.pathname] || 'WORKERS');

  useEffect(() => {
    const nextTab = PATH_TO_TAB[location.pathname];
    if (nextTab) {
      setTab(nextTab);
    }
  }, [location.pathname]);

  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Category creation state
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Service creation state
  const [newServTitle, setNewServTitle] = useState('');
  const [newServDesc, setNewServDesc] = useState('');
  const [newServPrice, setNewServPrice] = useState('');
  const [newServDays, setNewServDays] = useState('3');
  const [newServCatId, setNewServCatId] = useState('');

  // Assign worker modal state
  const [assignOrderId, setAssignOrderId] = useState<number | null>(null);
  const [assignWorkerId, setAssignWorkerId] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [dialogConfig, setDialogConfig] = useState<ActionDialogConfig | null>(null);

  const loadAll = async () => {
    try {
      const [wRes, cRes, sRes, oRes, pRes] = await Promise.all([
        workerService.getAdminWorkers({ size: 100 }),
        catalogService.getCategories(false),
        catalogService.getServices({ size: 100 }),
        orderService.getAllOrdersForAdmin({ size: 100 }),
        paymentService.getAllPaymentsForAdmin({ size: 100 }),
      ]);

      if (wRes.success) setWorkers(wRes.data.content);
      if (cRes.success) setCategories(cRes.data);
      if (sRes.success) setServices(sRes.data.content);
      if (oRes.success) setOrders(oRes.data.content);
      if (pRes.success) setPayments(pRes.data.content);
    } catch (err) {
      console.error('Error loading admin data', err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Worker approval action
  const handleApproval = async (id: number, status: WorkerApprovalStatus) => {
    setActionError(null);
    if (status === 'REJECTED') {
      setDialogConfig({
        mode: 'prompt',
        title: 'Reject Worker Application',
        description: 'Provide a clear reason for rejecting this worker profile.',
        inputLabel: 'Rejection Reason',
        inputPlaceholder: 'Profile does not meet criteria...',
        defaultValue: 'Profile does not meet criteria',
        required: true,
        confirmLabel: 'Reject Worker',
        variant: 'danger',
        onConfirm: async (reason) => {
          try {
            await workerService.updateWorkerApproval(id, { status, rejectionReason: reason });
            loadAll();
          } catch (err: any) {
            setActionError(err.response?.data?.message || 'Action failed');
          }
        },
      });
      return;
    }

    try {
      await workerService.updateWorkerApproval(id, { status });
      loadAll();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Action failed');
    }
  };

  // Category create action
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      await catalogService.createCategory({ name: newCatName, description: newCatDesc });
      setNewCatName('');
      setNewCatDesc('');
      loadAll();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to create category');
    }
  };

  // Service create action
  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServCatId) return;
    setActionError(null);

    try {
      await catalogService.createService({
        title: newServTitle,
        description: newServDesc,
        basePrice: parseFloat(newServPrice),
        deliveryTimeDays: parseInt(newServDays),
        categoryId: parseInt(newServCatId),
      });
      setNewServTitle('');
      setNewServDesc('');
      setNewServPrice('');
      loadAll();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to create service');
    }
  };

  // Assign worker action
  const handleAssignWorker = async () => {
    if (!assignOrderId || !assignWorkerId) return;
    setActionError(null);
    try {
      await orderService.assignWorker(assignOrderId, { workerProfileId: Number(assignWorkerId) });
      setAssignOrderId(null);
      setAssignWorkerId('');
      loadAll();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Assignment failed');
    }
  };

  // Refund action
  const handleRefund = (paymentId: number) => {
    setActionError(null);
    setDialogConfig({
      mode: 'prompt',
      title: 'Refund Customer Payment',
      description: 'Enter the reason for processing this sandbox refund.',
      inputLabel: 'Refund Reason',
      inputPlaceholder: 'Admin processed refund...',
      defaultValue: 'Admin processed refund',
      required: true,
      confirmLabel: 'Confirm Refund',
      variant: 'danger',
      onConfirm: async (reason) => {
        try {
          await paymentService.refundPayment(paymentId, reason);
          loadAll();
        } catch (err: any) {
          setActionError(err.response?.data?.message || 'Refund failed');
        }
      },
    });
  };

  const pendingWorkers = workers.filter((w) => w.approvalStatus === 'PENDING').length;
  const platformRevenue = payments.filter((p) => p.paymentStatus === 'PAID').reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900">TaskHub Admin Console</h1>
        <p className="text-sm text-gray-600 mt-1">Platform administration, approvals, catalog, and financial monitoring</p>
      </div>

      {actionError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <Users className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Total Workers</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{workers.length}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Pending Approvals</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{pendingWorkers}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
            <ListOrdered className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Total Orders</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{orders.length}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Banknote className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Processed Revenue</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{formatCurrency(platformRevenue)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {[
          { key: 'WORKERS', label: `Worker Approvals (${pendingWorkers})`, icon: ShieldCheck },
          { key: 'CATEGORIES', label: `Categories (${categories.length})`, icon: FolderTree },
          { key: 'SERVICES', label: `Services (${services.length})`, icon: Hammer },
          { key: 'ORDERS', label: `Orders (${orders.length})`, icon: ListOrdered },
          { key: 'PAYMENTS', label: `Payments (${payments.length})`, icon: CreditCard },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => {
                const next = t.key as AdminTab;
                setTab(next);
                navigate(TAB_TO_PATH[next]);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                tab === t.key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT: WORKER APPROVALS */}
      {tab === 'WORKERS' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-bold text-gray-900 text-base">Worker Directory & Verification</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-5">Worker</th>
                  <th className="py-3 px-5">Experience</th>
                  <th className="py-3 px-5">Skills</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {workers.map((w) => (
                  <tr key={w.id} className="hover:bg-gray-50">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-gray-900">{w.fullName}</p>
                      <p className="text-xs text-gray-500">{w.email}</p>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-gray-600">{w.experienceYears || 0} years</td>
                    <td className="py-3.5 px-5">
                      <div className="flex flex-wrap gap-1">
                        {w.skills?.slice(0, 3).map((s) => (
                          <span key={s} className="text-[10px] bg-gray-100 px-2 py-0.5 rounded font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        w.approvalStatus === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                        w.approvalStatus === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {w.approvalStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      {w.approvalStatus !== 'APPROVED' && (
                        <button
                          onClick={() => handleApproval(w.id, 'APPROVED')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {w.approvalStatus !== 'REJECTED' && (
                        <button
                          onClick={() => handleApproval(w.id, 'REJECTED')}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: CATEGORIES */}
      {tab === 'CATEGORIES' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateCategory} className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-600" /> Create New Service Category
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Category Name (e.g. Design Services)"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
              <input
                type="text"
                placeholder="Description"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                className="p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700">
              Add Category
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            {categories.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">{c.name}</h4>
                  <p className="text-xs text-gray-500">{c.description || 'No description'}</p>
                </div>
                <button
                  onClick={() => catalogService.deleteCategory(c.id).then(loadAll)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: SERVICES */}
      {tab === 'SERVICES' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateService} className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-600" /> Create Marketplace Service
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Service Title"
                value={newServTitle}
                onChange={(e) => setNewServTitle(e.target.value)}
                className="p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
              <select
                required
                value={newServCatId}
                onChange={(e) => setNewServCatId(e.target.value)}
                className="p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              >
                <option value="">-- Choose Category --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                required
                placeholder="Base Price (Rs)"
                value={newServPrice}
                onChange={(e) => setNewServPrice(e.target.value)}
                className="p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
              <input
                type="number"
                required
                placeholder="Turnaround (Days)"
                value={newServDays}
                onChange={(e) => setNewServDays(e.target.value)}
                className="p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Description"
              value={newServDesc}
              onChange={(e) => setNewServDesc(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
            />
            <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700">
              Create Service
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            {services.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{s.categoryName}</span>
                  <h4 className="font-bold text-gray-900 text-sm mt-1">{s.title}</h4>
                  <p className="text-xs text-gray-500">{formatCurrency(s.basePrice)} • {s.deliveryTimeDays} days turnaround</p>
                </div>
                <button
                  onClick={() => catalogService.deleteService(s.id).then(loadAll)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: ORDERS */}
      {tab === 'ORDERS' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-bold text-gray-900 text-base">All Marketplace Orders</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-5">Order #</th>
                  <th className="py-3 px-5">Service</th>
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-5">Assigned Worker</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-blue-600">{o.orderNumber}</td>
                    <td className="py-3.5 px-5 font-bold text-gray-900">{o.serviceTitle}</td>
                    <td className="py-3.5 px-5 text-xs text-gray-600">{o.customerName}</td>
                    <td className="py-3.5 px-5 text-xs text-gray-600">
                      {o.workerName || <span className="text-amber-600 font-bold">Unassigned</span>}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">{o.status}</span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      {o.status === 'PENDING' && (
                        <button
                          onClick={() => setAssignOrderId(o.id)}
                          className="px-3 py-1.5 bg-blue-600 text-white font-bold text-xs rounded-lg hover:bg-blue-700"
                        >
                          Assign Worker
                        </button>
                      )}
                      <a
                        href={`/orders/${o.id}`}
                        className="px-3 py-1.5 bg-gray-100 text-gray-800 font-bold text-xs rounded-lg hover:bg-gray-200"
                      >
                        Inspect
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: PAYMENTS */}
      {tab === 'PAYMENTS' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-bold text-gray-900 text-base">Platform Payment Ledger</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-5">Txn ID</th>
                  <th className="py-3 px-5">Order #</th>
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-5">Amount</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-gray-600">{p.transactionId}</td>
                    <td className="py-3.5 px-5 text-xs text-blue-600">{p.orderNumber}</td>
                    <td className="py-3.5 px-5 text-xs text-gray-800">{p.customerName}</td>
                    <td className="py-3.5 px-5 font-bold text-gray-900">{formatCurrency(p.amount)}</td>
                    <td className="py-3.5 px-5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        p.paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-800' :
                        p.paymentStatus === 'REFUNDED' ? 'bg-purple-100 text-purple-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {p.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {p.paymentStatus === 'PAID' && (
                        <button
                          onClick={() => handleRefund(p.id)}
                          className="px-3 py-1 bg-red-50 text-red-700 hover:bg-red-100 font-bold text-xs rounded-lg"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Worker Assign Modal */}
      {assignOrderId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5">
            <h3 className="font-bold text-gray-900 text-lg">Assign Worker to Order #{assignOrderId}</h3>
            <select
              value={assignWorkerId}
              onChange={(e) => setAssignWorkerId(e.target.value)}
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
            >
              <option value="">-- Select Approved Worker --</option>
              {workers.filter((w) => w.approvalStatus === 'APPROVED' && w.isAvailable).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.fullName} (Rating: {w.averageRating.toFixed(1)} ★)
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={handleAssignWorker}
                disabled={!assignWorkerId}
                className="flex-1 py-3 bg-blue-600 text-white font-bold text-sm rounded-xl hover:bg-blue-700 disabled:opacity-40"
              >
                Confirm Assignment
              </button>
              <button
                onClick={() => setAssignOrderId(null)}
                className="px-4 py-3 bg-gray-100 text-gray-700 font-bold text-sm rounded-xl hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionDialogModal config={dialogConfig} onClose={() => setDialogConfig(null)} />
    </div>
  );
};
