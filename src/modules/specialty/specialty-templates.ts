import { createHash } from 'node:crypto';
import type {
  SpecialtyCondition,
  SpecialtyFieldDef,
  SpecialtyItem,
  SpecialtyLineItem,
  SpecialtyProduct,
  SpecialtyQuestionnaireForm,
  SpecialtyQuestionnaireItem,
  SpecialtyTable,
  SpecialtyTemplate,
} from '../../shared/index.ts';

// Where each Engineering, Marine and Miscellaneous case starts: the client's formats
// (new-implementation/Engineering (1).xlsx, Marine (1).xlsx and Miscellaneous.xlsx, Dec 2026),
// line by line, every line editable per case. The insured's name, GST number and address come from
// the client master; the policy period and the date quotes are needed by from the case. Where a
// format gives an insurer's answer as a sample (an excess, a premium), the line is kept and the
// answer left for the insurers' quotes.

// ---------------------------------------------------------------------------------------------
// Builders.

/** Lines grouped under a sub-heading (null: none). A line is its label, or [label, value]. */
type Grouped = [string | null, (string | [string, string])[]][];

const lines = (prefix: string, grouped: Grouped, fallback: string | null = null) => {
  let index = 0;
  return grouped.flatMap(([group, rows]) =>
    rows.map((row): SpecialtyLineItem => {
      const [label, proposed] = typeof row === 'string' ? [row, fallback] : row;
      return { id: `${prefix}${(index += 1)}`, group, label, existing: null, proposed };
    }),
  );
};

/** Conditions: a wording, or [heading, wording]. */
const conditions = (grouped: [string | null, (string | [string, string])[]][]) => {
  let index = 0;
  return grouped.flatMap(([group, rows]) =>
    rows.map((row): SpecialtyCondition => {
      const [label, detail] = typeof row === 'string' ? [row, null] : row;
      return { id: `k${(index += 1)}`, group, label, detail, existing: true, proposed: true };
    }),
  );
};

interface ItemRow {
  label: string;
  detail?: string;
  inTotal?: boolean;
}

const items = (grouped: [string | null, (string | ItemRow)[]][]) => {
  let index = 0;
  return grouped.flatMap(([group, rows]) =>
    rows.map((row): SpecialtyItem => {
      const item = typeof row === 'string' ? { label: row } : row;
      return {
        id: `i${(index += 1)}`,
        group,
        label: item.label,
        detail: item.detail ?? null,
        existing: null,
        proposed: null,
        inTotal: item.inTotal ?? true,
      };
    }),
  );
};

const table = (
  id: string,
  title: string,
  columns: string[],
  itemId: string | null,
  valueColumn: number | null = columns.length - 1,
): SpecialtyTable => ({ id, title, columns, rows: [], valueColumn, itemId });

const options = (...labels: string[]) =>
  labels.map((label, index) => ({ id: `o${index + 1}`, label }));

/** A proposal form's id for a question or table: stable while its words are. */
const hashId = (kind: 'q' | 't', form: string, text: string) =>
  kind + createHash('sha1').update(`${form}|${text}`).digest('hex').slice(0, 7);

type FormLine =
  | string
  | { heading: string }
  | { note: string }
  | { sign: string }
  | { table: string; columns: string[]; rows: (string | null)[] }
  | { question: string; prefill: 'insured' | 'business' | 'period' | 'address' };

const form = (key: string, title: string, rows: FormLine[]): SpecialtyQuestionnaireForm => ({
  key,
  title,
  items: rows.map((row): SpecialtyQuestionnaireItem => {
    if (typeof row === 'string') return { kind: 'question', id: hashId('q', key, row), text: row };
    if ('heading' in row) return { kind: 'heading', text: row.heading };
    if ('note' in row) return { kind: 'note', text: row.note };
    if ('sign' in row) return { kind: 'sign', text: row.sign };
    if ('table' in row) {
      return {
        kind: 'table',
        id: hashId('t', key, row.table),
        columns: row.columns,
        rows: row.rows,
      };
    }
    return {
      kind: 'question',
      id: hashId('q', key, row.question),
      text: row.question,
      prefill: row.prefill,
    };
  }),
});

// ---------------------------------------------------------------------------------------------
// Texts the Marine formats share.

const INTEREST_INSURED =
  'Consignment said to contain all types of raw materials, work in progress, samples, semi finished goods, finished goods, capital goods, equipments, tools, spares, stores, consumables & all allied items pertaining to insured business';

const TRANSIT_MODES = [
  'Rail',
  'Road',
  'Air',
  'Sea',
  'Post',
  'Courier',
  'Registered Post Parcel',
  'Coastal Sea Movement',
];

const VOYAGES = [
  'Domestic Sales - From Anywhere in India to Anywhere in India',
  'Export Sales - From Anywhere in India to Anywhere in the world',
  'Domestic Purchase - From Anywhere in India to Anywhere in India',
  'Import Purchase - From Anywhere in the world to Anywhere in India',
  'Inter Job Order movement/processing - From Anywhere in India to Anywhere in the world & Vice versa',
  'Inter factory/Godown/Warehouse/Depot Movement - Within India',
  'Exhibition Cover - Within India',
  'High Sea Sale - From Anywhere in India to Anywhere in the world & Vice versa',
  'Return Consignments: Anywhere in India/World to Anywhere in India',
  'Initial sample unit sent from insured premises to customer place for testing & Vice versa',
  'With Loading and Unloading cover on Warehouse to Warehouse basis',
];

const SUM_INSURED_BASES = [
  'Inland - Sales / Purchase - Invoice value + Freight charges if any + 10%',
  'Inland - Job workers: Cost of goods + value additions if any (documentary proof needs to be submitted) + 10%',
  'Inland - Stock Transfer / Interdepot movement: Stock transfer value + 10%',
  'Inland - Inter-Unit Transfers: Stock transfer value + 10%',
  'Inland - Exhibition Movements - Goods value + value addition if any + 10%',
  'Export Sales: Invoice value + Freight charges if any + 10%',
  'Import Purchase: Invoice value + Freight charges if any + Duty at actuals + 10%',
  'Used/Second hand items: Depreciated Market value',
  'Sample Movements: Inland / Export / Import: Stock transfer value + 10%',
  '(Uplifts exceeding these percentages to be referred to the insurance company)',
];

const MARINE_COVERAGES = [
  'New items: ICC-A + WSRCC for Export / Import; Inland: ITC A + SRCC for Inland',
  'Tail end risk, return items, used items at ICC B + WSRCC for Export / Import and ITC B + SRCC + TPND for Inland',
  'Exhibition only Inland: Transit onwards - ITC A + SRCC & Return Transit - ITC B + SRCC + TPND',
];

const marineFields = (specific: boolean): SpecialtyFieldDef[] => [
  {
    key: 'interestInsured',
    label: 'Interest insured',
    kind: 'textarea',
    required: true,
    default: specific ? 'Consignment said to contain as per invoice no ' : INTEREST_INSURED,
  },
  {
    key: 'transitModes',
    label: specific ? 'Conveyance' : 'Mode of transit',
    kind: 'multi',
    options: TRANSIT_MODES,
    default: TRANSIT_MODES.join('\n'),
    required: true,
  },
  {
    key: 'voyage',
    label: specific ? 'Voyages' : 'Voyage',
    kind: 'multi',
    options: VOYAGES,
    default: VOYAGES.join('\n'),
    required: true,
  },
  {
    key: 'sumInsuredBasis',
    label: 'Basis of sum insured',
    kind: 'multi',
    options: SUM_INSURED_BASES,
    default: SUM_INSURED_BASES.join('\n'),
  },
  {
    key: 'coverage',
    label: 'Coverage',
    kind: 'multi',
    options: MARINE_COVERAGES,
    default: MARINE_COVERAGES.join('\n'),
    required: true,
  },
];

const MARINE_NOTES = [
  'Kindly inform us for any changes required in sum insured, description, Per Bottom Limit & coverage if any.',
  'Please note that "Per Bottom Limit (PBL)" value to be checked on each transit of the consignment & in case of higher value than policy limit to be informed to insurance company immediately and get prior approval before the transit begins.',
];

