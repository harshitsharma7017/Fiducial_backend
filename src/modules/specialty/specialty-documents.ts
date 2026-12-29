import { continuesPolicy } from '../../shared/case-types.ts';
import {
  SPECIALTY_FEATURES,
  SPECIALTY_POLICY_TYPES,
  SPECIALTY_PRODUCT_LABELS,
  SPECIALTY_PRODUCT_LINES,
  SPECIALTY_REFERENCE_PREFIXES,
  SPECIALTY_TYPE_LABELS,
  formatDate,
  formatIndianNumber,
  printsWording,
  specialtyBasisAmount,
  specialtyExistingTotal,
  specialtyLowestInsurer,
  specialtyPremium,
  specialtyQuotedPremium,
  type SpecialtyCase,
  type SpecialtyCondition,
  type SpecialtyDocumentKind,
  type SpecialtyItem,
  type SpecialtyLineItem,
  type SpecialtyQuestionnaireForm,
} from '../../shared/index.ts';
import {
  CHANGED_NOTE,
  differs,
  money,
  type DocumentModel,
  type SheetCell,
  type SheetModel,
  type SheetRow,
} from '../ghi/ghi-sheet.ts';
import { specialtyFieldsOf, specialtyTemplate } from './specialty-templates.ts';

// The Engineering, Marine and Miscellaneous documents in the client's formats: the Data Sheet
// (the schedule with the sums insured and the proposal form where the product has one), the RFQ
// (blank for the insurers to answer: premium, excesses, and the clauses, warranties, exclusions
// and conditions switched on for the case), the QCR comparing the insurers line by line with the payee and the
// recommendation, and the placement slip with the quote accepted. Each is drawn by the shared
// sheet engine, so Excel and PDF say the same thing and carry the letterhead.

type Quote = SpecialtyCase['quotes'][number];

const label = (name: string, value: string): SheetRow => ({ cells: [name, value], style: 'label' });
const rupees = (value: string | null | undefined) =>
  value ? `₹${formatIndianNumber(value, value.includes('.') ? 2 : 0)}` : '—';
const pad = (cells: SheetCell[], span: number): SheetCell[] => [
  ...cells,
  ...new Array<null>(Math.max(0, span - cells.length)).fill(null),
];
const period = (record: SpecialtyCase) =>
  `${formatDate(record.policyStart)} to ${formatDate(record.policyEnd)}`;
const continuing = (record: SpecialtyCase) =>
  Boolean(continuesPolicy(record.type) && record.existing);
const isMarine = (record: SpecialtyCase) => SPECIALTY_PRODUCT_LINES[record.product] === 'MARINE';

/** "Ref Policy No: New Proposal" on new business, the expiring policy's number otherwise. */
function policyNoLine(record: SpecialtyCase): string {
  const number = continuesPolicy(record.type)
    ? (record.existing?.policyNumber ?? SPECIALTY_TYPE_LABELS[record.type])
    : 'New Proposal';
  const version = record.dataSheetVersion > 1 ? ` · Version ${record.dataSheetVersion}` : '';
  return `Ref Policy No: ${number} · Ref: ${record.reference}${version}`;
}

const policyTypeOf = (record: SpecialtyCase) =>
  record.fields.policyType ?? SPECIALTY_POLICY_TYPES[record.product];

/** The schedule: the policy, the insured and every field of the product's format. */
function scheduleRows(record: SpecialtyCase, options: { dueDate?: boolean } = {}): SheetRow[] {
  const fields = specialtyFieldsOf(record.product).filter(
    (field) => field.key !== 'policyType' && field.key !== 'insuredName',
  );
  return [
    ...(isMarine(record) ? [label('Policy Department', 'Marine - Cargo Insurance')] : []),
    label('Policy Type', policyTypeOf(record)),
    label('Insured Name', record.fields.insuredName ?? record.client.name),
    label('Insured GST No', record.client.gstin ?? '—'),
    label('Communication Address', record.client.address || '—'),
    label('Policy Period', period(record)),
    ...fields.map((field) =>
      label(field.label, (record.fields[field.key] ?? '—').split('\n').join('\n')),
    ),
    ...(options.dueDate ? [label('Quotes required by', formatDate(record.dueDate))] : []),
  ];
}

