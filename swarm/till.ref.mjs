/* The finished till, written by hand. The hidden tests come from this. */
const r = (n) => Math.round(n + 1e-9);
export function till(order) {
  if (!order.items || !order.items.length) throw new Error('Nothing to ring up');
  for (const i of order.items) if (!Number.isInteger(i.qty) || i.qty === 0) throw new Error('Bad quantity');
  const back = order.items.every((i) => i.qty < 0);
  const lines = [];
  let open = 0,
    shut = 0,
    wrap = 0;
  for (const i of order.items) {
    const full = i.price * i.qty;
    let now = full;
    if (!i.clearance && i.qty > 0) {
      const bulk = i.qty >= 10 ? r(full * 0.1) : 0;
      const free = i.deal === '3for2' ? Math.floor(i.qty / 3) * i.price : 0;
      now = full - Math.max(bulk, free);
    }
    lines.push([i.qty === 1 ? i.name : `${i.name} x ${i.qty}`, now]);
    if (i.clearance) shut += now;
    else open += now;
    if (i.wrap && i.qty > 0) wrap += 400 * i.qty;
  }
  if (order.member) {
    const m = r(open * 0.05);
    if (m) {
      lines.push(['Member 5% off', -m]);
      open -= m;
    }
  }
  if (order.coupon?.percent) {
    const c = r((open * order.coupon.percent) / 100);
    if (c) {
      lines.push([`Coupon ${order.coupon.percent}% off`, -c]);
      open -= c;
    }
  }
  if (order.coupon?.amount && open >= 5000) {
    const c = Math.min(order.coupon.amount, open);
    lines.push(['Coupon', -c]);
    open -= c;
  }
  if (wrap) lines.push(['Gift wrap', wrap]);
  let send = 0;
  if (order.delivery && !back) {
    if (open + shut < 10000) {
      lines.push(['Delivery', 995]);
      send += 995;
    }
    if (order.delivery === 'remote') {
      lines.push(['Remote delivery', 1500]);
      send += 1500;
    }
  }
  let sum = open + shut + wrap + send;
  if (!order.exempt) {
    const t = r(sum * 0.1);
    lines.push(['Tax', t]);
    sum += t;
  }
  if (order.giftCard && sum > 0) {
    const g = Math.min(order.giftCard, sum);
    lines.push(['Gift card', -g]);
    sum -= g;
  }
  if (order.pay === 'amex' && sum > 0) {
    const s = r(sum * 0.015);
    lines.push(['Card fee', s]);
    sum += s;
  }
  if (order.pay === 'cash') {
    const to = Math.round(sum / 5) * 5,
      d = to - sum;
    if (d) lines.push(['Rounding', d]);
    sum = to;
  }
  return { lines, total: sum };
}