const MARINE_TERMS: Grouped = [
  [
    'Policy terms & conditions',
    [
      'Shipments that are declined subject to sanction clause',
      'Shipments that require prior approval subject to sanction clause',
      'Shipments that are “No Risk After Discharge” basis subject to sanction clause',
      'Cancellation Clause',
    ],
  ],
];

const marineConditions = (retention: [string, string]) =>
  conditions([
    [
      'Warranties',
      [
        'Warranted cargo carried under clean Lorry Receipt / Delivery Challan / Bill of lading / Air Waybill',
        'Warranted cargo carried in Closed Vehicles/Wagons and/or Vehicles/Wagons duly covered by tarpaulin(s) only',
        'Warranted that unless containerized, goods are transported in vehicle/ or trucks covered with tarpaulin and/or adequately covered with water proof material to avoid ingress of water.',
        'Warranted that carrying conveyance to be fit, clean and suitable for the intended cargo and the intended journey.',
        'Warranted that the subject matter insured is properly packed, lashed and secured in the carrying conveyance/container.',
        'Warranted that if the weight of the cargo exceeds than Registration Laden weight/ Licensed Carrying Capacity of the vehicle, as mentioned in the Registration Certificate of the vehicle, then any loss or damage arising out of such transit is not covered under the above mentioned policy.',
        'Warranted that all claims for non delivery will be supported by the appropriate documentary evidence issued by the relevant Port Authorities / Customs Department / Appropriate Authorities',
        'Warranted that Theft, Shortage & Non delivery claims are subject to condition that FIR/Non Traceable report/Non delivery certificate will be submitted at the time of claim along with all other relevant claim documents',
        'Subject to Deck Cargo Warranty for Sea voyages',
      ],
    ],
    [
      'Exclusion',
      [
        'Excluding any damaged of internal Mechanical, Electrical, Electronic breakdown or dearangement losses, chipping, denting, scratching, heating, sweating & solidification, change in atmospheric conditions losses, Rust Oxidization, Rusting, Discoloration losses unless caused by accidental/ external/ physical/ fortuitous means.',
        'Excluding Mould, Mildew, fungus Infestation, Adulteration, Contamination, Decay/Deterioration, loss of colour or staining unless caused by accidental/ external/ physical/ fortuitous means.',
        'Excluding any loss, damage or change in the nature of the subject matter insured caused by variation in temperature unless caused by accidental/ external/ physical/ fortuitous means.',
        'Excluding Over Dimensional Cargo/ Bulk Cargo/ Fragile items/Glass items/Excluding dead on arrival/Excluding pre-existing damages, if any. Definition of ODC - “Any Cargo which is including packing has dimensions in excess of 12 M length and/or 2.5 M wide and/or 2.5 M high [or US equivalent] and therefore does not fit inside a standard 40’ container or equivalent road trailer”.',
        'Excluding Rejection and Quality losses.',
        'Excluding coverage of any kind of Intentional storage/storage where cargo is in control of the insured.',
      ],
    ],
    [
      null,
      [
        [
          'Special Contract or Private Carriers Warranty',
          'The liability of the Insurer shall be limited to a maximum of 90% of the assessed loss where the Consignment Note is issued limiting the liability of the Common Carriers, as defined in the Carriers Act of 1865, in any respect by Special Contract duly signed by the Consignor, Consignee or by the duly authorized representative, Agents OR Consignment Note is issued by a Private Carrier or Freight Broker OR the vehicle belongs to the Assured(s)',
        ],
        retention,
      ],
    ],
    [
      'Additional clauses to be attached',
      [
        'Airfreight Replacement Clause - 25% of cargo value',
        'Accumulation Clause (IND/NIC/2020/01) - 2 times of PBL',
        'Additional custom Duty clause including deemed/Contingent duty',
        'Arbitration Clause',
        'Attachment & Termination of Risk',
        'Both to Blame',
        'Brands and Trade Marks Clause (IND/NIC/2020/03)',
        "Buyer's Interest Contingency Risks Clause (IND/NIC/2020/08)",
        'Cargo ISM Endorsement',
        'Cargo ISM Forwarding charges clause',
        'Civil Authority Clause (IND/NIC/2020/27)',
        'Claused Bills of Lading Clause (IND/NIC/2020/26)',
        'Concealed Damage Clause (IND/NIC/2020/04) / Deferred Unpacking Clause / Late Discovery Clause - 45 days',
        'Container Clause',
        'Container Demurrage Charges Clause - 15% of claim amount',
        'Container on and/or Under Deck Clause',
        'Control of Damage goods',
        'Courier Clause',
        'Co-mingling Clause',
        'Debris Removal Clause (IND/NIC/2020/06)',
        'Deck Cargo Clause',
        'Deliberate Damage-Customs service',
        'Demurrage Clause',
        'Difference in Conditions Clause',
        'Errors & Omissions Clause (IND/NIC/2020/10)',
        'Extended Expiration Clause',
        'Extension of Duration Clause: Extended by additional 30 days',
        'Extra Expense upto 10% of the Insured value',
        'FOB and FAS Purchases',
        'Forwarding Charges Clause (IND/NIC/2020/24)',
        'Forwarding, ETC Expenses',
        'Fumigation Clause (IND/NIC/2020/11)',
        'General Average in Full Clause',
        'General Average, Salvage & Special Charges Clause (IND/NIC/2020/12)',
        'Goods Purchased by the Insured or Supplied to Assured on FOB, C&F, CIF or Similar Terms',
        'Gulf of Aden Clause',
        'Import Duty & Collect Freight',
        'Increased Value Clause (IND/NIC/2020/13)',
        'Innocent Assured Clause',
        'Institute Classification Clause 01/01/2001',
        'Insufficiency of packing clause',
        'Letter of Credit Clause (IND/NIC/2020/15)',
        'Loading and Unloading Clause',
        'Marine Extension Clauses',
        'Missing Goods Clause - 90 Days',
        'Non Standard Claim Settlement upto 90%',
        'Packers Clause - for 45 days',
        'Packing & Repacking Clause',
        'Payment On Account Clause',
        'Pollution Hazard - Deliberate Damage (IND/NIC/2020/17)',
        'Presentation Packing',
        'Professional Fees and claims preparation Costs',
        'Returned Shipment Clause (IND/NIC/2020/21)',
        'Right of First Refusal',
        'Seals Clause',
        'Seals Intact Clause (IND/NIC/2020/22)',
        'Seaworthiness Admitted',
        "Seller's Interest Contingency Risks Clause",
        'Shortage from Containers, Etc',
        'Shut out cargo clause',
        'Sorting charges',
        'Sue and Labour Clause',
        'Waiver of Limitation of Liability Clause',
        'Waiver of Recourse/Subrogation/Recovery Rights Clause',
        'Wilful Misconduct Clause',
      ],
    ],
  ]);

/** The turnover legs of an open or sales turnover policy. */
const TURNOVER_LEGS = [
  'Domestic Sales',
  'Export Sales',
  'Capital Goods Purchase (Domestic & Import)',
  'Domestic Purchase',
  'Import Purchase',
  'Sales Return',
  'Purchase Return',
  'Duty Charges',
  'Job Work / Inter Unit Transfer',
  'Exhibition',
];