/** Rows grouped under their sub-headings, in the order they come. */
function grouped<T extends { group: string | null }>(
  rows: readonly T[],
): { group: string | null; rows: T[] }[] {
  const groups: { group: string | null; rows: T[] }[] = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last && last.group === row.group) last.rows.push(row);
    else groups.push({ group: row.group, rows: [row] });
  }
  return groups;
}

/**
 * The sum insured items: a sub-heading per section, each item's existing (continuing cases) and
 * proposed sum insured, the rest of the row (the Data Sheet's detail column, or a cell per
 * insurer), and the total sum insured.
 */
function itemRows(
  record: SpecialtyCase,
  span: number,
  columns: string[],
  rest: (item: SpecialtyItem) => SheetCell[],
): SheetRow[] {
  if (record.items.length === 0) return [];
  const withExisting = continuing(record);
  return [
    {
      cells: pad(
        [
          'Description',
          ...(withExisting ? ['Existing Sum Insured'] : []),
          'Proposed Sum Insured',
          ...columns,
        ],
        span,
      ),
      style: 'header',
    },
    ...grouped(record.items).flatMap(({ group, rows }) => [
      ...(group ? [{ cells: [group], style: 'section' as const }] : []),
      ...rows.map((item) => ({
        cells: pad(
          [
            item.inTotal ? item.label : `${item.label} (not in TSI)`,
            ...(withExisting ? [money(item.existing)] : []),
            money(item.proposed),
            ...rest(item),
          ],
          span,
        ),
      })),
    ]),
    {
      cells: pad(
        [
          'Total Sum Insured (TSI)',
          ...(withExisting ? [money(specialtyExistingTotal(record.items))] : []),
          money(record.totalSumInsured),
        ],
        span,
      ),
      style: 'total',
    },
  ];
}

/** The schedule's tables (all risk items, plate glass, employees…), where rows were entered. */
function tableRows(record: SpecialtyCase, span: number): SheetRow[] {
  return record.tables
    .filter((table) => table.rows.length > 0)
    .flatMap((table) => [
      { cells: [table.title], style: 'section' as const },
      { cells: pad(['S.No', ...table.columns], span), style: 'header' as const },
      ...table.rows.map((row, index) => ({
        cells: pad(
          [
            index + 1,
            ...table.columns.map((_column, column) =>
              column === table.valueColumn ? money(row[column] || null) : row[column] || null,
            ),
          ],
          span,
        ),
      })),
    ]);
}

/** A cover's proposed value with the amount it works out to, where the format states a basis. */
const proposedOf = (record: SpecialtyCase, row: SpecialtyLineItem) => {
  const amount = specialtyBasisAmount(record.product, row.proposed, record.totalSumInsured);
  return amount ? `${row.proposed} (${rupees(amount)})` : (row.proposed ?? '—');
};

/** A block of cover or excess lines with the rest of each row's cells. */
function lineRows(
  heading: string,
  rows: readonly SpecialtyLineItem[],
  record: SpecialtyCase,
  span: number,
  columns: string[],
  rest: (row: SpecialtyLineItem) => SheetCell[],
): SheetRow[] {
  if (rows.length === 0) return [];
  const withExisting = continuing(record);
  // A policy whose terms were never entered has nothing to compare with.
  const compared = withExisting && rows.some((row) => row.existing);
  const changed = (row: SpecialtyLineItem) => compared && differs(row.existing, row.proposed);
  return [
    {
      cells: pad(
        [heading, ...(withExisting ? ['Existing Policy'] : []), 'Proposed', ...columns],
        span,
      ),
      style: 'header',
    },
    ...(rows.some(changed) ? [CHANGED_NOTE] : []),
    ...grouped(rows).flatMap(({ group, rows: lines }) => [
      ...(group && group !== heading ? [{ cells: [group], style: 'section' as const }] : []),
      ...lines.map((row) => ({
        ...(changed(row) ? { changed: [2] } : {}),
        cells: pad(
          [
            row.label,
            ...(withExisting ? [row.existing ?? '—'] : []),
            proposedOf(record, row),
            ...rest(row),
          ],
          span,
        ),
      })),
    ]),
  ];
}

