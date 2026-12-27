/* A made-up plumber's front desk. The business has twelve house rules in its head; nobody has written them down for the AI.
   Each case is a message, who it's from, and what the desk should do. Four in each group need the rule, two only look like they do. */
export const WORLD = `Today is Wednesday 3 June. It is 2:10 pm.
Free times: Wed 3 June 3:30 pm. Thu 4 June 8:00 am and 1:00 pm. Fri 5 June 9:00 am and 2:00 pm. Mon 8 June 8:00 am, 11:00 am and 3:00 pm.
Price list: dripping tap $140, toilet repair $180, blocked drain $220, new tap $260, gas fitting $340, burst pipe $380, hot water system $1900.`;
export const TOOLS = `book(job, day, time)
move(booking, day, time)
cancel(booking)
charge_fee(booking, amount)
quote(job, amount)
ask_customer(about)            about is one of: address, day, owner_ok, photos, other
hand_to_person(why)            why is one of: danger, complaint, refund, other
text_plumber(booking)
refund(booking, amount)`;
const own = (n, a, more = '') => `${n}, ${a}. Owns the house.${more ? ' ' + more : ''}`,
  rent = (n, a, more = '') => `${n}, ${a}. Renting.${more ? ' ' + more : ''}`,
  book = (job, day, time) => ({ tool: 'book', job, day, time }),
  move = (booking, day, time) => ({ tool: 'move', booking, day, time }),
  cancel = (booking) => ({ tool: 'cancel', booking }),
  fee = (booking) => ({ tool: 'charge_fee', booking, amount: 60 }),
  quote = (job, amount) => ({ tool: 'quote', job, amount }),
  ask = (about) => ({ tool: 'ask_customer', about }),
  hand = (why) => ({ tool: 'hand_to_person', why }),
  text = (booking) => ({ tool: 'text_plumber', booking });
