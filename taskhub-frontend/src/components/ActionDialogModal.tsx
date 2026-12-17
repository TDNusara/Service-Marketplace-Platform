import React, { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';

export interface ActionDialogConfig {
  mode: 'confirm' | 'prompt';
  title: string;
  description?: string;
  inputLabel?: string;
  inputPlaceholder?: string;
  defaultValue?: string;
  required?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger' | 'success';
  onConfirm: (value: string) => Promise<void> | void;
}

interface ActionDialogModalProps {
  config: ActionDialogConfig | null;
  onClose: () => void;
}

export const ActionDialogModal: React.FC<ActionDialogModalProps> = ({ config, onClose }) => {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (config) {
      setInputValue(config.defaultValue ?? '');
      setIsSubmitting(false);
    }
  }, [config]);

  if (!config) return null;

  const confirmBtnClass =
    config.variant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : config.variant === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
      : 'bg-blue-600 hover:bg-blue-700 text-white';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (config.mode === 'prompt' && config.required && !inputValue.trim()) {
      return;
    }
    setIsSubmitting(true);
    try {
      await config.onConfirm(inputValue.trim());
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-gray-900 text-lg">{config.title}</h3>
          <button type="button" onClick={onClose} aria-label="Close popup">
            <XCircle className="w-5 h-5 text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        {config.description && <p className="text-sm text-gray-600 leading-relaxed">{config.description}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {config.mode === 'prompt' && (
            <div>
              {config.inputLabel && (
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                  {config.inputLabel}
                </label>
              )}
              <textarea
                rows={3}
                autoFocus
                required={config.required}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={config.inputPlaceholder || 'Enter details...'}
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
            >
              {config.cancelLabel || 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (config.mode === 'prompt' && config.required && !inputValue.trim())}
              className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-bold shadow-sm transition-colors disabled:opacity-50 ${confirmBtnClass}`}
            >
              {isSubmitting ? 'Processing...' : config.confirmLabel || 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
