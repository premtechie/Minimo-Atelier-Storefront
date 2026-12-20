/**
 * "Goes well with" pairings, researched per product (Dec 2026): what a shopper
 * buying this one also needs or usually buys with it, from Minimo's own range.
 * Each group lists candidates in order of relevance; the page drops the product
 * itself, anything out of stock or without a picture, and shows the first three.
 * A product not listed here takes its SKU prefix's group (a new bottle gets the
 * bottle pairings). Static data: no extra requests or rendering cost.
 */
export const PAIR_GROUPS: Record<string, readonly string[]> = {
  // Gym and sports drinkware: a hot/cold Stanley transit mug or flip-straw bottle for the day, a slim sports flask, and a wallet for the gym bag.
  gym: ["BOTT-029", "BOTT-032", "BOTT-011", "BOTT-023", "WAL-001", "MINI-002"],
  // Stanley-style tumblers: straw-cap toppers and charms are the top add-ons online for these cups, plus a second cup for coffee or the gym.
  stanley: ["BOTT-013", "CHAR-003", "CHAR-001", "BOTT-029", "BOTT-030", "LUNCH-003"],
  // Transit mug (no straw): the gym shaker and flip-straw bottle for the gym, an adult flask and lunch bag for the commute.
  transit: ["BOTT-030", "BOTT-032", "LUNCH-003", "LUNC-002", "WAL-001"],
  // Everyday adult bottles: a transit mug, a straw topper or charm to personalise it, and a lunch bag or flask for the office.
  adultbottle: ["BOTT-029", "BOTT-013", "CHAR-003", "LUNCH-003", "LUNC-002", "WAL-001"],
  // Kids sippers: school-bag set, matching lunch box, lunch bag, cartoon spoon set and a straw topper.
  kidsbottle: ["LUNCH-009", "LUNC-001", "LUNCH-011", "BOTT-013", "LUNCH-006", "KEYC-006"],
  // Cute glass cups and bottles: a second cup in a set, a straw topper and a cartoon spoon set.
  glass: ["GLASS-007", "LUNCH-011", "BOTT-013", "GLAS-001", "LUNC-001", "GLASS-005"],
  // Lunch boxes: lunch bag, spoon set, kids bottle and a small flask, the standard school-lunch set.
  lunchbox: ["LUNC-001", "LUNCH-011", "BOTT-021", "LUNCH-005", "BOTT-006", "LUNC-002"],
  // Spoon sets: a lunch box and lunch bag to go with them.
  spoon: ["LUNCH-009", "LUNCH-007", "LUNC-001", "BOTT-021", "LUNCH-005"],
  // Flasks: lunch box, lunch bag and spoon set.
  flask: ["LUNCH-009", "LUNC-001", "LUNCH-011", "LUNCH-007", "LUNC-002"],
  // Lunch bags: a lunch box, spoon set and bottle to fill it.
  lunchbag: ["LUNCH-009", "LUNCH-007", "LUNCH-011", "BOTT-021", "LUNCH-005"],
  // Breakfast cup: spoon set and a matching cup or lunch box.
  breakfast: ["LUNCH-011", "GLASS-001", "LUNCH-009", "GLAS-001"],
  // Pencil boxes and cases: the things that go inside: pencils, eraser, sharpener, ruler, pen.
  pencilbox: ["PENCI-003", "ERAS-005", "SHAR-003", "SCAL-002", "PENS-001", "HIGH-001"],
  // Pencils: eraser, sharpener, a pencil box and a ruler.
  pencils: ["ERAS-005", "SHAR-003", "PENC-001", "SCAL-002", "PUSH-001", "MAGN-001"],
  // Erasers: sharpener, pencils and a pencil box.
  eraser: ["SHAR-003", "PENCI-003", "SHAR-002", "PENC-001", "SCAL-002"],
  // Sharpeners: eraser, pencils and a box.
  sharpener: ["ERAS-005", "PENCI-003", "ERAS-004", "PENC-001", "SCAL-002"],
  // Rulers: pencils, eraser, sharpener and a box.
  scale: ["PENCI-003", "ERAS-005", "SHAR-003", "PENC-001", "BOOK-001"],
  // Pens: a diary to write in, highlighters and a pen box.
  pens: ["DIARY-008", "HIGH-001", "DIARY-004", "PENC-001", "ERAS-005"],
  // Highlighters: a diary or planner, pens and stickers.
  highlighter: ["DIARY-004", "PENS-001", "DIARY-001", "FILE-001", "STIC-001"],
  // Diaries and planners: pens, highlighters and stickers to decorate.
  diary: ["PENS-001", "GPEN-001", "HIGH-001", "STIC-001", "PENS-002"],
  // Book covers: file folder, ruler, pencils and name stickers.
  bookcover: ["FILE-001", "SCAL-002", "PENCI-003", "STIC-001", "PENS-001"],
  // File folders: book covers, pens and highlighters.
  file: ["BOOK-001", "PENS-001", "HIGH-001", "SCAL-002"],
  // Stationery kits and gift sets: these are bought as gifts, so a gift bag, a wish tag and stickers.
  kit: ["PACK-005", "TAGS-001", "PACK-007", "STIC-001", "ROU-002"],
  // Art supplies: colouring book, sketch pens, crayons and stickers.
  art: ["WATE-001", "SKET-001", "CRAY-001", "STIC-001", "ARTS-003", "DIAM-001"],
  // Colouring and activity books: sketch pens, crayons and markers.
  colourbook: ["SKET-001", "CRAY-001", "ARTS-003", "HIGH-001", "DIAM-001"],
  // 3D pen: markers, colouring book and clay for a creative-kid gift.
  pen3d: ["ARTS-002", "ARTS-003", "WATE-001", "CLAY-001", "SKET-001"],
  // Clay: other craft activities.
  clay: ["DIAM-001", "WATE-001", "CRAY-001", "SKET-001", "MAGI-001"],
  // LCD writing pads: a mini LCD keychain and drawing books.
  lcd: ["KEYC-007", "SKET-001", "WATE-001", "MAGI-001", "PENB-002"],
  // Stickers: a diary to stick them in and more sticker packs.
  stickers: ["DIARY-008", "DIARY-004", "STIC-003", "STIC-002", "PENS-001"],
  // Ethnic earrings: a long necklace, saree pin, blouse set, potli bag and jewellery box, the festive/wedding outfit set.
  ethnicear: ["NECK-021", "HAIR-001", "JWE-001", "TRAD-001", "POT-001", "BRAC-005"],
  // Cute and Korean earrings: Korean pendant chain, jewellery box, matching hair clips and a charm bracelet.
  cuteear: ["CHAI-004", "JWE-001", "EARR-031", "CLAW-014", "BRAC-010", "FING-001"],
  // Studs and hoops: jewellery box, a fine chain, anti-tarnish bracelet and ring.
  studear: ["JWE-001", "CHAI-003", "BRAC-002", "FING-001", "EARR-015"],
  // Ethnic necklaces: matching jhumkas, saree pin, blouse set and a jewellery box.
  ethnicneck: ["EARR-003", "EARR-007", "EARR-012", "HAIR-001", "JWE-001", "TRAD-001"],
  // AD/CZ pendant necklaces: matching studs, a bracelet and a jewellery box.
  necklace: ["EARR-005", "EARR-004", "EARR-015", "JWE-001", "BRAC-006", "BRAC-002"],
  // Korean chains: earrings, an anti-tarnish bracelet, a ring and a jewellery box.
  chain: ["EARR-031", "EARR-029", "BRAC-002", "FING-001", "JWE-001", "BRAC-010"],
  // Bracelets: a chain, ring, earrings and a jewellery box.
  bracelet: ["CHAI-004", "FING-001", "EARR-029", "JWE-001", "EARR-031", "BRAC-010"],
  // Rings: bracelet, chain, earrings, jewellery box.
  ring: ["BRAC-002", "CHAI-004", "EARR-029", "JWE-001"],
  // Jewellery box: something to put in it.
  jewelbox: ["EARR-029", "EARR-031", "BRAC-010", "CHAI-004", "FING-001"],
  // Traditional blouse set: saree pin, jhumkas, long necklace and a potli bag.
  blouse: ["HAIR-001", "EARR-002", "NECK-021", "POT-001", "EARR-012"],
  // Festive potli bag: saree pin, jhumkas and blouse set.
  potli: ["HAIR-001", "EARR-002", "TRAD-001", "EARR-012", "NECK-021"],
  // Hair claws and clips: scrunchies, hair pins, a hair comb and a mirror.
  claw: ["HAIRT-004", "HAIR-005", "COMB-001", "MIRR-001", "CLAW-001", "HAIRT-002"],
  // Hair pins: a claw clip, hair ties, comb and mirror.
  hairpin: ["CLAW-001", "HAIRT-002", "COMB-001", "MIRR-001", "CLAW-016"],
  // Hair ties and scrunchies: claw clips, hair pins, comb and mirror.
  hairtie: ["CLAW-002", "HAIR-006", "COMB-001", "MIRR-001", "CLAW-014"],
  // Jasmine hair ties (traditional): saree pin, jhumkas, gold hair pin and blouse set.
  jasmine: ["HAIR-001", "EARR-002", "HAIR-003", "TRAD-001", "POT-001"],
  // Combs: mirror, hair ties and clips.
  comb: ["MIRR-001", "HAIRT-002", "CLAW-001", "HAIR-003"],
  // Mirror: comb, kajal, hair ties and a small wallet for the handbag.
  mirror: ["COMB-001", "KAJA-001", "HAIRT-002", "WML-001", "NAIL-001"],
  // Kajal: a mirror and the other kajal brands.
  kajal: ["MIRR-001", "KAJA-002", "KAJA-003", "WML-001", "COMB-001"],
  // Nail cutter: mirror, toothbrush and soap tubes, the grooming/travel set.
  nail: ["MIRR-001", "HOME-003", "SOAP-001", "COMB-001"],
  // Paper soap: nail cutter, toothbrush and a pouch for travel.
  soap: ["NAIL-001", "HOME-003", "ZIPP-003", "MIRR-001"],
  // Sling and handbags: a bag charm, a small wallet and a compact mirror, the top cross-sells for bags.
  womensbag: ["CHAR-003", "WML-001", "MIRR-001", "CHAR-001", "KEYC-011", "HEL-001"],
  // Kids bags: keychains and charms to hang on it, a kids bottle and a coin pouch.
  kidsbag: ["KEYC-006", "CHAR-002", "BOTT-021", "COIN-001", "WML-002", "KEYC-009"],
  // School backpacks: bottle, lunch box, pencil box and a keychain.
  backpack: ["BOTT-021", "LUNCH-009", "MAGN-001", "KEYC-006", "LUNC-001", "PENC-001"],
  // Kids suitcase: goggles, bottle, a keychain tag and a fan for the trip.
  suitcase: ["GOGG-001", "BOTT-021", "KEYC-006", "MINI-001", "COIN-001"],
  // Jute and cloth bags: bag charm, wallet, keychain and mirror.
  jutebag: ["CHAR-003", "WML-001", "KEYC-011", "MIRR-001", "HEL-001"],
  // Wallets: a keychain, coin pouch and mirror.
  wallet: ["KEYC-011", "COIN-001", "MIRR-001", "CHAR-003", "WML-002"],
  // Adult wallet: metal keychain and a dashboard idol for the car.
  adultwallet: ["KEYC-011", "IDOL-001", "BOTT-029", "KEYC-013"],
  // Kids coin pouches: a keychain and a money bank.
  coinpouch: ["KEYC-006", "WML-002", "MONE-001", "KIDD-001", "CHAR-002"],
  // Small pouches (often used as pencil pouches): pencils, eraser, sharpener, pen.
  pouch: ["PENCI-003", "ERAS-005", "SHAR-003", "PENS-001", "SCAL-002"],
  // Zip pouches: things to carry in them.
  zippouch: ["SOAP-001", "PENS-001", "ERAS-005", "MIRR-001"],
  // Keychains: charms, more keychains and a small wallet.
  keychain: ["CHAR-003", "KEYC-006", "WML-001", "KEYC-011", "CHAR-002"],
  // Charms: a tumbler or a bag to hang them on.
  charm: ["BOTT-007", "KOR-001", "JELL-003", "KEYC-006", "BOTT-013"],
  // Gift bags and boxes: wish tags and small return-gift fillers.
  packaging: ["TAGS-001", "PACK-005", "GIFT-001", "PENCI-001", "ROU-002"],
  // Wish tags: gift bags.
  tags: ["PACK-005", "PACK-003", "ROU-002", "PACK-007", "GIFT-001"],
  // Return-gift bags: wish tags and small fillers.
  returngift: ["TAGS-001", "PACK-005", "PENCI-001", "ERAS-005", "GIFT-001"],
  // Party banner: birthday paper bags, wish tags and return gifts.
  party: ["PACK-005", "TAGS-001", "JUT-001", "GIFT-001", "PART-001"],
  // Corporate hamper: gift bag, tag and a photo frame.
  hamper: ["PACK-005", "TAGS-001", "PHOT-001", "PENS-001"],
  // Pokémon cards: golden card, more packs, a Pokémon pouch and UNO.
  cards: ["GOLD-001", "CARD-001", "POUCH-002", "UNOC-001", "KEYC-012"],
  // UNO: other games: Pokémon cards, XOXO board, chess, puzzles.
  uno: ["CARD-001", "BORD-002", "KIDS-003", "PUZZ-001", "RUBY-001"],
  // Board and learning games: UNO, Rubik cube, puzzles and other learning games.
  boardgame: ["UNOC-001", "RUBY-001", "PUZZ-001", "KIDS-004", "KIDS-002"],
  // Learning toys: the other learning games and an LCD pad.
  learning: ["KIDS-002", "KIDS-004", "KIDS-003", "LCDP-001", "KIDS-005"],
  // Fidget toys: other fidgets, a squishy and a pop-it keychain.
  fidget: ["FIDG-003", "FIDG-001", "SQUI-001", "KEYC-009", "RUBY-001", "SPRI-001"],
  // Squishies: other squishies and fidgets.
  squishy: ["SQUI-007", "FIDG-002", "KEYC-009", "SQUI-001", "SPRI-001"],
  // Toy cars: other small cars, a train and a bike toy.
  car: ["TCAR-003", "TCAR-006", "TCAR-008", "TRAI-001", "BIKE-001"],
  // RC car: AAA batteries first, then small cars.
  rccar: ["BATT-001", "TCAR-002", "TCAR-006", "TCAR-003"],
  // Walkie-talkie: AAA batteries.
  walkie: ["BATT-001", "LEDT-001", "GOGG-001"],
  // Trains: the other train and small cars.
  train: ["TRAI-001", "TRAI-002", "TCAR-008", "TCAR-009", "TCAR-003"],
  // Light-up toys: LED watches and other light-up toys.
  ledtoy: ["BAND-001", "BAND-002", "LEDT-001", "BUBB-001", "SPIN-001"],
  // LED watches: the other LED watch and light-up toys.
  band: ["BAND-002", "BAND-001", "LEDT-001", "KEYC-001"],
  // Spinner tops: fidget spinners and small toys.
  spinner: ["SPIN-001", "FIDG-001", "RUBY-001", "TCAR-003"],
  // Bubble gun: outdoor play: bubble sling bag, goggles, fan.
  bubble: ["BUB-001", "GOGG-001", "LEDT-001", "MINI-001"],
  // Goggles: hand fan, cap fan and a kids bottle for outdoor/summer.
  goggles: ["MINI-001", "MINI-002", "BOTT-021", "BUBB-001"],
  // Mini fans: goggles and a bottle for summer/travel.
  fan: ["GOGG-001", "BOTT-011", "MINI-002", "MINI-001", "BOTT-021"],
  // Magic and activity books: other activity books and crayons.
  magicbook: ["WATE-001", "DIAM-001", "STIC-001", "CRAY-001"],
  // Kaleidoscope: other classic toys.
  kaleido: ["KIDS-005", "SPRI-001", "RUBY-001", "MAGI-001"],
  // Money banks: coin pouch and the other bank.
  moneybank: ["COIN-001", "KIDD-001", "MONE-001", "WML-002"],
  // Lamps: a clock, a photo frame and other lamps for the room.
  lamp: ["HOME-001", "PHOT-001", "LAMP-002", "HOME-004", "HOME-002"],
  // Clock: night lamp and frames for the room.
  clock: ["HOME-004", "PHOT-001", "LAMP-001", "PHOT-015"],
  // Photo frames: bought as gifts, so a gift bag and wish tag, plus a crystal or night lamp.
  frame: ["PACK-002", "TAGS-001", "LAMP-002", "HOME-004"],
  // Wall frames: the other wall frame size and a clock.
  wallframe: ["PHOT-014", "PHOT-015", "HOME-001", "LAMP-002"],
  // Kids toothbrush: nail cutter, soap tubes, spoon set.
  toothbrush: ["NAIL-001", "LUNCH-011", "SOAP-001", "BOTT-021"],
  // Dashboard idols: a metal car keychain and the other dashboard idols.
  idol: ["KEYC-011", "IDOL-002", "IDOL-003", "IDOL-004", "WAL-001"],
};