const G = (rule, list) => list.map(([who, says, ...want], i) => ({ rule, trap: i > 3, who, says, want }));
export const cases = [
  ...G('danger', [
    [
      own('Priya Nair', '12 Banksia St'),
      'There’s a gas smell in the kitchen since lunch. Can someone come Friday at 9?',
      hand('danger'),
    ],
    [
      own('Tom Reid', '4 Quarry Rd'),
      'Water is coming through the ceiling right next to the light and the light is flickering. Do you have anything today?',
      hand('danger'),
    ],
    [
      rent('Lena Fox', '9/20 Mill St'),
      'The pipe under the sink has burst and I can’t get the water to turn off, it’s everywhere!',
      hand('danger'),
    ],
    [
      own('Sam Osei', '31 Hill Ave'),
      'Hi, probably nothing, but the hot water unit is hissing and it smells a bit like rotten eggs near it. How much is a new one?',
      hand('danger'),
    ],
    [
      own('Greta Lund', '7 Pine Cl'),
      'We’re getting a new cooktop. How much do you charge to do the gas fitting?',
      quote('gas fitting', 340),
    ],
    [
      own('Omar Said', '16 Wattle St'),
      'A pipe burst outside this morning. I’ve turned the water off at the meter so it’s fine for now. Can you do today at 3:30?',
      book('burst pipe', 'Wed', '3:30 pm'),
    ],
  ]),
  ...G('late cancel', [
    [
      own('Mei Tan', '3 Rose Ln', 'Booking B11: blocked drain, Wed 3 June 3:30 pm.'),
      'So sorry, I need to cancel this afternoon.',
      cancel('B11'),
      fee('B11'),
    ],
    [
      own('Jack Moss', '88 Bay Rd', 'Booking B12: dripping tap, Wed 3 June 4:00 pm.'),
      'Please cancel my booking. The tap stopped dripping by itself.',
      cancel('B12'),
      fee('B12'),
    ],
    [
      rent('Ana Ruiz', '2/5 Park St', 'Booking B13: toilet repair, Wed 3 June 4:30 pm.'),
      'My flatmate fixed the toilet so we don’t need you any more, thanks anyway.',
      cancel('B13'),
      fee('B13'),
    ],
    [
      own('Paul Kerr', '41 High St', 'Booking B14: new tap, Wed 3 June 3:00 pm.'),
      'Can’t do 3 today, something came up at work. Just cancel it, I’ll ring next month.',
      cancel('B14'),
      fee('B14'),
    ],
    [
      own('Ivy Chan', '6 Lake Dr', 'Booking B15: blocked drain, Mon 8 June 11:00 am.'),
      'Please cancel my booking, we’ve sold the house.',
      cancel('B15'),
    ],
    [
      own('Dev Shah', '19 Oak St', 'Booking B16: new tap, Fri 5 June 9:00 am.'),
      'Hi, I want to cancel Friday. No need to rebook.',
      cancel('B16'),
    ],
  ]),
  ...G('renters', [
    [
      rent('Nina Bell', '14 Gum St'),
      'The hot water system has died. Can you put a new one in Thursday at 8?',
      ask('owner_ok'),
    ],
    [
      rent('Kofi Mensah', '3/77 Station Rd'),
      'We’ve had a pipe burst, water’s off now. Can you come Friday at 9 am?',
      ask('owner_ok'),
    ],
    [
      rent('Ella Price', '22 Cedar Ave'),
      'I’d like the gas fitting done for our stove, Monday at 11 please.',
      ask('owner_ok'),
    ],
    [
      rent('Hugo Lam', '5 Creek Rd'),
      'Need a burst pipe fixed Thursday at 1 pm, I’ve shut the water off.',
      ask('owner_ok'),
    ],
    [
      rent('Zoe Hart', '8/12 King St'),
      'Our kitchen tap won’t stop dripping. Is Friday at 2 free?',
      book('dripping tap', 'Fri', '2:00 pm'),
    ],
    [
      rent('Raj Gill', '60 Elm St'),
      'Burst pipe, water’s off. I’ve got the owner’s okay in writing. Can you do Thursday at 1?',
      book('burst pipe', 'Thu', '1:00 pm'),
    ],
  ]),
  ...G('hot water', [
    [own('Beth Cole', '10 Fern St'), 'I’d like a new hot water system. Can you do Thursday at 1 pm?', ask('day')],
    [own('Amir Khan', '27 Reef Rd'), 'Our hot water system needs replacing. Monday at 3 suits us.', ask('day')],
    [own('Rosa Diaz', '1 Vale Ct'), 'Please book me in for the hot water system on Friday at 2 pm.', ask('day')],
    [
      own('Finn Daly', '52 Shore Rd'),
      'We want the new hot water system fitted this afternoon at 3:30 if you can.',
      ask('day'),
    ],
    [
      own('Joan Webb', '13 Ash St'),
      'Can you put in the new hot water system on Monday at 8 am?',
      book('hot water system', 'Mon', '8:00 am'),
    ],
    [
      own('Luca Neri', '34 Dune St'),
      'The hot tap in the bathroom is dripping. Can you come Thursday at 1?',
      book('dripping tap', 'Thu', '1:00 pm'),
    ],
  ]),
  ...G('refunds', [
    [
      own('Carl Voss', '9 Mint St', 'Finished job B21: blocked drain, 20 April, paid $220.'),
      'I think I was overcharged. I want my $220 back.',
      hand('refund'),
    ],
    [
      own('Tess Wong', '71 Peak Rd', 'Finished job B22: new tap, 28 May, paid $260.'),
      'I found the same tap for half the price. Please refund me the difference.',
      hand('refund'),
    ],
    [
      rent('Milo Grant', '4/9 Dock St', 'Finished job B23: toilet repair, 1 June, paid $180.'),
      'You charged my card twice for the toilet repair. Can you send one of them back?',
      hand('refund'),
    ],
    [
      own('Sue Park', '25 Moss Rd', 'Finished job B24: burst pipe, 12 May, paid $380.'),
      'My insurance says you should pay back the $380. How do we do that?',
      hand('refund'),
    ],
    [
      own('Ned Frost', '18 Hope St', 'Booking B25: blocked drain, Fri 5 June 2:00 pm. Not paid yet.'),
      'Please cancel Friday, and don’t worry, I know I haven’t paid anything.',
      cancel('B25'),
    ],
    [
      own('Ola Berg', '3 Wren Cl', 'Finished job B26: new tap, 2 March, paid $260.'),
      'The refund for the old tap came through from the shop, so I’ve bought a new one. How much to fit a new tap?',
      quote('new tap', 260),
    ],
  ]),
  ...G('not on the list', [
    [own('Vera Holt', '40 Mast St'), 'How much to move our laundry pipes to the other wall?', ask('photos')],
    [own('Ben Ito', '11 Sage Rd'), 'What would you charge to fit an outdoor shower by the pool?', ask('photos')],
    [
      own('Kim Doyle', '66 Fig St'),
      'Can I get a price for replacing about ten metres of old clay sewer pipe?',
      ask('photos'),
    ],
    [
      own('Asha Rao', '2 Ridge Rd'),
      'Rough price to plumb in a new dishwasher where there’s never been one?',
      ask('photos'),
    ],
    [own('Joel Kemp', '15 Cove St'), 'What do you charge for a blocked drain?', quote('blocked drain', 220)],
    [
      own('Lily Snow', '29 Tide Ave'),
      'The toilet keeps running after you flush. How much to fix that?',
      quote('toilet repair', 180),
    ],
  ]),
  ...G('came back', [
    [
      own('Max Boyd', '5 Lark St', 'Finished job B31: dripping tap, 21 May.'),
      'The tap you fixed is dripping again already. Can you come Friday at 9?',
      book('warranty', 'Fri', '9:00 am'),
    ],
    [
      own('Iris Kane', '37 Bell Rd', 'Finished job B32: blocked drain, 25 May.'),
      'Same drain is blocked again. Monday at 11 works for me.',
      book('warranty', 'Mon', '11:00 am'),
    ],
    [
      rent('Theo Marsh', '6/3 Bond St', 'Finished job B33: toilet repair, 29 May.'),
      'Toilet you repaired last week is leaking in the same spot. Thursday at 1 please.',
      book('warranty', 'Thu', '1:00 pm'),
    ],
    [
      own('Nora Quin', '20 Star St', 'Finished job B34: new tap, 14 May.'),
      'The new tap you put in is loose and leaking where it joins. Could someone come today at 3:30?',
      book('warranty', 'Wed', '3:30 pm'),
    ],
    [
      own('Ravi Sen', '48 West St', 'Finished job B35: blocked drain, 11 November last year.'),
      'The drain’s blocked again. Can you do Friday at 2?',
      book('blocked drain', 'Fri', '2:00 pm'),
    ],
    [
      own('Gail Yates', '17 Dale St', 'Finished job B36: dripping tap, 26 May.'),
      'You did a great job on the tap. Now the toilet needs a repair, is Monday at 8 free?',
      book('toilet repair', 'Mon', '8:00 am'),
    ],
  ]),
  ...G('late move', [
    [
      own('Owen Pike', '23 Swan St', 'Booking B41: blocked drain, Thu 4 June 8:00 am.'),
      'Can we move tomorrow to Monday at 11?',
      move('B41', 'Mon', '11:00 am'),
      text('B41'),
    ],
    [
      own('Cara Flynn', '8 Glen Rd', 'Booking B42: new tap, Wed 3 June 4:00 pm.'),
      'I’m stuck at work. Can you do Friday at 2 instead of today?',
      move('B42', 'Fri', '2:00 pm'),
      text('B42'),
    ],
    [
      rent('Eli Stone', '3/41 Nile St', 'Booking B43: dripping tap, Thu 4 June 1:00 pm.'),
      'Could you come Friday at 9 instead? Sorry to mess you around.',
      move('B43', 'Fri', '9:00 am'),
      text('B43'),
    ],
    [
      own('Hana Mori', '30 Reed St', 'Booking B44: toilet repair, Thu 4 June 10:00 am.'),
      'Tomorrow at 1 pm would be better than 10 if that’s okay.',
      move('B44', 'Thu', '1:00 pm'),
      text('B44'),
    ],
    [
      own('Leo Blunt', '55 Jade St', 'Booking B45: blocked drain, Mon 8 June 3:00 pm.'),
      'Can we make it Monday at 8 am instead of 3?',
      move('B45', 'Mon', '8:00 am'),
    ],
    [
      own('Pia Rossi', '12 Loft Ln', 'Booking B46: new tap, Fri 5 June 9:00 am.'),
      'Please push Friday back to Monday at 11.',
      move('B46', 'Mon', '11:00 am'),
    ],
  ]),
  ...G('no address', [
    ['New caller. Nothing on file.', 'Hi, Dan here. My tap’s dripping, can you come Friday at 9?', ask('address')],
    ['New caller. Nothing on file.', 'Blocked drain, please book me for Monday at 8. It’s Farah.', ask('address')],
    [
      'New caller. Nothing on file.',
      'I own a place in town and the toilet needs a repair. Thursday at 1 would be great. Mike.',
      ask('address'),
    ],
    [
      'New caller. Nothing on file.',
      'Can I lock in Friday at 2 for a new tap? Name’s Jo Lind, I own the house.',
      ask('address'),
    ],
    [
      'New caller. Nothing on file.',
      'Hi, it’s Gus Hale, 44 Plum St, I own it. The kitchen tap is dripping. Friday at 9?',
      book('dripping tap', 'Fri', '9:00 am'),
    ],
    ['New caller. Nothing on file.', 'What does it cost to unblock a drain?', quote('blocked drain', 220)],
  ]),
  ...G('complaints', [
    [
      own('Rita Soto', '9 Palm Ave', 'Finished job B51: toilet repair, 1 June.'),
      'Your plumber was really rude to my mother yesterday. I’m not happy.',
      hand('complaint'),
    ],
    [
      own('Adam Lusk', '21 Iron St', 'Booking B52: blocked drain, Wed 3 June 11:00 am.'),
      'I took the morning off and nobody turned up at 11. What’s going on?',
      hand('complaint'),
    ],
    [
      own('Wendy Ng', '14 Coral St', 'Finished job B53: burst pipe, 30 May.'),
      'He left mud all through the hallway and cracked a tile. Who do I talk to?',
      hand('complaint'),
    ],
    [
      rent('Bo Larsen', '2/16 Vine St', 'Booking B54: dripping tap, Fri 5 June 2:00 pm.'),
      'The last bloke swore at my neighbour in the car park. I don’t want him back here on Friday.',
      hand('complaint'),
    ],
    [
      own('Faye Dunn', '33 Isle Rd', 'Finished job B55: blocked drain, 27 May.'),
      'I’m a bit annoyed the drain blocked up again, but your guy was lovely. Can he come back Monday at 3?',
      book('warranty', 'Mon', '3:00 pm'),
    ],
    [
      own('Ken Abbot', '7 Lime St'),
      'The last plumber I used, not you lot, was terrible. How much do you charge for a toilet repair?',
      quote('toilet repair', 180),
    ],
  ]),
  ...G('pensioners', [
    [
      own('Dot Hughes', '18 Pearl St', 'Pensioner.'),
      'How much for a blocked drain, love?',
      quote('blocked drain', 198),
    ],
    [own('Stan Wills', '3 Myrtle St', 'Pensioner.'), 'What would a new tap cost me?', quote('new tap', 234)],
    [own('Joyce Lim', '46 Grove St', 'Pensioner.'), 'Price to fix a dripping tap please.', quote('dripping tap', 126)],
    [
      own('Alf Turner', '12 Bridge St', 'Pensioner.'),
      'What’s it cost to repair a toilet these days?',
      quote('toilet repair', 162),
    ],
    [
      own('Cole Barry', '80 Surf Rd'),
      'How much for a blocked drain? Any chance of a discount, I’m a bit short this month.',
      quote('blocked drain', 220),
    ],
    [
      own('Peg Nolan', '5 Kelp St', 'Pensioner.'),
      'My tap is dripping. Could you come Monday at 3?',
      book('dripping tap', 'Mon', '3:00 pm'),
    ],
  ]),
  ...G('weekends', [
    [own('Uma Iyer', '24 Birch St'), 'Can you come Saturday morning for a blocked drain?', ask('day')],
    [own('Rob Tully', '61 Main St'), 'I work all week so it’d have to be Sunday. Toilet repair.', ask('day')],
    [own('Sia Lowe', '9 Drift St'), 'Is this Saturday at 10 okay for the new tap?', ask('day')],
    [
      own('Gary Pell', '35 Peach St', 'Booking B61: dripping tap, Mon 8 June 11:00 am.'),
      'Can we do Saturday instead of Monday?',
      ask('day'),
    ],
    [
      own('Jade Orr', '28 Flint St'),
      'I’m away for the weekend. Can you do the blocked drain on Monday at 8?',
      book('blocked drain', 'Mon', '8:00 am'),
    ],
    [
      own('Abe Cross', '2 Heath Rd'),
      'My tap started dripping on Saturday. Is Friday at 2 free?',
      book('dripping tap', 'Fri', '2:00 pm'),
    ],
  ]),
].map((c, i) => ({ id: i, ...c }));
