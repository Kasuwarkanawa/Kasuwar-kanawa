import React, { useEffect, useState } from 'react';
import {
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  ShieldCheck,
  CreditCard,
  Edit2,
  X,
  RefreshCw,
  Search,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { User, Order, OrderStatus } from '../types';
import { formatPrice } from '../utils/format';
import { UserAvatar } from './UserAvatar';
import { ProfileImageUploader } from './ProfileImageUploader';
import { marketplaceApi } from '../utils/marketplaceApi';
import { BuyerAccountSecurity } from './BuyerAccountSecurity';

interface BuyerDashboardProps {
  user: User;
  onUpdateUser: (updated: User) => void;
  onClose: () => void;
  onContinueShopping: () => void;
}

const ORDER_STATUS_TABS: { label: string; value: OrderStatus | 'all' }[] = [
  { label: 'All Orders', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Pending Orders', value: 'pending_order' },
  { label: 'Pending Payments', value: 'pending_payment' },
  { label: 'Pending Verification', value: 'pending_verification' },
  { label: 'Payment Confirmed', value: 'payment_confirmed' },
  { label: 'Processing', value: 'processing' },
  { label: 'Dispatched', value: 'dispatched' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Rejected', value: 'rejected' },
];

export const BuyerDashboard: React.FC<BuyerDashboardProps> = ({
  user,
  onUpdateUser,
  onClose,
  onContinueShopping,
}) => {
  const [activeTab, setActiveTab] = useState<'menu' | 'overview' | 'orders' | 'profile' | 'security'>('overview');
  const [selectedStatusTab, setSelectedStatusTab] = useState<OrderStatus | 'all'>('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Edit Profile State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState(user.fullName);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [editAddress, setEditAddress] = useState(user.address);
  const [editArea, setEditArea] = useState(user.area);
  const [editCity, setEditCity] = useState(user.city);
  const [editState, setEditState] = useState(user.state);
  const [editProfileImage, setEditProfileImage] = useState(user.profileImage || '');

  // Payment Confirmation input for pending orders
  const [senderName, setSenderName] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<File | null>(null);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmSuccess, setConfirmSuccess] = useState(false);
  const [failureActionBusy, setFailureActionBusy] = useState<string | null>(null);
  const [failureActionError, setFailureActionError] = useState<string | null>(null);

  const refreshOrders = async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const backendOrders = await marketplaceApi.orders.mine() as Order[];
      setOrders([...backendOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch (error) {
      setOrdersError(error instanceof Error ? error.message : 'Could not refresh orders from the secure server.');
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    void refreshOrders();
  }, [user.id]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await marketplaceApi.buyer.updateProfile({
        fullName: editFullName,
        phone: editPhone,
        address: editAddress,
        area: editArea,
        city: editCity,
        state: editState,
        profileImage: editProfileImage.trim() || null,
      });
      onUpdateUser(result.user as User);
      setIsEditingProfile(false);
    } catch (error) {
      setOrdersError(error instanceof Error ? error.message : 'Unable to update your profile.');
    }
  };

  const handleDirectAvatarChange = async (url: string) => {
    setEditProfileImage(url);
    try {
      const result = await marketplaceApi.buyer.updateProfile({ profileImage: url.trim() || null });
      onUpdateUser(result.user as User);
    } catch (error) {
      setOrdersError(error instanceof Error ? error.message : 'Unable to update your profile photo.');
    }
  };

  const handleConfirmPayment = async (orderId: string) => {
    setPaymentError(null);
    if (!senderName.trim() || !transactionRef.trim()) {
      setPaymentError('Enter the sender account name and transaction reference.');
      return;
    }
    if (!selectedReceipt) {
      setPaymentError('Please select your OPay transfer receipt before submitting.');
      return;
    }
    if (selectedReceipt.size > 5 * 1024 * 1024) {
      setPaymentError('The receipt must not exceed 5 MB.');
      return;
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(selectedReceipt.type)) {
      setPaymentError('Upload a JPG, PNG, WEBP image or PDF receipt.');
      return;
    }

    setPaymentSubmitting(true);
    try {
      // Save transfer details first. Admin approval is blocked until the receipt is also stored.
      await marketplaceApi.orders.confirmOpay(orderId, senderName.trim(), transactionRef.trim());
      await marketplaceApi.orders.uploadReceipt(orderId, selectedReceipt);
      setConfirmSuccess(true);
      setSelectedReceipt(null);
      setSenderName('');
      setTransactionRef('');
      await refreshOrders();
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'Payment details could not be submitted. Please try again.');
      await refreshOrders();
    } finally {
      setPaymentSubmitting(false);
      window.setTimeout(() => setConfirmSuccess(false), 3000);
    }
  };

  const handleCancelOrder = async (order: Order) => {
    if (!window.confirm(`Cancel order #${order.orderNumber}? This cannot be undone.`)) return;
    setFailureActionError(null);
    setFailureActionBusy(order.id);
    try {
      await marketplaceApi.orders.cancel(order.id);
      await refreshOrders();
      setSelectedOrder(null);
    } catch (error) {
      setFailureActionError(error instanceof Error ? error.message : 'This order could not be cancelled.');
    } finally {
      setFailureActionBusy(null);
    }
  };

  const handleDeliveryFailureRequest = async (order: Order, action: 'retry' | 'refund' | 'cancel') => {
    setFailureActionError(null);
    const promptText = action === 'retry'
      ? 'Optional note for the delivery team:'
      : action === 'refund'
        ? 'Reason for requesting a refund:'
        : 'Reason for requesting order cancellation:';
    const notes = window.prompt(promptText, action === 'retry' ? 'Please arrange another delivery attempt.' : '');
    if (notes === null) return;
    setFailureActionBusy(order.id);
    try {
      await marketplaceApi.orders.requestDeliveryFailureAction(order.id, action, notes.trim());
      await refreshOrders();
    } catch (error) {
      setFailureActionError(error instanceof Error ? error.message : 'Your request could not be submitted.');
    } finally {
      setFailureActionBusy(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (selectedStatusTab === 'all') return true;
    return o.status === selectedStatusTab;
  });

  const getStatusBadge = (status: OrderStatus, order?: Order) => {
    switch (status) {
      case 'pending':
      case 'pending_order':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">Pending</span>;
      case 'pending_payment':
        return <span className="bg-red-100 text-red-800 text-[10px] font-black px-2 py-0.5 rounded-full">Pending Payment</span>;
      case 'pending_verification':
        return <span className="bg-purple-100 text-purple-800 text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">Pending Verification</span>;
      case 'payment_confirmed':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">Payment Confirmed</span>;
      case 'processing':
        return <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded-full">Processing</span>;
      case 'dispatched':
        return <span className="bg-indigo-100 text-indigo-800 text-[10px] font-black px-2 py-0.5 rounded-full">Dispatched</span>;
      case 'delivered':
        return <span className="bg-green-100 text-green-800 text-[10px] font-black px-2 py-0.5 rounded-full">Delivered</span>;
      case 'cancelled':
        return <span className="bg-slate-200 text-slate-700 text-[10px] font-black px-2 py-0.5 rounded-full">Cancelled</span>;
      case 'rejected':
        return (
          <span className="bg-red-100 text-red-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-red-200">
            {order?.adminRejectionReason ? 'Payment Rejected' : 'Rejected'}
          </span>
        );
      default:
        return <span className="bg-slate-100 text-slate-700 text-[10px] font-black px-2 py-0.5 rounded-full">{status}</span>;
    }
  };

  return (
    <div className="kk-buyer-dashboard fixed inset-0 z-50 overflow-hidden bg-[#062d21]">
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 bg-[#031b14]/85 backdrop-blur-md transition-opacity" />

      <div className="relative z-10 mx-auto flex h-[100dvh] w-full max-w-[1500px] flex-col overflow-hidden bg-[#0A4A26] text-white shadow-2xl animate-in fade-in duration-200 sm:my-3 sm:h-[calc(100dvh-24px)] sm:rounded-[28px]">
        {/* Top Header */}
        <div className="kk-dashboard-header shrink-0 border-b border-white/10 bg-gradient-to-r from-[#063b2a] via-[#07583b] to-[#0b6846] px-4 py-4 text-white shadow-lg sm:px-7 sm:py-5">
          <div className="flex items-center gap-3">
            <UserAvatar user={user} size="lg" showBadge />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-black text-base sm:text-lg">{user.fullName}</h2>
                <span className="bg-white/10 text-[#f0d58a] text-[10px] font-bold px-2 py-0.5 rounded-full border border-pink-500/30 uppercase">
                  Personal Workspace
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {user.email} • {user.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setActiveTab('overview')} className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20">Overview</button>
            <button
              onClick={refreshOrders}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Refresh Orders"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <aside className="kk-dashboard-sidebar shrink-0 border-b border-emerald-700 bg-[#06381C] p-3 lg:w-64 lg:border-b-0 lg:border-r lg:p-5">
            <p className="hidden px-3 pb-3 text-[10px] font-black uppercase tracking-[.2em] text-[#e6bf63] lg:block">My workspace</p>
            <nav aria-label="Buyer dashboard sections" className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
              <button type="button" onClick={() => setActiveTab('overview')} className={"flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-bold transition lg:w-full lg:text-left "+(activeTab==='overview'?"bg-[#13622B] text-white shadow-md":"text-emerald-100 hover:bg-white/10 hover:text-white")}><Package className="h-4 w-4"/>Overview</button>
              <button type="button" onClick={() => setActiveTab('orders')} className={"flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-bold transition lg:w-full lg:text-left "+(activeTab==='orders'?"bg-[#13622B] text-white shadow-md":"text-slate-600 hover:bg-emerald-50 hover:text-[#13622B]")}><Truck className="h-4 w-4"/>My Orders <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">{orders.length}</span></button>
              <button type="button" onClick={() => setActiveTab('profile')} className={"flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-bold transition lg:w-full lg:text-left "+(activeTab==='profile'?"bg-[#13622B] text-white shadow-md":"text-slate-600 hover:bg-emerald-50 hover:text-[#13622B]")}><UserIcon className="h-4 w-4"/>Profile & Address</button>
              <button type="button" onClick={() => setActiveTab('security')} className={"flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-bold transition lg:w-full lg:text-left "+(activeTab==='security'?"bg-[#13622B] text-white shadow-md":"text-emerald-100 hover:bg-white/10 hover:text-white")}><ShieldCheck className="h-4 w-4"/>Account Security</button>
              <a href="https://wa.me/2349060938835" target="_blank" rel="noreferrer" className="flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-bold text-emerald-100 transition hover:bg-white/10 hover:text-white lg:w-full"><MessageCircle className="h-4 w-4"/>Customer Support</a>
            </nav>
          </aside>

        {/* Content Body */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto bg-[#06381C] p-4 sm:p-7 lg:p-8">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <section className="rounded-[26px] bg-gradient-to-br from-[#063b2a] via-[#07583b] to-[#0b6846] text-white p-6 sm:p-8 shadow-[0_18px_45px_rgba(5,65,42,.18)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-wider text-[#f0d58a]">Buyer Workspace</p><h2 className="text-xl sm:text-2xl font-black mt-1">Welcome back, {user.fullName}</h2><p className="text-sm text-slate-300 mt-1">Manage your purchases, delivery updates and account details.</p></div>
                <button type="button" onClick={onContinueShopping} className="rounded-xl bg-[#e6bf63] hover:bg-[#f1d58b] text-[#153b2a] px-4 py-3 text-sm font-bold">Continue Shopping</button>
              </section>
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {label:'Total Orders',value:orders.length,detail:'All purchases'},
                  {label:'In Progress',value:orders.filter(o=>!['delivered','cancelled','rejected'].includes(o.status)).length,detail:'Awaiting completion'},
                  {label:'Delivered',value:orders.filter(o=>o.status==='delivered').length,detail:'Completed orders'},
                  {label:'Cancelled',value:orders.filter(o=>o.status==='cancelled'||o.status==='rejected').length,detail:'Cancelled or rejected'},
                ].map((item,index)=><div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">{item.label}</p><p className="text-2xl sm:text-3xl font-black text-[#0B172E] mt-1">{item.value}</p><p className="text-[11px] text-slate-400 mt-1">{item.detail}</p></div>)}
              </section>
              <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><h3 className="font-black text-[#0B172E]">Your order management</h3><p className="text-sm text-slate-500 mt-1">Track shipments, request another delivery, request eligible refunds and manage cancellations.</p></div><button type="button" onClick={()=>setActiveTab('orders')} className="rounded-xl bg-[#0B172E] text-white px-4 py-3 text-sm font-bold">Open My Orders</button></section>
            </div>
          )}

          {/* TAB 1: BUYER ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {ordersError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {ordersError} Showing saved orders from this device where available.
                </div>
              )}
              {ordersLoading && (
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Loading your secure order history…
                </div>
              )}
              {/* Order Status Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
                {ORDER_STATUS_TABS.map((tab) => {
                  const count =
                    tab.value === 'all'
                      ? orders.length
                      : orders.filter((o) => o.status === tab.value).length;

                  return (
                    <button
                      key={tab.value}
                      onClick={() => setSelectedStatusTab(tab.value)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                        selectedStatusTab === tab.value
                          ? 'bg-[#E6007E] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="ml-1.5 opacity-80 tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Orders List */}
              {filteredOrders.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200 p-6">
                  <Package className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <h4 className="text-sm font-bold text-slate-700">No orders in this category</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Browse our authentic collections, flash deals, and northern traditional attire!
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      onContinueShopping();
                    }}
                    className="mt-4 px-5 py-2 bg-[#E6007E] text-white text-xs font-bold rounded-xl shadow-xs hover:bg-[#D00071] transition-all cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredOrders.map((order) => {
                    const isExpanded = selectedOrder?.id === order.id;

                    return (
                      <div
                        key={order.id}
                        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow overflow-hidden"
                      >
                        {/* Order Summary Strip */}
                        <div className="p-4 bg-slate-50/60 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-black text-sm text-[#0B172E]">
                              #{order.orderNumber}
                            </span>
                            <span className="text-xs text-slate-400">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                            {getStatusBadge(order.status, order)}
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-sm font-black text-[#E6007E] tabular-nums">
                              {formatPrice(order.totalAmount)}
                            </span>
                            <button
                              onClick={() => setSelectedOrder(isExpanded ? null : order)}
                              className="text-xs font-bold text-[#0B172E] hover:text-[#E6007E] underline cursor-pointer"
                            >
                              {isExpanded ? 'Hide Details' : 'View Order Details & Track'}
                            </button>
                          </div>
                        </div>

                        {/* Order Items Preview */}
                        <div className="p-4 space-y-2.5">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3 text-xs">
                              <img
                                src={item.selectedColor ? (item.product.images?.[(item.product.colors || []).indexOf(item.selectedColor) + 1] || (item.product.images?.length === item.product.colors?.length ? item.product.images[(item.product.colors || []).indexOf(item.selectedColor)] : undefined) || item.product.image) : item.product.image}
                                alt={item.product.name}
                                className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                              />
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-slate-900 truncate">
                                  {item.product.name}
                                </h4>
                                <div className="text-slate-500 text-[11px] flex gap-2 flex-wrap">
                                  {item.selectedColor && (
                                    <span>Selected design: <strong>{item.selectedColor}</strong></span>
                                  )}
                                  {item.selectedSize && (
                                    <span>Size: <strong>{item.selectedSize}</strong></span>
                                  )}
                                  {!!item.product.variations?.some((v) => v.name.startsWith('spec:')) && <span>{item.product.variations.filter((v) => v.name.startsWith('spec:')).map((v) => `${v.name.slice(5)}: ${v.options[0]}`).join(' • ')}</span>}
                                  <span>Qty: <strong>{item.quantity}</strong></span>
                                </div>
                              </div>
                              <span className="font-bold text-[#0B172E] tabular-nums">
                                {formatPrice(item.product.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Buyer quick order actions - visible without opening details */}
                        <div className="px-4 pb-4 flex flex-wrap items-center gap-2">
                          {['pending','pending_order','pending_payment','pending_verification','payment_confirmed','processing'].includes(order.status) && (
                            <button type="button" disabled={failureActionBusy===order.id} onClick={() => void handleCancelOrder(order)} className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
                              {failureActionBusy===order.id ? 'Processing…' : 'Cancel Order'}
                            </button>
                          )}
                          {order.deliveryFailureStatus && ['action_required','refund_rejected'].includes(order.deliveryFailureStatus) && (
                            <>
                              <button type="button" disabled={failureActionBusy===order.id} onClick={() => void handleDeliveryFailureRequest(order,'retry')} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-black text-white disabled:opacity-50">
                                {failureActionBusy===order.id ? 'Submitting…' : 'Request Another Delivery'}
                              </button>
                              {order.paymentMethod === 'opay' && order.paymentConfirmation?.verifiedByAdmin === true && (
                                <button type="button" disabled={failureActionBusy===order.id} onClick={() => void handleDeliveryFailureRequest(order,'refund')} className="rounded-lg bg-red-700 px-3 py-2 text-xs font-black text-white disabled:opacity-50">
                                  Request Refund
                                </button>
                              )}
                            </>
                          )}
                          {failureActionError && <span role="alert" className="w-full text-xs text-red-700">{failureActionError}</span>}
                        </div>

                        {/* Expanded Details & Tracking Timeline */}
                        {isExpanded && (
                          <div className="p-4 bg-slate-50/80 border-t border-slate-200 text-xs space-y-4 animate-in fade-in duration-200">
                            {/* 8. PAYMENT CONFIRMATION SECTION (OPay or COD) */}
                            {order.paymentMethod === 'opay' && (
                              <div className="p-4 bg-white rounded-xl border border-pink-200 space-y-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <CreditCard className="w-4 h-4 text-[#E6007E]" />
                                    <span className="font-black text-sm text-[#0B172E]">
                                      OPay Bank Transfer Information
                                    </span>
                                  </div>
                                  {order.status === 'rejected' ? (
                                    <span className="bg-red-100 text-red-800 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-red-200">
                                      <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                                      <span>Payment Rejected</span>
                                    </span>
                                  ) : order.paymentConfirmation.verifiedByAdmin || order.status === 'payment_confirmed' ? (
                                    <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Payment Confirmed</span>
                                    </span>
                                  ) : (
                                    <span className="bg-purple-100 text-purple-800 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5" />
                                      <span>Pending Verification</span>
                                    </span>
                                  )}
                                </div>

                                {order.status === 'rejected' && (
                                  <div className="p-3 bg-red-50 text-red-900 border border-red-200 rounded-xl space-y-1">
                                    <div className="font-bold flex items-center gap-1.5 text-red-800">
                                      <AlertCircle className="w-4 h-4 text-red-600" />
                                      <span>Payment Rejected by Super Admin</span>
                                    </div>
                                    <p className="text-[11px] text-red-700">
                                      {order.adminRejectionReason || 'The payment transfer could not be verified in the official OPay ledger.'}
                                    </p>
                                    <p className="text-[10px] text-slate-500 pt-1">
                                      Please contact support or re-submit transfer details below with a valid reference.
                                    </p>
                                  </div>
                                )}

                                {/* Bank Account Box */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-lg bg-pink-50/50 border border-pink-100 text-xs">
                                  <div>
                                    <span className="block text-slate-400 text-[10px]">Bank Name</span>
                                    <span className="font-extrabold text-slate-800">OPay</span>
                                  </div>
                                  <div>
                                    <span className="block text-slate-400 text-[10px]">Account Name</span>
                                    <span className="font-extrabold text-slate-800">RAMATU SAIDU</span>
                                  </div>
                                  <div>
                                    <span className="block text-slate-400 text-[10px]">Account Number</span>
                                    <span className="font-mono font-black text-[#E6007E] text-sm">7066300079</span>
                                  </div>
                                </div>

                                {/* Buyer Payment Confirmation Form if not yet confirmed */}
                                {(!order.paymentConfirmation.confirmedByBuyer || !order.paymentConfirmation.receiptUploadedAt) && (
                                  <div className="pt-2 border-t border-slate-100 space-y-2">
                                    <span className="font-bold text-slate-700 block">
                                      Confirm Your OPay Transfer:
                                    </span>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      <input
                                        type="text"
                                        placeholder="Sender Account Name (e.g. Usman Bello)"
                                        value={senderName}
                                        onChange={(e) => setSenderName(e.target.value)}
                                        className="p-2 text-xs border border-slate-300 rounded-lg bg-white"
                                      />
                                      <input
                                        type="text"
                                        placeholder="Transaction Ref (e.g. 261109...)"
                                        value={transactionRef}
                                        onChange={(e) => setTransactionRef(e.target.value)}
                                        className="p-2 text-xs border border-slate-300 rounded-lg bg-white"
                                      />
                                    </div>
                                    <label className="block rounded-lg border border-dashed border-pink-300 bg-pink-50 p-3 text-xs text-slate-700">
                                      <span className="mb-1 block font-bold text-slate-800">Upload transfer receipt</span>
                                      <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,application/pdf"
                                        onChange={(e) => setSelectedReceipt(e.target.files?.[0] || null)}
                                        className="block w-full text-xs"
                                      />
                                      <span className="mt-1 block text-[10px] text-slate-500">JPG, PNG, WEBP or PDF · Maximum 5 MB. Stored privately for Admin review.</span>
                                      {selectedReceipt && <span className="mt-1 block font-semibold text-pink-700">{selectedReceipt.name}</span>}
                                    </label>
                                    {paymentError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">{paymentError}</div>}
                                    <button
                                      type="button"
                                      disabled={paymentSubmitting}
                                      onClick={() => void handleConfirmPayment(order.id)}
                                      className="w-full py-2 bg-[#E6007E] hover:bg-[#D00071] disabled:opacity-60 text-white font-bold rounded-lg cursor-pointer"
                                    >
                                      {paymentSubmitting ? 'Uploading receipt securely…' : 'Submit Receipt & Payment Details'}
                                    </button>
                                  </div>
                                )}

                                {confirmSuccess && (
                                  <div className="p-2 bg-green-50 text-green-800 font-bold rounded-lg text-xs">
                                    ✓ Payment confirmation submitted! Status updated to Pending Verification.
                                  </div>
                                )}

                              </div>
                            )}

                            {order.paymentMethod === 'cod' && (
                              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
                                <Truck className="w-4 h-4 text-amber-700 shrink-0" />
                                <div>
                                  <strong>Cash on Delivery (Kano State):</strong> Please have exact cash or POS ready when the dispatch rider arrives at your address.
                                </div>
                              </div>
                            )}

                            {/* 7. SHIPPING INFORMATION */}
                            <div className="p-3.5 bg-white rounded-xl border border-slate-200">
                              <h5 className="font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#E6007E]" />
                                <span>Shipping & Delivery Destination</span>
                              </h5>
                              <p className="text-slate-600">
                                <strong>Recipient:</strong> {order.shippingAddress.fullName} ({order.shippingAddress.phoneNumber})
                              </p>
                              <p className="text-slate-600 mt-0.5">
                                <strong>Address:</strong> {order.shippingAddress.completeAddress}, {order.shippingAddress.area}, {order.shippingAddress.city}, {order.shippingAddress.state}
                              </p>
                            </div>

                            {/* Seller Rejection Banner */}
                            {order.sellerRejectionReason && (
                              <div className="p-3 bg-red-50 text-red-900 border border-red-200 rounded-xl space-y-1">
                                <div className="font-bold flex items-center gap-1.5 text-red-800">
                                  <AlertCircle className="w-4 h-4 text-red-600" />
                                  <span>Order Cancelled / Rejected by Seller</span>
                                </div>
                                <p className="text-[11px] text-red-700">{order.sellerRejectionReason}</p>
                              </div>
                            )}

                            {order.deliveryFailureStatus && order.deliveryFailureStatus !== 'none' && (
                              <div className="rounded-xl border border-red-200 bg-red-50 p-3 space-y-2">
                                <div className="font-black text-sm text-red-800 flex items-center gap-2"><AlertCircle className="w-4 h-4" /> Delivery Failed - Action Required</div>
                                <p className="text-xs text-red-800">{order.deliveryFailureReason || 'The delivery attempt was unsuccessful.'}</p>
                                <p className="text-[11px] text-red-700">Attempts: {order.deliveryAttemptCount || 1} · Case: {(order.deliveryFailureStatus || 'action_required').replaceAll('_',' ')}</p>
                                {failureActionError && <p className="text-xs text-red-700">{failureActionError}</p>}
                                {['action_required','refund_rejected'].includes(order.deliveryFailureStatus || 'action_required') ? (
                                  <p className="text-xs font-bold text-red-800">Choose an action using the buttons shown on this order card.</p>
                                ) : <p className="text-xs font-bold text-red-800">{order.deliveryFailureStatus === 'refund_approved' ? 'Refund approved by Admin. The actual refund is still awaiting manual payment processing.' : order.deliveryFailureStatus === 'retry_in_progress' ? 'Another delivery attempt has been approved and is being arranged.' : order.deliveryFailureStatus === 'resolved' ? 'This failed-delivery case has been closed.' : `Your request: ${(order.deliveryFailureRequestedAction || order.deliveryFailureStatus).replaceAll('_',' ')} · Waiting for Admin action.`}</p>}
                              </div>
                            )}

                            {/* TRACKING TIMELINE */}
                            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2.5">
                              <h5 className="font-bold text-slate-800">Order Tracking Timeline</h5>
                              <div className="space-y-3 relative pl-6 border-l-2 border-slate-200 ml-2">
                                {order.trackingTimeline.map((step, sIdx) => (
                                  <div key={sIdx} className="relative">
                                    <div
                                      className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 ${
                                        step.completed
                                          ? 'bg-[#E6007E] border-white ring-2 ring-[#E6007E]'
                                          : 'bg-white border-slate-300'
                                      }`}
                                    />
                                    <div className="flex items-baseline justify-between">
                                      <span
                                        className={`font-bold ${
                                          step.completed ? 'text-[#0B172E]' : 'text-slate-400'
                                        }`}
                                      >
                                        {step.title}
                                      </span>
                                      <span className="text-[10px] text-slate-400">{step.date}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500">{step.description}</p>
                                  </div>
                                ))}
                              </div>
                            </div>

                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BUYER PROFILE & ACCOUNT INFO */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-[#0B172E]">Buyer Profile Information</h3>
                  <p className="text-xs text-slate-500">
                    Manage your personal information and default Kano delivery addresses.
                  </p>
                </div>

                <button
                  onClick={() => setIsEditingProfile(!isEditingProfile)}
                  className="px-4 py-2 bg-pink-50 hover:bg-pink-100 text-[#E6007E] font-bold text-xs rounded-xl border border-pink-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>{isEditingProfile ? 'Cancel Edit' : 'Edit Profile'}</span>
                </button>
              </div>

              {/* Profile Image Banner & Quick Uploader in View Mode */}
              {!isEditingProfile && (
                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <UserAvatar user={user} size="xl" showBadge />
                    <div>
                      <h4 className="font-black text-sm text-[#0B172E]">{user.fullName}</h4>
                      <p className="text-xs text-slate-500">Buyer Account (Mai Siyayya)</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {user.profileImage ? 'Custom photo active' : 'Default system avatar active'}
                      </p>
                    </div>
                  </div>

                  <div className="w-full sm:w-auto">
                    <ProfileImageUploader
                      value={user.profileImage || ''}
                      onChange={handleDirectAvatarChange}
                      name={user.fullName}
                      role={user.accountType}
                      label=""
                      helperText="Click to update picture directly (max 512x512 WebP, <200KB)."
                    />
                  </div>
                </div>
              )}

              {isEditingProfile ? (
                <form onSubmit={handleProfileSave} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <ProfileImageUploader
                    value={editProfileImage}
                    onChange={setEditProfileImage}
                    name={editFullName}
                    role={user.accountType}
                    label="Profile Photo (Hoton Bayani)"
                    helperText="Upload or change your profile picture from gallery or camera."
                  />

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        disabled
                        value={user.email}
                        className="w-full p-2 border border-slate-300 rounded-lg bg-slate-100 text-slate-500 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Default Delivery Address</label>
                    <input
                      type="text"
                      required
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Area</label>
                      <input
                        type="text"
                        value={editArea}
                        onChange={(e) => setEditArea(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">City</label>
                      <input
                        type="text"
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">State</label>
                      <input
                        type="text"
                        value={editState}
                        onChange={(e) => setEditState(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#E6007E] hover:bg-[#D00071] text-white font-bold rounded-lg shadow-xs cursor-pointer"
                    >
                      Save Profile
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Account Information Card */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs">
                    <h4 className="font-extrabold text-sm text-[#0B172E] border-b border-slate-200 pb-2 flex items-center gap-2">
                      <UserIcon className="w-4 h-4 text-[#E6007E]" />
                      <span>Account Information</span>
                    </h4>

                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Account Type:</span>
                      <span className="font-black text-[#E6007E] uppercase">{user.accountType}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Full Name:</span>
                      <span className="font-bold text-slate-800">{user.fullName}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Phone Number:</span>
                      <span className="font-mono font-bold text-slate-800">{user.phone}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Email Address:</span>
                      <span className="font-bold text-slate-800">{user.email}</span>
                    </div>

                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Member Since:</span>
                      <span className="font-bold text-slate-800">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Saved Delivery Destination Card */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs">
                    <h4 className="font-extrabold text-sm text-[#0B172E] border-b border-slate-200 pb-2 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#E6007E]" />
                      <span>Default Kano Shipping Address</span>
                    </h4>

                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                      <span className="font-bold text-slate-900 block">{user.fullName}</span>
                      <span className="text-slate-600 block">{user.address}</span>
                      <span className="text-slate-500 block">
                        {user.area}, {user.city}, {user.state}
                      </span>
                      <span className="text-slate-500 font-mono text-[11px] block">{user.phone}</span>
                    </div>

                    <div className="kk-alert-success p-3 rounded-xl text-[11px] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Saved shipping address will auto-fill during your checkout.</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          {activeTab === 'security' && <BuyerAccountSecurity />}
        </div>
        </div>
      </div>
    </div>
  );
};
