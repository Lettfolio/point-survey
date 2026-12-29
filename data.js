// Templates: room types, photo prompts, works items, utilities, checklists.
// Rates are rough Liverpool 2026 guide prices for planning only. Edit them in Settings.

export const ROOM_TYPES = {
  hall:     { label: 'Hall / stairs', prompts: ['From front door', 'Towards stairs', 'Ceiling and stairs underside', 'Floor'] },
  living:   { label: 'Reception / living', prompts: ['Wide from doorway', 'Opposite corner', 'Window wall', 'Fireplace / chimney breast', 'Ceiling', 'Floor'] },
  kitchen:  { label: 'Kitchen', prompts: ['Wide from doorway', 'Opposite corner', 'Worktops and units', 'Boiler / appliances', 'Ceiling', 'Floor'] },
  bathroom: { label: 'Bathroom', prompts: ['Wide from doorway', 'Bath / shower', 'WC and basin', 'Window / extractor', 'Ceiling (mould?)', 'Floor'] },
  bedroom:  { label: 'Bedroom', prompts: ['Wide from doorway', 'Opposite corner', 'Window wall', 'Ceiling', 'Floor'] },
  landing:  { label: 'Landing', prompts: ['Wide view', 'Loft hatch', 'Ceiling'] },
  utility:  { label: 'Utility / store', prompts: ['Wide view', 'Floor', 'Ceiling'] },
  external: { label: 'External / yard', prompts: ['Front elevation', 'Rear elevation', 'Roof (front)', 'Roof (rear)', 'Gutters and downpipes', 'Rear offshoot: roof and walls', 'Yard / boundary walls'] },
  cellar:   { label: 'Cellar', prompts: ['Wide view', 'Walls (damp, tide marks)', 'Floor joists from below', 'Steps and headroom', 'Meters or fuse board'] },
  loft:     { label: 'Loft', prompts: ['Underside of roof (daylight?)', 'Insulation', 'Party walls', 'Water tank'] },
  other:    { label: 'Other', prompts: ['Wide view', 'Opposite corner'] },
};

// Typical Liverpool 2-up-2-down terrace starter layout.
export const TERRACE_PRESET = [
  ['Hall', 'hall', 'Ground'], ['Front reception', 'living', 'Ground'], ['Rear reception', 'living', 'Ground'],
  ['Kitchen', 'kitchen', 'Ground'], ['Landing', 'landing', 'First'], ['Bedroom 1', 'bedroom', 'First'],
  ['Bedroom 2', 'bedroom', 'First'], ['Bathroom', 'bathroom', 'First'], ['Exterior and yard', 'external', 'External'],
];