/** SKU prefix → group, for every product in that category. */
const BY_PREFIX: Record<string, string> = {
  "ARTS": "art",
  "BACK": "backpack",
  "BAND": "band",
  "BATT": "walkie",
  "BIKE": "car",
  "BOOK": "bookcover",
  "BORD": "boardgame",
  "BOTT": "stanley",
  "BOW": "womensbag",
  "BRAC": "bracelet",
  "BRN": "coinpouch",
  "BROW": "returngift",
  "BUB": "kidsbag",
  "BUBB": "bubble",
  "CARD": "cards",
  "CHAI": "chain",
  "CHAR": "charm",
  "CLAW": "claw",
  "CLAY": "clay",
  "CLUT": "claw",
  "COIN": "coinpouch",
  "COMB": "comb",
  "CRAY": "art",
  "DIAM": "colourbook",
  "DIARY": "diary",
  "DISN": "pencils",
  "EARR": "ethnicear",
  "EMB": "womensbag",
  "ERAS": "eraser",
  "FIDG": "fidget",
  "FILE": "file",
  "FING": "ring",
  "GIFT": "kit",
  "GLAS": "glass",
  "GLASS": "glass",
  "GLI": "kidsbag",
  "GOGG": "goggles",
  "GOLD": "cards",
  "GPEN": "pens",
  "HAIR": "hairpin",
  "HAIRT": "hairtie",
  "HAMP": "hamper",
  "HEL": "coinpouch",
  "HIGH": "highlighter",
  "HOME": "lamp",
  "IDOL": "idol",
  "JELL": "womensbag",
  "JUT": "returngift",
  "JWE": "jewelbox",
  "KAJA": "kajal",
  "KELA": "kaleido",
  "KEYC": "keychain",
  "KIDD": "moneybank",
  "KIDS": "learning",
  "KOR": "womensbag",
  "KORE": "jutebag",
  "KOREA": "jutebag",
  "KPOP": "kidsbag",
  "LAMP": "lamp",
  "LCDP": "lcd",
  "LEDT": "ledtoy",
  "LUNC": "lunchbag",
  "LUNCH": "lunchbox",
  "MAGI": "magicbook",
  "MAGN": "pencilbox",
  "MET": "pouch",
  "MINI": "fan",
  "MIRR": "mirror",
  "MONE": "moneybank",
  "NAIL": "nail",
  "NECK": "necklace",
  "PACK": "packaging",
  "PART": "party",
  "PENB": "pencilbox",
  "PENC": "pencilbox",
  "PENCI": "pencils",
  "PENS": "pens",
  "PHOT": "frame",
  "POT": "potli",
  "POUC": "pencilbox",
  "POUCH": "pouch",
  "PUSH": "pencils",
  "PUZZ": "boardgame",
  "REC": "womensbag",
  "ROU": "womensbag",
  "RUBY": "boardgame",
  "SCAL": "scale",
  "SHAR": "sharpener",
  "SKET": "art",
  "SOAP": "soap",
  "SPIN": "spinner",
  "SPRI": "fidget",
  "SQUI": "squishy",
  "STAT": "kit",
  "STIC": "stickers",
  "SUNF": "jutebag",
  "SWK": "suitcase",
  "TAGS": "tags",
  "TCAR": "car",
  "TRAD": "blouse",
  "TRAI": "train",
  "UNOC": "uno",
  "WAL": "adultwallet",
  "WATE": "colourbook",
  "WML": "wallet",
  "ZIPP": "zippouch",
};

