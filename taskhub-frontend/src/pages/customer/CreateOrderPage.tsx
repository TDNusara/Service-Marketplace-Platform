import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { catalogService } from '../../services/catalogService';
import { workerService } from '../../services/workerService';
import { orderService } from '../../services/orderService';
import { Service, WorkerProfile } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { Clock, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';

export const CreateOrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [preferredWorkerId, setPreferredWorkerId] = useState<number | undefined>();
  const [requirements, setRequirements] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialServiceId = searchParams.get('serviceId');

  useEffect(() => {
    catalogService.getServices({ size: 100, isActive: true }).then((res) => {
      if (res.success) {
        setServices(res.data.content);
        if (initialServiceId) {
          const match = res.data.content.find((s) => s.id === Number(initialServiceId));
          if (match) setSelectedService(match);
        }
      }
    });

    workerService.getApprovedWorkers({ size: 50 }).then((res) => {
      if (res.success) setWorkers(res.data.content);
    });
  }, [initialServiceId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) {
      setError('Please select a service');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const res = await orderService.createOrder({
        serviceId: selectedService.id,
        requirements,
        preferredWorkerId: preferredWorkerId ? Number(preferredWorkerId) : undefined,
      });

      if (res.success && res.data) {
        navigate(`/orders/${res.data.id}`);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create order');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Create Service Order</h1>
        <p className="text-sm text-gray-600 mt-1">
          Specify your requirements to get started. You can upload reference files after placing the order.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm">
        {/* Service Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
            Select Marketplace Service *
          </label>
          <select
            value={selectedService?.id || ''}
            onChange={(e) => {
              const s = services.find((serv) => serv.id === Number(e.target.value));
              setSelectedService(s || null);
            }}
            required
            className="w-full bg-gray-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Choose a Service --</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.categoryName}) — {formatCurrency(s.basePrice)}
              </option>
            ))}
          </select>
        </div>

        {/* Selected Service Card */}
        {selectedService && (
          <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <span className="text-xs font-bold text-blue-600">{selectedService.categoryName}</span>
              <h4 className="font-bold text-gray-900">{selectedService.title}</h4>
              <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{selectedService.description}</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-gray-700 shrink-0">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                {selectedService.deliveryTimeDays} days delivery
              </span>
              <span className="text-lg font-extrabold text-blue-700">{formatCurrency(selectedService.basePrice)}</span>
            </div>
          </div>
        )}

        {/* Requirements Textarea */}
        <div>
          <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
            Describe Your Requirements *
          </label>
          <textarea
            required
            rows={5}
            minLength={10}
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="Describe what you need, your preferred format, colors, instructions, guidelines, or reference links..."
            className="w-full bg-gray-50 border border-gray-300 rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-gray-400 mt-1">Minimum 10 characters.</p>
        </div>

        {/* Preferred Worker Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
            Preferred Worker (Optional)
          </label>
          <select
            value={preferredWorkerId || ''}
            onChange={(e) => setPreferredWorkerId(e.target.value ? Number(e.target.value) : undefined)}
            className="w-full bg-gray-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Let Admin Assign Best Available Worker --</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.fullName} (Rating: {w.averageRating.toFixed(1)} ★ - {w.experienceYears || 0} yrs exp)
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-400 mt-1">
            If left unselected, an Admin will review your requirements and assign the best matched expert.
          </p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || !selectedService}
          className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isSubmitting ? 'Creating Order...' : 'Create Order & Continue'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