// q: how quantity is derived from room dims. floor=m² floor, walls=m² wall (less 15% openings), wc=walls+ceiling, perim=m, each=1
export const WORK_ITEMS = [
  // Room items
  { key: 'strip',    desc: 'Strip out and clear',                      unit: 'm²', q: 'floor', rate: 10,   trade: 'Labour',     scope: 'room' },
  { key: 'hackoff',  desc: 'Hack off and replaster walls',             unit: 'm²', q: 'walls', rate: 40,   trade: 'Plasterer',  scope: 'room' },
  { key: 'skimw',    desc: 'Skim walls',                                unit: 'm²', q: 'walls', rate: 14,   trade: 'Plasterer',  scope: 'room' },
  { key: 'ceilpb',   desc: 'Overboard and skim ceiling',               unit: 'm²', q: 'floor', rate: 32,   trade: 'Plasterer',  scope: 'room' },
  { key: 'skimc',    desc: 'Skim ceiling',                              unit: 'm²', q: 'floor', rate: 15,   trade: 'Plasterer',  scope: 'room' },
  { key: 'paint',    desc: 'Mist coat and paint walls and ceiling',    unit: 'm²', q: 'wc',    rate: 7,    trade: 'Decorator',  scope: 'room' },
  { key: 'carpet',   desc: 'Carpet and underlay',                      unit: 'm²', q: 'floor', rate: 24,   trade: 'Flooring',   scope: 'room' },
  { key: 'lvt',      desc: 'LVT / vinyl flooring',                     unit: 'm²', q: 'floor', rate: 32,   trade: 'Flooring',   scope: 'room' },
  { key: 'subfloor', desc: 'Replace / repair floorboards',             unit: 'm²', q: 'floor', rate: 35,   trade: 'Joiner',     scope: 'room' },
  { key: 'skirting', desc: 'Skirting and architrave',                  unit: 'm',  q: 'perim', rate: 14,   trade: 'Joiner',     scope: 'room' },
  { key: 'door',     desc: 'Internal door, hung with furniture',       unit: 'each', q: 'each', rate: 220, trade: 'Joiner',     scope: 'room' },
  { key: 'window',   desc: 'Replace uPVC double-glazed window',        unit: 'each', q: 'each', rate: 550, trade: 'Windows',    scope: 'room' },
  { key: 'baywin',   desc: 'Replace uPVC bay window (3 or 5 panes)',   unit: 'each', q: 'each', rate: 1500, trade: 'Windows',   scope: 'room' },
  { key: 'towelrail',desc: 'Heated towel rail',                        unit: 'each', q: 'each', rate: 180, trade: 'Heating',    scope: 'room' },
  { key: 'stairc',   desc: 'Stair carpet and rods / grippers',         unit: 'item', q: 'each', rate: 380, trade: 'Flooring',   scope: 'room' },
  { key: 'handrail', desc: 'Stair handrail (to Building Regs height)', unit: 'item', q: 'each', rate: 160, trade: 'Joiner',     scope: 'room' },
  { key: 'rad',      desc: 'Radiator with TRV',                        unit: 'each', q: 'each', rate: 280, trade: 'Heating',    scope: 'room' },
  { key: 'socket',   desc: 'Additional double socket',                 unit: 'each', q: 'each', rate: 75,  trade: 'Electrician', scope: 'room' },
  { key: 'light',    desc: 'Light point / LED downlights',             unit: 'each', q: 'each', rate: 65,  trade: 'Electrician', scope: 'room' },
  { key: 'alarm',    desc: 'Mains interlinked smoke / heat alarm',     unit: 'each', q: 'each', rate: 70,  trade: 'Electrician', scope: 'room' },
  { key: 'damp',     desc: 'DPC injection with 1 m replaster, per metre of damp wall', unit: 'm', q: 'manual', rate: 85,  trade: 'Damp',       scope: 'room' },
  { key: 'kitchen',  desc: 'Kitchen supply and fit',                   unit: 'each', q: 'each', rate: 4500, trade: 'Kitchen',   scope: 'room' },
  { key: 'bathroom', desc: 'Bathroom supply and fit',                  unit: 'each', q: 'each', rate: 3800, trade: 'Plumber',   scope: 'room' },
  { key: 'ripkitchen', desc: 'Remove existing kitchen and clear away', unit: 'each', q: 'each', rate: 350, trade: 'Labour',    scope: 'room' }, // our own estimate: no published range found
  { key: 'ripbath',  desc: 'Remove existing bathroom suite and clear away', unit: 'each', q: 'each', rate: 450, trade: 'Labour', scope: 'room' }, // MyJobQuote £300 to £800
  { key: 'gloss',    desc: 'Gloss skirting, architrave and doors',     unit: 'm',  q: 'perim', rate: 10,   trade: 'Decorator',  scope: 'room' }, // £8 to £12 a metre
  { key: 'tiling',   desc: 'Wall tiling',                              unit: 'm²', q: 'manual', rate: 45,  trade: 'Tiler',      scope: 'room' },
  { key: 'fan',      desc: 'Extractor fan',                            unit: 'each', q: 'each', rate: 180, trade: 'Electrician', scope: 'room' },
  { key: 'custom',   desc: 'Custom item',                              unit: 'item', q: 'each', rate: 0,   trade: '',           scope: 'any' },
  // Whole house
  { key: 'rewire',   desc: 'Full rewire including new consumer unit',  unit: 'item', q: 'each', rate: 4800, trade: 'Electrician', scope: 'house' },
  { key: 'cu',       desc: 'New consumer unit only',                   unit: 'item', q: 'each', rate: 675,  trade: 'Electrician', scope: 'house' },
  { key: 'boiler',   desc: 'Combi boiler supply and fit',              unit: 'item', q: 'each', rate: 2800, trade: 'Heating',     scope: 'house' },
  { key: 'ch',       desc: 'Central heating pipework (full system)',   unit: 'item', q: 'each', rate: 2000, trade: 'Heating',     scope: 'house' },
  { key: 'roof',     desc: 'Roof repairs (slates, flashing, ridge)',   unit: 'item', q: 'each', rate: 1500, trade: 'Roofer',      scope: 'house' },
  { key: 'gutters',  desc: 'Gutters and downpipes',                    unit: 'item', q: 'each', rate: 600,  trade: 'Roofer',      scope: 'house' },
  { key: 'frontdoor',desc: 'Composite front door',                     unit: 'item', q: 'each', rate: 1100, trade: 'Windows',     scope: 'house' },
  { key: 'backdoor', desc: 'uPVC rear door',                           unit: 'item', q: 'each', rate: 750,  trade: 'Windows',     scope: 'house' },
  { key: 'skip',     desc: 'Skips and waste removal',                  unit: 'each', q: 'each', rate: 320,  trade: 'Labour',      scope: 'house' },
  { key: 'clear',    desc: 'House clearance',                          unit: 'item', q: 'each', rate: 600,  trade: 'Labour',      scope: 'house' },
  { key: 'yard',     desc: 'Yard / boundary wall repairs',             unit: 'item', q: 'each', rate: 800,  trade: 'Builder',     scope: 'house' },
  // Outside the house (offered in the Exterior room and under Whole house)
  { key: 'scaffold', desc: 'Scaffold to one elevation',                unit: 'each', q: 'each', rate: 900,  trade: 'Scaffolder',  scope: 'ext' },
  { key: 'chimney',  desc: 'Chimney stack: repoint, rebed or cap pots (access is its own line)', unit: 'item', q: 'each', rate: 750, trade: 'Roofer',      scope: 'ext' },
  { key: 'chimaccess', desc: 'Chimney access: scaffold, or a tower and roof ladder (leave out if scaffold is already up)', unit: 'item', q: 'each', rate: 800, trade: 'Scaffolder', scope: 'ext' }, // v57.1: £600–£1,000 on a Liverpool terrace before any work on the stack
  { key: 'flashing', desc: 'Renew lead flashings',                     unit: 'item', q: 'each', rate: 450,  trade: 'Roofer',      scope: 'ext' },
  { key: 'reroof',   desc: 'Strip and re-slate main roof',             unit: 'm²', q: 'manual', rate: 95,  trade: 'Roofer',      scope: 'ext' },
  { key: 'flatroof', desc: 'Rear extension flat roof (GRP)',           unit: 'm²', q: 'manual', rate: 110, trade: 'Roofer',      scope: 'ext' },
  { key: 'castgut',  desc: 'Replace cast-iron gutter with uPVC',       unit: 'm',  q: 'manual', rate: 40,  trade: 'Roofer',      scope: 'ext' },
  { key: 'repoint',  desc: 'Repoint brickwork (lime mortar)',          unit: 'm²', q: 'manual', rate: 60,  trade: 'Builder',     scope: 'ext' },
  { key: 'lintel',   desc: 'Replace lintel over opening',              unit: 'each', q: 'each', rate: 450, trade: 'Builder',     scope: 'ext' },
  { key: 'ground',   desc: 'Lower ground level, clear airbricks',      unit: 'item', q: 'each', rate: 400,  trade: 'Builder',     scope: 'ext' },
  { key: 'render',   desc: 'Front wall / render repairs',              unit: 'm²', q: 'manual', rate: 55,  trade: 'Builder',     scope: 'ext' },
  { key: 'loftins',  desc: 'Loft insulation to 270mm',                 unit: 'item', q: 'each', rate: 450,  trade: 'Labour',      scope: 'house' },
  { key: 'asbestos', desc: 'Asbestos test (samples of artex, tiles, boards)', unit: 'item', q: 'each', rate: 250, trade: 'Surveyor', scope: 'house' },
  { key: 'asbsurvey', desc: 'Refurbishment and demolition asbestos survey (UKAS-accredited, before strip-out)', unit: 'item', q: 'each', rate: 400, trade: 'Surveyor', scope: 'house' }, // v57: the client arranges this, not the builder
  { key: 'coalarm',  desc: 'CO alarm by each gas appliance',           unit: 'each', q: 'manual', rate: 45, trade: 'Electrician', scope: 'house' },
  { key: 'eicr',     desc: 'EICR certificate',                         unit: 'item', q: 'each', rate: 150,  trade: 'Electrician', scope: 'house' },
  { key: 'gsc',      desc: 'Gas safety certificate',                   unit: 'item', q: 'each', rate: 70,   trade: 'Heating',     scope: 'house' },
  { key: 'epc',      desc: 'EPC',                                      unit: 'item', q: 'each', rate: 85,   trade: 'Assessor',    scope: 'house' },
  { key: 'clean',    desc: 'Builders clean',                           unit: 'item', q: 'each', rate: 250,  trade: 'Cleaner',     scope: 'house' },
  // v55: lines most Liverpool terrace jobs need (surveyor review, Dec 2026)
  { key: 'makegood', desc: 'Make good after rewire (chase and patch plaster)', unit: 'item', q: 'each', rate: 650, trade: 'Plasterer', scope: 'house' },
  { key: 'stairpl',  desc: 'Stairwell walls: plaster at double height, with tower', unit: 'item', q: 'each', rate: 900, trade: 'Plasterer', scope: 'house' },
  { key: 'fd30',     desc: 'FD30 fire door, hung with closer',         unit: 'each', q: 'each', rate: 420, trade: 'Joiner',      scope: 'room' },
  { key: 'eshower',  desc: 'Electric shower, with its own circuit',    unit: 'item', q: 'each', rate: 650, trade: 'Electrician', scope: 'room' },
  { key: 'cylinder', desc: 'Remove old cylinder and loft tank, cap off', unit: 'item', q: 'each', rate: 350, trade: 'Plumber',  scope: 'house' },
  { key: 'offshoot', desc: 'Rear offshoot roof: strip and re-cover',   unit: 'item', q: 'each', rate: 2400, trade: 'Roofer',     scope: 'ext' },
  { key: 'alleygate',desc: 'Alley gate or front boundary wall and gate', unit: 'item', q: 'each', rate: 750, trade: 'Builder',   scope: 'ext' },
  { key: 'skippermit', desc: 'Skip permit on the highway (council)',   unit: 'each', q: 'each', rate: 60,  trade: 'Labour',      scope: 'house' },
  { key: 'bcfee',    desc: 'Building Control fee',                     unit: 'item', q: 'each', rate: 600, trade: 'Council',     scope: 'house' },
  { key: 'mould',    desc: 'Mould wash and stain block',               unit: 'm²', q: 'wc',    rate: 6,   trade: 'Decorator',   scope: 'room' },
  { key: 'licfee',   desc: 'Selective licence fee (council)',          unit: 'item', q: 'each', rate: 750, trade: 'Council',     scope: 'house' },
];
// v55: what a house is, for the checks that apply to it (surveyor review). None set: everything shows as before
export const AGE_BANDS = [['pre1919', 'Before 1919'], ['1919', '1919 to 1944'], ['1945', '1945 to 1979'], ['1980', '1980 to 1999'], ['2000', '2000 or later']];
export const HOUSE_TYPES = [['mid', 'Mid terrace'], ['end', 'End terrace'], ['semi', 'Semi-detached'], ['detached', 'Detached'], ['flat', 'Flat'], ['other', 'Other']];
export const WALL_TYPES = [['solid', 'Solid brick or stone'], ['cavity', 'Cavity'], ['timber', 'Timber or system built'], ['unknown', "Don't know"]];