const conditionText = (row: SpecialtyCondition) =>
  row.detail ? `${row.label}: ${row.detail}` : row.label;

/**
 * Warranties, exclusions and clauses: whether each is on the existing policy (continuing cases)
 * and proposed for the new one, then the rest of its row (a tick per insurer).
 */
function conditionRows(
  record: SpecialtyCase,
  conditions: readonly SpecialtyCondition[],
  span: number,
  columns: string[],
  rest: (row: SpecialtyCondition) => SheetCell[],
): SheetRow[] {
  if (conditions.length === 0) return [];
  const withExisting = continuing(record);
  const tick = (on: boolean) => (on ? '✓' : '✗');
  return [
    {
      cells: pad(
        [
          'Warranties, exclusions, clauses & conditions',
          ...(withExisting ? ['Existing Policy'] : []),
          'Proposed',
          ...columns,
        ],
        span,
      ),
      style: 'header',
    },
    ...grouped(conditions).flatMap(({ group, rows }) => [
      ...(group ? [{ cells: [group], style: 'section' as const }] : []),
      ...rows.map((row) => ({
        cells: pad(
          [
            conditionText(row),
            ...(withExisting ? [tick(row.existing)] : []),
            tick(row.proposed),
            ...rest(row),
          ],
          span,
        ),
        ...(withExisting && row.existing !== row.proposed ? { changed: [2] } : {}),
      })),
    ]),
  ];
}

function expiringRows(record: SpecialtyCase, withPremium = true): SheetRow[] {
  const existing = record.existing;
  if (!continuesPolicy(record.type) || !existing) return [];
  const project = SPECIALTY_FEATURES[record.product].projectExpiry;
  return [
    { cells: ['Expiring policy details'], style: 'section' },
    ...(existing.policyNumber ? [label('Policy No:', existing.policyNumber)] : []),
    label('Sum Insured:', rupees(existing.sumInsured)),
    ...(withPremium
      ? [label(project ? 'Premium paid:' : 'Premium incl GST:', rupees(existing.premium))]
      : []),
    ...(project ? [label('Policy Period:', existing.policyPeriod ?? '—')] : []),
    label('Insurer:', existing.insurer ?? '—'),
    ...(project
      ? [
          label('Project completion details:', existing.projectCompletion ?? '—'),
          label('Policy Extension details:', existing.policyExtension ?? '—'),
        ]
      : [label('Changes in renewal quote:', existing.changes ?? 'Nil')]),
    label('Claim details if any:', existing.claims ?? 'Nil'),
  ];
}

const noteRows = (record: SpecialtyCase): SheetRow[] =>
  record.notes.length === 0
    ? []
    : [
        { cells: ['Note'], style: 'section' },
        ...record.notes.map((note) => ({ cells: [`* ${note}`], style: 'note' as const })),
      ];

/** The premium rows of one insurer's quote for an option, as the product's format lays them out. */
function premiumLines(
  record: SpecialtyCase,
  premium: ReturnType<typeof specialtyQuotedPremium>,
  options: { showRate: boolean },
): [string, SheetCell, 'total'?][] {
  const features = SPECIALTY_FEATURES[record.product];
  const figures = premium?.netPremium
    ? specialtyPremium(premium.netPremium, record.gstRatePercent, premium.stampDuty)
    : null;
  return [
    ...(features.rate && options.showRate
      ? [['Policy Rate', premium?.rate ? `${premium.rate}%` : null] as [string, SheetCell]]
      : []),
    ['Net Premium', figures ? money(figures.netPremium, true) : null],
    [`GST ${record.gstRatePercent}%`, figures ? money(figures.gst, true) : null],
    ...(features.stampDuty
      ? [['Stamp Duty', figures ? money(figures.stampDuty, true) : null] as [string, SheetCell]]
      : []),
    [
      features.installments ? 'Premium inclusive of GST' : 'Total Premium Payable',
      figures ? money(figures.totalPremium, true) : null,
      'total',
    ],
    ...(features.installments
      ? [
          '1st Installment premium payable at inception',
          '2nd Installment premium payable',
          '3rd Installment premium payable',
          '4th Installment premium payable',
        ].map((name, index) => [name, premium?.installments[index] || null] as [string, SheetCell])
      : []),
  ];
}

