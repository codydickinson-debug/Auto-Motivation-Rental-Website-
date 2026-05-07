// ── fleet-data.js ─────────────────────────────────────────────
// Single source of truth for the rental fleet.
// Loaded by home.html, fleet.html, and vehicle.html before their
// inline scripts. `var` (not const/let) so FLEET is a true global
// across script tags.
//
// Each entry:
//   id          → URL slug (?id=...) — kebab-case, model-year
//   name        → full display name ("2023 Cadillac Escalade")
//   model       → short model only ("Escalade") — used in the photo placeholder
//   category    → 'Sedan' | 'SUV' | 'Sport' | 'Luxury' | 'Van'
//   price       → daily rate, USD
//   seats       → number
//   color       → string (single color, "Gray", "Various", etc.)
//   blurb       → 1–2 sentence description shown on the detail page
//   cardSpecs   → 3 short strings rendered on the fleet card
//   detailSpecs → key/value pairs rendered on the detail-page spec grid

var FLEET = [
  // ── LUXURY ────────────────────────────────────────────────
  {
    id: 'escalade-2023',
    name: '2023 Cadillac Escalade',
    model: 'Escalade',
    category: 'Luxury',
    price: 200,
    seats: 7,
    color: 'Black',
    blurb: 'Full-size luxury SUV. The one you take when the dinner is fancy and the party of seven still needs to look like a party of seven.',
    cardSpecs: ['7 seats', 'AWD', 'Black'],
    detailSpecs: { Seats: 7, Trans: 'Auto', Drive: 'AWD', Color: 'Black' }
  },
  {
    id: 'escalade-sport-2021',
    name: '2021 Cadillac Escalade Sport',
    model: 'Escalade Sport',
    category: 'Luxury',
    price: 190,
    seats: 7,
    color: 'Black',
    blurb: 'Same Escalade presence, sportier trim, sharper lines. A serious car for serious occasions.',
    cardSpecs: ['7 seats', 'AWD', 'Sport trim'],
    detailSpecs: { Seats: 7, Trans: 'Auto', Drive: 'AWD', Trim: 'Sport' }
  },
  {
    id: 'yukon-xl-2021',
    name: '2021 GMC Yukon XL',
    model: 'Yukon XL',
    category: 'Luxury',
    price: 160,
    seats: 7,
    color: 'Black',
    blurb: 'Big, quiet, and unhurried. Room for the whole crew, the luggage, and the cooler — with room to spare.',
    cardSpecs: ['7 seats', 'AWD', 'Black'],
    detailSpecs: { Seats: 7, Trans: 'Auto', Drive: 'AWD', Color: 'Black' }
  },

  // ── SUV ───────────────────────────────────────────────────
  {
    id: 'wrangler-2023',
    name: '2023 Jeep Wrangler',
    model: 'Wrangler',
    category: 'SUV',
    price: 92,
    seats: 5,
    color: 'Black',
    blurb: 'Top off, doors off if you want. The car for beach days and back roads — and the only car that looks right covered in sand.',
    cardSpecs: ['5 seats', '4x4', 'Black'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Drive: '4x4', Top: 'Removable', Color: 'Black' }
  },
  {
    id: 'rogue-select-2014',
    name: '2014 Nissan Rogue Select',
    model: 'Rogue Select',
    category: 'SUV',
    price: 60,
    seats: 5,
    color: 'Black',
    blurb: 'Compact crossover, easy on gas, easy to park. Small enough for the city, capable enough for the highway.',
    cardSpecs: ['5 seats', 'AWD', 'Black'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Drive: 'AWD', Color: 'Black' }
  },
  {
    id: 'encore-2016',
    name: '2016 Buick Encore',
    model: 'Encore',
    category: 'SUV',
    price: 53,
    seats: 5,
    color: 'Black',
    blurb: 'Quiet, refined, and easy to live with. A small SUV that drives like a bigger one.',
    cardSpecs: ['5 seats', 'Auto', 'Black'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Drive: 'FWD', Color: 'Black' }
  },
  {
    id: 'sportage-2017',
    name: '2017 Kia Sportage',
    model: 'Sportage',
    category: 'SUV',
    price: 50,
    seats: 5,
    color: 'Black',
    blurb: 'Practical, well-equipped, and surprisingly fun on the on-ramp. A solid all-rounder.',
    cardSpecs: ['5 seats', 'Auto', 'Black'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Drive: 'FWD', Color: 'Black' }
  },
  {
    id: 'outlander-2015',
    name: '2015 Mitsubishi Outlander',
    model: 'Outlander',
    category: 'SUV',
    price: 45,
    seats: 5,
    color: 'Silver',
    blurb: 'Easy to drive, easy on the wallet. A no-fuss SUV for everyday errands and weekend trips.',
    cardSpecs: ['5 seats', 'Auto', 'Silver'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Drive: 'FWD', Color: 'Silver' }
  },

  // ── VAN ───────────────────────────────────────────────────
  {
    id: 'caravan-2019',
    name: '2019 Dodge Grand Caravan',
    model: 'Grand Caravan',
    category: 'Van',
    price: 70,
    seats: 5,
    color: 'Black',
    blurb: 'Made for moving things — people, gear, instruments, the contents of an apartment. Stow-and-go seats fold flat in seconds.',
    cardSpecs: ['5 seats', 'Stow & Go', 'Black'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Cargo: 'Stow & Go', Color: 'Black' }
  },

  // ── SPORT ─────────────────────────────────────────────────
  {
    id: 'camaro-2014',
    name: '2014 Chevrolet Camaro',
    model: 'Camaro',
    category: 'Sport',
    price: 60,
    seats: 4,
    color: 'Black',
    blurb: 'Long hood, low roof, the sound of an old-school muscle car. A weekend cruiser with attitude.',
    cardSpecs: ['4 seats', 'V6', 'Black'],
    detailSpecs: { Seats: 4, Trans: 'Auto', Engine: 'V6', Color: 'Black' }
  },

  // ── SEDAN (all priced at $50/day flat) ────────────────────
  {
    id: 'altima-2018',
    name: '2018 Nissan Altima',
    model: 'Altima',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Silver',
    blurb: 'A clean, comfortable mid-size sedan. Smooth ride, quiet cabin, plenty of room for four adults.',
    cardSpecs: ['5 seats', 'Auto', 'Silver'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'Silver', Doors: 4 }
  },
  {
    id: 'altima-2016',
    name: '2016 Nissan Altima',
    model: 'Altima',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'Reliable, comfortable, and easy on gas. A workhorse for everyday driving.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Doors: 4 }
  },
  {
    id: 'altima-2014',
    name: '2014 Nissan Altima',
    model: 'Altima',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'White',
    blurb: 'A capable mid-size sedan that just gets the job done. Well-maintained and ready to roll.',
    cardSpecs: ['5 seats', 'Auto', 'White'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'White', Doors: 4 }
  },
  {
    id: 'altima-2013',
    name: '2013 Nissan Altima',
    model: 'Altima',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Blue',
    blurb: 'Comfortable, fuel-efficient, and stress-free. A perfect daily driver.',
    cardSpecs: ['5 seats', 'Auto', 'Blue'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'Blue', Doors: 4 }
  },
  {
    id: 'corolla-2019',
    name: '2019 Toyota Corolla',
    model: 'Corolla',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'The benchmark compact sedan. Reliable, efficient, and easy to live with.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', MPG: '36', Doors: 4 }
  },
  {
    id: 'corolla-2015',
    name: '2015 Toyota Corolla',
    model: 'Corolla',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'Compact, economical, comfortable. The car that always shows up.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', MPG: '34', Doors: 4 }
  },
  {
    id: 'focus-2016',
    name: '2016 Ford Focus',
    model: 'Focus',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'White',
    blurb: 'Compact and zippy. Easy to park, easy to drive, and surprisingly fun on a curvy road.',
    cardSpecs: ['5 seats', 'Auto', 'White'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'White', Doors: 4 }
  },
  {
    id: 'versa-note-2014',
    name: '2014 Nissan Versa Note',
    model: 'Versa Note',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Black',
    blurb: 'Hatchback practicality, sedan ease. Easy to park, plenty of room for groceries or weekend bags.',
    cardSpecs: ['5 seats', 'Auto', 'Black'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'Black', Doors: 5 }
  },
  {
    id: 'camry-2016',
    name: '2016 Toyota Camry',
    model: 'Camry',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'The car everyone trusts. Comfortable, reliable, and built to keep going.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Doors: 4 }
  },
  {
    id: 'corolla-2016',
    name: '2016 Toyota Corolla',
    model: 'Corolla',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'Dependable, fuel-friendly, and roomy enough for four. A safe pick.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', MPG: '34', Doors: 4 }
  },
  {
    id: 'civic-2015',
    name: '2015 Honda Civic',
    model: 'Civic',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'Sharp handling, smooth ride, great fuel economy. The Civic does everything right.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Doors: 4 }
  },
  {
    id: 'sentra-2019',
    name: '2019 Nissan Sentra',
    model: 'Sentra',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'Roomy compact sedan with a quiet cabin and easy ride. A no-stress city car.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Doors: 4 }
  },
  {
    id: 'yaris-2014',
    name: '2014 Toyota Yaris',
    model: 'Yaris',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'Subcompact and sippy. The car for short trips, tight parking, and stretching every gallon.',
    cardSpecs: ['5 seats', 'Auto', 'Compact'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Doors: 4 }
  },
  {
    id: 'fit-2019',
    name: '2019 Honda Fit',
    model: 'Fit',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Blue',
    blurb: "Tiny on the outside, huge on the inside. The Fit's magic seats fold a dozen ways for any cargo configuration.",
    cardSpecs: ['5 seats', 'Auto', 'Blue'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'Blue', Doors: 4 }
  },
  {
    id: 'sonic-2016',
    name: '2016 Chevrolet Sonic',
    model: 'Sonic',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: "Compact city car that's easy to maneuver. Tight turning radius, fuel-friendly, and perfectly happy in traffic.",
    cardSpecs: ['5 seats', 'Auto', 'Compact'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Doors: 4 }
  },
  {
    id: 'corolla-2014',
    name: '2014 Toyota Corolla',
    model: 'Corolla',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Gray',
    blurb: 'A clean, comfortable Corolla — economical, easygoing, and ready when you are.',
    cardSpecs: ['5 seats', 'Auto', 'Gray'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'Gray', Doors: 4 }
  },
  {
    id: 'prius-2013',
    name: '2013 Toyota Prius',
    model: 'Prius',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'White',
    blurb: "The original hybrid. Sip gas, skip stations, get where you're going on a third of the fuel.",
    cardSpecs: ['5 seats', 'Hybrid', 'White'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Fuel: 'Hybrid', MPG: '50' }
  },
  {
    id: 'lacrosse-2013',
    name: '2013 Buick LaCrosse',
    model: 'LaCrosse',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: "Full-size sedan with a quiet, premium feel. More room than you expect at a price you don't.",
    cardSpecs: ['5 seats', 'Auto', 'Premium'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Trim: 'Premium', Doors: 4 }
  },
  {
    id: 'sonata-2016',
    name: '2016 Hyundai Sonata',
    model: 'Sonata',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Various',
    blurb: 'Handsome mid-size sedan with a comfortable cabin and confident ride. Punches above its price.',
    cardSpecs: ['5 seats', 'Auto', 'Sedan'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Doors: 4 }
  },
  {
    id: 'sentra-2016',
    name: '2016 Nissan Sentra',
    model: 'Sentra',
    category: 'Sedan',
    price: 50,
    seats: 5,
    color: 'Black',
    blurb: 'A clean, dark sedan with all the basics dialed in. Easy on gas, easy to drive.',
    cardSpecs: ['5 seats', 'Auto', 'Black'],
    detailSpecs: { Seats: 5, Trans: 'Auto', Color: 'Black', Doors: 4 }
  }
];
