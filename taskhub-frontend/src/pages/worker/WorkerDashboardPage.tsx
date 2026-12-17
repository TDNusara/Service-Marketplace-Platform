import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { workerService } from '../../services/workerService';
import { Order, WorkerProfile } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { getOrderStatusBadge } from '../../utils/orderStatus';
import { Clock, CheckCircle, ListOrdered, Banknote, Star, AlertCircle } from 'lucide-react';

export const WorkerDashboardPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setError(null);
    try {
      const [ordersRes, profRes] = await Promise.all([
        orderService.getMyOrdersAsWorker({ size: 50 }),
        workerService.getMyProfile(),
      ]);
      if (ordersRes.success) setOrders(ordersRes.data.content);
      if (profRes.success) setProfile(profRes.data);
    } catch (err: any) {
      console.error('Failed to load worker dashboard', err);
      setError(err.response?.data?.message || 'Failed to load worker dashboard data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const assignedCount = orders.filter((o) => o.status === 'ASSIGNED').length;
  const inProgressCount = orders.filter((o) => o.status === 'ACCEPTED' || o.status === 'IN_PROGRESS' || o.status === 'REVISION_REQUESTED').length;
  const completedCount = orders.filter((o) => o.status === 'COMPLETED').length;
  const totalEarnings = orders
    .filter((o) => o.status === 'COMPLETED')
    .reduce((sum, o) => sum + (o.price || 0), 0);

  return (
    <div className="space-y-8">
      {/* Approval Status Banner if PENDING or REJECTED */}
      {profile?.approvalStatus === 'PENDING' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-800 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <strong>Account Pending Admin Approval:</strong> Your worker profile is currently being reviewed by an admin. You will be able to offer services and accept orders once approved.
          </div>
        </div>
      )}

      {profile?.approvalStatus === 'REJECTED' && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-800 text-sm">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <div>
            <strong>Profile Not Approved:</strong> {profile.rejectionReason || 'Please update your qualifications and resubmit.'}
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Worker Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">Manage your active assignments, client deadlines, and earnings</p>
        </div>
        <Link
          to="/worker/services"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
        >
          Manage Offered Services
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
            <ListOrdered className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">New Assignments</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{assignedCount}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
            <Clock className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">In Progress</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{inProgressCount}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <CheckCircle className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Completed</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{completedCount}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <Banknote className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Total Earnings</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{formatCurrency(totalEarnings)}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center mb-3">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Average Rating</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">
            {profile?.averageRating.toFixed(1) || '0.0'} ★
          </p>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-base font-bold text-gray-900">Your Assigned Orders</h2>
          <span className="text-xs text-gray-500">{orders.length} total orders</span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Loading assignments...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No orders assigned to you yet. Ensure your profile is approved and services are configured!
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
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {orders.map((o) => (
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
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        to={`/orders/${o.id}`}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 transition-colors"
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
      </div>
    </div>
  );
};