/**
 * The premium details: each option as a sub-heading, then its premium rows with a cell per
 * insurer column (blank on the RFQ). The policy rate is left off when the case hides it.
 */
function premiumRows(
  record: SpecialtyCase,
  span: number,
  lead: number,
  quotes: readonly (Quote | null)[],
  headings: string[],
  options: { showRate: boolean },
): SheetRow[] {
  return [
    {
      cells: pad(['Premium details', ...new Array<null>(lead - 1).fill(null), ...headings], span),
      style: 'header',
      lead,
    },
    ...record.options.flatMap((option) => {
      const columns = quotes.map((quote) =>
        premiumLines(record, quote ? specialtyQuotedPremium(quote, option.id) : null, options),
      );
      const shape = premiumLines(record, null, options);
      return [
        ...(record.options.length > 1 || option.label !== 'Premium'
          ? [{ cells: [option.label], style: 'section' as const }]
          : []),
        ...shape.map(([name, , style], index) => ({
          cells: pad(
            [
              name,
              ...new Array<null>(lead - 1).fill(null),
              ...columns.map((column, at) =>
                quotes[at] && !specialtyQuotedPremium(quotes[at], option.id) && index === 0
                  ? 'Not quoted'
                  : (column[index]?.[1] ?? null),
              ),
            ],
            span,
          ),
          lead,
          ...(style ? { style } : {}),
        })),
      ];
    }),
  ];
}

const sheetName = (title: string, taken: Set<string>) => {
  const base = title
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
  let name = base;
  for (let n = 2; taken.has(name); n += 1) name = `${base.slice(0, 26)} ${n}`;
  taken.add(name);
  return name;
};

/** What the case already knows for a question of the proposal form. */
function prefillOf(record: SpecialtyCase, prefill: string | undefined): string {
  switch (prefill) {
    case 'insured':
      return [record.client.name, record.client.address].filter(Boolean).join(', ');
    case 'business':
      return record.fields.natureOfBusiness ?? record.client.natureOfBusiness ?? '';
    case 'period':
      return period(record);
    case 'address':
      return record.fields.riskLocation ?? record.fields.location ?? record.client.address ?? '';
    default:
      return '';
  }
}

/** The product's proposal form, with the answers recorded on the case. */
function questionnaireSheet(
  record: SpecialtyCase,
  form: SpecialtyQuestionnaireForm,
  name: string,
): SheetModel {
  const widest = Math.max(
    2,
    ...form.items.map((item) => (item.kind === 'table' ? item.columns.length : 2)),
  );
  const span = Math.max(3, widest);
  const widths = [58, ...new Array<number>(span - 1).fill(24)];
  const answer = (key: string) => record.answers[key] ?? '';
  return {
    name,
    widths,
    rows: [
      { cells: [policyNoLine(record)] },
      { cells: pad([form.title], span), style: 'title' },
      ...form.items.flatMap((item): SheetRow[] => {
        switch (item.kind) {
          case 'heading':
            return [{ cells: [item.text], style: 'section' }];
          case 'note':
            return [{ cells: [item.text], style: 'note' }];
          case 'sign':
            return [label(item.text, '')];
          case 'question':
            return [label(item.text, answer(item.id) || prefillOf(record, item.prefill))];
          case 'table':
            return [
              { cells: pad(item.columns, span), style: 'header' },
              ...item.rows.map((rowLabel, row) => ({
                cells: pad(
                  item.columns.map((_column, column) =>
                    column === 0 && rowLabel !== null
                      ? rowLabel
                      : answer(`${item.id}:${row}:${column}`) || null,
                  ),
                  span,
                ),
              })),
            ];
        }
      }),
    ],
  };
}

