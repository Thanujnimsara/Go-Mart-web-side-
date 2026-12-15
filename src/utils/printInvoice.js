// Standalone, multi-page-safe Invoice & Packing Bill printer for Go Mart Admin & Customers

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function computeOrderFinancials(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const grossFromItems = items.reduce((sum, item) => {
    const unitOrig = Number(item.originalPrice) > Number(item.price) ? Number(item.originalPrice) : Number(item.price || 0);
    return sum + unitOrig * Number(item.quantity || 1);
  }, 0);
  const netFromItems = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  const itemLevelDiscount = Math.max(0, grossFromItems - netFromItems);
  const storedDiscount = Number(order?.discount || 0);
  const effectiveDiscount = Math.max(storedDiscount, itemLevelDiscount);
  const deliveryFee = Number(order?.deliveryFee || 0);
  const subtotalGross =
    Number(order?.subtotal) && Number(order.subtotal) >= grossFromItems
      ? Number(order.subtotal)
      : grossFromItems;
  const grandTotal =
    Number(order?.grandTotal) || Math.max(0, subtotalGross - effectiveDiscount + deliveryFee);

  const totalUnits = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);

  return {
    items,
    subtotalGross,
    netFromItems,
    effectiveDiscount,
    deliveryFee,
    grandTotal,
    totalUnits,
  };
}