export const UTILITY_TYPES = [
  { key: 'stopcock', label: 'Internal stopcock', meter: false },
  { key: 'extstop',  label: 'External stop tap', meter: false },
  { key: 'water',    label: 'Water meter', meter: true },
  { key: 'gasmeter', label: 'Gas meter', meter: true },
  { key: 'gasecv',   label: 'Gas emergency control valve', meter: false },
  { key: 'elecmeter',label: 'Electricity meter', meter: true },
  { key: 'cu',       label: 'Consumer unit / fuse board', meter: false },
  { key: 'boiler',   label: 'Boiler', meter: false },
  { key: 'hwc',      label: 'Hot water cylinder / tank', meter: false },
  { key: 'loft',     label: 'Loft hatch', meter: false },
  { key: 'drain',    label: 'Drains / manhole', meter: false },
  { key: 'alarms',   label: 'Smoke / CO alarms', meter: false },
];

export const VIEWING_CHECKS = [
  ['Structure', ['Roof line straight, no missing slates', 'Chimney stack and flashing sound', 'Cracks in brickwork / over openings', 'Pointing condition', 'Bowing walls or floors', 'Party walls / neighbours condition']],
  ['Damp and timber', ['Rising damp tide marks', 'Penetrating damp / staining', 'Condensation and mould', 'Bouncy or rotten floors', 'Woodworm / dry rot signs', 'Airbricks clear']],
  ['Services', ['Boiler age and make noted', 'Consumer unit type (RCD? old fuse wire?)', 'Lead or old galvanised pipework', 'Gas meter location', 'Water pressure at taps', 'Drains run freely']],
  ['Windows and doors', ['Window condition (uPVC / timber / single glazed)', 'Front and rear door security', 'Fire escape windows in bedrooms']],
  ['Lettability', ['Bedroom sizes OK', 'Bathroom location (upstairs?)', 'Kitchen space for appliances', 'Parking / street feel', 'Outside space', 'Broadband / mobile signal']],
  ['Legal and other', ['Selective licence area', 'Rentcharge / ground rent', 'Council notices / works in default', 'Japanese knotweed', 'Asbestos suspects (artex, tiles, boards)', 'Signs of illegal occupation / squatting']],
  // v55: the classic Liverpool terrace defects. Shown once the house's age is set, each where its age and walls fit (CHECK_WHEN in app.js)
  ['Older houses', ['Chimney breast removed below without support', 'Rear offshoot: roof, walls, crack where it joins', 'Ground level outside at or above the damp course', 'Lath and plaster ceilings sagging or cracked', 'Loft party wall fire-stopped', 'Cellar: damp, joist ends', 'Flat roof age and condition', 'Wall ties (cavity walls)', 'Meter tails and main earthing', 'Stair headroom and winders']]
];