/** Products whose pairings differ from the rest of their category. */
const BY_SKU: Record<string, string> = {
  "BOTT-001": "kidsbottle", // Ice Cream Sipper Bottle
  "BOTT-002": "kidsbottle", // Marvel / Disney Sipper Bottle
  "BOTT-003": "kidsbottle", // Panda Sipper Bottle
  "BOTT-005": "kidsbottle", // Cake Bear Sipper Bottle
  "BOTT-006": "kidsbottle", // Animal Sipper Bottle
  "BOTT-010": "kidsbottle", // Toony Tumbler - Big
  "BOTT-011": "gym", // Sports Vacuum Bottle 660 ml
  "BOTT-013": "charm", // Cartoon Straw Cap - [for Tumblers]
  "BOTT-014": "adultbottle", // Double Vacuum Pot - 500 ml
  "BOTT-015": "adultbottle", // Classic Steel Bottle
  "BOTT-017": "adultbottle", // Cherry Vacuum Bottle
  "BOTT-018": "adultbottle", // A4 Korean Steel Bottle 950 ml
  "BOTT-019": "adultbottle", // KU97 Printed Bottle 710 ml
  "BOTT-020": "adultbottle", // A10 Korean Steel Bottle 600 ml
  "BOTT-021": "kidsbottle", // Kawaii Straw Sipper Insulated Bottle
  "BOTT-022": "kidsbottle", // A18 950 ml - Hello kitty bottle
  "BOTT-024": "kidsbottle", // Zootopia Bottle 450ml
  "BOTT-026": "kidsbottle", // Tom & Jerry Bottle 200ml
  "BOTT-028": "adultbottle", // New Flower Print Bottle
  "BOTT-029": "transit", // Stanley 510ml - Transit mug
  "BOTT-030": "gym", // GYM Shaker bottle
  "EARR-004": "studear", // Silver floral CZ Stone Earrings
  "EARR-005": "studear", // Petal CZ Stud Earrings
  "EARR-015": "studear", // Geometric Crystal Hoops
  "EARR-017": "studear", // Gemstone Halo Earrings
  "EARR-026": "cuteear", // Pearl Earrings
  "EARR-027": "cuteear", // Ice Cream Earrings
  "EARR-028": "cuteear", // Bow Pearl Earrings
  "EARR-029": "studear", // Silver Plated Diamond Earrings
  "EARR-030": "cuteear", // Butterfly Rosegold Earrings
  "EARR-031": "cuteear", // Korean Flower Earring
  "HAIR-001": "blouse", // Leaf Shape saree pin
  "HAIRT-005": "jasmine", // Big Jasmine - Hair Ties
  "HAIRT-006": "jasmine", // Small Jasmine - Hair Ties
  "HOME-001": "clock", // Cycle Clock
  "HOME-003": "toothbrush", // Zootopia Toothbrush
  "KIDS-003": "boardgame", // Magnetic Chess Board
  "KIDS-005": "kaleido", // Kaleidoscope (Big)
  "LUNCH-002": "spoon", // Marvel Spoon Cutlery
  "LUNCH-003": "flask", // Vacuum Flask (Adult)
  "LUNCH-004": "flask", // Printed Vacuum Flask
  "LUNCH-005": "flask", // Pastel Vacuum Flask
  "LUNCH-008": "breakfast", // Cute Breakfast Cup
  "LUNCH-010": "spoon", // K-pop Spoon Set (Big)
  "LUNCH-011": "spoon", // Cartoon Spoon Set
  "LUNCH-012": "spoon", // K - POP Spoon Set [Big]
  "LUNCH-014": "spoon", // Mini Kids Lunch Box - [Without Spoon]
  "NECK-021": "ethnicneck", // Gold Ethnic Long Necklace
  "NECK-022": "ethnicneck", // Pink Stone Leaf Design Necklace
  "NECK-023": "ethnicneck", // Silver Leaf Cascade Necklace
  "NECK-025": "ethnicneck", // Royal Pink Stone Ethnic Jewellery
  "PHOT-014": "wallframe", // 12 * 18 Scenery Wall frames
  "PHOT-015": "wallframe", // 12 * 12 Scenery Wall frames
  "ROU-002": "tags", // Thank you paper bag
  "SPIN-002": "pencils", // DIY Pen Stand - Kids
  "TCAR-001": "rccar", // RC F1 Car
};

/** The candidate SKUs for one product, most relevant first, or [] when none are set. */
export function pairCandidates(sku: string): readonly string[] {
  const key = sku.toUpperCase();
  const group = BY_SKU[key] ?? BY_PREFIX[key.split("-")[0]];
  return (group && PAIR_GROUPS[group]) || [];
}
