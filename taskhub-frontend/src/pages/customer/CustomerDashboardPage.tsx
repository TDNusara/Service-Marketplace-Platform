import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { Order } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { Clock, CheckCircle, ListOrdered, Banknote, ArrowRight } from 'lucide-react';

export const CustomerDashboardPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    orderService.getMyOrdersAsCustomer({ size: 20 }).then((res) => {
      if (res.success) setOrders(res.data.content);
      setIsLoading(false);
    });
  }, []);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) => o.status === 'PENDING' || o.status === 'ASSIGNED').length;
  const activeOrders = orders.filter((o) => o.status === 'ACCEPTED' || o.status === 'IN_PROGRESS' || o.status === 'SUBMITTED').length;
  const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
  const totalSpending = orders
    .filter((o) => o.status === 'COMPLETED')
    .reduce((sum, o) => sum + (o.price || 0), 0);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-100 text-amber-800';
      case 'ASSIGNED':
      case 'ACCEPTED':
        return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS':
        return 'bg-purple-100 text-purple-800';
      case 'SUBMITTED':
        return 'bg-indigo-100 text-indigo-800';
      case 'REVISION_REQUESTED':
        return 'bg-orange-100 text-orange-800';
      case 'COMPLETED':
        return 'bg-emerald-100 text-emerald-800';
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">Track your active orders, submissions, and spending</p>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
        >
          Explore Services
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <ListOrdered className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Total Orders</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{totalOrders}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
            <Clock className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Active In-Progress</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{activeOrders}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <CheckCircle className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Completed</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{completedOrders}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
            <Banknote className="w-5 h-5" />
          </div>
          <span className="text-xs text-gray-500 font-medium">Total Spending</span>
          <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{formatCurrency(totalSpending)}</p>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-base font-bold text-gray-900">Your Service Orders</h2>
          <span className="text-xs text-gray-500">{orders.length} orders</span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-gray-500">You haven't placed any orders yet.</p>
            <Link to="/services" className="text-sm font-semibold text-blue-600 hover:underline">
              Browse marketplace services
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-5">Order #</th>
                  <th className="py-3 px-5">Service</th>
                  <th className="py-3 px-5">Assigned Worker</th>
                  <th className="py-3 px-5">Price</th>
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
                    <td className="py-3.5 px-5 text-gray-600">
                      {o.workerName ? o.workerName : <span className="italic text-gray-400">Pending Assignment</span>}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-gray-900">{formatCurrency(o.price)}</td>
                    <td className="py-3.5 px-5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        to={`/orders/${o.id}`}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 transition-colors"
                      >
                        View Details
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