export const COMPLIANCE = [
  { key: 'gsc',   label: 'Gas safety certificate (annual)' , months: 12 },
  { key: 'eicr',  label: 'EICR (every 5 years)' , months: 60 },
  { key: 'epc',   label: 'EPC (every 10 years)' , months: 120 },
  { key: 'alarms',label: 'Smoke alarm each storey, CO alarm by fixed combustion appliances' },
  { key: 'licence', label: 'Selective licence granted (if in a licensing area)', months: 60 },
  { key: 'legionella', label: 'Legionella risk assessment' },
  { key: 'damp',  label: 'Damp and mould: no hazards (HHSRS)' },
  { key: 'fire',  label: 'Escape windows / fire doors where needed' },
  { key: 'ins',   label: 'Landlord / unoccupied buildings insurance' },
  { key: 'deposit', label: 'Deposit protected within 30 days, prescribed information given' },
  { key: 'prs', label: 'Registered on the landlord register (Renters\' Rights Act)' },
  { key: 'ctaxacc', label: 'Council tax account set up (empty-home charges checked)' },
  { key: 'h2r',   label: 'Tenancy paperwork: written terms / information sheet, How to Rent' },
];

// Licensing minimum room sizes (England, HMO standards, often used as a guide for single lets)
export const ROOM_MIN = { single: 6.51, double: 10.22 };

