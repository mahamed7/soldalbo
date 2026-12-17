// A local stand-in for SifaloPay's staging gateway, following their documentation.
// The last digits of the wallet choose the result: 1111111 paid, 2222222 declined,
// 3333333 waits for approve(), 4444444 no balance, 5555555 is charged but the answer is lost,
// 6666666 never reaches SifaloPay, 7777777 is charged a different amount.
const http = require('http');

function createFakeSifalo({ user = 'demo-user', key = 'demo-key' } = {}) {
  const payments = [];
  const requests = [];
  let seq = 0;
  const basic = `Basic ${Buffer.from(`${user}:${key}`).toString('base64')}`;
  const RESULT = { paid: ['success', 601], waiting: ['pending', 603], declined: ['failed', 600] };
  RESULT.balance = ['failed', 604];

  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw || '{}');
    const reply = (data) => res.end(JSON.stringify(data));
    requests.push({ url: req.url, body });

    if (req.url.endsWith('/verify.php')) {
      const p = body.sid
        ? payments.find((x) => x.sid === body.sid)
        : payments.filter((x) => x.order_id === body.order_id).pop();
      if (!p) {
        return reply({
          sid: null,
          order_id: body.order_id,
          response: 'order_id not found',
          status: 'failed',
          code: 600,
        });
      }
      const [status, code] = RESULT[p.state];
      return reply({ ...p, state: undefined, status, code });
    }

    if (req.headers.authorization !== basic) return reply({ code: 0, response: 'invalid api key' });
    const end = String(body.account).slice(-7);
    if (end === '6666666') return req.socket.destroy();
    const state =
      { 1111111: 'paid', 3333333: 'waiting', 4444444: 'balance', 5555555: 'paid', 7777777: 'paid' }[
        end
      ] || 'declined';
    seq += 1;
    const p = {
      sid: `sid${Date.now().toString(36)}${seq}`,
      order_id: body.order_id,
      account: body.account,
      amount: end === '7777777' ? '0.50' : body.amount,
      currency: body.currency,
      state,
    };
    payments.push(p);
    if (end === '5555555') return req.socket.destroy();
    return reply({ code: String(RESULT[state][1]), sid: p.sid, response: 'ok' });
  });

  return {
    payments,
    requests,
    charges: () => requests.filter((r) => !r.url.endsWith('/verify.php')),
    approve: () => payments.filter((p) => p.state === 'waiting').forEach((p) => (p.state = 'paid')),
    listen: (port = 0) =>
      new Promise((resolve) =>
        server.listen(port, '127.0.0.1', () => resolve(server.address().port)),
      ),
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

module.exports = { createFakeSifalo };