export function printOrderInvoice(order) {
  if (!order) return;

  const {
    items,
    subtotalGross,
    effectiveDiscount,
    deliveryFee,
    grandTotal,
    totalUnits,
  } = computeOrderFinancials(order);

  const created = new Date(order.createdAt || Date.now());
  const formattedDate = created.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = created.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const customer = order.customer || {};
  const loc = order.location || {};
  const fullAddressParts = [loc.houseNo, loc.streetAddress, loc.formattedAddress].filter(Boolean);
  const fullAddress = fullAddressParts.join(', ') || 'GPS Location Only';
  const pickupName = order.pickupLocation?.name || 'Go Mart Flagship Store (Main Dispatch)';
  const riderText = order.assignedRider?.name
    ? `${order.assignedRider.name}${order.assignedRider.phone ? ` (${order.assignedRider.phone})` : ''}`
    : 'Not Yet Assigned';

  const rowsHtml = items
    .map((item, idx) => {
      const qty = Number(item.quantity || 1);
      const unitPrice = Number(item.price || 0);
      const origPrice = Number(item.originalPrice) > unitPrice ? Number(item.originalPrice) : unitPrice;
      const lineTotal = unitPrice * qty;
      const lineDiscount = Math.max(0, (origPrice - unitPrice) * qty);
      const discountPct = Number(item.discountPercent || 0);

      return `
        <tr>
          <td class="pack-col"><span class="pack-box"></span></td>
          <td class="num-col">${idx + 1}</td>
          <td class="item-col">
            <div class="item-name">${escapeHtml(item.name)}</div>
            ${item.sinhalaName ? `<div class="item-si">${escapeHtml(item.sinhalaName)}</div>` : ''}
            <div class="item-unit">Unit: ${escapeHtml(item.unit || '1 pack')}${
              discountPct > 0 ? ` <span class="disc-badge">${discountPct}% OFF</span>` : ''
            }</div>
          </td>
          <td class="qty-col"><strong>${qty}</strong></td>
          <td class="price-col">
            <div>Rs. ${unitPrice.toLocaleString()}</div>
            ${origPrice > unitPrice ? `<div class="strike">Rs. ${origPrice.toLocaleString()}</div>` : ''}
          </td>
          <td class="disc-col">${lineDiscount > 0 ? `- Rs. ${lineDiscount.toLocaleString()}` : '-'}</td>
          <td class="total-col"><strong>Rs. ${lineTotal.toLocaleString()}</strong></td>
        </tr>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Go Mart Bill - ${escapeHtml(order.id)}</title>
  <style>
    @page { size: auto; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 12px;
      line-height: 1.45;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
      padding: 8px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 14px;
      gap: 16px;
    }
    .brand {
      font-size: 26px;
      font-weight: 900;
      letter-spacing: -0.5px;
      line-height: 1;
    }
    .brand .go { color: #36A84C; }
    .brand .mart { color: #F69B19; }
    .brand .sl {
      display: inline-block;
      font-size: 10px;
      background: #36A84C;
      color: #fff;
      padding: 2px 6px;
      border-radius: 4px;
      vertical-align: middle;
      margin-left: 4px;
    }
    .sub-brand { color: #475569; font-size: 11px; margin-top: 4px; font-weight: 600; }
    .inv-meta { text-align: right; }
    .inv-title {
      display: inline-block;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #0f172a;
    }
    .order-id { font-size: 18px; font-weight: 900; margin-top: 6px; }
    .date-line { font-size: 11px; color: #475569; font-weight: 600; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 14px;
    }
    .box {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 10px 12px;
      background: #f8fafc;
    }
    .box h4 {
      margin: 0 0 6px 0;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      color: #475569;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    .cust-name { font-size: 14px; font-weight: 800; color: #0f172a; }
    .row-info { margin-top: 3px; font-size: 11px; color: #1e293b; }
    .note-box {
      margin-top: 6px;
      background: #fffbeb;
      border: 1px solid #fcd34d;
      color: #92400e;
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
    }
    .dispatch-strip {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      border-radius: 8px;
      padding: 7px 12px;
      font-size: 11px;
      margin-bottom: 14px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }
    th {
      background: #0f172a;
      color: #ffffff;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 8px 7px;
      text-align: left;
    }
    td {
      padding: 7px 7px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
      font-size: 11.5px;
    }
    tr:nth-child(even) td { background: #fafafa; }
    .pack-col { width: 28px; text-align: center; }
    .pack-box {
      display: inline-block;
      width: 13px;
      height: 13px;
      border: 1.5px solid #475569;
      border-radius: 3px;
      margin-top: 2px;
    }
    .num-col { width: 24px; color: #64748b; font-weight: 700; }
    .qty-col { width: 42px; text-align: center; font-size: 13px; }
    .price-col, .disc-col, .total-col { text-align: right; white-space: nowrap; }
    .item-name { font-weight: 700; color: #0f172a; }
    .item-si { font-size: 10.5px; color: #475569; }
    .item-unit { font-size: 10.5px; color: #334155; font-weight: 600; margin-top: 1px; }
    .disc-badge {
      display: inline-block;
      background: #dcfce7;
      color: #166534;
      border: 1px solid #86efac;
      padding: 0 5px;
      border-radius: 4px;
      font-size: 9.5px;
      font-weight: 800;
      margin-left: 4px;
    }
    .strike { font-size: 10px; color: #94a3b8; text-decoration: line-through; }
    .disc-col { color: #15803d; font-weight: 700; }
    .bottom {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      page-break-inside: avoid;
    }
    .notes-sign { flex: 1; font-size: 11px; color: #475569; }
    .sign-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 22px;
    }
    .sign-line {
      border-top: 1px dashed #94a3b8;
      padding-top: 4px;
      font-size: 10px;
      color: #475569;
      font-weight: 700;
    }
    .totals {
      width: 265px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      padding: 10px 12px;
      background: #f8fafc;
    }
    .tot-row {
      display: flex;
      justify-content: space-between;
      padding: 3px 0;
      font-size: 11.5px;
      color: #334155;
    }
    .tot-row.discount { color: #15803d; font-weight: 800; }
    .tot-row.grand {
      border-top: 2px solid #0f172a;
      margin-top: 6px;
      padding-top: 7px;
      font-size: 15px;
      font-weight: 900;
      color: #0f172a;
    }
    .tot-row.grand span:last-child { color: #15803d; }
    .pay-badge {
      margin-top: 6px;
      text-align: right;
      font-size: 10.5px;
      font-weight: 700;
      color: #475569;
    }
    .footer {
      margin-top: 16px;
      text-align: center;
      font-size: 10.5px;
      color: #64748b;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand"><span class="go">Go</span><span class="mart">Mart</span><span class="sl">SL</span></div>
        <div class="sub-brand">Fresh Groceries &amp; Express Home Delivery • Hotline: +94 11 234 5678</div>
        <div class="sub-brand">Head Office: No. 120, Galle Road, Colombo 03</div>
      </div>
      <div class="inv-meta">
        <div class="inv-title">Customer Bill &amp; Packing Slip</div>
        <div class="order-id">${escapeHtml(order.id)}</div>
        <div class="date-line">${escapeHtml(formattedDate)} • ${escapeHtml(formattedTime)}</div>
        <div class="date-line">Status: <strong>${escapeHtml(order.orderStatus || 'Pending')}</strong></div>
      </div>
    </div>

    <div class="dispatch-strip">
      <div><strong>Pickup Hub:</strong> ${escapeHtml(pickupName)}</div>
      <div><strong>Rider:</strong> ${escapeHtml(riderText)}</div>
      <div><strong>Basket Size:</strong> ${items.length} items (${totalUnits} total qty)</div>
    </div>

    <div class="grid">
      <div class="box">
        <h4>Customer Full Details</h4>
        <div class="cust-name">${escapeHtml(customer.name || 'Guest Customer')} ${
          customer.username ? `<span style="font-size:11px;color:#36A84C;">@${escapeHtml(customer.username)}</span>` : ''
        }</div>
        <div class="row-info"><strong>Phone:</strong> ${escapeHtml(customer.phone || '-')}</div>
        ${customer.altPhone ? `<div class="row-info"><strong>Alt Phone:</strong> ${escapeHtml(customer.altPhone)}</div>` : ''}
        ${customer.email ? `<div class="row-info"><strong>Email:</strong> ${escapeHtml(customer.email)}</div>` : ''}
        <div class="row-info"><strong>Payment Method:</strong> ${escapeHtml(order.paymentMethod || 'Cash on Delivery')}</div>
        <div class="row-info"><strong>Payment Status:</strong> ${escapeHtml(order.paymentStatus || 'Pending')}</div>
      </div>

      <div class="box">
        <h4>Delivery Address &amp; Location</h4>
        <div class="row-info"><strong>Drop Address:</strong> ${escapeHtml(fullAddress)}</div>
        ${
          loc.lat !== undefined && loc.lng !== undefined
            ? `<div class="row-info"><strong>Drop GPS:</strong> ${Number(loc.lat).toFixed(5)}, ${Number(loc.lng).toFixed(5)}</div>`
            : ''
        }
        ${
          order.customerLiveLocation?.lat && order.hasDifferentDeliveryAddress
            ? `<div class="row-info"><strong>Ordered From GPS:</strong> ${escapeHtml(
                order.customerLiveLocation.formattedAddress || ''
              )} (${Number(order.customerLiveLocation.lat).toFixed(5)}, ${Number(
                order.customerLiveLocation.lng
              ).toFixed(5)})</div>`
            : ''
        }
        ${loc.landmark ? `<div class="row-info"><strong>Landmark:</strong> ${escapeHtml(loc.landmark)}</div>` : ''}
        ${loc.notes ? `<div class="note-box">Customer Note: "${escapeHtml(loc.notes)}"</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th class="pack-col">Pack</th>
          <th class="num-col">#</th>
          <th>Ordered Item Description</th>
          <th class="qty-col">Qty</th>
          <th class="price-col">Unit Price</th>
          <th class="disc-col">Discount</th>
          <th class="total-col">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="bottom">
      <div class="notes-sign">
        <strong>Packing &amp; Delivery Check:</strong>
        <div>Please verify all ${items.length} item lines (${totalUnits} units) above are packed securely before dispatch. Check fresh &amp; chilled items carefully.</div>
        <div class="sign-grid">
          <div class="sign-line">Packed &amp; Checked By (Staff)</div>
          <div class="sign-line">Customer Signature on Delivery</div>
        </div>
      </div>

      <div class="totals">
        <div class="tot-row">
          <span>Items Subtotal (${totalUnits} pcs)</span>
          <span>Rs. ${subtotalGross.toLocaleString()}</span>
        </div>
        <div class="tot-row discount">
          <span>Total Discount</span>
          <span>${effectiveDiscount > 0 ? `- Rs. ${effectiveDiscount.toLocaleString()}` : 'Rs. 0'}</span>
        </div>
        <div class="tot-row">
          <span>Delivery Charge</span>
          <span>${deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee.toLocaleString()}`}</span>
        </div>
        <div class="tot-row grand">
          <span>Grand Total</span>
          <span>Rs. ${grandTotal.toLocaleString()}</span>
        </div>
        <div class="pay-badge">${escapeHtml(order.paymentMethod || '')} • ${escapeHtml(order.paymentStatus || '')}</div>
      </div>
    </div>

    <div class="footer">
      Thank you for shopping with Go Mart SL! • For support within 2 hours of delivery, call +94 11 234 5678 with Order ID ${escapeHtml(
        order.id
      )}.
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  };

  if (iframe.contentWindow?.document?.readyState === 'complete') {
    setTimeout(triggerPrint, 120);
  } else {
    iframe.onload = () => setTimeout(triggerPrint, 120);
  }
}