const marineOpenFields = (stop: boolean): SpecialtyFieldDef[] => [
  ...(stop
    ? []
    : [
        {
          key: 'transitType',
          label: 'Open policy for',
          kind: 'multi' as const,
          options: ['Inland', 'Export', 'Import'],
          required: true,
        },
      ]),
  ...marineFields(false),
  {
    key: 'perBottomLimit',
    label: 'Per Bottom Limit (maximum value of cargo on a single conveyance)',
    kind: 'text',
    required: true,
  },
  {
    key: 'perLocationLimit',
    label:
      'Per Location Limit (maximum value of cargo accumulated at any intermediate point en route)',
    kind: 'text',
  },
  ...(stop
    ? [
        {
          key: 'declaration',
          label: 'Declaration type',
          kind: 'textarea' as const,
          default: 'Audited Sales report to be submitted on quarterly basis',
        },
      ]
    : [
        {
          key: 'declaration',
          label: 'Declaration type',
          kind: 'textarea' as const,
          default:
            'Type 1: Monthly declaration to be submitted on or before 10th of preceeding month in excel statement format.\nType 2: E-marine certificate to be generated for each & every shipment before the commencement of transit.',
        },
      ]),
  {
    key: 'emarineOptional',
    label: 'Optional e-marine certificate',
    kind: 'textarea',
    default:
      'E-marine certificate shall be generated for Export / Import Shipments in case if the insurance certificate is mandatory for any particular shipment.',
  },
  {
    key: 'emarineContact',
    label: 'For e-marine portal registration: insured’s contact e-mail and mobile',
    kind: 'text',
  },
  {
    key: 'declarationWarranty',
    label: 'Declaration – condition / warranty',
    kind: 'textarea',
    default:
      'Please note that all the shipments to be declared in excel format & same to be sent to insurance company on or before 10th of every month.\nPlease note that E-marine certificate will be valid only if it is generated on same day or before the commencement of transit from the place of origination.',
  },
];

// ---------------------------------------------------------------------------------------------
// The formats.

interface ProductFormat {
  fields: SpecialtyFieldDef[];
  questionnaire: SpecialtyQuestionnaireForm[];
  items: SpecialtyItem[];
  covers: SpecialtyLineItem[];
  excesses: SpecialtyLineItem[];
  conditions: SpecialtyCondition[];
  tables: SpecialtyTable[];
  options: { id: string; label: string }[];
  notes: string[];
  estimates: SpecialtyTemplate['estimates'];
}

const NOTE_CHANGES =
  'Kindly inform us for any changes required in description, sum insured or coverage if any.';

const CAR_QUESTIONNAIRE = form('car-ear', 'Datasheet / Proposal Form for CAR / EAR', [
  {
    note: '(The liability of the Company does not commence until the Company has accepted this proposal and the premium received)',
  },
  { heading: '1. The parties' },
  { question: 'a) Name & Address of the Principal, Trade/Business', prefill: 'insured' },
  'b) Name & Address of the Contractor, Trade or business',
  'c) Name & Address of the Sub Contractor, if any, Trade or Business',
  { heading: '2. The insured interests' },
  'Whose interests are to be insured? a) Principal b) Contractor c) Sub-contractor',
  { heading: '3. The contract works' },
  'a) Full description of the Contract',
  'b) i) Building (type of construction, number of storeys etc.)',
  'b) ii) Blasting operation',
  'b) iii) Excavation work',
  'b) iv) Pile driving',
  'b) v) Tunneling',
  'b) vi) Dam Construction or diversion of water',
  'b) vii) Others (Specify)',
  { note: 'Note - A site plan of contract works may be enclosed.' },
  '4. i) Is this a contract/Sub-contract forming part of an overall construction project of value exceeding Rs. 5 Cr',
  '4. ii) If yes, give name of the Project & value',
  '5. a) Will the construction be carried out by your own personnel?',
  '5. b) If not, by whom?',
  '5. c) Past experience of the Contractor',
  '6. a) Will any sub-contractors be taking part in the work of construction?',
  '6. b) If yes, what is their position as regards this insurance?',
  { heading: '7. The contract site' },
  { question: 'a) Location of Contract site', prefill: 'address' },
  'b) Nearest port and/or Railway Station and distance.',
  { heading: '8. Special risks' },
  'a) Are any Special Risks of one or more of the following involved? i) Earthquake-Fire & Shock ii) Landslide/Rockslide/ Subsidence iii) Flood/Inundation iv) Storm/Tempest/Hurricane/Typhoon/ Cyclone v) Collapse vi) Water Damage for ’Wet’ risk i.e. Contract involving construction in rivers, canals, lakes or sea.',
  'b) Distance from nearest river, lake, reservoir or sea - the names and particulars to be given',
  'c) Elevation of construction site above normal river, lake, reservoir or sea level',
  'd) Is there any record of the construction site ever having been affected by any of the major perils specified in (a) above?',
  { heading: '9. Storage' },
  'a) Brief description of the arrangements made for storage of construction materials and equipments - whether in open or closed premises.',
  'b) i) Will there be a watch and ward round the clock?',
  'b) ii) If not, what precautions will be taken against theft, malicious damage etc.',
  { heading: '10. The insurance' },
  'a) Estimated construction period excluding maintenance period (cover to commence from the date of first arrival of consignment material at site or commencement of work whichever is earlier)',
  'b) Cover required during maintenance period, if any',
  'c) Probable date on which construction is expected to be completed',
  { question: 'd) Period of Insurance required', prefill: 'period' },
  '11. a) Have you approached any other Insurance Co. for Insurance Cover in respect of this Proposal?',
  '11. b) If yes, please state name and address of the Insurance Company.',
  '12. Has any such proposal been - a) declined? b) withdrawn? c) accepted subject to an increased rate or special conditions?',
  { note: '13. Sum insured: as entered under Sum insured on this Data Sheet.' },
  '14. Do you wish to opt for higher amounts of Deductible Excess? If yes, whether i) 2 times ii) 5 times iii) 10 times',
  {
    sign: 'I/We the undersigned hereby declare that the above statements are particulars are true and complete and I/We declare and agree that this declaration and answer given above shall be held to be promissory and shall be the base of contract between me/us and the company.',
  },
]);

const EVENT_QUESTIONNAIRE = form('event', 'Proposal form for Event Insurance', [
  { question: '1. Name of the proposer:', prefill: 'insured' },
  '2. Names of the named persons:',
  { question: '3. Mailing Address of the proposer:', prefill: 'address' },
  '4. Please give brief description of the Event proposed to be insured:',
  'Location of Event:',
  '5. Event timings and Date:',
  'Commencement Date and Time:',
  'Expiry Date:',
  '7. Please provide the following information about Daily Activities and Estimated. Attach separate sheet if required for events beyond 5 days or to provide more detail.',
  '8. Who is providing food and/or drink or other? (Name and other details)',
  '9. Will there be alcohol served at any of the activities?',
  '10. Municipal License Permit no. and Capacity applied for (# of patrons):',
  { heading: '11. Who is designated to handle the following:' },
  '(A) Impaired patrons who arrive at your function',
  '(B) Audience/others who have become visibly impaired at your function',
  '(C) Patrons who fight',
  '(D) Patrons who become disruptive and abusive',
  '(E) Patrons who are obviously impaired who leave your function',
  '12. What is your experience producing this type of event:',
  '13. Describe safety measures, i.e., parking, traffic, security, supervision, first aid, evacuation:',
  '14. General Comments:',
  '15. Has any company declined or cancelled any insurance coverage for the proposed event or events of similar nature conducted by you in the past?',
  {
    table: '16. Limits Requested',
    columns: ['Benefits', 'Sum insured (in Rs)', 'Deductibles (in Rs)'],
    rows: ['Whole Event Expense', null, null],
  },
  '17. Loss History (if any):',
  { heading: 'Declaration' },
  {
    sign: 'I/We agree that the Policy shall become voidable at the option of the Company, in the event of any untrue or incorrect statement, misrepresentation, non-description or non-disclosure in any material particular in the proposal form/personal statement, declaration and connected documents, or any material information has been withheld by me/us or anyone acting on my/our behalf to obtain any benefit under this Policy.',
  },
  {
    sign: 'I/We, the undersigned hereby declare and warrant that the above statements are true, accurate and complete. I/We desire to effect an insurance as described herein with the Company and I/We agree that this proposal and declarations hereto shall be the basis of contract between me/us and the Company and I/We agree to accept a Policy subject to the conditions prescribed by the Company.',
  },
  {
    sign: 'I/We agree that the issuance of Policy/Cover Note shall be subject to realisation of premium cheque.',
  },
  {
    sign: 'I/We hereby agree and confirm that if the amount collected is less than the premium quoted or revised as per changes in sum proposed for insurance or scope of cover desired by me/us, the proposal shall be considered for acceptance for a reduced sum appropriate to the premium collected and the Policy shall be finalised accordingly.',
  },
  {
    heading: 'STATUTORY WARNING – PROHIBITION OF REBATES (Under Section 41 of Insurance Act 1938)',
  },
  {
    note: '1. No person shall allow or offer to allow, either directly or indirectly as an inducement to any person to take out or renew or continue an insurance in respect of any kind of risk relating to lives or property, in India, any rebate of the whole or part of the commission payable or any rebate of the premium shown on the policy, nor shall any person taking out or renewing or continuing a policy accept any rebate, except such rebate as may be allowed in accordance with the published prospectuses or tables of the Insurer. Any person making default in complying with the provisions of this section shall be punishable with fine, which may extend to five hundred rupees.',
  },
]);