// v58: every sentence in the app that states a legal duty, deadline or penalty about letting has a line here: the country, what the source says, its address and the
// day it was read. Those were read through a page reader that often serves a saved copy (note), so the screens say "check GOV.UK" or "check GOV.WALES" as well.
// words: how the app puts it. test/v58.test.cjs reads every piece of text in app.js and data.js, and fails on a "must", "due", "deadline", "fine" or "penalty" that is
// neither here nor on its list of things that aren't law. Dates are worked out from what was typed, never written into a sentence
const READ = '2026-12-24', ENG = 'England', WAL = 'Wales', BOTH = 'England and Wales', PI30 = ['https://www.legislation.gov.uk/ukpga/2004/34/section/213', 'https://www.legislation.gov.uk/anaw/2016/1/section/45'];
export const LEGAL = {
  deposit: { country: BOTH, says: 'The deposit is protected in an approved scheme, and the prescribed information given, within 30 days beginning with the day it was received', source: PI30, read: READ, note: 'Housing Act 2004 s.213(3), (6)(b), copy of 22 Dec 2026. Renting Homes (Wales) Act 2016 s.45(2), version of 1 May 2026',
    words: ["deposit must go into an approved scheme within 30 days, counting the day you received it, and the tenant must be given the details", 'the information is due within 30 days of that', 'date the deposit was received to see the deadline', 'date it was received to see the deadline', 'after the deadline of', 'deadline was', 'It was due by'] },
  depositOther: { country: ENG, says: 'The prescribed information also goes to anybody who paid the deposit on behalf of the tenant', source: ['https://www.legislation.gov.uk/ukpga/2004/34/section/213'], read: '2026-12-29', note: 'Housing Act 2004 s.213(5), (6), (10)', words: ['they must be given it too'] },
  depositClaim: { country: ENG, says: 'A tenant can claim one to three times the deposit, for late protection or late information, even once it is protected', source: ['https://www.legislation.gov.uk/ukpga/2004/34/section/214'], read: READ, note: 'Housing Act 2004 s.214(1), (4), copy of 21 Dec 2026', words: ['one to three times the deposit'] },
  depositClaimWales: { country: WAL, says: 'The contract holder may be able to claim compensation. No amount is given: Schedule 5 has only been read as first enacted', source: ['https://www.legislation.gov.uk/anaw/2016/1/section/45'], read: READ, words: ['the contract holder may be able to claim compensation'] },
  writtenInfo: { country: ENG, says: 'Written information about the tenancy is given before it is signed or agreed', source: ['https://www.gov.uk/guidance/renting-out-your-property-guidance-for-landlords-and-letting-agents/tenancy-agreements-written-information-for-your-tenant'], read: READ, note: 'GOV.UK, last updated 20 Oct 2026', words: ['GOV.UK says the tenant must have it before the tenancy is'] },
  statementWales: { country: WAL, says: 'The written statement of the occupation contract is given within 14 days starting with the occupation date. Late can mean compensation', source: ['https://www.gov.wales/renting-homes-checklist-landlords-and-tenants-html', 'https://www.gov.wales/standard-occupation-contracts-guidance-html'], read: READ,
    words: ['14 days counting the occupation date', 'within 14 days of the occupation date', 'it was due by', 'after it was due by', 'written statement of the occupation contract due', 'It is due within', 'Check the deadline on GOV.WALES', 'Was due', 'Due by', 'due by', 'was due', 'due'] },
  statementWalesConverted: { country: WAL, from: '2022-12-01', by: '2023-05-31', says: 'A contract that was already running on 1 December 2022 was converted that day. Its written statement was given by 31 May 2023', source: ['https://www.gov.wales/renting-homes-checklist-landlords-and-tenants-html'], read: READ, note: 'The checklist gives the same day for form RHW2 on these contracts',
    words: ['for a contract that began before 1 December 2022'] },
  eicrWalesConverted: { country: WAL, on: '2023-12-01', by: '2023-12-14', says: 'For a contract converted on 1 December 2022, the electrical report is given within 14 days starting 12 months after the conversion. A later inspection has 14 days of its own', source: ['https://www.legislation.gov.uk/wsi/2022/6/data.html', 'https://www.gov.wales/renting-homes-checklist-landlords-and-tenants-html'], read: READ, note: 'SI 2022/6 reg 7(4), (5), copy of 4 Dec 2026. GOV.WALES says within 14 days of 30 November 2023: the same last day', words: ['It was due by …'] },
  eicrWales: { country: WAL, says: 'The electrical report is given within 14 days starting with the occupation date, or with the day of an inspection done after it', source: ['https://www.legislation.gov.uk/wsi/2022/6/data.html'], read: READ, note: 'SI 2022/6 reg 6(3), (4), copy of 4 Dec 2026', words: ['is more than 14 days after the …'] },
  smokeWales: { country: WAL, says: 'A smoke alarm on each storey, connected to the mains and linked to the others. Heat alarms are not mentioned', source: ['https://www.legislation.gov.uk/wsi/2022/6/data.html'], read: READ, note: 'SI 2022/6 reg 5(1), copy of 4 Dec 2026', words: ['Each storey must have one', 'Mains-wired, linked smoke alarm each storey'] },
  coWales: { country: WAL, says: 'A carbon monoxide alarm in each room with a gas, oil-fired or solid-fuel appliance. Portable ones run from a cylinder, and ones the contract holder can take away, are left out; cookers are not', source: ['https://www.legislation.gov.uk/wsi/2022/6/data.html'], read: READ, note: 'SI 2022/6 reg 5(2), (5), copy of 4 Dec 2026', words: ['CO alarm in each room with a gas, oil or solid-fuel appliance'] },
  gas: { country: BOTH, says: 'The gas safety record is given to a new tenant before they move in', source: ['https://www.hse.gov.uk/gas/landlords/dealing.htm', 'https://www.gov.wales/renting-homes-checklist-landlords-and-tenants-html'], read: READ, words: ['HSE says the tenant must get a copy', 'These are due before', 'Gas safety certificate due'] },
  gasRenewal: { country: BOTH, days: 28, says: 'A tenant already living there gets a copy of the new gas record within 28 days of the check', source: ['https://www.hse.gov.uk/gas/landlords/dealing.htm', 'https://www.gov.wales/renting-homes-checklist-landlords-and-tenants-html'], read: READ, note: 'HSE copy of 24 Dec 2026', words: ['28 days from the check'] },
  eicr: { country: ENG, says: 'The electrical report is given to a new tenant before they move in, and done at least every five years', source: ['https://www.gov.uk/government/publications/electrical-safety-standards-in-the-private-and-social-rented-sectors-guidance/electrical-safety-standards-in-the-private-and-social-rented-sectors-guidance'], read: READ, words: ['These are due before', 'EICR due (5-yearly)'] },
  eicrRenewal: { country: ENG, days: 28, says: 'A tenant already living there gets a copy of the new electrical report within 28 days of the inspection', source: ['https://www.gov.uk/government/publications/electrical-safety-standards-in-the-private-and-social-rented-sectors-guidance/electrical-safety-standards-in-the-private-and-social-rented-sectors-guidance'], read: READ, note: 'Copy of 24 Dec 2026', words: ['28 days from the inspection'] },
  eicrRenewalWales: { country: WAL, days: 14, says: 'After an inspection during the contract, the report is given within 14 days starting with the day of the inspection', source: ['https://www.legislation.gov.uk/wsi/2022/6/data.html', 'https://www.gov.wales/renting-homes-checklist-landlords-and-tenants-html'], read: READ, note: 'SI 2022/6 reg 6(4), copy of 4 Dec 2026', words: ['14 days counting the inspection'] },
  infoSheet: { country: ENG, from: '2026-03-20', by: '2026-05-31', says: 'A tenant whose tenancy began before 1 May 2026 is given the Information Sheet by 31 May 2026, printed or as the PDF itself. A link to it is not valid', source: ['https://www.gov.uk/government/publications/the-renters-rights-act-information-sheet-2026'], read: READ, note: 'First published 20 Mar 2026. Copy of 21 Dec 2026. It names a fine; the app does not', words: ['GOV.UK says to give the PDF itself or a printed copy, to every tenant named: a link to it is not valid'] },
  rhw2: { country: WAL, days: 14, says: "The notice of the landlord's address (form RHW2) is given within 14 days of the occupation date. For a contract converted on 1 December 2022, by 31 May 2023", from: '2022-12-01', by: '2023-05-31', source: ['https://www.gov.wales/renting-homes-checklist-landlords-and-tenants-html'], read: READ, words: ["Notice of the landlord's address (form RHW2)"] },
  wales2026: { country: WAL, from: '2026-06-01', by: '2026-06-14', says: 'For a contract already running on 1 June 2026, a written statement of the terms the 2026 regulations changed is given by 14 June 2026', source: ['https://www.gov.wales/renting-homes-miscellaneous-amendments-wales-regulations-2026-guidance-landlords-html'], read: READ, note: 'Copy of 23 Dec 2026. It gives no penalty', words: ['Written statement of the June 2026 changes'] },
  epc: { country: BOTH, says: 'An energy performance certificate is valid for 10 years. The lowest rating for a let is not stated in the app', source: ['https://www.gov.uk/buy-sell-your-home/energy-performance-certificates'], read: READ, note: 'Copy of 16 Dec 2026', words: ['every 10 years'] },
  rightToRent: { country: ENG, from: '2016-02-01', says: 'Every adult is checked before the tenancy starts. The scheme covers agreements first made on or after 1 February 2016 (1 December 2014 in Birmingham, Wolverhampton, Dudley, Sandwell and Walsall), so nothing is said of an older one', source: ['https://www.gov.uk/government/publications/landlords-guide-to-right-to-rent-checks/landlords-guide-to-right-to-rent-checks-1-october-2026-accessible'], read: READ, note: 'Copy of 23 Dec 2026', words: ['GOV.UK says you must check that every adult can legally rent here'] },
  rightToRentTimed: { country: ENG, days: 28, says: 'Where permission is time-limited, the check is done no more than 28 days before the tenancy agreement is entered into. Every adult who will live there is checked, named on the agreement or not', source: ['https://www.gov.uk/government/publications/landlords-guide-to-right-to-rent-checks/landlords-guide-to-right-to-rent-checks-1-october-2026-accessible'], read: READ, note: 'Copy of 23 Dec 2026. The app holds the start date, not the day the agreement was made, so it says to check', words: ['GOV.UK says a time-limited check is done no more than 28 days before the tenancy is agreed'] },
  register: { country: ENG, says: 'Each let house is put on the landlord register in the window for its region', source: ['https://www.gov.uk/guidance/register-your-rental-property-service-guidance-for-landlords'], read: READ, note: 'GOV.UK, last updated 15 Dec 2026. Choosing a region fills in the last day of its window, which can be typed over', words: ['Landlord register: renewal due'],
    regions: { 'East Midlands': ['2027-02-15', '2027-05-14'], 'East of England': ['2027-01-15', '2027-04-14'], London: ['2027-07-15', '2027-10-14'], 'North East': ['2027-06-15', '2027-09-14'], 'North West': ['2027-05-15', '2027-08-14'], 'South East': ['2027-03-15', '2027-06-14'], 'South West': ['2027-08-15', '2027-11-14'], 'West Midlands': ['2026-12-15', '2027-03-14'], 'Yorkshire and Humberside': ['2027-04-15', '2027-07-14'] } },
  registerCerts: { country: ENG, says: 'Gas, electrical and energy performance certificates that are missing at registration are given within 28 days of registering', source: ['https://www.gov.uk/guidance/register-your-rental-property-service-guidance-for-landlords'], read: READ, note: 'GOV.UK, last updated 15 Dec 2026', words: ['performance certificates are needed on the register within 28 days of registering'] },
  rentNotice: { country: BOTH, says: "Two months' notice of a rent increase, no more than once a year. England: on Form 4A", source: ['https://www.gov.uk/assured-tenancy-agreements-a-guide-for-landlords/rent-increases', 'https://www.gov.wales/standard-occupation-contracts-guidance-html'], read: READ, words: ['Serve the rent increase notice (Form 4A) by', 'serve the notice of a rent increase by'] },
  depositReturn: { country: ENG, says: 'The deposit goes back within 10 days of both sides agreeing', source: ['https://www.gov.uk/deposit-protection-schemes-and-landlords/at-the-end-of-the-tenancy'], read: READ, words: ['10 days from agreement'] },
  visitNotice: { country: ENG, says: "At least 24 hours' notice before a visit", source: ['https://www.gov.uk/private-renting/your-rights-and-responsibilities'], read: READ, note: 'Copy of 19 Dec 2026', words: ["GOV.UK says at least 24 hours' notice"] },
};
