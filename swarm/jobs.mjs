/* Two jobs, sixteen tickets each. In the first, every ticket is its own file. In the second, they all change the same function. */
import { till } from './till.ref.mjs';
const it = (name, price, qty = 1, more = {}) => ({ name, price, qty, ...more });
const mug = (q, m) => it('Mug', 1500, q, m),
  lamp = (q, m) => it('Lamp', 8000, q, m),
  pen = (q, m) => it('Pen', 333, q, m),
  rug = (q, m) => it('Rug', 24999, q, m);
const o = (items, more = {}) => ({ items, exempt: true, ...more });
const T = (file, title, spec, eg, tests) => ({ file, title, spec, eg, tests });

export const tangled = {
  name: 'tangled',
  start: {
    'till.mjs': `/* Rings up an order. Prices are whole cents. Returns the receipt lines and the total. */
export function till(order) {
  const lines = [];
  let sum = 0;
  for (const i of order.items) {
    const now = i.price * i.qty;
    lines.push([i.qty === 1 ? i.name : \`\${i.name} x \${i.qty}\`, now]);
    sum += now;
  }
  return { lines, total: sum };
}
`,
  },
  about:
    'All sixteen tickets change the same function, till(order) in till.mjs. Money is whole cents. Any percentage is rounded to the nearest cent as soon as it is worked out. The receipt lines come out in this order: items, Member 5% off, Coupon N% off, Coupon, Gift wrap, Delivery, Remote delivery, Tax, Gift card, Card fee, Rounding. "Goods" means the items after their own line discounts, without gift wrap, delivery or tax. Leave a line out when its amount is zero, unless a ticket says otherwise. Note that once the tax ticket is done, orders pay tax unless order.exempt is true.',
  call: (m, a) => m.till(...a),
  mod: 'till.mjs',
  tickets: [
    T(
      'till.mjs',
      'Bulk discount',
      'When an item has a qty of 10 or more, take 10% off that item’s line. The discount is inside the item’s own line, not a separate line.',
      [o([mug(10)])],
      [[o([mug(9)])], [o([pen(11), mug(1)])], [o([lamp(12)])]],
    ),
    T(
      'till.mjs',
      'Three for two',
      'When an item has deal: "3for2", every third one is free (qty 7 means 2 free). It is inside the item’s own line. It does not add up with the bulk discount: if both could apply to an item, use only the one that saves the customer more.',
      [o([mug(3, { deal: '3for2' })])],
      [[o([mug(7, { deal: '3for2' })])], [o([mug(2, { deal: '3for2' }), pen(1)])], [o([pen(12, { deal: '3for2' })])]],
    ),
    T(
      'till.mjs',
      'Clearance items',
      'Items with clearance: true never get any discount of any kind: no bulk, no three for two, and they are left out of the member discount and of coupons. They still count towards goods for delivery.',
      [o([mug(10, { clearance: true })])],
      [
        [o([mug(3, { clearance: true, deal: '3for2' })])],
        [o([lamp(1), mug(1, { clearance: true })], { member: true })],
        [o([lamp(1), rug(1, { clearance: true })], { coupon: { percent: 20 } })],
      ],
    ),
    T(
      'till.mjs',
      'Members',
      'When order.member is true, take 5% off the goods (leaving out clearance items). Line: "Member 5% off", as a negative amount.',
      [o([lamp(1)], { member: true })],
      [[o([pen(1), mug(1)], { member: true })], [o([rug(1)], { member: true })], [o([mug(1)], { member: false })]],
    ),
    T(
      'till.mjs',
      'Percentage coupon',
      'When order.coupon.percent is set, take that percentage off the goods left after the member discount (leaving out clearance items). Line: "Coupon N% off", for example "Coupon 20% off", negative.',
      [o([lamp(1)], { coupon: { percent: 20 } })],
      [
        [o([lamp(1), pen(1)], { coupon: { percent: 15 } })],
        [o([rug(1)], { member: true, coupon: { percent: 10 } })],
        [o([mug(1)], { coupon: { percent: 50 } })],
      ],
    ),
    T(
      'till.mjs',
      'Money-off coupon',
      'When order.coupon.amount is set (cents) and the goods left after the member discount, leaving out clearance items, are at least 5000, take that amount off, but never more than those goods. Line: "Coupon", negative.',
      [o([lamp(1)], { coupon: { amount: 1000 } })],
      [
        [o([mug(3)], { coupon: { amount: 1000 } })],
        [o([lamp(1)], { coupon: { amount: 9000 } })],
        [o([mug(4), lamp(1, { clearance: true })], { coupon: { amount: 7000 } })],
      ],
    ),
    T(
      'till.mjs',
      'Gift wrap',
      'Items with wrap: true cost 400 more for each one. It is never discounted, and it is not part of goods. Add it all up into one line: "Gift wrap".',
      [o([mug(2, { wrap: true })])],
      [
        [o([mug(1, { wrap: true }), lamp(3, { wrap: true })])],
        [o([lamp(1, { wrap: true })], { member: true })],
        [o([mug(1)])],
      ],
    ),
    T(
      'till.mjs',
      'Delivery',
      'When order.delivery is set, add a line "Delivery" of 995, unless the goods after all discounts (clearance items included) come to 10000 or more, when it is free and has no line.',
      [o([mug(1)], { delivery: 'normal' })],
      [
        [o([rug(1)], { delivery: 'normal' })],
        [o([lamp(1), mug(1), pen(1), pen(1)], { delivery: 'normal' })],
        [o([mug(1)])],
      ],
    ),
    T(
      'till.mjs',
      'Remote delivery',
      'When order.delivery is "remote", also add a line "Remote delivery" of 1500, even when normal delivery is free.',
      [o([rug(1)], { delivery: 'remote' })],
      [
        [o([mug(1)], { delivery: 'remote' })],
        [o([lamp(2)], { delivery: 'remote' })],
        [o([rug(2)], { delivery: 'remote' })],
      ],
    ),
    T(
      'till.mjs',
      'Tax',
      'Add 10% tax on everything so far (goods after discounts, gift wrap and delivery). Line: "Tax". Every order gets a Tax line, even a zero one, unless the customer is exempt.',
      [{ items: [mug(1)] }],
      [[{ items: [pen(1)] }], [{ items: [mug(1)], delivery: 'normal' }], [{ items: [lamp(1, { wrap: true })] }]],
    ),
    T(
      'till.mjs',
      'Tax-exempt customers',
      'When order.exempt is true there is no tax and no Tax line.',
      [o([mug(1)])],
      [[o([lamp(1)], { member: true })], [{ items: [lamp(1)], exempt: false }], [o([pen(3)], { delivery: 'normal' })]],
    ),
    T(
      'till.mjs',
      'Gift cards',
      'When order.giftCard is set (cents), take it off the amount after tax, but never more than is owed. Line: "Gift card", negative.',
      [o([lamp(1)], { giftCard: 5000 })],
      [[o([mug(1)], { giftCard: 5000 })], [{ items: [mug(1)], giftCard: 500 }], [{ items: [lamp(1)], giftCard: 8800 }]],
    ),
    T(
      'till.mjs',
      'Card fee',
      'When order.pay is "amex", add 1.5% of what is still owed after the gift card. Line: "Card fee". No line when nothing is owed.',
      [o([lamp(1)], { pay: 'amex' })],
      [
        [{ items: [mug(1)], pay: 'amex' }],
        [o([lamp(1)], { pay: 'amex', giftCard: 3000 })],
        [o([lamp(1)], { pay: 'amex', giftCard: 9000 })],
      ],
    ),
    T(
      'till.mjs',
      'Paying cash',
      'When order.pay is "cash", round the final total to the nearest 5 cents. Line: "Rounding", the difference, positive or negative. No line when there is nothing to round.',
      [o([pen(1)], { pay: 'cash' })],
      [[o([pen(4)], { pay: 'cash' })], [o([mug(1)], { pay: 'cash' })], [{ items: [pen(2)], pay: 'cash' }]],
    ),
    T(
      'till.mjs',
      'Returns',
      'An item with a negative qty is a return. Returned items never get the bulk discount, three for two or gift wrap. If every item on the order is a return, there is no delivery line of any kind. The total can be negative.',
      [o([mug(-1)])],
      [
        [o([mug(-3, { deal: '3for2' }), lamp(1)])],
        [o([lamp(-1)], { delivery: 'remote' })],
        [o([mug(-12, { wrap: true })], { delivery: 'normal' })],
      ],
    ),
    T(
      'till.mjs',
      'Bad orders',
      'Throw an Error with the message "Nothing to ring up" when items is missing or empty. Throw an Error with the message "Bad quantity" when any qty is zero or is not a whole number.',
      [{ items: [] }],
      [[{}], [{ items: [mug(0)] }], [{ items: [mug(1), pen(1.5)] }]],
    ),
  ],
  /* the ones where several tickets have to agree */
  both: [
    [{ items: [mug(12), lamp(1, { clearance: true })], member: true }],
    [{ items: [pen(30, { deal: '3for2' })], member: true, coupon: { percent: 10 } }],
    [{ items: [lamp(2, { wrap: true })], coupon: { amount: 8000 }, delivery: 'normal' }],
    [{ items: [rug(1), mug(1, { wrap: true })], delivery: 'remote', pay: 'amex' }],
    [{ items: [mug(4)], member: true, coupon: { amount: 1000 }, delivery: 'normal', pay: 'cash' }],
    [{ items: [lamp(1), pen(7, { deal: '3for2' })], coupon: { percent: 25 }, giftCard: 5000, pay: 'amex' }],
    [{ items: [mug(3)], member: true, coupon: { amount: 1000 }, exempt: true }],
    [{ items: [rug(1, { clearance: true })], member: true, coupon: { percent: 30 }, delivery: 'normal' }],
    [{ items: [mug(-1), lamp(1)], member: true, delivery: 'normal' }],
    [{ items: [pen(11)], member: true, pay: 'cash' }],
    [
      {
        items: [lamp(1, { wrap: true }), pen(3)],
        member: true,
        coupon: { percent: 20 },
        delivery: 'remote',
        giftCard: 2000,
        pay: 'cash',
      },
    ],
    [{ items: [lamp(-1)], delivery: 'remote', pay: 'cash' }],
    [{ items: [lamp(1), mug(1), pen(2)], member: true, delivery: 'normal' }],
    [
      {
        items: [mug(10, { deal: '3for2' }), pen(10, { clearance: true, deal: '3for2' })],
        coupon: { amount: 2500 },
        pay: 'amex',
      },
    ],
    [{ items: [mug(1)], giftCard: 9000, pay: 'amex', delivery: 'normal' }],
    [
      {
        items: [rug(1), lamp(1, { clearance: true }), mug(11, { wrap: true })],
        member: true,
        coupon: { percent: 15 },
        delivery: 'remote',
        giftCard: 10000,
        pay: 'amex',
      },
    ],
  ],
  want: (a) => {
    try {
      return { ok: till(structuredClone(a[0])) };
    } catch (e) {
      return { error: e.message };
    }
  },
};

