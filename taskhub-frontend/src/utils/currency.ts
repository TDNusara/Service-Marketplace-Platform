/**
 * Formats a numeric amount in Sri Lankan Rupees (Rs).
 */
export const formatCurrency = (amount: number | undefined | null): string => {
  const value = typeof amount === 'number' && !Number.isNaN(amount) ? amount : 0;
  return `Rs ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