/**
 * The Data Sheet: the schedule, the sums insured with what each covers, the schedule's tables,
 * the expiring policy and the notes; then the proposal form where the product has one.
 */
function dataSheets(record: SpecialtyCase): SheetModel[] {
  const withExisting = continuing(record);
  const span = withExisting ? 4 : 3;
  const hasDetail = record.items.some((item) => item.detail);
  const schedule: SheetModel = {
    name: 'Data Sheet',
    widths: withExisting ? [52, 22, 22, 36] : [56, 24, 40],
    rows: [
      { cells: [policyNoLine(record)] },
      {
        cells: pad([`Data Sheet — ${SPECIALTY_PRODUCT_LABELS[record.product]}`], span),
        style: 'title',
      },
      ...scheduleRows(record),
      ...itemRows(record, span, hasDetail ? ['Items covered & sum insured limit'] : [], (item) =>
        hasDetail ? [item.detail ?? null] : [],
      ),
      ...tableRows(record, Math.max(span, 6)),
      ...expiringRows(record, record.print.lastYearPremium),
      ...noteRows(record),
    ],
  };
  const template = specialtyTemplate(record.product);
  const taken = new Set([schedule.name]);
  return [
    schedule,
    ...template.questionnaire.map((form) =>
      questionnaireSheet(record, form, sheetName(form.title, taken)),
    ),
  ];
}

/**
 * The RFQ: the schedule and sums insured, then the covers asked for, and blank for the insurers:
 * the premium, the excesses and, where the format leaves them to the quote, the warranties.
 */
function rfqSheet(record: SpecialtyCase): SheetModel {
  const withExisting = continuing(record);
  const span = withExisting ? 4 : 3;
  const response = ['Insurer Response'];
  const blank = () => [null];
  return {
    name: 'RFQ',
    widths: withExisting ? [56, 22, 22, 26] : [60, 26, 28],
    rows: [
      { cells: [policyNoLine(record)] },
      {
        cells: pad([`Request for Quotation — ${policyTypeOf(record)}`], span),
        style: 'title',
      },
      ...scheduleRows(record, { dueDate: true }),
      ...itemRows(record, span, ['Premium'], blank),
      ...tableRows(record, Math.max(span, 6)),
      ...lineRows('Coverages', record.covers, record, span, response, blank),
      ...premiumRows(record, span, span - 1, [null], response, { showRate: true }),
      ...lineRows('Excess / Deductible', record.excesses, record, span, response, blank),
      ...conditionRows(
        record,
        record.conditions.filter((row) =>
          printsWording(record.print, row, SPECIALTY_FEATURES[record.product].conditionsOnRfq),
        ),
        span,
        ['Accepted'],
        blank,
      ),
      ...expiringRows(record, record.print.lastYearPremium),
    ],
  };
}

/**
 * The QCR: the RFQ's lines with a column per insurer that quoted — premium per option, its
 * answer to each item, cover and excess, the warranties and clauses it accepts and its own extra
 * terms — the payee, the lowest total per option and the recommendation.
 */
