const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: '1001 mixed 5% and 12% items without a coupon',
    coupon: '',
    items: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', price: 100, qty: 2, gstRate: 5 },
      { name: 'Ghee', sku: 'GHEE', hsn: '0405', price: 200, qty: 1, gstRate: 12 }
    ],
    invoice: { subtotal: 400, discount: 0, tax: 34, cgst: 17, sgst: 17, total: 434, rates: [5, 12] },
    pricing: { subtotal: 400, discount: 0, tax: 34, total: 434 }
  },
  {
    name: '1002 SAVE10 coupon',
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', price: 600, qty: 1, gstRate: 5 }
    ],
    invoice: { subtotal: 600, discount: 60, tax: 27, cgst: 13.5, sgst: 13.5, total: 567, rates: [5] },
    pricing: { subtotal: 600, discount: 60, tax: 27, total: 567 }
  },
  {
    name: '1004 SAVE10 capped on ₹2,240',
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', price: 1000, qty: 1, gstRate: 5 },
      { name: 'Spices', sku: 'SPICE', hsn: '0904', price: 1240, qty: 1, gstRate: 12 }
    ],
    invoice: { subtotal: 2240, discount: 150, tax: 185.49, cgst: 92.75, sgst: 92.74, total: 2275.49, rates: [5, 12] },
    pricing: { subtotal: 2240, discount: 150, tax: 185.49, total: 2275.49 }
  },
  {
    name: '1008 all 18% without a coupon',
    coupon: '',
    items: [
      { name: 'Tea', sku: 'TEA', hsn: '0902', price: 500, qty: 2, gstRate: 18 }
    ],
    invoice: { subtotal: 1000, discount: 0, tax: 180, cgst: 90, sgst: 90, total: 1180, rates: [18] },
    pricing: { subtotal: 1000, discount: 0, tax: 180, total: 1180 }
  }
];

for (const sample of cases) {
  const testPrefix = sample.name.startsWith('1002') || sample.name.startsWith('1004')
    ? 'REGRESSION: invoice matches checkout for order '
    : 'CURRENT BEHAVIOUR: order ';
  test(`${testPrefix}${sample.name}`, () => {
    const order = { id: sample.name, coupon: sample.coupon, items: sample.items };
    const actualInvoice = invoice.computeInvoiceFigures(order);
    const actualPricing = pricing.computeTotals(sample.items, sample.coupon);

    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      cgst: actualInvoice.cgst,
      sgst: actualInvoice.sgst,
      total: actualInvoice.total,
      rates: actualInvoice.rows.map(row => row.gstPercent)
    }, sample.invoice);
    assert.deepEqual({
      subtotal: actualPricing.subtotal,
      discount: actualPricing.discount,
      tax: actualPricing.tax,
      total: actualPricing.total
    }, sample.pricing);
  });
}


test('CORRECT BEHAVIOUR: invoices match checkout totals and GST by line', () => {
  const expectedTotals = [
    { subtotal: 400, discount: 0, tax: 34, total: 434 },
    { subtotal: 600, discount: 60, tax: 27, total: 567 },
    { subtotal: 2240, discount: 150, tax: 185.49, total: 2275.49 },
    { subtotal: 1000, discount: 0, tax: 180, total: 1180 }
  ];

  cases.forEach((sample, index) => {
    const order = { id: sample.name, coupon: sample.coupon, items: sample.items };
    const actualInvoice = invoice.computeInvoiceFigures(order);
    const checkout = pricing.computeTotals(sample.items, sample.coupon);
    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      total: actualInvoice.total
    }, expectedTotals[index]);
    assert.deepEqual(actualInvoice.rows.map(row => ({ gstPercent: row.gstPercent, lineTax: row.lineTax })),
      checkout.lines.map(line => ({ gstPercent: line.gstPercent, lineTax: line.tax })));
  });
});