const MOP_ITEMS = items([['Annual turnover (estimated)', TURNOVER_LEGS]]);
const STOP_ITEMS = items([
  [
    'Annual turnover (estimated)',
    TURNOVER_LEGS.map((label, index) => ({ label, inTotal: index < 3 })),
  ],
]);

const FORMATS: Record<SpecialtyProduct, ProductFormat> = {
  CAR_EAR: {
    fields: [
      {
        key: 'policyType',
        label: 'Policy type',
        kind: 'select',
        options: ['Erection All Risk (EAR) Insurance', 'Contractor All Risk (CAR) Insurance'],
        required: true,
      },
      { key: 'principal', label: 'Principal – name & address', kind: 'textarea' },
      { key: 'contractor', label: 'Contractor – name & address', kind: 'textarea', required: true },
      {
        key: 'projectDetail',
        label: 'Project detail / description',
        kind: 'textarea',
        required: true,
      },
      { key: 'riskLocation', label: 'Project / risk location', kind: 'textarea', required: true },
      {
        key: 'projectStart',
        label: 'Project start date or date on which 1st material reached site',
        kind: 'text',
        required: true,
      },
      { key: 'projectStatus', label: 'Project current status', kind: 'textarea' },
      { key: 'projectPeriod', label: 'Project period', kind: 'text', required: true },
    ],
    questionnaire: [CAR_QUESTIONNAIRE],
    items: items([
      [
        'Contract works (permanent & temporary works including all materials)',
        [
          'Contract Price',
          'Materials or items supplied by the Principal',
          'Any additional items not included in the above',
          'Landed cost of imported items as at construction site',
        ],
      ],
      [
        'Other sums insured',
        [
          'Construction Plant & Machinery to be used at the construction site',
          { label: 'Clearance & Removal of Debris', inTotal: false },
          { label: "Insured's own surrounding property", inTotal: false },
          {
            label:
              'Extra charges for Express Freight (excluding Air Freight), overtime, Sunday & Holiday rates of wages',
            inTotal: false,
          },
          { label: 'Escalation (increased replacement value)', inTotal: false },
          { label: 'Third Party liability – any one accident', inTotal: false },
          { label: 'Third Party liability – all accidents during the period', inTotal: false },
        ],
      ],
    ]),
    covers: lines(
      'c',
      [
        [
          'Coverages',
          [
            'Third party Liability with Cross Liability',
            "Owner's Surrounding Property including Model Flat",
            'Design Defect Cover - DE3',
            'Design Defect Cover - DE4',
            'Earthquake',
            'Storm, Tempest, Flood and Inundation',
            'Removal of Debris',
            'Terrorism',
            'Escalation Cover',
            'Waiver of subrogation clause',
            'Free Automatic Reinstatement cover',
            'Professional fees',
            'Additional Custom duty',
            'Expediting cost incl. air freight & express freight',
            'Loss minimisation expenses',
            'Cover for Offsite Storage',
            'Valuable Documents Cover',
            'Extended Maintenance cover',
            'Fifty fifty clause',
            'Seventy Two Hours clause',
            'Waiver of Contribution (restricted between Principal and the Contractor only)',
            'Loss due to Breakage of Glass',
            'Contractor Plant & Machinery',
            'Dewatering expenses',
            'Cessation of Work clause',
            'Property in care and Custody of the Insured',
            'Cost of Litigation',
            'Transit Coverage from Offsite Storage',
            'Loss Payee Clause',
            'Involuntary Betterment',
            'Leased Equipment',
            'Claim Preparation Costs',
            'Temporary repair cover',
            'Additional Testing Cover for electromechanical works',
            'Multiple insured clause',
          ],
        ],
      ],
      'Required',
    ),
    excesses: lines('e', [
      [
        'Excess details',
        [
          'Claims during normal period',
          'Claims arising due to Act of God (AOG) perils',
          'Testing / Maintenance Period Excess',
          'Claims arising due to Fire and Explosion',
          'Design Defect Claims',
          'Claims on Storage Cover',
          'Terrorism',
        ],
      ],
    ]),
    conditions: conditions([
      [
        'Warranties',
        [
          'Warranted that there are no claims/losses till the inception of Coverage',
          'Works in water is not covered under scope of policy',
          'Any type of Demolishment, Dismantling, Destruction is excluded from the scope of cover',
          'Underground construction works and tunneling activities are excluded from the scope of cover',
          "Warranted that storage methodology should be in compliance with the OEM's instructions and recommendations.",
          'Warranted that electronic and electrical items designed for indoor use should be stored within covered premises',
          'Warranted that any loss/damage occurred or exaggerated in the structure erected prior to the policy inception with us is not covered under the policy.',
          'Warranted proper security for materials at the site and at storage locations',
          'Warranted all storages of critical & vulnerable materials under covered premises only',
        ],
      ],
    ]),
    tables: [],
    options: options(
      'Premium details (With Terrorism cover)',
      'Premium details (Without Terrorism cover)',
    ),
    notes: [NOTE_CHANGES.replace('description, ', '')],
    estimates: [],
  },
  CPM: {
    fields: [
      { key: 'riskLocation', label: 'Risk location', kind: 'textarea', required: true },
      { key: 'natureOfBusiness', label: 'Nature of business', kind: 'text' },
      { key: 'bankClause', label: 'Agreed bank clause', kind: 'text' },
    ],
    questionnaire: [],
    items: items([[null, ['Contractor’s plant & machinery (as per list)']]]),
    covers: lines('c', [
      [
        'Add-on covers',
        [
          ['Earthquake', 'Total Sum Insured'],
          ['Storm, Tempest, Flood and Inundation', 'Total Sum Insured'],
          ['Terrorism', 'Total Sum Insured'],
          ['Third Party Liability', '10% of TSI'],
          ["Owner's / Principal's Surrounding Property", 'Total Sum Insured'],
          ['Clearance and Removal of Debris', '10% of TSI'],
          ['Express Freight and Air Freight', '10% of TSI'],
          ['Additional Customs Duty', 'Based on requirement'],
          ['Floater Cover', 'Total Sum Insured'],
          ['Dismantling, Transport, and Re-erection', 'Based on requirement'],
          ['Loss of Rent Add-On', 'Based on requirement'],
          ['Underground/Special Working Cover', 'Based on requirement'],
          ['Escalation Clause', '10% of TSI'],
        ],
      ],
    ]),
    excesses: lines('e', [
      ['Excess', ['For AOG Perils', 'For claims arising out other than AOG Perils', 'Terrorism']],
    ]),
    conditions: conditions([
      [
        'Warranties & Exclusion',
        [
          'Warranted that losses to the cranes arising out of the sharing of the load between 2 or more crane is excluded under the policy',
          'Warranted that all cranes should be fitted with operational overload alarms and wind indicators',
          'Warranted that loss or damage due to abandonment of any plant and/or machinery working underground mines and tunnels shall be excluded from the cover',
          'Warranted that all plants and equipments are operated & maintained in accordance with manufacturers specifications',
          'Warranted that all operators of the insured machinery must be licensed to operate such machinery in accordance with local statutory requirements and in areas where there is no such statutory requirement, the operator must have successfully completed the insureds training scheme and have sufficient practical experience',
          'Equipment will not be covered for losses while working in the underground mines & underground operations, tunnels, hilly terrain, offshore and wet risk activity, equipment working for oil rigs, equipment working for Hydro projects & in river Basin.',
          'Locomotives and/or wagons in merrygoaround equipment stand excluded.',
          'Loss or damage due to abandonment of any plant and/or machinery working in underground mines or tunnels shall be excluded from the cover.',
          'This policy does not cover pay loaders on barges.',
          'Tunnel Boring Machines will not be covered under the policy',
        ],
      ],
      [
        'Special Condition',
        [
          'Loss or damage due to electrical or Mechanical breakdown, failure, breakage or derangement, freezing of coolant or other fluid, defective lubrication or lack of oil or coolant, but if as a consequence of such breakdown or derangement an accident occurs causing external damage; such consequential damage will be indemnifiable.',
          'Loss of or damage to replaceable parts and attachment such as bits, drills, knives or other cutting edges, saw blades dies, moulds, patterns, pulverizing and crushing surfaces, screens and sieves, ropes, belts, chains, elevator and conveyor bands, batteries, tyres, connecting wires and cables, flexible pipes, joining and packing material regularly replaced.',
        ],
      ],
    ]),
    tables: [],
    options: options('Premium'),
    notes: [NOTE_CHANGES.replace('description, ', '')],
    estimates: [],
  },
  MARINE_MOP: {
    fields: [
      { key: 'natureOfBusiness', label: 'Insured nature of business', kind: 'text' },
      ...marineOpenFields(false),
    ],
    questionnaire: [],
    items: MOP_ITEMS,
    covers: lines('c', MARINE_TERMS),
    excesses: lines('e', [[null, ['Deductible / Excess']]]),
    conditions: marineConditions([
      'Premium Retention / Adjustment or Refund Clause / Declaration Warranty - Open Policy',
      'Policy is issued with a minimum premium retention of 60% and the Insured shall have the option to get a refund or transfer to renewal policy of the balance 40% subject to condition that refund / transfer process is requested within 30 days from policy expiry date & declaration to be done on time throughout the policy period',
    ]),
    tables: [],
    options: options('Option 1'),
    notes: MARINE_NOTES,
    estimates: [],
  },
  MARINE_STOP: {
    fields: [
      { key: 'natureOfBusiness', label: 'Insured nature of business', kind: 'text' },
      ...marineOpenFields(true),
    ],
    questionnaire: [],
    items: STOP_ITEMS,
    covers: lines('c', MARINE_TERMS),
    excesses: lines('e', [[null, ['Deductible / Excess']]]),
    conditions: marineConditions([
      'Premium Retention / Adjustment or Refund Clause / Declaration Warranty - STOP Policy',
      'In case of declaration and/or Sum insured utilization/declared by providing the Audited Sales Turnover is less than annual estimated Sum insured under the policy, then 60% of the annual estimated premium shall be retained by the insurer and balance refunded as adjustment at end of the policy term subject to minimum premium condition of Rs 1 Lakh + GST',
    ]),
    tables: [],
    options: options('Option 1'),
    notes: MARINE_NOTES,
    // "Total sales" is domestic + export sales (i1, i2); the rest worked out from them, editable.
    estimates: [
      { itemId: 'i4', percent: 70, of: ['i1', 'i2'] },
      { itemId: 'i5', percent: 20, of: ['i1', 'i2'] },
      { itemId: 'i6', percent: 10, of: ['i1', 'i2'] },
      { itemId: 'i7', percent: 10, of: ['i1', 'i2'] },
      { itemId: 'i8', percent: 20, of: ['i5'] },
      { itemId: 'i9', percent: 20, of: ['i1', 'i2'] },
    ],
  },
  MARINE_SPECIFIC: {
    fields: marineFields(true),
    questionnaire: [],
    items: items([
      [
        'Sum insured details',
        [
          'Invoice / DC Value',
          'Add: Freight charges if any',
          'Add: Duty charges if any',
          'Add: Incidental Expenses (usually 10%)',
        ],
      ],
    ]),
    covers: [],
    excesses: lines('e', [[null, ['Deductible / Excess']]]),
    conditions: [],
    tables: [],
    options: options('Option 1'),
    notes: MARINE_NOTES,
    estimates: [{ itemId: 'i4', percent: 10, of: ['i1'] }],
  },
  CUSTOM_DUTY: {
    fields: [
      {
        key: 'insuredName',
        label: 'Name of the insured (as on the policy)',
        kind: 'text',
        default: 'THE PRESIDENT OF INDIA',
        required: true,
      },
      { key: 'riskAddress', label: 'Risk address', kind: 'textarea', required: true },
    ],
    questionnaire: [],
    items: items([[null, ['Custom Duty']]]),
    covers: lines('c', [
      [
        'Coverages opted',
        [
          ['Fire and Allied perils', 'Same as custom duty value'],
          [
            'Burglary House Breaking theft, skillful pilferage, leakage and Contamination',
            '25% of custom duty value',
          ],
          ['Marine Transit', 'Same as custom duty value'],
          [
            'Acts of Dishonesty/ Infidelity/ Commercial Crime committed by employees, agents, representatives etc. as specified in the clause',
            '25% of custom duty value',
          ],
          ['Terrorism', 'Same as custom duty value'],
        ],
      ],
    ]),
    excesses: lines('e', [[null, ['Policy Excess']]]),
    conditions: conditions([
      [
        'Details on perils covered',
        [
          [
            'Fire & Allied Perils',
            'Fire, Lightning, Riot & Strike, Malicious Damage, Aircraft Damage, Impact Damage, Explosion Damage, Implosion Damage, Missile Testing Operations, Bursting and /or overflowing of Water Tanks, Apparatus and Pipes, Leakage from Automatic Sprinkler Installations, Bush Fire, Natural Calamities (Earthquake Fire & Shock, Subsidence & Land Slide including Rock slide, Storm, Cyclone, Typhoon, Tempest, Tsunami, Hurricane, Tornado, Flood and Inundation) whilst in Insured’s Licensed Warehouse',
          ],
          [
            'Burglary',
            'Burglary, House Breaking, Theft, Robbery, hold up, Attempted Theft causing damage to Warehoused Goods, Skillful Pilferage, whilst stored in the premises as per the sub limit specified in the schedule.',
          ],
          [
            'Marine',
            'Marine All Risk as per Inland transit clause including SRCC during actual transit of Warehoused Goods to and from the Warehouse',
          ],
          [
            'Commercial Crime',
            'Commercial Crimes including Acts of dishonesty/ infidelity / Crime committed by employees, agents representatives assigns of Insured whist stored in the premises as per the sub limit specified in the schedule.',
          ],
          [
            'Terrorism',
            'Terrorism means an act or series of acts, including the use of force or violence, of any person or group(s) of persons, whether acting alone or on behalf of or in connection with any organisation(s), committed for political, religious or ideological purposes including the intention to influence any government and/or to put the public in fear for such purposes as per the limit specified in the schedule.',
          ],
        ],
      ],
    ]),
    tables: [],
    options: options('Premium'),
    notes: [NOTE_CHANGES],
    estimates: [],
  },
  HOUSE_HOLDER: {
    fields: [
      { key: 'propertyLocation', label: 'Property located at', kind: 'textarea', required: true },
      {
        key: 'occupancy',
        label: 'Occupancy (dwellings)',
        kind: 'select',
        options: ['Individual House', 'Apartment'],
        required: true,
      },
      {
        key: 'retroDate',
        label: 'Liability retroactive date (1st policy inception date)',
        kind: 'text',
      },
    ],
    questionnaire: [],
    items: items([
      [
        'Section 1 – Fire & allied perils',
        [
          {
            label:
              'All Building & All type of civil structures Including Plinth & foundation, Compound wall and all Allied Building',
            detail: 'Total built up area (total sq. feet x per sq feet rate)',
          },
          {
            label:
              'All types of Contents such as House Hold Items, Furniture, Fixtures, Fittings, Electricals, Electronic appliances and all allied items.',
            detail: 'Specified sum insured',
          },
        ],
      ],
      [
        'Section 1 – Add-on covers (optional)',
        [
          { label: 'Earth Quake', inTotal: false },
          { label: 'Storm Tempest Flood & Inundation', inTotal: false },
          { label: 'Removal of debris', inTotal: false },
          { label: 'Rent for alternate accommodation', inTotal: false },
          { label: 'Loss of rent', inTotal: false },
        ],
      ],
      [
        'Section 2 – Burglary insurance',
        [
          {
            label:
              'All types of Contents such as House Hold Items, Furniture, Fixtures, Fittings, Electricals, Electronic appliances and all allied items.',
            detail: 'Specified sum insured',
          },
        ],
      ],
      [
        'Section 2 – Add-on covers (optional)',
        [
          { label: 'Theft', inTotal: false },
          { label: 'Riot Strike Malicious Damage', inTotal: false },
        ],
      ],
      [
        'Section 3 – All risk',
        [
          {
            label: 'All risk items (as per list)',
            detail:
              'All portable equipments such as mobile, laptop, ipad (year of make, model, sum insured required) & Jewellery (item description, no of items & sum insured required)',
          },
        ],
      ],
      [
        'Section 4 – Plate glass',
        [
          {
            label: 'Plate glass (as per list)',
            detail: 'Dimensions of glass with specified sum insured',
          },
        ],
      ],
      [
        'Section 5 – Breakdown of domestic appliances',
        [
          {
            label: 'Domestic appliances (as per list)',
            detail:
              'Electrical, Electronic and Mechanical Appliances, Apparatuses or Gadgets with year of make, model & specified sum insured',
          },
        ],
      ],
      [
        'Section 6 – Television set',
        [
          {
            label: 'Television sets (as per list)',
            detail: 'Serial No, Year of make, Model & specified sum insured',
          },
        ],
      ],
      [
        'Section 7 – Baggage insurance',
        [
          {
            label: 'Baggage (as per list)',
            detail:
              'Details of Personal Baggages, Personal effects and other articles carried (During the period of Travel anywhere in India)',
          },
        ],
      ],
      [
        'Section 8 – Personal accident cover',
        [
          {
            label: 'Personal accident (as per list)',
            detail: 'Name, Age, Occupation, Relationship with proposer & Table of coverage opted',
          },
        ],
      ],
      [
        'Section 9 – Liability insurance (AOA : AOY = 1 : 1 on claim made basis)',
        [
          {
            label: 'Third Party Liability',
            detail: 'Public liability with specified sum insured',
          },
          {
            label: 'Workmen Compensation Liability (as per list)',
            detail: 'Workmen Compensation liability for servants with specified sum insured',
          },
        ],
      ],
    ]),
    covers: lines('c', [
      [
        'Add-on coverages – Fire & allied perils',
        [
          ['Earth quake', 'Full sum insured'],
          ['Storm Tempest Flood & Inundation', 'Full sum insured'],
          ['Terrorism', 'Full sum insured'],
          [
            'Cover for Valuable Contents on Agreed Value Basis',
            'Valuable contents of Your Home such as jewellery, silverware, paintings, works of art etc can be covered under this optional cover.',
          ],
          [
            'Personal Accident Cover',
            'If the insured peril causing damage to Your Home Building and/or Contents also results in the death of either You or Your spouse, a compensation of ₹ 5 Lakh (Rupees Five Lakh) per person would be payable.',
          ],
          ['Reimbursement of Food Expense', 'Maximum 3 days up to ₹ 15,000/-'],
          [
            'Loss of rent / Expenses for alternate accommodation',
            'For specified sum insured as per insured requirement',
          ],
          ['Removal of Debris', 'In Excess of 2% and Maximum up to 5% of the claim amount'],
          [
            'Architects, Surveyors and Consulting Engineers Fees',
            'In Excess of 5% and Maximum up to 10% of the claim amount',
          ],
        ],
      ],
      [
        'Add-on coverages – Burglary',
        [
          ['Theft', 'Total sum insured'],
          ['Riot Strike Malicious Damage (RSMD)', 'Total sum insured'],
          ['Terrorism', 'Total sum insured'],
        ],
      ],
      [
        'Add-on coverages – All risk',
        [
          ['Omission to insure addition / alterations', 'Specified sum insured'],
          ['Electrical & Mechanical breakdown', 'Specified sum insured'],
          ['Terrorism', 'Total sum insured'],
          ['Worldwide cover', 'Yes'],
        ],
      ],
      ['Add-on coverages – Plate glass', [['Terrorism', 'Total sum insured']]],
      [
        'Add-on coverages – Breakdown of domestic appliances & TV set',
        [
          ['Earthquake', 'Total sum insured'],
          ['Storm, Tempest, Flood & Inundation', 'Total sum insured'],
          ['Terrorism', 'Total sum insured'],
        ],
      ],
      [
        'Add-on coverages – Public liability',
        [
          ["Damage to Owner's Surrounding Property", 'Yes'],
          ['Sudden and Accidental Pollution', 'Yes'],
          ['Acts of God Peril', 'Yes'],
          ['Food and Beverages Liability', 'Yes'],
          ['Lift or Escalator Liability', 'Yes'],
          ['Swimming Pool Liability', 'Yes'],
          ["Tenant's Legal Liability", 'Yes'],
          ['Terrorism Legal Liability', 'Yes'],
          ['Cross-Liability Clause', 'Yes'],
          ['Personal Injury', 'Yes'],
          ['Waiver of Subrogation', 'Yes'],
        ],
      ],
    ]),
    excesses: lines('e', [
      [
        'Excess',
        ['Fire', 'Burglary', 'All Risk', 'Breakdown', 'TV Set', 'Plate Glass', 'Public liability'],
      ],
    ]),
    conditions: conditions([
      [
        'Clauses to be attached – Fire & Burglary',
        [
          'Reinstatement value Clause',
          'Local Authority Clause',
          'Designation of property Clause',
          'Agreed Bank Clause: TBA',
        ],
      ],
    ]),
    tables: [
      table(
        't1',
        'Section 3 – All risk items',
        ['Item name', 'Make / Model', 'Year of make', 'Serial no.', 'Value in INR'],
        'i11',
      ),
      table(
        't2',
        'Section 4 – Plate glass',
        ['No. of plate glass', 'Length', 'Width', 'Height', 'Value in INR'],
        'i12',
      ),
      table(
        't3',
        'Section 5 – Domestic appliances',
        ['Item name', 'Make / Model', 'Year of make', 'Serial no.', 'Value in INR'],
        'i13',
      ),
      table(
        't4',
        'Section 6 – Television sets',
        ['Item name', 'Make / Model', 'Year of make / purchase', 'Serial no.', 'Value in INR'],
        'i14',
      ),
      table('t5', 'Section 7 – Baggage', ['Item name', 'Any other remarks', 'Value in INR'], 'i15'),
      table(
        't6',
        'Section 8 – Personal accident',
        [
          'No. of persons',
          'Named / Unnamed',
          'With or without OPD cover',
          'Name, date of birth, remarks',
          'Sum insured',
        ],
        'i16',
      ),
      table(
        't7',
        'Section 9 – Workmen compensation',
        [
          'No. of persons',
          'Named / Unnamed',
          'Wages',
          'Name, date of birth, remarks',
          'Sum insured',
        ],
        'i18',
      ),
    ],
    options: options('Premium'),
    notes: [
      'Please note that all the assets to be insured to their current replacement values to avoid under insurance at the time of any claim.',
      'Kindly inform us for any changes required in sum insured, description, location address, hypothecation, asset addition or deletion & coverage if any.',
    ],
    estimates: [],
  },
  JEWELLERS_BLOCK: {
    fields: [
      { key: 'riskAddress', label: 'Risk address', kind: 'textarea', required: true },
      { key: 'natureOfBusiness', label: 'Nature of business', kind: 'text' },
      { key: 'safeDetails', label: 'Safe details', kind: 'textarea', required: true },
      { key: 'securityDetails', label: 'Security details', kind: 'textarea', required: true },
      { key: 'claimHistory', label: 'Claim history', kind: 'textarea' },
      {
        key: 'retroDate',
        label: 'Public liability retroactive date (1st policy inception date)',
        kind: 'text',
      },
    ],
    questionnaire: [],
    items: items([
      [
        '1. Stock in premises',
        [
          'A. Stock and Stock in Trade on Premises',
          {
            label:
              'B. Stock and Stock in Trade kept Outside Safe within Premises after Business Hours',
            detail: 'Specified % of 1-A',
          },
          'C. Stock and Stock in Trade in Vaults and Bank Lockers outside Premises',
        ],
      ],
      [
        '2. Stock in custody',
        [
          'A. Property Insured whilst in the custody of Director(s), Employee(s) including contract employee(s), Partner(s), Duly Constituted Attorney(s) and Consultant(s) and such other authorized persons of yours',
          'B. Property insured whilst in the custody of Cutter(s), Broker(s), Agent(s), Gold smith(s), Dealer(s), Client(s), Job worker(s), Contractor(s), Sub-Contractor(s) and other such entities including the employee(s) of the above, whether or not in regular employment of yours',
        ],
      ],
      [
        '3. Stock in transit',
        [
          'Registered post parcel / Reputed Courier and Logistics / Angadia / Air Freight (Minimum 5% of value to be declared)',
        ],
      ],
      [
        '4-A. Fire & allied perils',
        [
          'All Building & All type of civil structures Including Plinth & foundation, Compound wall and all Allied Building including False ceiling',
          'Furniture, Fixtures, Fittings, Safes, Electrical installations, office equipments and all types of plant and machinery, electrical and mechanical appliances, tools and instruments with all its accessories',
        ],
      ],
      [
        '4-B. Burglary (all the contents as per Fire section)',
        [
          { label: 'On full sum insured', inTotal: false },
          { label: 'On 1st loss basis 25%', inTotal: false },
          { label: 'On 1st loss basis 50%', inTotal: false },
        ],
      ],
      ['5. Stock in exhibition', ['Any One Loss Limit Basis - Within India Only']],
      [
        '6. Fidelity guarantee cover (AOA : AOY = 1 : 1)',
        ['A) Employee Infidelity', 'B) Third Party Infidelity'],
      ],
      ['7. Employee compensation / workmen compensation', ['Employees (as per list)']],
      [
        '8. Money',
        [
          { label: 'Money in Transit - Single Carrying Limit', inTotal: false },
          'Money in Transit - Annual Carrying Limit',
          'Money in Till / Counter',
          'Money in Safe',
        ],
      ],
      ['9. All risk, MBD & EEI', ['9-A. All Risk (equipment as per list)', '9-B. MBD', '9-C. EEI']],
      ['10. Plate glass', ['Fixed Plate Glasses and Sanitary Fittings (as per list)']],
      ['11. Neon / glow sign', ['Neon Sign / Glow Sign']],
      ['12. Public liability', ['Any One Accident : Any One Year = 1:1 on Claim made basis']],
    ]),
    covers: [],
    excesses: [],
    conditions: conditions([
      [
        'Clauses to be attached for Section 4-A & B',
        [
          'Reinstatement Value Clause',
          'Designation of Property Clause',
          'Goods Held in Trust Clause',
          'Agreed Bank Clause: Nil',
        ],
      ],
      [
        'Add covers',
        [
          [
            'Add cover for only Sec 1, 2 & 4: Earthquake',
            'Earthquake, Fire and/or Shock – Damage to property insured including by fire occasioned by or in consequence of earthquake including flood or overflow of the sea, lakes, reservoirs and rivers and/or landslide/rockslide resulting therefrom',
          ],
          ['Add cover for only Sec 1, 2 & 4: Storm', 'Storm, Cyclone, Typhoon, Tempest, Hurricane'],
          [
            'Add cover for only Sec 4A: Accidental damage',
            'Accidental damage cover for a specified value INR ______________',
          ],
        ],
      ],
      [
        null,
        [
          [
            'General warranty',
            'Warranted that only Stocks in safe/Strong Room is covered Under Section 1 A',
          ],
          [
            'The basis of valuation & claim settlement',
            'Current Market Value of stock + 10% for Gold / Silver & Material Purchase Cost + 10% for Diamonds, Gems, Precious Stones',
          ],
        ],
      ],
      [
        'Excess',
        [
          [
            'Excess for Section 1 & 2',
            '5% of the claim amount subject to a minimum of INR 25,000/- for each and every claim',
          ],
          [
            'Burglary Excess',
            '5% of claim amount subject to minimum of Rs 10,000/- for each and every loss',
          ],
          [
            'Money Excess',
            '5% of claim amount subject to minimum of Rs 1,000/- for each and every loss',
          ],
          [
            'Infidelity Cover Excess (Employees)',
            '5% of the claim amount subject to minimum Rs 1,25,000/- for each and every loss',
          ],
          [
            'Exhibition (Domestic) Excess',
            '5% of the claim amount subject to minimum Rs 50,000/- for each and every loss',
          ],
        ],
      ],
      [
        null,
        [
          [
            'Workmen Compensation',
            'Classification Code: 728 - Jewelers, GoldSmith and SilverSmith - Wholesale and Mfgr. Endt 343 - It is hereby understood and agreed that this Policy does not indemnify the Insured in respect of any claim arising in connection with fixing repairing or winding tower, turret or railway clocks.',
          ],
          [
            'Terrorism Cover for only Sec 1-A, 2-A & B',
            'It means an act, including but not limited to the use of force or violence and/or threat thereof, of any person or group(s) of persons whether acting alone or on behalf of or in connection with any organisation(s) or government(s), committed for political, religious ideological or similar purpose including the intention to influence any government and/or to put the public or any Section of the public in fear and includes any action taken in controlling, preventing or suppressing any act of Terrorism',
          ],
          [
            'Documents required for claims under Shoplifting / Burglary',
            '1. The claim has to be mandatorily registered within 48 hours of the incidence. 2. FIR mandatory for each and every incident 3. CCTV video footage to be provided for the incident 4. Surveyor’s report 5. Final Investigation Report of Police',
          ],
          [
            'General Warranties',
            'Following Warranties need to be attached along with the above mentioned Policy Endorsement 1. Warranted a compulsory installation of a CCTV camera in the insured premises with compulsory coverage and video recording of business activities on daily basis 2. Warranted a daily physical stock taking of the goods 3. Warranted that Burglary Alarm Available and in Good working Condition. 4. Age of equipments covered under All risk section to be within 5 years. Equipment details required at the time of placement of business',
          ],
          [
            'Exhibition Cover - General Warranties',
            '1. Cover is provided for transits to and from exhibitions where so indicated and by the methods stated in the Schedule. 2. It is warranted that during exhibition hours, the property insured being displayed shall be in key locked showcases and/or safe and/or cabinets with the keys removed, except whilst temporarily removed therefrom for showing to customers. 3. It is warranted that at all times during exhibition hours the stand is to be supervised by a minimum of two persons. 4. It is warranted that booth is equipped with CCTV connected to digital recording device. 5. It is warranted that any stones in excess of 3 carats are weighted before it being presented to and upon receiving it back from any potential customer or third party. 6. It is warranted that outside exhibition hours, the property insured is to be kept in a locked safe on the stand and/or the safe deposit facilities provided by the exhibition organisers. 7. It is warranted that two persons shall accompany the movement of the property insured between the stand and the safe deposit facilities. 8. It is warranted that the inventory is checked on placing the property insured in the showcases at the start of each day and again on removing the property insured from the showcases at the end of each day. 9. Notwithstanding anything to the contrary elsewhere in this insurance, the property insured is NOT covered against mysterious loss or unexplained shortage or loss arising out of terrorism whilst at exhibitions. 10. For the purpose of this insurance, the directors and/or employees of any company with whom You share the exhibition stand are considered to be Your employees for the duration of the exhibition.\n11. Personal Conveyance Clause: This Insurance only covers the property insured in transit when in the close personal custody and control of an individual designated in this Insurance and subject to the individual limitations as specified in the schedule attached. For the purposes of this clause close personal custody and control means that the property insured shall be held by, or attached to, or within sight and not more than arms length reach of the designated individual at all times whilst in transit, subject to the Hotel / Motel Clause. A negligent or voluntary relinquishment of close personal custody and control over the property insured by the designated individual will not constitute a loss for the purposes of recovery hereunder, and will result in an immediate cessation of coverage, subject to the Hotel / Motel Clause. Losses due to the infidelity of the designated individual are excluded. 12. Hotel / Motel Clause: In respect of stay risks, this Insurance only covers the property insured when in the hand or sight of the Assured and/or Assured’s Employee(s) and/or Representative(s) or when deposited in either bank safe deposit vault or in the safe of a Hotel or Motel and/or whilst in custody of customs. For the purpose of this clause coverage in respect of a safe in a Hotel / Motel room will be operative when the room is occupied. Excluding all losses from unattended Hotel / Motel rooms. 13. Private Dwelling House Clause: It is agreed and understood between parties that whenever the Assured and/or his representatives take any insured goods home, these goods have to remain under the personal and permanent supervision of an adult person unless locked in a safe at private dwelling house. 14. Unattended Vehicles. Excluded is Theft or disappearance of or from road vehicles of every description owned by or under the control of the Assured and/or his or their servants or agents or representatives when such vehicles are left unattended. 15. Subrogation Waiver clause: To right of Subrogation against the logistic partner of the insured stands waived. Waiver of subrogation excludes gross negligence and willful misconduct in respect of its services in relation to the said exhibition.',
          ],
          [
            'Employee Infidelity Extension Clause',
            'Cover of Infidelity is extended to include Fidelity Guarantee Insurance of Salaried Employee(s), Contractual Employee(s), Duly Constituted Attorney(s) & Consultant(s), whether or not in regular employment of the insured and irrespective of whether remunerated or non - remunerated including exhibitions.\nNotwithstanding the contents of Section 1, Exclusion 7, this insurance is extended to cover the property insured against direct physical loss or damage sustained through any act or acts of fraud or dishonesty committed by any parties mentioned above during the period of this insurance, to the amount not exceeding the limit stated in the Schedule for any one loss and in the annual aggregate.\nThis Extension is subject to the following conditions which in so far as they relate to anything to be done by You shall be deemed to be conditions precedent to the right of the You to recover hereunder:\n1. The word "Employee" in this Extension shall mean any and all persons who have been engaged in the services of You in the course of Your business anywhere within the territorial limits of this insurance and including managers and/or directors employed by Your company without having a financial interest.\n2. In the event of a circumstance being discovered where a claim may be made under this Extension, We shall be advised within 14 working days.\n3. Unless otherwise endorsed on this extension there shall be no claim hereunder.',
          ],
        ],
      ],
    ]),
    tables: [
      table(
        't1',
        '7. Employees',
        ['Name', 'Date of birth', 'Designation', 'Sum insured / wages'],
        'i15',
      ),
      table(
        't2',
        '9-A. All risk equipment',
        ['Item name', 'Make / Model', 'Year of make / purchase', 'Serial no.', 'Value in INR'],
        'i20',
      ),
      table(
        't3',
        '10. Plate glass',
        ['No. of glasses', 'Length', 'Width', 'Height', 'Value in INR'],
        'i23',
      ),
    ],
    options: options('Premium'),
    notes: [
      'Please note that all the assets to be insured to their current replacement values and stock at higher value to avoid under insurance at the time of any claim.',
      'Kindly inform us for any changes required in sum insured, description, location address, hypothecation, asset addition or deletion & coverage if any.',
    ],
    // Burglary on full sum insured, or a first loss of 25% or 50%, of the fire contents (i8).
    estimates: [
      { itemId: 'i9', percent: 100, of: ['i8'] },
      { itemId: 'i10', percent: 25, of: ['i8'] },
      { itemId: 'i11', percent: 50, of: ['i8'] },
    ],
  },
  EVENT: {
    fields: [
      { key: 'location', label: 'Location', kind: 'textarea', required: true },
      { key: 'eventTiming', label: 'Event date and timing', kind: 'text', required: true },
      { key: 'commencement', label: 'Commencement date', kind: 'text', required: true },
      { key: 'participants', label: 'No. of participants', kind: 'text', required: true },
    ],
    questionnaire: [EVENT_QUESTIONNAIRE],
    items: items([[null, ['Sum insured (whole event expense)']]]),
    covers: lines(
      'c',
      [
        [
          null,
          [
            'Public Liability TP/BI',
            'Third party bodily Injury Per Person limit',
            'Third party Death Per Person Limit',
            'Event Cancellation due to fire and allied perils',
            'Event Cancellation due to Act of God (AOG) perils',
            'Event Cancellation due to Riot, Strike, Malicious Damage (RSMD)',
            'Event Cancellation due to Death of National/State leader',
            'Event Cancellation due to Terrorism',
            'Event Cancellation due to Denial of Access due to any of the Insured perils',
            'Event Cancellation due to Curfew',
            'Food and Beverage Extension',
            'Accidental / electrical grid failure (provided generators available)',
            'Policy Excess',
            'Conditions / Warranties',
          ],
        ],
      ],
      'Required',
    ),
    excesses: [],
    conditions: [],
    tables: [],
    options: options('Premium'),
    notes: [NOTE_CHANGES],
    estimates: [],
  },
  GOLFER: {
    fields: [
      { key: 'riskLocation', label: 'Risk location', kind: 'textarea', required: true },
      { key: 'occupancy', label: 'Occupancy', kind: 'text', default: 'Golf club' },
    ],
    questionnaire: [],
    items: items([
      [
        'Coverage sections',
        [
          'I. Third party damage',
          'II. Personal accident',
          'III. Equipment damage',
          'IV. Fire and theft',
        ],
      ],
    ]),
    covers: [],
    excesses: [],
    conditions: conditions([
      [
        'Coverage details',
        [
          [
            'Section I',
            'Liability to the Public: Against legal liability arising out of claims made on him in respect of accidents caused by him whilst playing or practicing golf on any recognised Golf course anywhere in India due to i) Accidental Bodily Injury to Person ii) Accidental damage to property',
          ],
          [
            'Section II',
            'Personal Accident of the Insured/Playing golfer - We have not suggested the same, since normally you will be holding PA/Health Insurance. In Case required we can suggest the premium to the Sum Insured of Rs. 1 Lakh and in multiples of Rs. 1 Lakhs',
          ],
          [
            'Section III',
            "Against Accidental damage to or breakage of Golf Clubs belonging to the insured whilst the Insured is actually in course of play or practice therewith on any recognised Golf Course anywhere in India including the Insured's residence.",
          ],
          [
            'Section IV',
            "Fire and Theft Against loss of or damage to Golf Clubs, Bags, Equipment and Accessories, the property of the Insured, by fire, Burglary, Housebreaking, Larceny or Theft whilst contained in the insured's residence or in any recognised Golf Club House or Professional's Shop connected therewith or whilst on any recognised Golf Course anywhere in India, or whilst in transit to or from any such Golf Course.",
          ],
        ],
      ],
    ]),
    tables: [],
    options: options('Premium'),
    notes: [NOTE_CHANGES],
    estimates: [],
  },
};

