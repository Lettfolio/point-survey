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
  { key: 'epc',   label: 'EPC (E or above to let)' , months: 120 },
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
