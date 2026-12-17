import React, { useEffect, useState } from 'react';
import { workerService } from '../../services/workerService';
import { catalogService } from '../../services/catalogService';
import { WorkerService as WS, Service } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { ActionDialogConfig, ActionDialogModal } from '../../components/ActionDialogModal';
import { Plus, Trash2, CheckCircle2, Hammer, AlertCircle } from 'lucide-react';

export const WorkerServicesPage: React.FC = () => {
  const [myServices, setMyServices] = useState<WS[]>([]);
  const [catalogServices, setCatalogServices] = useState<Service[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<number | undefined>();
  const [customPrice, setCustomPrice] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogConfig, setDialogConfig] = useState<ActionDialogConfig | null>(null);

  const loadData = async () => {
    try {
      const [myRes, catRes] = await Promise.all([
        workerService.getMyServices(),
        catalogService.getServices({ size: 100, isActive: true }),
      ]);
      if (myRes.success) setMyServices(myRes.data);
      if (catRes.success) setCatalogServices(catRes.data.content);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId) return;
    setError(null);

    try {
      const res = await workerService.addMyService({
        serviceId: selectedServiceId,
        customPrice: customPrice ? parseFloat(customPrice) : undefined,
      });

      if (res.success) {
        setMessage('Service added to your profile!');
        setSelectedServiceId(undefined);
        setCustomPrice('');
        loadData();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add service');
    }
  };

  const handleRemove = (serviceId: number) => {
    setDialogConfig({
      mode: 'confirm',
      title: 'Remove Service Offering',
      description: 'Are you sure you want to remove this service from your profile?',
      confirmLabel: 'Remove Service',
      variant: 'danger',
      onConfirm: async () => {
        setError(null);
        try {
          await workerService.removeMyService(serviceId);
          loadData();
        } catch (err: any) {
          setError(err.response?.data?.message || 'Failed to remove service');
        }
      },
    });
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900">My Offered Services & Custom Pricing</h1>
        <p className="text-sm text-gray-600 mt-1">
          Select which services you provide on TaskHub and optionally set your own custom rates.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Add Service Card */}
      <form onSubmit={handleAdd} className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
        <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-600" />
          Add Service to Your Profile
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <select
              value={selectedServiceId || ''}
              onChange={(e) => setSelectedServiceId(e.target.value ? Number(e.target.value) : undefined)}
              required
              className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
            >
              <option value="">-- Choose Marketplace Service --</option>
              {catalogServices.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.categoryName}) — Platform Base: {formatCurrency(s.basePrice)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="number"
              step="0.01"
              placeholder="Custom Rate Rs (Optional)"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!selectedServiceId}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-xs hover:bg-blue-700 disabled:opacity-40 transition-colors"
        >
          Add Service Offering
        </button>
      </form>

      {/* Current Services List */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-base font-bold text-gray-900">Your Active Offerings ({myServices.length})</h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Loading your services...</div>
        ) : myServices.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            You haven't added any services yet. Select from the dropdown above to begin!
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {myServices.map((ws) => (
              <div key={ws.id} className="p-5 flex items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    {ws.categoryName}
                  </span>
                  <h4 className="font-bold text-gray-900 text-base mt-1">{ws.serviceTitle}</h4>
                  <p className="text-xs text-gray-400 mt-0.5">Turnaround: {ws.deliveryTimeDays} days</p>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <span className="text-xs text-gray-400 block">Your Price</span>
                    <span className="text-lg font-bold text-gray-900">{formatCurrency(ws.effectivePrice)}</span>
                    {ws.customPrice && (
                      <span className="text-[10px] text-gray-400 block">(Base: {formatCurrency(ws.basePrice)})</span>
                    )}
                  </div>

                  <button
                    onClick={() => handleRemove(ws.serviceId)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Remove service"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ActionDialogModal config={dialogConfig} onClose={() => setDialogConfig(null)} />
    </div>
  );
};
