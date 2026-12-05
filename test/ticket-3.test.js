var assert = require('node:assert/strict');
var test = require('node:test');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

var lastUnitProducts = [
  { id: 6, name: 'A2 Gir Cow Ghee 500ml', sku: 'DRY-001', stock: 1 },
  { id: 11, name: 'Byadgi Chilli Powder', sku: 'SPC-001', stock: 4, reserved: 3 }
];

lastUnitProducts.forEach(function (product) {
  test(product.sku + ' can sell its last sellable unit', function () {
    assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 1 }]), { ok: true });
  });

  test(product.sku + ' rejects sellable quantity plus one', function () {
    assert.equal(inventory.check([product], [{ id: product.id, qty: 2 }]).ok, false);
  });
});

test('cart lines for the same SKU share its sellable quantity', function () {
  var products = [{ id: 11, stock: 6, reserved: 3 }];
  var items = [{ id: 11, qty: 2 }, { id: '11', qty: 1 }];
  assert.equal(inventory.check(products, items).ok, true);
  items[1].qty = 2;
  assert.equal(inventory.check(products, items).ok, false);
});

function pendingOrder() {
  return {
    products: [{ id: 6, stock: 1, reserved: 1 }, { id: 4, stock: 5, reserved: 3 }],
    orders: [{
      id: 1007,
      status: 'pending',
      items: [{ id: 6, qty: 2 }, { productId: 4, qty: 2 }]
    }]
  };
}

test('cancelling a pending order restores physically deducted stock', function () {
  var db = pendingOrder();
  assert.equal(orders.cancel(db, 1007).ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.equal(db.products[0].stock, 3);
  assert.equal(db.products[0].reserved, 1);
});

test('cancelling a pending order releases held units without changing physical stock', function () {
  var db = pendingOrder();
  assert.equal(orders.cancel(db, 1007).ok, true);
  assert.equal(db.products[1].stock, 5);
  assert.equal(db.products[1].reserved, 1);
});

test('cancelling twice changes inventory only once', function () {
  var db = pendingOrder();
  assert.equal(orders.cancel(db, 1007).ok, true);
  assert.equal(orders.cancel(db, 1007).ok, false);
  assert.deepEqual(db.products, [{ id: 6, stock: 3, reserved: 1 }, { id: 4, stock: 5, reserved: 1 }]);
});

test('an already cancelled order is rejected without changing inventory', function () {
  var db = pendingOrder();
  db.orders[0].status = 'cancelled';
  assert.equal(orders.cancel(db, 1007).ok, false);
  assert.deepEqual(db.products, pendingOrder().products);
});