function qcrSheet(record: SpecialtyCase): SheetModel {
  const quotes = record.quotes;
  const withExisting = continuing(record);
  const lead = withExisting ? 3 : 2;
  const span = lead + Math.max(1, quotes.length);
  const widths = [
    46,
    ...new Array<number>(lead - 1).fill(18),
    ...new Array<number>(span - lead).fill(22),
  ];
  const headings = quotes.length > 0 ? quotes.map((quote) => quote.insurerName) : ['Insurer'];
  const responses = (row: { id: string }) => quotes.map((quote) => quote.responses[row.id] ?? '—');
  const lowest = record.options.flatMap((option) => {
    const insurerId = specialtyLowestInsurer(quotes, option.id, record.gstRatePercent);
    const quote = quotes.find((item) => item.insurerId === insurerId);
    const premium = quote ? specialtyQuotedPremium(quote, option.id) : null;
    if (!quote || !premium?.netPremium) return [];
    const total = specialtyPremium(premium.netPremium, record.gstRatePercent, premium.stampDuty);
    return [label(option.label, `${quote.insurerName} – ${rupees(total.totalPremium)} incl GST`)];
  });
  const recommended = quotes.find((quote) => quote.insurerId === record.recommendedInsurerId);
  const extras = quotes.some((quote) => quote.extraConditions.length > 0)
    ? [
        {
          cells: pad(
            [
              'Additional terms as per insurer’s quote',
              ...new Array<null>(lead - 1).fill(null),
              ...quotes.map((quote) =>
                quote.extraConditions.length > 0
                  ? quote.extraConditions.map((line) => `• ${line}`).join('\n')
                  : '—',
              ),
            ],
            span,
          ),
        },
      ]
    : [];
  return {
    name: 'QCR',
    widths,
    rows: [
      { cells: [policyNoLine(record)] },
      { cells: pad([`Quote Comparison — ${policyTypeOf(record)}`], span), style: 'title' },
      ...scheduleRows(record),
      ...(quotes.length === 0 ? [label('Insurance Company', 'No quotes recorded yet')] : []),
      ...itemRows(record, span, headings, responses),
      ...tableRows(record, Math.max(span, 6)),
      ...premiumRows(record, span, lead, quotes.length > 0 ? quotes : [null], headings, {
        showRate: !record.hideRate,
      }),
      ...(quotes.length > 0
        ? [
            {
              cells: pad(
                [
                  'Cheque / Payment in favour of',
                  ...new Array<null>(lead - 1).fill(null),
                  ...quotes.map((quote) => quote.paymentInFavourOf ?? '—'),
                ],
                span,
              ),
              lead,
            },
          ]
        : []),
      ...(record.print.lowestPremium && lowest.length > 0
        ? [{ cells: ['Lowest total premium'], style: 'section' as const }, ...lowest]
        : []),
      ...(recommended
        ? [{ cells: ['Recommendation:', recommended.insurerName], style: 'highlight' as const }]
        : []),
      ...(record.remarks ? [label('Remarks', record.remarks)] : []),
      ...lineRows('Excess / Deductible', record.excesses, record, span, headings, responses),
      ...lineRows('Coverages', record.covers, record, span, headings, responses),
      ...conditionRows(record, record.conditions, span, headings, (row) =>
        quotes.map((quote) => (quote.accepted.includes(row.id) ? '✓' : '✗')),
      ),
      ...extras,
      ...expiringRows(record),
      ...noteRows(record),
    ],
  };
}

/**
 * The placement slip, to the insurer placed: the schedule, the sums insured, the option and
 * premium accepted, the payee, the policy when issued, and the terms that insurer quoted.
 */
