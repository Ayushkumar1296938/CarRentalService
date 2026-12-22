export const generateBookingInvoice = (booking, currency = "₹") => {
  if (!booking) return;

  const car = booking.car || {};
  const breakdown = booking.priceBreakdown || {};

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return String(dateValue);
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatMoney = (amount) => {
    const num = Number(amount);
    if (!Number.isFinite(num)) return `${currency}0`;
    return `${currency}${num.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;
  };

  const invoiceNumber =
    booking.invoiceNumber ||
    `INV-${String(booking._id || Date.now()).slice(-6).toUpperCase()}`;

  const baseFare = breakdown.baseFare ?? booking.basePrice ?? booking.price ?? 0;
  const surgeAmount = breakdown.surgeAmount ?? 0;
  const discountAmount = breakdown.discountAmount ?? 0;
  const taxAmount = breakdown.taxAmount ?? breakdown.gst ?? 0;
  const depositAmount = breakdown.depositAmount ?? breakdown.securityDeposit ?? 0;
  const totalAmount =
    breakdown.totalAmount ??
    booking.totalAmount ??
    booking.price ??
    Math.max(0, Number(baseFare) + Number(surgeAmount) - Number(discountAmount) + Number(taxAmount));

  const carTitle =
    [car.brand, car.model].filter(Boolean).join(" ") ||
    car.name ||
    car.title ||
    "Rental Vehicle";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${invoiceNumber}</title>
  <style>
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; }
    body { margin: 0; padding: 32px; color: #1e293b; background: #ffffff; }
    .invoice-box { max-width: 780px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 18px; margin-bottom: 22px; }
    .brand { font-size: 22px; font-weight: 700; color: #0f172a; }
    .meta { text-align: right; font-size: 13px; color: #475569; line-height: 1.5; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; font-size: 13px; line-height: 1.6; }
    .card-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 6px; letter-spacing: 0.04em; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { background: #f1f5f9; font-size: 12px; text-transform: uppercase; color: #475569; }
    td.amount, th.amount { text-align: right; }
    .discount { color: #15803d; }
    .total-row td { font-weight: 700; font-size: 16px; border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; background: #f8fafc; }
    .footer { font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 14px; display: flex; justify-content: space-between; }
    @media print { body { padding: 0; } .invoice-box { border: none; } }
  </style>
</head>
<body>
  <div class="invoice-box">
    <div class="header">
      <div>
        <div class="brand">Smart Car Rental</div>
        <div style="font-size: 13px; color: #64748b; margin-top: 4px;">Booking Tax & Trip Invoice</div>
      </div>
      <div class="meta">
        <div><strong>Invoice #:</strong> ${invoiceNumber}</div>
        <div><strong>Booking ID:</strong> ${booking._id || "—"}</div>
        <div><strong>Status:</strong> ${(booking.status || "Confirmed").toUpperCase()}</div>
        <div><strong>Payment:</strong> ${(booking.paymentStatus || "Pending").toUpperCase()}</div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-title">Vehicle & Trip Details</div>
        <div><strong>Car:</strong> ${carTitle}</div>
        <div><strong>Pickup Date:</strong> ${formatDate(booking.pickupDate)}</div>
        <div><strong>Return Date:</strong> ${formatDate(booking.returnDate || booking.dropDate)}</div>
        <div><strong>Pickup Location:</strong> ${booking.pickupLocation || car.location || "—"}</div>
        <div><strong>Drop Location:</strong> ${booking.dropLocation || booking.pickupLocation || car.location || "—"}</div>
      </div>
      <div class="card">
        <div class="card-title">Renter & Payment Info</div>
        <div><strong>Customer:</strong> ${booking.user?.name || booking.customerName || "Valued Customer"}</div>
        <div><strong>Email:</strong> ${booking.user?.email || "—"}</div>
        <div><strong>Payment ID:</strong> ${booking.paymentId || "N/A"}</div>
        <div><strong>Generated On:</strong> ${formatDate(new Date())}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="amount">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Base Rental Fare</td>
          <td class="amount">${formatMoney(baseFare)}</td>
        </tr>
        ${
          Number(surgeAmount) > 0
            ? `<tr><td>Peak / Surge Pricing</td><td class="amount">+${formatMoney(surgeAmount)}</td></tr>`
            : ""
        }
        ${
          Number(discountAmount) > 0
            ? `<tr><td class="discount">Applied Discount</td><td class="amount discount">-${formatMoney(discountAmount)}</td></tr>`
            : ""
        }
        <tr>
          <td>Taxes & GST</td>
          <td class="amount">${formatMoney(taxAmount)}</td>
        </tr>
        ${
          Number(depositAmount) > 0
            ? `<tr><td>Refundable Security Deposit</td><td class="amount">${formatMoney(depositAmount)}</td></tr>`
            : ""
        }
        <tr class="total-row">
          <td>Total Payable Amount</td>
          <td class="amount">${formatMoney(totalAmount)}</td>
        </tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Thank you for riding with Smart Car Rental.</span>
      <span>Computer-generated invoice</span>
    </div>
  </div>
  <script>
    window.onload = function () {
      window.print();
    };
  </script>
</body>
</html>`;

  const printWindow = window.open("", "_blank", "width=860,height=700");
  if (!printWindow) {
    return false;
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return true;
};

export default generateBookingInvoice;