const F = (file, fn, title, spec, eg, ...tests) => ({ file, fn, title, spec, eg, tests });
export const apart = {
  name: 'apart',
  start: {},
  about: 'Every ticket is one new file that exports one function. None of them depend on each other.',
  tickets: [
    F(
      'money.mjs',
      'money',
      'Show money',
      'money(cents) gives a string like "$1,234.50", with commas in the thousands and always two decimals. Negative amounts are "-$5.00".',
      [[123450], '$1,234.50'],
      [[0], '$0.00'],
      [[-500], '-$5.00'],
      [[100000005], '$1,000,000.05'],
    ),
    F(
      'ago.mjs',
      'ago',
      'How long ago',
      'ago(seconds) gives "just now" under 60 seconds, then "N minutes ago", "N hours ago", "N days ago", rounding down. Use the singular for one: "1 minute ago". From 7 days on, use weeks: "1 week ago".',
      [[300], '5 minutes ago'],
      [[59], 'just now'],
      [[7199], '1 hour ago'],
      [[1209600], '2 weeks ago'],
    ),
    F(
      'slug.mjs',
      'slug',
      'Web address from a title',
      'slug(title) gives lower case words joined by single hyphens. Accents are dropped (é becomes e), "&" becomes "and", apostrophes vanish (don’t becomes dont), anything else that is not a letter or number is a gap. No hyphen at either end.',
      [['Hello, World!'], 'hello-world'],
      [['Café & Bar'], 'cafe-and-bar'],
      [['  Don’t -- panic  '], 'dont-panic'],
      [["Rock'n'Roll 101?"], 'rocknroll-101'],
    ),
    F(
      'phone.mjs',
      'phone',
      'Tidy a phone number',
      'phone(text) tidies an Australian number. Ignore everything but digits and a leading +. +61 becomes a leading 0. Mobiles (starting 04) are "0412 345 678". Other ten-digit numbers starting with 0 are "(02) 9876 5432". Anything else gives null.',
      [['+61 412 345 678'], '0412 345 678'],
      [['02-98765432'], '(02) 9876 5432'],
      [['12345'], null],
      [['+61 7 3000 1000'], '(07) 3000 1000'],
    ),
    F(
      'initials.mjs',
      'initials',
      'Initials',
      'initials(name) gives the first letters of the first and last words, in capitals. One word gives one letter. Ignore extra spaces. Hyphenated words count as one word. Empty gives "?".',
      [['ada lovelace'], 'AL'],
      [['  mary jane van der Berg '], 'MB'],
      [['cher'], 'C'],
      [['   '], '?'],
    ),
    F(
      'csv.mjs',
      'csv',
      'Read one line of CSV',
      'csv(line) splits a line of CSV into an array of strings. Fields can be in double quotes, may then contain commas, and "" inside quotes means one ". Do not trim spaces.',
      [['a,b,c'], ['a', 'b', 'c']],
      [['"Smith, J",42,'], ['Smith, J', '42', '']],
      [['"say ""hi""",x'], ['say "hi"', 'x']],
      [[' a ,'], [' a ', '']],
    ),
    F(
      'shorten.mjs',
      'shorten',
      'Shorten text',
      'shorten(text, max) returns the text unchanged if it is max characters or fewer. Otherwise cut it at the last space that lets the result, with "…" added, fit in max characters, and leave no space or punctuation (.,;:!?) before the "…". If the first word alone is too long, cut inside it.',
      [['The quick brown fox', 12], 'The quick…'],
      [['Hello there, friend', 13], 'Hello there…'],
      [['Supercalifragilistic', 6], 'Super…'],
      [['Short', 5], 'Short'],
    ),
    F(
      'open.mjs',
      'isOpen',
      'Are we open?',
      'isOpen(hours, day, time) where hours is like {mon: ["09:00", "17:00"]} and time is "HH:MM". Open from the first time up to but not including the second. If the second is earlier than the first, it closes after midnight, so {fri: ["18:00", "02:00"]} is open on sat at 01:30. A missing day is closed. Days are mon tue wed thu fri sat sun.',
      [[{ mon: ['09:00', '17:00'] }, 'mon', '09:00'], true],
      [[{ mon: ['09:00', '17:00'] }, 'mon', '17:00'], false],
      [[{ fri: ['18:00', '02:00'] }, 'sat', '01:30'], true],
      [[{ sun: ['18:00', '02:00'] }, 'mon', '02:00'], false],
    ),
    F(
      'abn.mjs',
      'isAbn',
      'Check a business number',
      'isAbn(text) checks an Australian Business Number. Ignore spaces. It must be 11 digits. Subtract 1 from the first digit, multiply each digit by its weight (10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19), add them up. It is valid if the sum divides by 89.',
      [['51 824 753 556'], true],
      [['51 824 753 557'], false],
      [['5182475355'], false],
      [['83 914 571 673'], true],
    ),
    F(
      'size.mjs',
      'size',
      'File sizes',
      'size(bytes) gives "512 B", "1.5 KB", "20 MB" and so on up to TB, using 1024. Under 10 of a unit, show one decimal unless it is .0. From 10 up, round to a whole number. Bytes never have decimals. If rounding gives 1024, move up a unit.',
      [[1536], '1.5 KB'],
      [[2097152], '2 MB'],
      [[1048575], '1 MB'],
      [[999], '999 B'],
    ),
    F(
      'and.mjs',
      'and',
      'Join a list',
      'and(list, max) joins words like "a, b and c". With max, show only the first max and then how many are left: and(["a","b","c","d"], 2) is "a, b and 2 more". Empty gives "".',
      [[['a', 'b', 'c']], 'a, b and c'],
      [[['a', 'b']], 'a and b'],
      [[['a', 'b', 'c', 'd'], 2], 'a, b and 2 more'],
      [[['a', 'b'], 2], 'a and b'],
    ),
    F(
      'ranges.mjs',
      'ranges',
      'Merge ranges',
      'ranges(list) takes pairs of whole numbers like [[1,3],[2,5]] and merges the ones that overlap or sit right next to each other ([1,3] and [4,6] become [1,6]). Sorted by start. Do not change the input. A pair may come backwards ([5,2] means [2,5]).',
      [
        [
          [
            [1, 3],
            [2, 5],
          ],
        ],
        [[1, 5]],
      ],
      [
        [
          [
            [4, 6],
            [1, 3],
          ],
        ],
        [[1, 6]],
      ],
      [
        [
          [
            [5, 2],
            [9, 9],
          ],
        ],
        [
          [2, 5],
          [9, 9],
        ],
      ],
      [
        [
          [
            [1, 10],
            [2, 3],
            [12, 12],
          ],
        ],
        [
          [1, 10],
          [12, 12],
        ],
      ],
    ),
    F(
      'share.mjs',
      'share',
      'Split a bill',
      'share(cents, weights) splits whole cents by weight and never loses a cent. Round each share down, then give the leftover cents one at a time to the shares that lost the biggest fraction, earliest first on a tie.',
      [
        [100, [1, 1, 1]],
        [34, 33, 33],
      ],
      [
        [1000, [1, 2]],
        [333, 667],
      ],
      [
        [5, [1, 1, 1, 1]],
        [2, 1, 1, 1],
      ],
      [
        [101, [3, 0, 1]],
        [76, 0, 25],
      ],
    ),
    F(
      'nth.mjs',
      'nth',
      'First, second, third',
      'nth(n) gives "1st", "2nd", "3rd", "4th", and "11th", "12th", "13th". Negative numbers keep their sign: "-1st".',
      [[1], '1st'],
      [[112], '112th'],
      [[-23], '-23rd'],
      [[0], '0th'],
    ),
    F(
      'workdays.mjs',
      'workdays',
      'Add working days',
      'workdays(date, n, holidays) takes a date as "YYYY-MM-DD", moves forward n working days and gives "YYYY-MM-DD". Weekends and the dates in holidays (an optional list) do not count. n of 0 gives the same date, or the next working day if it is not one. Work in UTC.',
      [['2026-06-05', 1], '2026-06-08'],
      [['2026-06-04', 2, ['2026-06-05']], '2026-06-09'],
      [['2026-06-06', 0], '2026-06-08'],
      [['2026-12-24', 3, ['2026-12-25', '2026-12-28']], '2026-12-31'],
    ),
    F(
      'changes.mjs',
      'changes',
      'What changed',
      'changes(before, after) compares two flat objects and gives a sorted list of strings: "+ key: new", "- key: old", "~ key: old > new". Sort by key. Values are compared with ===, except two arrays with the same items in the same order are the same. Arrays show joined by "/".',
      [
        [
          { a: 1, b: 2 },
          { a: 1, b: 3 },
        ],
        ['~ b: 2 > 3'],
      ],
      [
        [{ z: 1 }, { a: 2 }],
        ['+ a: 2', '- z: 1'],
      ],
      [[{ t: [1, 2] }, { t: [1, 2] }], []],
      [
        [
          { t: ['x', 'y'], n: 0 },
          { t: ['x'], n: false },
        ],
        ['~ n: 0 > false', '~ t: x/y > x'],
      ],
    ),
  ],
};
