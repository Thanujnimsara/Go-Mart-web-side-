import React, { useState } from 'react';
import { 
  Bike, 
  MapPin, 
  Phone, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  Navigation, 
  DollarSign, 
  Check, 
  AlertCircle,
  FileText,
  User,
  ShieldAlert
} from 'lucide-react';
import { sound } from '../services/sound';
import InteractiveMap from './InteractiveMap';
import DigitalInvoice from './DigitalInvoice';

export default function DeliveryRiderDashboard({
  orders = [],
  onUpdateOrderStatus,
  onBackToStore,
}) {
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  const [riderName, setRiderName] = useState('Kamal Perera (Rider #07)');
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'history'

  const activeOrders = orders.filter((o) => o.orderStatus === 'Packing' || o.orderStatus === 'Out for Delivery');
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered');

  const displayedOrders = activeTab === 'active' ? activeOrders : deliveredOrders;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      
      {/* Top Rider Bar */}
      <div className="bg-gradient-to-r from-[#36A84C] to-[#2d8d3f] text-white px-4 py-4 sticky top-14 z-30 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
              <Bike className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight">Go Mart Express Rider</h1>
                <span className="text-[10px] font-black bg-white/25 px-2 py-0.5 rounded-full uppercase">
                  Online
                </span>
              </div>
              <p className="text-xs text-emerald-100 font-medium">
                {riderName} • Active Dispatch
              </p>
            </div>
          </div>

          <button
            onClick={onBackToStore}
            className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition"
          >
            Storefront
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        
        {/* Quick Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'active'
                ? 'bg-[#F69B19] text-white shadow-md shadow-[#F69B19]/25'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Assigned Deliveries ({activeOrders.length})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#36A84C] text-white shadow-md shadow-[#36A84C]/25'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Completed Delivered ({deliveredOrders.length})
          </button>
        </div>

        {/* Deliveries List */}
        <div className="space-y-4">
          {displayedOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400">
              <Bike className="w-12 h-12 mx-auto mb-2 opacity-40 text-[#36A84C]" />
              <p className="font-bold text-sm text-slate-700">No deliveries in this section right now</p>
              <p className="text-xs text-slate-400 mt-1">
                New customer orders placed from the storefront appear here in real-time.
              </p>
            </div>
          ) : (
            displayedOrders.map((order) => {
              const googleMapsNavUrl = `https://www.google.com/maps/dir/?api=1&destination=${order.location.lat},${order.location.lng}`;
              const isCOD = order.paymentMethod.toLowerCase().includes('cash');

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition space-y-4"
                >
                  {/* Order Top Strip */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-black text-slate-900 text-base">{order.id}</span>
                      <span
                        className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                          order.orderStatus === 'Out for Delivery'
                            ? 'bg-purple-100 text-purple-800 animate-pulse'
                            : order.orderStatus === 'Packing'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </div>

                    {/* Cash Collection Indicator */}
                    <div className={`px-2.5 py-1 rounded-xl text-xs font-bold ${
                      isCOD ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                    }`}>
                      {isCOD ? `Collect Cash: Rs. ${order.grandTotal.toLocaleString()}` : 'Pre-paid Online (Rs. 0)'}
                    </div>
                  </div>

                  {/* Customer Information & One-Touch Call */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Customer & Phone
                      </span>
                      <div className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                        <User className="w-4 h-4 text-[#36A84C]" />
                        <span>{order.customer.name}</span>
                      </div>
                      <div className="pt-1">
                        <a
                          href={`tel:${order.customer.phone}`}
                          onClick={() => sound.playClick()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#36A84C] text-white font-black text-xs shadow-xs hover:bg-[#2e9241]"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call: {order.customer.phone}</span>
                        </a>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Doorstep Delivery Address
                      </span>
                      <div className="font-bold text-slate-900">
                        {order.location.houseNo ? `${order.location.houseNo}, ` : ''}
                        {order.location.formattedAddress}
                      </div>
                      {order.location.landmark && (
                        <div className="text-slate-600">
                          <strong>Landmark:</strong> {order.location.landmark}
                        </div>
                      )}
                      {order.location.notes && (
                        <div className="text-amber-800 font-semibold bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                          <strong>Instructions:</strong> "{order.location.notes}"
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Turn-by-Turn Navigation & Map */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#36A84C]" />
                        Exact Doorstep GPS Navigation
                      </span>
                      <a
                        href={googleMapsNavUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Open Turn-by-Turn in Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="h-40 rounded-2xl overflow-hidden border border-slate-200">
                      <InteractiveMap
                        coords={order.location}
                        interactive={false}
                        height="100%"
                        showDeliveryRadius={true}
                      />
                    </div>
                  </div>

                  {/* Rider Status Action Buttons */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedInvoiceOrder(order)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#36A84C]" />
                      <span>View Bill</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {order.orderStatus === 'Packing' && (
                        <button
                          onClick={() => {
                            sound.playSuccessChime();
                            onUpdateOrderStatus(order.id, 'Out for Delivery', `Picked up by ${riderName}`);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                        >
                          <Bike className="w-4 h-4" />
                          <span>Start Delivery (Out for Delivery)</span>
                        </button>
                      )}

                      {order.orderStatus === 'Out for Delivery' && (
                        <button
                          onClick={() => {
                            sound.playSuccessChime();
                            onUpdateOrderStatus(order.id, 'Delivered', `Handed over at doorstep by ${riderName}`);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2e9241] text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Confirm Order Delivered ✓</span>
                        </button>
                      )}

                      {order.orderStatus === 'Delivered' && (
                        <span className="text-xs font-black text-[#36A84C] flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                          <Check className="w-3.5 h-3.5" />
                          <span>Delivered to Customer Doorstep</span>
                        </span>
                      )}
                    </div>
                  </div>

                </div>
              );
            })
          )}
        </div>

      </div>

      {/* Bill View Modal */}
      {selectedInvoiceOrder && (
        <DigitalInvoice
          order={selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}

    </div>
  );
}
