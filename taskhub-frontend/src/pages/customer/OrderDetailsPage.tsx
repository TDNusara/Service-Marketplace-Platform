import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/orderService';
import { fileService, revisionService } from '../../services/fileService';
import { paymentService } from '../../services/paymentService';
import { reviewService } from '../../services/reviewService';
import { OrderDetails, OrderFile, Revision, Payment } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { ActionDialogConfig, ActionDialogModal } from '../../components/ActionDialogModal';
import {
  Clock,
  CheckCircle,
  FileText,
  Upload,
  Download,
  CreditCard,
  RotateCcw,
  Star,
  AlertCircle,
  XCircle,
  User,
  Check
} from 'lucide-react';

export const OrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const orderId = Number(id);

  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [files, setFiles] = useState<OrderFile[]>([]);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modal states
  const [showPayModal, setShowPayModal] = useState(false);
  const [paymentGatewayMode, setPaymentGatewayMode] = useState<'PAYHERE' | 'SANDBOX_CARD'>('PAYHERE');
  const [testCardNumber, setTestCardNumber] = useState('4242424242424242');
  const [isPaying, setIsPaying] = useState(false);
  const [payModalError, setPayModalError] = useState<string | null>(null);
  const [payHereNeedsConfig, setPayHereNeedsConfig] = useState(false);
  const [dialogConfig, setDialogConfig] = useState<ActionDialogConfig | null>(null);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Form states
  const [revisionReason, setRevisionReason] = useState('');
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [uploadCategory, setUploadCategory] = useState<'REQUIREMENT' | 'DELIVERABLE'>('REQUIREMENT');
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);

  const isCustomer = user?.role === 'CUSTOMER';
  const isWorker = user?.role === 'WORKER';
  const isAdmin = user?.role === 'ADMIN';

  const loadData = async () => {
    try {
      const [orderRes, filesRes, revRes] = await Promise.all([
        orderService.getOrderDetails(orderId),
        fileService.getOrderFiles(orderId),
        revisionService.getRevisions(orderId),
      ]);

      if (orderRes.success) setDetails(orderRes.data);
      if (filesRes.success) setFiles(filesRes.data);
      if (revRes.success) setRevisions(revRes.data);

      // Check payment status
      try {
        const payRes = await paymentService.getPaymentByOrderId(orderId);
        if (payRes.success) setPayment(payRes.data);
      } catch {
        // No payment yet
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to load order');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orderId]);

  if (isLoading) {
    return <div className="p-12 text-center text-gray-500">Loading order details...</div>;
  }

  if (!details) {
    return <div className="p-12 text-center text-red-500">Order not found or unauthorized.</div>;
  }

  const { order, statusHistory } = details;

  // Handle Built-in Sandbox Card Payment
  const handleCardSandboxPayment = async () => {
    setPayModalError(null);
    setIsPaying(true);
    try {
      const res = await paymentService.checkout({
        orderId: order.id,
        paymentMethod: 'CREDIT_CARD',
        cardNumber: testCardNumber.replace(/\s+/g, ''),
      });
      if (res.success && res.data?.paymentStatus === 'PAID') {
        setShowPayModal(false);
        loadData();
      } else {
        setPayModalError(res.data?.failureReason || 'Payment was declined by the sandbox gateway.');
      }
    } catch (err: any) {
      setPayModalError(err.response?.data?.message || 'Payment failed');
    } finally {
      setIsPaying(false);
    }
  };

  // Handle Official PayHere Sandbox Checkout
  const handlePayHerePayment = async () => {
    setPayModalError(null);
    setPayHereNeedsConfig(false);
    setIsPaying(true);

    try {
      const initRes = await paymentService.initPayHere(order.id);
      const cfg = initRes.data;

      if (!cfg.configured) {
        setPayHereNeedsConfig(true);
        setIsPaying(false);
        return;
      }

      if (!window.payhere) {
        setPayModalError('PayHere SDK script failed to load. Check your internet connection and refresh.');
        setIsPaying(false);
        return;
      }

      window.payhere.onCompleted = async () => {
        try {
          await paymentService.confirmPayHereSandbox(order.id);
          await loadData();
        } catch (err: any) {
          setActionError(err.response?.data?.message || 'PayHere payment succeeded, but confirmation failed.');
        }
      };

      window.payhere.onDismissed = () => {
        setActionError('PayHere checkout popup was closed before completing payment.');
      };

      window.payhere.onError = (errorMsg: string) => {
        setActionError(`PayHere error: ${errorMsg}`);
      };

      setShowPayModal(false);
      setIsPaying(false);

      window.payhere.startPayment({
        sandbox: cfg.sandbox,
        merchant_id: cfg.merchantId || '',
        return_url: cfg.returnUrl || window.location.href,
        cancel_url: cfg.cancelUrl || window.location.href,
        notify_url: cfg.notifyUrl || '',
        order_id: cfg.orderId,
        items: cfg.items,
        amount: cfg.amount,
        currency: cfg.currency,
        hash: cfg.hash || '',
        first_name: cfg.firstName || 'Customer',
        last_name: cfg.lastName || 'User',
        email: cfg.email || '',
        phone: cfg.phone || '0771234567',
        address: cfg.address || 'Colombo',
        city: cfg.city || 'Colombo',
        country: cfg.country || 'Sri Lanka',
      });
    } catch (err: any) {
      setPayModalError(err.response?.data?.message || 'Failed to initialize PayHere Sandbox checkout.');
      setIsPaying(false);
    }
  };

  // Handle File Upload
  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFiles || uploadFiles.length === 0) return;

    try {
      await fileService.uploadOrderFiles(order.id, Array.from(uploadFiles), uploadCategory);
      setUploadFiles(null);
      loadData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'File upload failed');
    }
  };

  // Handle Revision Request
  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await revisionService.requestRevision(order.id, { reason: revisionReason });
      setShowRevisionModal(false);
      setRevisionReason('');
      loadData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Revision request failed');
    }
  };

  // Handle Worker Work Submission
  const handleWorkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await orderService.submitWork(order.id, submissionNotes);
      setShowSubmitModal(false);
      setSubmissionNotes('');
      loadData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Submission failed');
    }
  };

  // Handle Customer Approval
  const handleApprove = () => {
    setDialogConfig({
      mode: 'confirm',
      title: 'Approve & Complete Order',
      description: 'Are you sure you want to approve the submitted work and mark this order as completed?',
      confirmLabel: 'Approve & Complete',
      variant: 'success',
      onConfirm: async () => {
        try {
          await orderService.approveWork(order.id);
          loadData();
        } catch (err: any) {
          setActionError(err.response?.data?.message || 'Approval failed');
        }
      },
    });
  };

  // Handle Review Submission
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await reviewService.createReview({
        orderId: order.id,
        rating,
        comment: reviewComment,
      });
      setShowReviewModal(false);
      setReviewComment('');
      loadData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Review submission failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
              {order.orderNumber}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
              {order.status}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-2">{order.serviceTitle}</h1>
          <p className="text-xs text-gray-500 mt-1">Category: {order.categoryName} • Placed on {new Date(order.createdAt).toLocaleDateString()}</p>
        </div>

        <div className="text-right">
          <span className="text-xs text-gray-500 block">Order Total</span>
          <span className="text-2xl font-black text-gray-900">{formatCurrency(order.price)}</span>
          <div className="mt-1">
            {payment?.paymentStatus === 'PAID' ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                <Check className="w-3.5 h-3.5" /> Paid
              </span>
            ) : (
              <span className="text-xs font-bold text-amber-600">Unpaid</span>
            )}
          </div>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Requirements Card */}
          <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-3">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider">Customer Requirements</h3>
            <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100">
              {order.requirements}
            </p>
          </div>

          {/* Submission Notes Card (if present) */}
          {order.submissionNotes && (
            <div className="p-6 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2">
              <h3 className="font-bold text-emerald-900 text-sm uppercase tracking-wider">Worker Submission Notes</h3>
              <p className="text-sm text-emerald-800 whitespace-pre-line leading-relaxed">
                {order.submissionNotes}
              </p>
            </div>
          )}

          {/* Files Section */}
          <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                Attached Order Files ({files.length})
              </h3>
            </div>

            {files.length === 0 ? (
              <p className="text-xs text-gray-400 italic">No files attached to this order yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {files.map((f) => (
                  <div key={f.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 truncate">
                      <div className={`p-2 rounded-lg text-xs font-bold ${f.fileCategory === 'REQUIREMENT' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {f.fileCategory === 'REQUIREMENT' ? 'REQ' : 'WORK'}
                      </div>
                      <div className="truncate">
                        <p className="text-sm font-medium text-gray-900 truncate">{f.originalFileName}</p>
                        <p className="text-xs text-gray-400">By {f.uploadedByName} • {(f.fileSize / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <a
                      href={fileService.getDownloadUrl(f.id)}
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-800 transition-colors shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                  </div>
                ))}
              </div>
            )}

            {/* Upload form */}
            {(isCustomer || isWorker) && order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
              <form onSubmit={handleFileUpload} className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center gap-3">
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as any)}
                  className="text-xs bg-gray-50 border border-gray-300 rounded-lg px-2.5 py-2 w-full sm:w-auto"
                >
                  {isCustomer && <option value="REQUIREMENT">Requirement File</option>}
                  {isWorker && <option value="DELIVERABLE">Completed Work File</option>}
                </select>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setUploadFiles(e.target.files)}
                  className="text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 w-full"
                />
                <button
                  type="submit"
                  disabled={!uploadFiles}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition-colors shrink-0"
                >
                  Upload
                </button>
              </form>
            )}
          </div>

          {/* Revisions Section */}
          {revisions.length > 0 && (
            <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-orange-500" />
                Revision History ({revisions.length})
              </h3>
              <div className="space-y-3">
                {revisions.map((rev) => (
                  <div key={rev.id} className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-100 space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-orange-900">Revision #{rev.revisionNumber}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${rev.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-200 text-orange-900'}`}>
                        {rev.status}
                      </span>
                    </div>
                    <p className="text-xs text-orange-800">{rev.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (Sidebar Actions & Timeline) */}
        <div className="space-y-6">
          {/* Action Card based on Role & State */}
          <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider">Order Actions</h3>

            {/* Customer Actions */}
            {isCustomer && (
              <div className="space-y-2.5">
                {/* Pay button */}
                {payment?.paymentStatus !== 'PAID' && order.status !== 'CANCELLED' && (
                  <button
                    onClick={() => setShowPayModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" /> Pay {formatCurrency(order.price)}
                  </button>
                )}

                {/* Review Submitted Work & Approve / Revision */}
                {order.status === 'SUBMITTED' && (
                  <>
                    <button
                      onClick={handleApprove}
                      className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" /> Approve & Complete Work
                    </button>
                    <button
                      onClick={() => setShowRevisionModal(true)}
                      className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-orange-500 text-white hover:bg-orange-600 flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> Request Revision
                    </button>
                  </>
                )}

                {/* Leave Review when completed */}
                {order.status === 'COMPLETED' && (
                  <button
                    onClick={() => setShowReviewModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-amber-500 text-white hover:bg-amber-600 shadow-md shadow-amber-500/20 flex items-center justify-center gap-2"
                  >
                    <Star className="w-4 h-4" /> Leave Review & Rating
                  </button>
                )}

                {/* Cancel before work starts */}
                {(order.status === 'PENDING' || order.status === 'ASSIGNED') && (
                  <button
                    onClick={() =>
                      setDialogConfig({
                        mode: 'prompt',
                        title: 'Cancel Order',
                        description: 'Please tell us why you are cancelling this order.',
                        inputLabel: 'Cancellation Reason',
                        inputPlaceholder: 'Enter cancellation reason...',
                        required: true,
                        confirmLabel: 'Cancel Order',
                        variant: 'danger',
                        onConfirm: async (reason) => {
                          try {
                            await orderService.cancelOrder(order.id, reason);
                            loadData();
                          } catch (err: any) {
                            setActionError(err.response?.data?.message || 'Failed to cancel order');
                          }
                        },
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            )}

            {/* Worker Actions */}
            {isWorker && (
              <div className="space-y-2.5">
                {order.status === 'ASSIGNED' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => orderService.acceptOrder(order.id).then(loadData)}
                      className="py-2.5 px-3 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() =>
                        setDialogConfig({
                          mode: 'prompt',
                          title: 'Decline Order Assignment',
                          description: 'Provide a reason for declining so an admin can reassign the order.',
                          inputLabel: 'Decline Reason',
                          inputPlaceholder: 'Reason for declining...',
                          required: true,
                          confirmLabel: 'Decline Order',
                          variant: 'danger',
                          onConfirm: async (reason) => {
                            try {
                              await orderService.rejectOrder(order.id, reason);
                              loadData();
                            } catch (err: any) {
                              setActionError(err.response?.data?.message || 'Failed to decline order');
                            }
                          },
                        })
                      }
                      className="py-2.5 px-3 rounded-xl font-bold text-sm bg-red-600 text-white hover:bg-red-700"
                    >
                      Decline
                    </button>
                  </div>
                )}

                {order.status === 'ACCEPTED' && (
                  <button
                    onClick={() => orderService.startWork(order.id).then(loadData)}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Start Working
                  </button>
                )}

                {(order.status === 'IN_PROGRESS' || order.status === 'REVISION_REQUESTED') && (
                  <button
                    onClick={() => setShowSubmitModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-500/20"
                  >
                    Submit Completed Work
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Timeline Audit History */}
          <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              Order Status Timeline
            </h3>

            <div className="space-y-4 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-gray-200">
              {statusHistory.map((h, i) => (
                <div key={h.id || i} className="relative pl-7 space-y-1">
                  <div className="absolute left-1.5 top-1.5 w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white"></div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-900">{h.toStatus}</span>
                    <span className="text-[10px] text-gray-400">{new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-xs text-gray-600">{h.comment}</p>
                  <p className="text-[10px] text-gray-400">By {h.changedByName} ({h.changedByRole})</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pay Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-gray-900 text-lg">Checkout Order</h3>
              <button
                type="button"
                onClick={() => {
                  setShowPayModal(false);
                  setPayModalError(null);
                  setPayHereNeedsConfig(false);
                }}
              >
                <XCircle className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-600">Total Payable</span>
              <span className="text-lg font-extrabold text-gray-900">{formatCurrency(order.price)}</span>
            </div>

            {/* Payment Method Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setPaymentGatewayMode('PAYHERE');
                  setPayModalError(null);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                  paymentGatewayMode === 'PAYHERE'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                PayHere Sandbox (LKR)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentGatewayMode('SANDBOX_CARD');
                  setPayModalError(null);
                  setPayHereNeedsConfig(false);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                  paymentGatewayMode === 'SANDBOX_CARD'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Test Card Sandbox
              </button>
            </div>

            {payModalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{payModalError}</span>
              </div>
            )}

            {paymentGatewayMode === 'PAYHERE' ? (
              <div className="space-y-4">
                <p className="text-xs text-gray-600 leading-relaxed">
                  Pay securely in Sri Lankan Rupees (<strong>LKR</strong>) using the official{' '}
                  <strong>PayHere Sandbox</strong> checkout modal (Visa, MasterCard, eZ Cash, Genie, Frimi test options).
                </p>

                {payHereNeedsConfig && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1.5">
                    <p className="font-bold">PayHere Sandbox credentials not set yet</p>
                    <p>
                      Add your Sandbox Merchant ID &amp; Secret from{' '}
                      <span className="font-mono font-semibold">sandbox.payhere.lk</span> to{' '}
                      <span className="font-mono">payhere.merchant-id</span> and{' '}
                      <span className="font-mono">payhere.merchant-secret</span> in{' '}
                      <span className="font-mono">application.properties</span> (or use the{' '}
                      <strong>Test Card Sandbox</strong> tab right now).
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isPaying}
                  onClick={handlePayHerePayment}
                  className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 shadow-md disabled:opacity-50"
                >
                  {isPaying ? 'Opening PayHere Sandbox...' : `Pay with PayHere Sandbox (${formatCurrency(order.price)})`}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Sandbox Test Card Number
                  </label>
                  <input
                    type="text"
                    value={testCardNumber}
                    onChange={(e) => setTestCardNumber(e.target.value)}
                    placeholder="4242424242424242"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Use <span className="font-mono">4242...4242</span> for success, or any number ending in{' '}
                    <span className="font-mono">0000</span> to simulate decline.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isPaying}
                  onClick={handleCardSandboxPayment}
                  className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 shadow-md disabled:opacity-50"
                >
                  {isPaying ? 'Processing...' : `Confirm Test Payment (${formatCurrency(order.price)})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Revision Modal */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-gray-900 text-lg">Request Work Revision</h3>
              <button onClick={() => setShowRevisionModal(false)}><XCircle className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleRevisionSubmit} className="space-y-4">
              <textarea
                required
                rows={4}
                value={revisionReason}
                onChange={(e) => setRevisionReason(e.target.value)}
                placeholder="Describe what needs to be changed or adjusted..."
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={!revisionReason.trim()}
                className="w-full py-3 bg-orange-500 text-white rounded-xl font-bold text-sm hover:bg-orange-600"
              >
                Send Revision Request
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Work Submission Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-gray-900 text-lg">Submit Completed Work</h3>
              <button onClick={() => setShowSubmitModal(false)}><XCircle className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-xs text-gray-500">Make sure you have uploaded the deliverable files in the Attached Files section first!</p>
            <form onSubmit={handleWorkSubmit} className="space-y-4">
              <textarea
                required
                rows={4}
                value={submissionNotes}
                onChange={(e) => setSubmissionNotes(e.target.value)}
                placeholder="Add final notes for the customer explaining the completed deliverables..."
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700"
              >
                Submit Work for Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Review & Rating Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-gray-900 text-lg">Leave Rating & Review</h3>
              <button onClick={() => setShowReviewModal(false)}><XCircle className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Star Rating (1-5)</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1"
                    >
                      <Star className={`w-7 h-7 ${star <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Feedback Comment</label>
                <textarea
                  required
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience working with this professional..."
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={!reviewComment.trim()}
                className="w-full py-3 bg-amber-500 text-white rounded-xl font-bold text-sm hover:bg-amber-600"
              >
                Submit Review
              </button>
            </form>
          </div>
        </div>
      )}

      <ActionDialogModal config={dialogConfig} onClose={() => setDialogConfig(null)} />
    </div>
  );
};
