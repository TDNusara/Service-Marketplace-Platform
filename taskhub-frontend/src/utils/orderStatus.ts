export const getOrderStatusBadge = (status: string): string => {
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