function placementSheet(record: SpecialtyCase): SheetModel {
  const placement = record.placement;
  const span = 3;
  const quote = record.quotes.find((item) => item.insurerId === placement?.insurerId) ?? null;
  const policyPeriod =
    placement?.policyStart && placement.policyEnd
      ? `${formatDate(placement.policyStart)} to ${formatDate(placement.policyEnd)}`
      : period(record);
  const premium = quote && placement ? specialtyQuotedPremium(quote, placement.optionId) : null;
  const asQuoted = (row: { id: string }) => [quote?.responses[row.id] ?? '—'];
  const accepted = record.conditions.filter((row) => quote?.accepted.includes(row.id));
  return {
    name: 'Placement Slip',
    widths: [56, 26, 30],
    rows: [
      { cells: [policyNoLine(record)] },
      { cells: pad([`Placement Slip — ${policyTypeOf(record)}`], span), style: 'title' },
      ...scheduleRows(record).filter((row) => row.cells[0] !== 'Policy Period'),
      label('Policy Period', policyPeriod),
      ...(record.items.length > 0
        ? [
            {
              cells: ['Description', 'Sum Insured', 'As quoted by the insurer'],
              style: 'header' as const,
            },
            ...grouped(record.items).flatMap(({ group, rows }) => [
              ...(group ? [{ cells: [group], style: 'section' as const }] : []),
              ...rows.map((item) => ({
                cells: [item.label, money(item.proposed), asQuoted(item)[0] ?? null],
              })),
            ]),
            {
              cells: ['Total Sum Insured (TSI)', money(record.totalSumInsured), null],
              style: 'total' as const,
            },
          ]
        : []),
      ...tableRows(record, 6),
      { cells: ['Placement'], style: 'section' },
      label('Insurance Company', placement?.insurerName ?? '—'),
      ...(record.options.length > 1
        ? [label('Option accepted', placement?.optionLabel ?? '—')]
        : []),
      ...premiumLines(record, premium, { showRate: true }).map(([name, value]) => ({
        cells: [name, value],
        style: 'label' as const,
      })),
      label('Cheque / Payment in favour of', placement?.paymentInFavourOf ?? '—'),
      ...(placement?.policyNumber ? [label('Policy No', placement.policyNumber)] : []),
      ...(record.covers.length > 0
        ? [
            {
              cells: ['Coverages', 'Proposed', 'As quoted by the insurer'],
              style: 'header' as const,
            },
            ...grouped(record.covers).flatMap(({ group, rows }) => [
              ...(group && group !== 'Coverages'
                ? [{ cells: [group], style: 'section' as const }]
                : []),
              ...rows.map((row) => ({
                cells: [row.label, proposedOf(record, row), asQuoted(row)[0] ?? null],
              })),
            ]),
          ]
        : []),
      ...(record.excesses.length > 0
        ? [
            {
              cells: ['Excess / Deductible', 'Proposed', 'As quoted by the insurer'],
              style: 'header' as const,
            },
            ...record.excesses.map((row) => ({
              cells: [row.label, row.proposed ?? '—', asQuoted(row)[0] ?? null],
            })),
          ]
        : []),
      ...(accepted.length > 0 || (quote?.extraConditions.length ?? 0) > 0
        ? [
            { cells: ['Warranties, exclusions, clauses & conditions'], style: 'header' as const },
            ...grouped(accepted).flatMap(({ group, rows }) => [
              ...(group ? [{ cells: [group], style: 'section' as const }] : []),
              ...rows.map((row) => ({ cells: [conditionText(row)] })),
            ]),
            ...(quote?.extraConditions ?? []).map((line) => ({ cells: [line] })),
          ]
        : []),
    ],
  };
}

const TITLES: Record<SpecialtyDocumentKind, string> = {
  'data-sheet': 'Data Sheet',
  rfq: 'RFQ',
  qcr: 'QCR',
  'placement-slip': 'Placement Slip',
};

/** One of the documents of a case. */
export function specialtyDocument(
  record: SpecialtyCase,
  kind: SpecialtyDocumentKind,
): DocumentModel {
  const sheets =
    kind === 'data-sheet'
      ? dataSheets(record)
      : kind === 'rfq'
        ? [rfqSheet(record)]
        : kind === 'qcr'
          ? [qcrSheet(record)]
          : [placementSheet(record)];
  const prefix = SPECIALTY_REFERENCE_PREFIXES[record.product];
  return {
    title: `${SPECIALTY_PRODUCT_LABELS[record.product]} ${TITLES[kind]} ${record.reference} — ${record.client.name}`,
    fileBase: `${prefix}-${TITLES[kind].replace(/\s+/g, '-')}-${record.reference}${kind === 'data-sheet' && record.dataSheetVersion > 1 ? `-v${record.dataSheetVersion}` : ''}`,
    sheets,
  };
}
