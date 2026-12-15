import React, { useState } from 'react';
import {
  Printer,
  Download,
  MapPin,
  Phone,
  Calendar,
  Clock,
  CheckCircle2,
  ExternalLink,
  X,
  Truck,
  Store,
  CheckSquare,
  Square
} from 'lucide-react';
import { sound } from '../services/sound';
import { computeOrderFinancials, printOrderInvoice } from '../utils/printInvoice';

export default function DigitalInvoice({
  order,
  onClose,
  isAdminMode = false,
  packedMap = {},
  onTogglePack,
}) {
  const [localPacked, setLocalPacked] = useState({});
  if (!order) return null;

  const {
    items,
    subtotalGross,
    effectiveDiscount,
    deliveryFee,
    grandTotal,
    totalUnits,
  } = computeOrderFinancials(order);

  const isItemPacked = (key) => (onTogglePack ? Boolean(packedMap[key]) : Boolean(localPacked[key]));
  const toggleItemPacked = (key) => {
    sound.playClick();
    if (onTogglePack) {
      onTogglePack(key);
    } else {
      setLocalPacked((prev) => ({ ...prev, [key]: !prev[key] }));
    }
  };
  const packedCount = items.filter((item, i) => isItemPacked(`${item.id || i}-${i}`)).length;

  const handlePrint = () => {
    sound.playClick();
    printOrderInvoice(order);
  };

  const formattedDate = new Date(order.createdAt || Date.now()).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const formattedTime = new Date(order.createdAt || Date.now()).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  // Calculate status step
  const statusSteps = ['Pending', 'Packing', 'Out for Delivery', 'Delivered'];
  const currentStepIndex = statusSteps.indexOf(order.orderStatus);

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${order.location.lat},${order.location.lng}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-in fade-in">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 my-6">

        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#36A84C]" />
            <span className="font-bold text-sm">Order Confirmed & Digital Bill Ready</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Download Bill</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE BILL CONTAINER */}
        <div id="printable-invoice" className="p-6 sm:p-8 space-y-6 bg-white text-slate-800">

          {/* Invoice Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 shadow-xs shrink-0">
                <img src="./logo.jpg" alt="Go Mart Logo" className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="flex items-center text-2xl font-black tracking-tight leading-none">
                  <span className="text-[#36A84C]">Go</span>
                  <span className="text-[#F69B19] ml-1">Mart</span>
                  <span className="ml-1 text-[11px] font-bold text-white bg-[#7DC242] px-1.5 py-0.5 rounded-md uppercase">SL</span>
                </div>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">
                  Fresh Groceries & Express Home Delivery
                </p>
                <p className="text-[11px] text-slate-400">
                  Head Office: No. 120, Galle Road, Colombo 03 • Hotline: +94 11 234 5678
                </p>
              </div>
            </div>

            <div className="sm:text-right space-y-0.5">
              <div className="inline-block bg-[#36A84C]/10 text-[#36A84C] font-black text-xs px-2.5 py-1 rounded-full uppercase tracking-wider">
                Official Digital Bill
              </div>
              <div className="text-lg font-black text-slate-900 mt-1">
                {order.id}
              </div>
              <div className="text-xs text-slate-500 flex items-center sm:justify-end gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{formattedDate}</span>
                <span>•</span>
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{formattedTime}</span>
              </div>
            </div>
          </div>

          {/* Live Order Status Pipeline (Shown in app and print) */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Live Delivery Tracking
              </span>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#36A84C] text-white">
                {order.orderStatus}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {statusSteps.map((step, idx) => {
                const isPassed = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                return (
                  <div key={step} className="flex flex-col items-center">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs mb-1 transition ${isCurrent
                        ? 'bg-[#F69B19] text-white ring-4 ring-[#F69B19]/25 shadow-xs'
                        : isPassed
                          ? 'bg-[#36A84C] text-white'
                          : 'bg-slate-200 text-slate-500'
                        }`}
                    >
                      {idx + 1}
                    </div>
                    <span
                      className={`text-[11px] font-bold leading-tight ${isCurrent ? 'text-[#F69B19]' : isPassed ? 'text-[#36A84C]' : 'text-slate-400'
                        }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Customer & Doorstep Delivery Information Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/70 text-xs">
            {/* Customer Details */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] text-slate-500">
                Customer Information
              </h4>
              <div className="font-black text-sm text-slate-900">
                {order.customer.name}
                {order.customer.username && (
                  <span className="ml-1.5 text-[11px] font-bold text-[#36A84C]">@{order.customer.username}</span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                <Phone className="w-3.5 h-3.5 text-[#36A84C]" />
                <a href={`tel:${order.customer.phone}`} className="hover:underline text-slate-900 font-bold">
                  {order.customer.phone}
                </a>
                {order.customer.altPhone && (
                  <span className="text-[11px] text-slate-500">• {order.customer.altPhone}</span>
                )}
              </div>
              {order.customer.email && (
                <div className="text-slate-500">{order.customer.email}</div>
              )}
              <div className="pt-1">
                <span className="font-semibold text-slate-600">Payment: </span>
                <span className="font-bold text-slate-900">{order.paymentMethod}</span>
              </div>
            </div>

            {/* Exact GPS & Address Details */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] text-slate-500">
                  Exact Doorstep GPS Pin
                </h4>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-print inline-flex items-center gap-1 text-[11px] font-bold text-[#36A84C] hover:underline"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex items-start gap-1.5 text-slate-900 font-bold">
                <MapPin className="w-4 h-4 text-[#36A84C] shrink-0 mt-0.5" />
                <span>
                  {order.location.houseNo ? `${order.location.houseNo}, ` : ''}
                  {order.location.streetAddress ? `${order.location.streetAddress}, ` : ''}
                  {order.location.formattedAddress}
                </span>
              </div>

              <div className="font-mono text-[11px] text-[#36A84C] bg-white p-1.5 rounded-lg border border-slate-200">
                Drop GPS: {order.location.lat.toFixed(5)} | Longitude: {order.location.lng.toFixed(5)}
              </div>

              {order.customerLiveLocation?.lat && order.hasDifferentDeliveryAddress && (
                <div className="text-[11px] text-sky-900 bg-sky-50 border border-sky-200 rounded-lg p-1.5">
                  <strong>Customer Live GPS:</strong> {order.customerLiveLocation.formattedAddress} (
                  {Number(order.customerLiveLocation.lat).toFixed(5)},{' '}
                  {Number(order.customerLiveLocation.lng).toFixed(5)})
                </div>
              )}

              {(order.pickupLocation?.name || order.assignedRider?.name) && (
                <div className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-1.5 space-y-0.5">
                  {order.pickupLocation?.name && (
                    <div className="flex items-center gap-1 font-bold">
                      <Store className="w-3 h-3 shrink-0" />
                      <span>Pickup Hub: {order.pickupLocation.name}</span>
                    </div>
                  )}
                  {order.assignedRider?.name && (
                    <div className="flex items-center gap-1 font-bold">
                      <Truck className="w-3 h-3 shrink-0" />
                      <span>
                        Rider: {order.assignedRider.name}
                        {order.assignedRider.phone ? ` (${order.assignedRider.phone})` : ''}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {order.location.landmark && (
                <div className="text-slate-600">
                  <strong>Landmark:</strong> {order.location.landmark}
                </div>
              )}
              {order.location.notes && (
                <div className="text-slate-500 italic">
                  <strong>Rider Notes:</strong> "{order.location.notes}"
                </div>
              )}
            </div>
          </div>

          {/* Admin Packing Progress Banner */}
          {isAdminMode && (
            <div className="no-print flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-blue-50 border border-blue-200 text-xs">
              <span className="font-extrabold text-blue-900">
                Admin Packing Checklist: {packedCount} / {items.length} items packed ({totalUnits} total qty)
              </span>
              <span className="font-bold text-blue-700">
                Tap boxes below as you pack items
              </span>
            </div>
          )}

          {/* Itemized Table */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  {isAdminMode && <th className="py-2.5 px-3 text-center w-10">Pack</th>}
                  <th className="py-2.5 px-4">Item Description</th>
                  <th className="py-2.5 px-3">Unit</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-right">Discount</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, i) => {
                  const key = `${item.id || i}-${i}`;
                  const checked = isItemPacked(key);
                  const qty = Number(item.quantity || 1);
                  const unitPrice = Number(item.price || 0);
                  const origPrice = Number(item.originalPrice) > unitPrice ? Number(item.originalPrice) : unitPrice;
                  const lineDiscount = Math.max(0, (origPrice - unitPrice) * qty);
                  const pct = Number(item.discountPercent || 0);

                  return (
                    <tr
                      key={key}
                      onClick={isAdminMode ? () => toggleItemPacked(key) : undefined}
                      className={`hover:bg-slate-50/60 ${
                        isAdminMode ? 'cursor-pointer' : ''
                      } ${isAdminMode && checked ? 'bg-emerald-50/60' : ''}`}
                    >
                      {isAdminMode && (
                        <td className="py-3 px-3 text-center">
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#36A84C] mx-auto" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 mx-auto" />
                          )}
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <div className={`font-semibold text-slate-900 ${isAdminMode && checked ? 'line-through text-slate-500' : ''}`}>
                          {item.name}
                        </div>
                        {item.sinhalaName && (
                          <div className="text-[11px] text-slate-500">{item.sinhalaName}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 font-medium">{item.unit}</td>
                      <td className="py-3 px-3 text-center font-black text-slate-900">
                        {qty}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        <div>Rs. {unitPrice.toLocaleString()}</div>
                        {origPrice > unitPrice && (
                          <div className="text-[10px] text-slate-400 line-through">
                            Rs. {origPrice.toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right text-[#36A84C] font-bold">
                        {lineDiscount > 0 ? (
                          <div>
                            <div>- Rs. {lineDiscount.toLocaleString()}</div>
                            {pct > 0 && <div className="text-[10px]">({pct}% OFF)</div>}
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-slate-900">
                        Rs. {(unitPrice * qty).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary Breakdown */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-2">
            <div className="space-y-1 text-xs text-slate-500 max-w-xs">
              <p className="font-semibold text-slate-700">Thank you for ordering with Go Mart!</p>
              <p>
                Freshness Guaranteed. Total Items: {items.length} ({totalUnits} units). Contact our 24/7 hotline within 2 hours for support.
              </p>
            </div>

            <div className="w-full sm:w-72 space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal ({totalUnits} pcs)</span>
                <span className="font-semibold">Rs. {subtotalGross.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[#36A84C] font-bold">
                <span>Total Discount</span>
                <span>{effectiveDiscount > 0 ? `- Rs. ${effectiveDiscount.toLocaleString()}` : 'Rs. 0'}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge</span>
                <span className="font-semibold">
                  {deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total</span>
                <span className="text-[#36A84C]">Rs. {grandTotal.toLocaleString()}</span>
              </div>
              <div className="text-[10px] text-slate-500 text-right pt-0.5 font-medium">
                {order.paymentMethod} • {order.paymentStatus}
              </div>
            </div>
          </div>

        </div>

        {/* Footer Actions (Hidden when printing) */}
        <div className="no-print p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-2xl bg-slate-200 hover:bg-slate-300 font-bold text-xs text-slate-700 transition"
          >
            Close & Continue Shopping
          </button>

          <button
            onClick={handlePrint}
            className="px-5 py-2.5 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] font-bold text-xs text-white flex items-center gap-2 shadow-md transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Save / Print PDF Bill</span>
          </button>
        </div>

      </div>
    </div>
  );
}
