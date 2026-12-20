import React, { useState } from 'react';
import { CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { PaymentMethod } from '../types';
import { formatCurrency } from '../utils/currency';

export interface CardPaymentValues {
  paymentMethod: Extract<PaymentMethod, 'CREDIT_CARD' | 'DEBIT_CARD'>;
  cardNumber: string;
  cardHolderName: string;
  expiryMonth: number;
  expiryYear: number;
  cvv: string;
}

interface CardPaymentFormProps {
  amount: number;
  defaultHolderName?: string;
  isSubmitting: boolean;
  onSubmit: (values: CardPaymentValues) => void;
}

const formatCardDigits = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
};

const detectCardBrand = (digits: string): 'VISA' | 'MASTERCARD' | 'AMEX' | 'CARD' => {
  if (digits.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return 'MASTERCARD';
  if (/^3[47]/.test(digits)) return 'AMEX';
  return 'CARD';
};

export const CardPaymentForm: React.FC<CardPaymentFormProps> = ({
  amount,
  defaultHolderName = '',
  isSubmitting,
  onSubmit,
}) => {
  const [cardType, setCardType] = useState<'CREDIT_CARD' | 'DEBIT_CARD'>('CREDIT_CARD');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardHolderName, setCardHolderName] = useState(defaultHolderName);
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const rawDigits = cardNumber.replace(/\D/g, '');
  const brand = detectCardBrand(rawDigits);

  const handleExpiryChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length >= 3) {
      setExpiry(`${cleaned.slice(0, 2)}/${cleaned.slice(2)}`);
    } else {
      setExpiry(cleaned);
    }
  };

  const applyPreset = (num: string, name: string, exp: string, code: string) => {
    setCardNumber(formatCardDigits(num));
    setCardHolderName(name);
    setExpiry(exp);
    setCvv(code);
    setFieldError(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);

    if (rawDigits.length < 13 || rawDigits.length > 16) {
      setFieldError('Please enter a valid 13–16 digit card number.');
      return;
    }
    if (!cardHolderName.trim()) {
      setFieldError('Cardholder name is required.');
      return;
    }

    const expParts = expiry.split('/');
    const month = parseInt(expParts[0] || '', 10);
    const shortYear = parseInt(expParts[1] || '', 10);
    if (expParts.length !== 2 || Number.isNaN(month) || Number.isNaN(shortYear) || month < 1 || month > 12) {
      setFieldError('Enter a valid expiry date in MM/YY format.');
      return;
    }

    if (!/^\d{3,4}$/.test(cvv.trim())) {
      setFieldError('Enter a valid 3 or 4 digit CVV.');
      return;
    }

    onSubmit({
      paymentMethod: cardType,
      cardNumber: rawDigits,
      cardHolderName: cardHolderName.trim(),
      expiryMonth: month,
      expiryYear: 2000 + shortYear,
      cvv: cvv.trim(),
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {/* Interactive Virtual Card Preview */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 p-5 text-white shadow-lg">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl" />
        <div className="absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-blue-400/20 blur-xl" />

        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-10 rounded-md bg-gradient-to-br from-amber-200 to-amber-400 opacity-90 shadow-inner" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-blue-200">
              {cardType === 'CREDIT_CARD' ? 'Credit Card' : 'Debit Card'}
            </span>
          </div>
          <span className="rounded-md bg-white/15 px-2.5 py-0.5 text-xs font-extrabold tracking-wider">
            {brand}
          </span>
        </div>

        <p className="relative mt-5 font-mono text-lg sm:text-xl tracking-widest text-white">
          {cardNumber || '•••• •••• •••• ••••'}
        </p>

        <div className="relative mt-5 flex items-end justify-between text-xs">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-blue-200">Card Holder</span>
            <span className="font-semibold uppercase tracking-wide">
              {cardHolderName.trim() || 'YOUR NAME'}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[10px] uppercase tracking-wider text-blue-200">Expires</span>
            <span className="font-mono font-semibold">{expiry || 'MM/YY'}</span>
          </div>
        </div>
      </div>

      {/* Card Type & Quick Test Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-gray-100 p-1">
          {(['CREDIT_CARD', 'DEBIT_CARD'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setCardType(type)}
              className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-all ${
                cardType === type ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {type === 'CREDIT_CARD' ? 'Credit' : 'Debit'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('4242424242424242', defaultHolderName || 'Alice Johnson', '12/28', '123')}
            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            Fill Success Card
          </button>
          <button
            type="button"
            onClick={() => applyPreset('4000000000000000', defaultHolderName || 'Alice Johnson', '12/28', '999')}
            className="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
          >
            Test Decline
          </button>
        </div>
      </div>

      {fieldError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {fieldError}
        </div>
      )}

      {/* Card Number */}
      <div>
        <label className="mb-1 block text-xs font-semibold uppercase text-gray-700">Card Number</label>
        <div className="relative">
          <CreditCard className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
          <input
            type="text"
            inputMode="numeric"
            required
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardDigits(e.target.value))}
            placeholder="4242 4242 4242 4242"
            className="w-full rounded-xl border border-gray-300 bg-gray-50 py-2.5 pl-10 pr-4 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Cardholder Name */}
      <div>
        <label className="mb-1 block text-xs font-semibold uppercase text-gray-700">Cardholder Name</label>
        <input
          type="text"
          required
          value={cardHolderName}
          onChange={(e) => setCardHolderName(e.target.value)}
          placeholder="Name on card"
          className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Expiry + CVV */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-gray-700">Expiry (MM/YY)</label>
          <input
            type="text"
            inputMode="numeric"
            required
            maxLength={5}
            value={expiry}
            onChange={(e) => handleExpiryChange(e.target.value)}
            placeholder="12/28"
            className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-gray-700">CVV / CVC</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
            <input
              type="password"
              inputMode="numeric"
              required
              maxLength={4}
              value={cvv}
              onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="•••"
              className="w-full rounded-xl border border-gray-300 bg-gray-50 py-2.5 pl-10 pr-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 text-[11px] text-gray-500">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>Sandbox card mode — no real charges. Cards ending in 0000 simulate decline.</span>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-emerald-700 disabled:opacity-50"
      >
        {isSubmitting ? 'Processing Payment...' : `Pay ${formatCurrency(amount)} Now`}
      </button>
    </form>
  );
};
