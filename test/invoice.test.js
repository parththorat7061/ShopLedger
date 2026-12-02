'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn, gstRate) {
  return { name, price, qty, hsn, gstRate };
}

function figures(items, coupon) {
  const order = { items, coupon };
  return {
    invoice: invoice.computeInvoiceFigures(order),
    checkout: pricing.computeTotals(items, coupon)
  };
}

test('CURRENT BEHAVIOUR: order #1001 has 5% and 12% GST with no coupon', () => {
  const items = [
    item('Indrayani Basmati Rice 5kg', 640, 1, '1006', 5),
    item('A2 Gir Cow Ghee 500ml', 450, 1, '0405', 12)
  ];
  const result = figures(items, '');

  assert.deepEqual(
    {
      subtotal: result.invoice.subtotal,
      discount: result.invoice.discount,
      tax: result.invoice.tax,
      cgst: result.invoice.cgst,
      sgst: result.invoice.sgst,
      total: result.invoice.total,
      rowRates: result.invoice.rows.map((row) => row.gstPercent)
    },
    {
      subtotal: 1090,
      discount: 0,
      tax: 86,
      cgst: 43,
      sgst: 43,
      total: 1176,
      rowRates: [5, 12]
    }
  );
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 1090, discount: 0, tax: 86, total: 1176 }
  );
});

test('order #1002 SAVE10 matches checkout discount, GST and total', () => {
  const items = [
    item('Indrayani Basmati Rice 5kg', 640, 1, '1006', 5),
    item('Cold-Pressed Sunflower Oil 1L', 190, 2, '1512', 5)
  ];
  const result = figures(items, 'SAVE10');

  assert.deepEqual(
    {
      subtotal: result.invoice.subtotal,
      discount: result.invoice.discount,
      tax: result.invoice.tax,
      total: result.invoice.total
    },
    { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 }
  );
  assert.deepEqual(
    { discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { discount: 102, tax: 45.9, total: 963.9 }
  );
});

test('order #1004 SAVE10 respects the ₹150 checkout cap', () => {
  const items = [item('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508', 5)];
  const result = figures(items, 'SAVE10');

  assert.deepEqual(
    {
      subtotal: result.invoice.subtotal,
      discount: result.invoice.discount,
      tax: result.invoice.tax,
      total: result.invoice.total
    },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
  assert.deepEqual(
    { discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { discount: 150, tax: 104.5, total: 2194.5 }
  );
});

test('CURRENT BEHAVIOUR: order #1008 has matching 18% invoice and checkout figures without a coupon', () => {
  const items = [
    item('Assam CTC Masala Chai 250g', 140, 1, '0902', 18),
    item('Kokum Sherbet Concentrate 750ml', 180, 2, '2106', 18)
  ];
  const result = figures(items, '');

  assert.deepEqual(
    {
      subtotal: result.invoice.subtotal,
      discount: result.invoice.discount,
      tax: result.invoice.tax,
      cgst: result.invoice.cgst,
      sgst: result.invoice.sgst,
      total: result.invoice.total,
      rowRates: result.invoice.rows.map((row) => row.gstPercent)
    },
    {
      subtotal: 500,
      discount: 0,
      tax: 90,
      cgst: 45,
      sgst: 45,
      total: 590,
      rowRates: [18, 18]
    }
  );
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 500, discount: 0, tax: 90, total: 590 }
  );
});

test('invoice matches checkout for HSN slabs and a capped pre-tax coupon', () => {
  const items = [
    item('Indrayani Basmati Rice 5kg', 640, 1, '1006', undefined),
    item('A2 Gir Cow Ghee 500ml', 1600, 1, '0405', undefined)
  ];
  const result = figures(items, 'SAVE10');

  assert.deepEqual(
    {
      subtotal: result.checkout.subtotal,
      discount: result.checkout.discount,
      tax: result.checkout.tax,
      cgst: result.checkout.cgst,
      sgst: result.checkout.sgst,
      total: result.checkout.total
    },
    { subtotal: 2240, discount: 150, tax: 209, cgst: 104.5, sgst: 104.5, total: 2299 }
  );
  assert.deepEqual(
    {
      subtotal: result.invoice.subtotal,
      discount: result.invoice.discount,
      tax: result.invoice.tax,
      cgst: result.invoice.cgst,
      sgst: result.invoice.sgst,
      total: result.invoice.total,
      rows: result.invoice.rows.map((row) => ({
        hsn: row.hsn,
        gstPercent: row.gstPercent,
        discount: row.discount,
        taxable: row.taxable,
        tax: row.lineTax
      }))
    },
    {
      subtotal: result.checkout.subtotal,
      discount: result.checkout.discount,
      tax: result.checkout.tax,
      cgst: result.checkout.cgst,
      sgst: result.checkout.sgst,
      total: result.checkout.total,
      rows: [
        { hsn: '1006', gstPercent: 5, discount: 42.86, taxable: 597.14, tax: 29.86 },
        { hsn: '0405', gstPercent: 12, discount: 107.14, taxable: 1492.86, tax: 179.14 }
      ]
    }
  );

  const rendered = invoice.render({ items, coupon: 'SAVE10', total: result.checkout.total });
  assert.match(rendered, /Coupon Share/);
  assert.match(rendered, /Taxable Value/);
  assert.match(rendered, /Coupon Discount \(SAVE10\)<\/td><td class="r"[^>]*>-₹150\.00/);
  assert.match(rendered, /<td>CGST<\/td><td class="r">₹104\.50<\/td>/);
  assert.match(rendered, /<td>SGST<\/td><td class="r">₹104\.50<\/td>/);
  assert.match(rendered, /<td>Invoice Total<\/td><td class="r">₹2299\.00<\/td>/);
  assert.doesNotMatch(rendered, /Accountant Reconciliation Notice/);
});
