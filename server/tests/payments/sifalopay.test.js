const crypto = require('crypto');
const { createFakeSifalo } = require('../helpers/fakeSifalo');

process.env.PAYMENT_PROVIDER = 'sifalopay';
process.env.SIFALO_API_USER = 'demo-user';
process.env.SIFALO_API_KEY = 'demo-key';
process.env.SIFALO_WEBHOOK_SECRET = 'demo-signing-secret';

const request = require('supertest');
const env = require('../../src/config/env');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { orderBody, placeOrder } = require('../helpers/orders');
const {
  createRestaurant,
  createMenuItem,
  createCustomer,
  createAdmin,
} = require('../helpers/factories');
const { Payment } = require('../../src/models');
const walletCharge = require('../../src/services/payment/walletCharge');

useTestDb();
const app = createApp();
let fake;

beforeEach(async () => {
  fake = createFakeSifalo();
  env.sifaloGatewayUrl = `http://127.0.0.1:${await fake.listen()}/gateway`;
});
afterEach(() => fake.close());

async function newOrder(overrides) {
  const restaurant = await createRestaurant({
    paymentMethods: {
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-1' },
      edahab: { enabled: true, merchantNumber: 'DEMO-EDAHAB-1' },
      cash: { enabled: true },
    },
  });
  const item = await createMenuItem(restaurant, { priceCents: 525 });
  const customer = await createCustomer();
  const admin = await createAdmin(restaurant);
  const res = await placeOrder(app, customer, orderBody(restaurant, [[item]], overrides));
  return { order: res.body.data, customer, admin };
}
const pay = (customer, order, phone) =>
  request(app)
    .post(`/api/v1/orders/${order.id}/pay`)
    .set(bearer(customer))
    .send({ payerPhone: phone });
const read = async (customer, order) =>
  (await request(app).get(`/api/v1/orders/${order.id}`).set(bearer(customer))).body.data;
async function until(customer, order, status) {
  for (let i = 0; i < 60; i += 1) {
    const now = await read(customer, order);
    if (now.paymentStatus === status) return now;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`never became ${status}: ${(await read(customer, order)).paymentStatus}`);
}
const age = (order, minutes) =>
  Payment.updateOne(
    { _id: order.payment.id },
    { $set: { 'providerData.startedAt': new Date(Date.now() - minutes * 60_000) } },
  );
const sweepAll = () => walletCharge.sweep(new Date(Date.now() + 60_000));
// The charge call has ended once the fake has seen it and the follow-up check.
const settled = async (n = 2) => {
  for (let i = 0; i < 60 && fake.requests.length < n; i += 1) {
    await new Promise((r) => setTimeout(r, 50));
  }
  await new Promise((r) => setTimeout(r, 100));
};

async function closedAddress() {
  const gone = createFakeSifalo();
  const port = await gone.listen();
  await gone.close();
  return `http://127.0.0.1:${port}/gateway`;
}

