import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { Order, OrderStatus } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { getOrderStatusBadge } from '../../utils/orderStatus';
import { ActionDialogConfig, ActionDialogModal } from '../../components/ActionDialogModal';
import { AlertCircle, ChevronLeft, ChevronRight, Search } from 'lucide-react';

const STATUS_FILTERS: { label: string; value: OrderStatus | 'ALL' }[] = [
  { label: 'All Assignments', value: 'ALL' },
  { label: 'New Assigned', value: 'ASSIGNED' },
  { label: 'Accepted', value: 'ACCEPTED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Revision Requested', value: 'REVISION_REQUESTED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

export const WorkerAssignmentsPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);
  const [dialogConfig, setDialogConfig] = useState<ActionDialogConfig | null>(null);

  const loadAssignments = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await orderService.getMyOrdersAsWorker({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        size: 10,
      });
      if (res.success && res.data) {
        setOrders(res.data.content);
        setTotalPages(Math.max(res.data.totalPages || 1, 1));
        setTotalElements(res.data.totalElements || 0);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load order assignments.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [statusFilter, page]);

  const handleAction = async (orderId: number, action: 'accept' | 'reject' | 'start') => {
    if (action === 'reject') {
      setDialogConfig({
        mode: 'prompt',
        title: 'Decline Order Assignment',
        description: 'Provide a reason for declining so an admin can reassign this order.',
        inputLabel: 'Decline Reason',
        inputPlaceholder: 'Reason for declining this assignment...',
        required: true,
        confirmLabel: 'Decline Assignment',
        variant: 'danger',
        onConfirm: async (reason) => {
          setError(null);
          setBusyOrderId(orderId);
          try {
            await orderService.rejectOrder(orderId, reason);
            await loadAssignments();
          } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to decline assignment.');
          } finally {
            setBusyOrderId(null);
          }
        },
      });
      return;
    }

    setError(null);
    setBusyOrderId(orderId);
    try {
      if (action === 'accept') {
        await orderService.acceptOrder(orderId);
      } else {
        await orderService.startWork(orderId);
      }
      await loadAssignments();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.serviceTitle.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Order Assignments</h1>
          <p className="text-sm text-gray-600 mt-1">
            Review, accept, start, and manage orders assigned to you ({totalElements} total)
          </p>
        </div>
        <Link
          to="/worker/services"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
        >
          Manage Offered Services
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by order number, service title, or customer name..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => {
                setStatusFilter(f.value);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === f.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Assignments Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-gray-400">Loading order assignments...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-gray-500">
              {statusFilter === 'ALL' && !searchTerm
                ? 'No orders assigned to you yet.'
                : 'No assignments match the selected filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-5">Order #</th>
                  <th className="py-3 px-5">Service</th>
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-5">Earnings</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-blue-600">
                      {o.orderNumber}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-gray-900">{o.serviceTitle}</td>
                    <td className="py-3.5 px-5 text-gray-600">{o.customerName}</td>
                    <td className="py-3.5 px-5 font-semibold text-gray-900">{formatCurrency(o.price)}</td>
                    <td className="py-3.5 px-5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getOrderStatusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-gray-500">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                      {o.status === 'ASSIGNED' && (
                        <>
                          <button
                            type="button"
                            disabled={busyOrderId === o.id}
                            onClick={() => handleAction(o.id, 'accept')}
                            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={busyOrderId === o.id}
                            onClick={() => handleAction(o.id, 'reject')}
                            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 disabled:opacity-50"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {o.status === 'ACCEPTED' && (
                        <button
                          type="button"
                          disabled={busyOrderId === o.id}
                          onClick={() => handleAction(o.id, 'start')}
                          className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                        >
                          Start Work
                        </button>
                      )}
                      <Link
                        to={`/orders/${o.id}`}
                        className="inline-block text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 transition-colors"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
            <span>
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ActionDialogModal config={dialogConfig} onClose={() => setDialogConfig(null)} />
    </div>
  );
};
