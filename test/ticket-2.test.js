var assert = require('node:assert/strict');
var test = require('node:test');
var orders = require('../lib/orders');
var ledger = require('../lib/ledger');

function orderFixture() {
  return {
    orders: [
      { id: 1001, date: '28/12/2021', status: 'completed' },
      { id: 1004, date: '30/01/2022', status: 'completed' },
      { id: 1008, date: '15/03/2022', status: 'completed' }
    ]
  };
}

function khataFixture() {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 1
  };
}

test('Order History sorts #1008 above #1004 above #1001', function () {
  var db = orderFixture();
  assert.deepEqual(orders.list(db).map(o => o.id), [1008, 1004, 1001]);
  assert.deepEqual(db.orders.map(o => o.id), [1001, 1004, 1008]);
});

test('Order History includes both date bounds across months and years', function () {
  var db = orderFixture();
  assert.deepEqual(
    orders.list(db, { from: '2021-12-28', to: '30/01/2022' }).map(o => o.id),
    [1004, 1001]
  );
  assert.deepEqual(orders.list(db, { from: '2022-03-15' }).map(o => o.id), [1008]);
  assert.deepEqual(orders.list(db, { to: '2021-12-28' }).map(o => o.id), [1001]);
});

test('Meera ends at 1700.00 settled and 732.01 due after a string payment', function () {
  var db = khataFixture();
  var result = ledger.recordSettlement(db, '1', '500');
  assert.equal(result.ok, true);
  assert.deepEqual(
    [result.customer.totalSettled, result.customer.balance, result.settlement.amount],
    [1700, 732.01, 500]
  );
});

test('Khata rejects invalid amounts without changing the ledger', function () {
  var db = khataFixture();
  ['', '   ', '0', '-5', 'invalid', 'Infinity', true, [500], '0.004'].forEach(function (amount) {
    assert.equal(ledger.recordSettlement(db, '1', amount).ok, false, String(amount));
    assert.deepEqual(db, khataFixture());
  });
});

test('Khata rounds to paise before updating the total and recording the entry', function () {
  var db = khataFixture();
  db.customers[0].totalSettled = '1200';
  var result = ledger.recordSettlement(db, '1', '500.125');
  assert.equal(result.ok, true);
  assert.deepEqual(
    [result.customer.totalSettled, result.customer.balance, result.settlement.amount],
    [1700.13, 731.88, 500.13]
  );
});