/** The schedule fields of a product's format. */
export function specialtyFieldsOf(product: SpecialtyProduct): SpecialtyFieldDef[] {
  return FORMATS[product].fields;
}

/** The client's format for a product: what a new case starts from. */
export function specialtyTemplate(
  product: SpecialtyProduct,
  masterAddons: string[] = [],
): SpecialtyTemplate {
  const format = FORMATS[product];
  return {
    product,
    fields: format.fields,
    questionnaire: format.questionnaire,
    items: structuredClone(format.items),
    covers: structuredClone(format.covers),
    excesses: structuredClone(format.excesses),
    conditions: structuredClone(format.conditions),
    tables: structuredClone(format.tables),
    options: structuredClone(format.options),
    notes: [...format.notes],
    estimates: format.estimates,
    masterAddons,
  };
}

/** The question ids and table cells a product's proposal form answers. */
export function specialtyAnswerKeysOf(product: SpecialtyProduct): Set<string> {
  const keys = new Set<string>();
  for (const questionnaire of FORMATS[product].questionnaire) {
    for (const item of questionnaire.items) {
      if (item.kind === 'question') keys.add(item.id);
      if (item.kind === 'table') {
        item.rows.forEach((label, row) => {
          item.columns.forEach((_column, column) => {
            // A labelled row's first column is its label.
            if (column > 0 || label === null) keys.add(`${item.id}:${row}:${column}`);
          });
        });
      }
    }
  }
  return keys;
}