describe('paying in the app with SifaloPay', () => {
  it('charges the right wallet and amount, then marks the order paid', async () => {
    const { order, customer } = await newOrder();
    expect(order.payment.payInApp).toBe(true);
    const started = await pay(customer, order, '0631111111');
    expect(started.status).toBe(200);
    expect(started.body.data.paymentStatus).toBe('processing');

    const done = await until(customer, order, 'confirmed');
    expect(fake.charges()).toHaveLength(1);
    expect(fake.charges()[0].body).toMatchObject({
      account: '252631111111',
      gateway: 'waafi',
      amount: (order.totalCents / 100).toFixed(2),
      currency: 'USD',
    });
    expect(done.payment.transactionRef).toBe(fake.payments[0].sid.toUpperCase());
    expect(JSON.stringify(done)).not.toMatch(/providerData|demo-key/);
  });

  it('uses the eDahab gateway for eDahab, and leaves cash alone', async () => {
    const edahab = await newOrder({ paymentMethod: 'edahab' });
    await pay(edahab.customer, edahab.order, '0651111111');
    await until(edahab.customer, edahab.order, 'confirmed');
    expect(fake.charges()[0].body.gateway).toBe('edahab');

    const cash = await newOrder({ paymentMethod: 'cash' });
    expect(cash.order.payment.payInApp).toBe(false);
    expect((await pay(cash.customer, cash.order, '0631111111')).status).toBe(409);
  });

  it.each([
    ['0632222222', /declined/],
    ['0634444444', /not enough money/],
  ])('lets the customer try again after %s fails', async (phone, reason) => {
    const { order, customer } = await newOrder();
    await pay(customer, order, phone);
    const failed = await until(customer, order, 'rejected');
    expect(failed.payment.rejectionReason).toMatch(reason);
    expect((await pay(customer, order, '0631111111')).status).toBe(200);
    await until(customer, order, 'confirmed');
    const refs = fake.charges().map((c) => c.body.order_id);
    expect(new Set(refs).size).toBe(2);
  });

  it('waits for approval without charging twice, and blocks cancelling meanwhile', async () => {
    const { order, customer } = await newOrder();
    const taps = await Promise.all([1, 2, 3].map(() => pay(customer, order, '0633333333')));
    expect(taps.map((t) => t.status).sort()).toEqual([200, 409, 409]);
    await settled();
    expect((await read(customer, order)).paymentStatus).toBe('processing');
    const cancel = await request(app)
      .post(`/api/v1/orders/${order.id}/cancel`)
      .set(bearer(customer))
      .send({});
    expect(cancel.status).toBe(409);

    fake.approve();
    await sweepAll();
    expect((await read(customer, order)).paymentStatus).toBe('confirmed');
    expect(fake.charges()).toHaveLength(1);
  });

  it('finds the payment again when the answer to the charge was lost', async () => {
    const { order, customer } = await newOrder();
    await pay(customer, order, '0635555555');
    await until(customer, order, 'confirmed');
    expect(fake.charges()).toHaveLength(1);
  });

  it.each([
    ['there is no internet', async () => 'http://sifalo.invalid/gateway'],
    ['the service is down', closedAddress],
  ])('says so at once when %s, and lets the customer try again', async (_why, address) => {
    const { order, customer } = await newOrder();
    const working = env.sifaloGatewayUrl;
    env.sifaloGatewayUrl = await address();
    await pay(customer, order, '0631111111');
    const failed = await until(customer, order, 'rejected');
    expect(failed.payment.rejectionReason).toMatch(/could not reach.*not charged/);

    env.sifaloGatewayUrl = working;
    expect((await pay(customer, order, '0631111111')).status).toBe(200);
    await until(customer, order, 'confirmed');
    expect(fake.charges()).toHaveLength(1);
  });

  it('frees a charge that never arrived, but only after it can no longer arrive', async () => {
    const { order, customer } = await newOrder();
    await pay(customer, order, '0636666666');
    await settled();
    await sweepAll();
    expect((await read(customer, order)).paymentStatus).toBe('processing');
    await age(order, 6);
    await sweepAll();
    const freed = await read(customer, order);
    expect(freed.paymentStatus).toBe('rejected');
    expect(freed.payment.rejectionReason).toMatch(/not charged/);
  });

  it('asks the restaurant when the amount differs or no answer comes', async () => {
    const a = await newOrder();
    await pay(a.customer, a.order, '0637777777');
    await until(a.customer, a.order, 'submitted');
    const detail = await request(app)
      .get(`/api/v1/admin/payments/${a.order.payment.id}`)
      .set(bearer(a.admin));
    expect(detail.body.data.reviewNote).toMatch(/0\.5 USD/);

    const b = await newOrder();
    await pay(b.customer, b.order, '0633333333');
    await settled(4);
    await age(b.order, 16);
    await sweepAll();
    expect((await read(b.customer, b.order)).paymentStatus).toBe('submitted');
  });

  it('ignores a late answer about an earlier attempt', async () => {
    const { order, customer } = await newOrder();
    await pay(customer, order, '0633333333');
    await settled();
    const stale = await Payment.findById(order.payment.id);
    fake.payments[0].state = 'declined';
    await sweepAll();
    await pay(customer, order, '0633333333');
    await settled(5);
    await walletCharge.check(stale);
    expect((await read(customer, order)).paymentStatus).toBe('processing');
  });

  it('leaves a payment alone when another server started it in live mode', async () => {
    const { order, customer } = await newOrder();
    await pay(customer, order, '0633333333');
    await settled(1);
    await Payment.updateOne({ _id: order.payment.id }, { $set: { 'providerData.mode': 'live' } });
    fake.payments[0].state = 'declined';
    await sweepAll();
    await walletCharge.check(await Payment.findById(order.payment.id));
    expect((await read(customer, order)).paymentStatus).toBe('processing');
  });

  it('never claims success with a wrong API key', async () => {
    const { order, customer } = await newOrder();
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const key = env.SIFALO_API_KEY;
    env.SIFALO_API_KEY = 'wrong';
    await pay(customer, order, '0631111111');
    const failed = await until(customer, order, 'rejected');
    env.SIFALO_API_KEY = key;
    expect(failed.payment.rejectionReason).toMatch(/not available/);
    expect(log.mock.calls.flat().join()).not.toMatch(/wrong|demo/);
    log.mockRestore();
  });

  it('refuses other customers, manual references and closed orders', async () => {
    const { order, customer } = await newOrder();
    expect((await pay(await createCustomer(), order, '0631111111')).status).toBe(404);
    const ref = await request(app)
      .post(`/api/v1/orders/${order.id}/payment-reference`)
      .set(bearer(customer))
      .send({ transactionRef: 'FAKE-1', payerPhone: '0631111111' });
    expect(ref.status).toBe(409);
    await request(app).post(`/api/v1/orders/${order.id}/cancel`).set(bearer(customer)).send({});
    expect((await pay(customer, order, '0631111111')).status).toBe(409);
    expect(fake.charges()).toHaveLength(0);
  });

  it('accepts only signed webhooks, and still asks SifaloPay for the result', async () => {
    const { order, customer } = await newOrder();
    await pay(customer, order, '0633333333');
    await settled();
    const send = (secret, at = Math.floor(Date.now() / 1000)) => {
      const raw = JSON.stringify({
        order_id: fake.payments[0].order_id,
        status: 'success',
        code: 601,
      });
      const mac = crypto.createHmac('sha256', secret).update(`${at}.${raw}`).digest('hex');
      return request(app)
        .post('/api/v1/webhooks/payments/sifalopay')
        .set('Content-Type', 'application/json')
        .set('X-Sifalo-Timestamp', String(at))
        .set('X-Sifalo-Signature', `v1=${mac}`)
        .send(raw);
    };
    expect((await send('wrong')).status).toBe(401);
    expect((await send('demo-signing-secret', 1000)).status).toBe(401);
    expect((await send('demo-signing-secret')).status).toBe(200);
    await new Promise((r) => setTimeout(r, 200));
    // It says paid, but SifaloPay itself still says waiting.
    expect((await read(customer, order)).paymentStatus).toBe('processing');

    fake.approve();
    expect((await send('demo-signing-secret')).status).toBe(200);
    await until(customer, order, 'confirmed');
  });
});
