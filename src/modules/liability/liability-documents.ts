import { continuesPolicy } from '../../shared/case-types.ts';
import {
  LIABILITY_POLICY_TYPES,
  LIABILITY_PRODUCT_LABELS,
  LIABILITY_REFERENCE_PREFIXES,
  LIABILITY_TYPE_LABELS,
  formatDate,
  formatIndianNumber,
  liabilityLimitWord,
  liabilityLineLabel,
  liabilityLowestInsurer,
  liabilityNetPremium,
  liabilityPremium,
  liabilityPremiumLines,
  type LiabilityCase,
  type LiabilityDocumentKind,
  type LiabilityQuestionnaireForm,
  type LiabilityTerm,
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
import { LIABILITY_QUESTIONNAIRES } from './liability-questionnaires.ts';

// The liability documents in the client's formats (new-implementation/*.xlsx): the Data Sheet
// (Public Liability's own sheet, or the product's proposal forms with the answers recorded), the
// RFQ to insurers (Existing, Proposed and an Insurer Response column), the QCR comparing the
// insurers' premiums and answers line by line, and the placement slip. Each is drawn by the
// shared sheet engine, so Excel and PDF say the same thing and carry the letterhead of every
// other document.

const label = (name: string, value: string): SheetRow => ({ cells: [name, value], style: 'label' });
const rupees = (value: string | null | undefined) =>
  value ? `₹${formatIndianNumber(value, value.includes('.') ? 2 : 0)}` : '—';
const pad = (cells: SheetCell[], span: number): SheetCell[] => [
  ...cells,
  ...new Array<null>(Math.max(0, span - cells.length)).fill(null),
];
const period = (record: LiabilityCase) =>
  `${formatDate(record.policyStart)} to ${formatDate(record.policyEnd)}`;
const continuing = (record: LiabilityCase) => continuesPolicy(record.type) && record.existing;

/** "Ref Policy No: Fresh" on new business, the expiring policy's number otherwise. */
function policyNoLine(record: LiabilityCase): string {
  const number = continuesPolicy(record.type)
    ? (record.existing?.policyNumber ?? LIABILITY_TYPE_LABELS[record.type])
    : 'Fresh';
  const version = record.dataSheetVersion > 1 ? ` · Version ${record.dataSheetVersion}` : '';
  return `Ref Policy No: ${number} · Ref: ${record.reference}${version}`;
}

function insuredRows(record: LiabilityCase, options: { dueDate?: boolean } = {}): SheetRow[] {
  return [
    label('Policy Type', LIABILITY_POLICY_TYPES[record.product]),
    label('Insured Name', record.client.name),
    label('Insured GST No', record.client.gstin ?? '—'),
    label('Communication Address', record.client.address || '—'),
    ...record.riskLocations.map((location, index) => label(`Risk Location ${index + 1}`, location)),
    label('Policy Period', period(record)),
    label('Nature of business', record.natureOfBusiness ?? '—'),
    ...(record.product === 'PUBLIC' && !record.website
      ? []
      : [label('Website Address', record.website ?? '—')]),
    ...(options.dueDate ? [label('Quotes required by', formatDate(record.dueDate))] : []),
  ];
}

function listRows(heading: string, items: readonly string[]): SheetRow[] {
  if (items.length === 0) return [];
  return [
    { cells: [heading], style: 'section' },
    ...items.map((item, index) => label(String(index + 1), item)),
  ];
}

function liftRows(record: LiabilityCase): SheetRow[] {
  if (record.lifts.length === 0) return [];
  return [
    { cells: ['Lift details'], style: 'section' },
    ...record.lifts.map((lift, index) =>
      label(
        `Lift ${index + 1}`,
        [
          ['Risk location', lift.location],
          ['No of Lift', lift.count],
          ['Make', lift.make],
          ['Serial No', lift.serialNo],
          ['Year of Make', lift.yearOfMake],
          ['No of Person', lift.persons],
          ['Carrying Capacity', lift.capacity],
        ]
          .map(([name, value]) => `${name}: ${value ?? '—'}`)
          .join(' · '),
      ),
    ),
  ];
}

function expiringRows(record: LiabilityCase, withPremium = true): SheetRow[] {
  const existing = record.existing;
  if (!continuesPolicy(record.type) || !existing) return [];
  const premium = existing.netPremium
    ? liabilityPremium(existing.netPremium, record.gstRatePercent)
    : null;
  return [
    { cells: ['Expiring policy details'], style: 'section' },
    ...(existing.policyNumber ? [label('Policy No:', existing.policyNumber)] : []),
    label(`${liabilityLimitWord(record.product)}:`, rupees(existing.limit)),
    ...(withPremium ? [label('Premium incl GST:', rupees(premium?.totalPremium))] : []),
    label('Insurer:', existing.insurer ?? '—'),
    label('Changes in renewal quote:', existing.changes ?? 'Nil'),
    label('Claim details if any:', existing.claims ?? 'Nil'),
  ];
}

/** Lines grouped under their sub-headings, in the order they come. */
function grouped(
  rows: readonly LiabilityTerm[],
): { group: string | null; rows: LiabilityTerm[] }[] {
  const groups: { group: string | null; rows: LiabilityTerm[] }[] = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last && last.group === row.group) last.rows.push(row);
    else groups.push({ group: row.group, rows: [row] });
  }
  return groups;
}

/**
 * A block of lines (deductibles, coverages, exclusions): a heading row with the columns, a
 * sub-heading per group, then each line with its Existing (continuing cases) and Proposed
 * values and the rest of the row's cells.
 */
function termRows(
  heading: string,
  rows: readonly LiabilityTerm[],
  record: LiabilityCase,
  columns: string[],
  rest: (row: LiabilityTerm) => SheetCell[],
  span: number,
): SheetRow[] {
  if (rows.length === 0) return [];
  const withExisting = Boolean(continuing(record));
  // A policy whose terms were never entered has nothing to compare with.
  const compared = withExisting && rows.some((row) => row.existing);
  const changed = (row: LiabilityTerm) => compared && differs(row.existing, row.proposed);
  return [
    {
      cells: pad(
        [heading, ...(withExisting ? ['Existing Policy'] : []), 'Proposed Policy', ...columns],
        span,
      ),
      style: 'header',
    },
    ...(rows.some(changed) ? [CHANGED_NOTE] : []),
    ...grouped(rows).flatMap(({ group, rows: lines }) => [
      ...(group ? [{ cells: [group], style: 'section' as const }] : []),
      ...lines.map((row) => ({
        ...(changed(row) ? { changed: [2] } : {}),
        cells: pad(
          [
            row.label,
            ...(withExisting ? [row.existing ?? '—'] : []),
            row.proposed ?? '—',
            ...rest(row),
          ],
          span,
        ),
      })),
    ]),
  ];
}

/** The Existing column's premium on Option 1's first line: the policy in force. */
function existingPremiumOf(record: LiabilityCase, optionIndex: number, lineIndex: number) {
  if (optionIndex !== 0 || lineIndex !== 0 || !record.existing?.netPremium) return null;
  return liabilityPremium(record.existing.netPremium, record.gstRatePercent);
}

/**
 * The premium details: each limit option with its limit, then per premium line (or the option
 * itself) the Net Premium, GST and Total, with a cell per insurer column.
 */
function premiumRows(
  record: LiabilityCase,
  span: number,
  insurerCells: (
    optionId: string,
    variantId: string | null,
  ) => {
    net: SheetCell[];
    gst: SheetCell[];
    total: SheetCell[];
  },
  insurerHeadings: string[],
): SheetRow[] {
  const withExisting = Boolean(continuing(record));
  const gst = `GST ${record.gstRatePercent}%`;
  const lines = record.variants.length === 0 ? [null] : record.variants;
  return [
    {
      cells: pad(
        [
          'Premium details',
          ...(withExisting ? ['Existing Policy'] : []),
          'Proposed Policy',
          ...insurerHeadings,
        ],
        span,
      ),
      style: 'header',
    },
    ...record.options.flatMap((option, optionIndex) => [
      {
        cells: pad(
          [
            option.label,
            ...(withExisting
              ? [optionIndex === 0 ? money(record.existing?.limit ?? null) : null]
              : []),
            money(option.limit),
          ],
          span,
        ),
        style: 'section' as const,
      },
      ...lines.flatMap((variant, lineIndex) => {
        const existing = existingPremiumOf(record, optionIndex, lineIndex);
        const cells = insurerCells(option.id, variant?.id ?? null);
        const row = (name: string, value: string | null | undefined, rest: SheetCell[]) =>
          pad([name, ...(withExisting ? [money(value ?? null, true)] : []), null, ...rest], span);
        return [
          ...(variant ? [{ cells: pad([variant.label], 1) }] : []),
          { cells: row('Net Premium', existing?.netPremium, cells.net) },
          { cells: row(gst, existing?.gst, cells.gst) },
          {
            cells: row('Total Premium Payable', existing?.totalPremium, cells.total),
            style: 'total' as const,
          },
        ];
      }),
    ]),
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
function prefillOf(record: LiabilityCase, prefill: string | undefined): string {
  switch (prefill) {
    case 'insured':
      return [record.client.name, record.client.address].filter(Boolean).join(', ');
    case 'website':
      return record.website ?? '';
    case 'business':
      return record.natureOfBusiness ?? '';
    case 'period':
      return period(record);
    default:
      return '';
  }
}

/** One proposal form of the product, with the answers recorded on the case. */
function questionnaireSheet(
  record: LiabilityCase,
  form: LiabilityQuestionnaireForm,
  name: string,
): SheetModel {
  const widest = Math.max(
    2,
    ...form.items.map((item) => (item.kind === 'table' ? item.columns.length : 2)),
  );
  const span = Math.max(4, widest);
  const widths = [58, ...new Array<number>(span - 1).fill(span > 4 ? 16 : 24)];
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

/** Public Liability's Data Sheet: the case itself, as the client's "Datasheet" tab lays it out. */
function publicDataSheet(record: LiabilityCase): SheetModel {
  const span = 4;
  const status = (row: LiabilityTerm) => (row.proposed ?? '').trim().toLowerCase();
  const addons = record.coverages.filter((row) => row.label !== 'Retroactive Date');
  return {
    name: 'Data Sheet',
    widths: [34, 46, 22, 22],
    rows: [
      { cells: [policyNoLine(record)] },
      { cells: pad([`Data Sheet — ${LIABILITY_POLICY_TYPES.PUBLIC}`], span), style: 'title' },
      ...insuredRows(record),
      {
        cells: ['S No', 'Description', 'Existing Sum Insured', 'Proposed Sum Insured'],
        style: 'header',
      },
      ...record.options.map((option, index) => ({
        cells: [
          index + 1,
          option.label,
          money(index === 0 ? (record.existing?.limit ?? null) : null),
          money(option.limit),
        ],
      })),
      { cells: ['S No', 'Addon coverages', 'Required', 'Not Required'], style: 'header' },
      ...addons.map((row, index) => ({
        cells: [
          index + 1,
          row.label,
          status(row) === 'required' ? '✓' : null,
          status(row) === 'not required' ? '✓' : null,
        ],
      })),
      ...liftRows(record),
      ...expiringRows(record, record.print.lastYearPremium),
      {
        cells: [
          'Note: Kindly inform us for any changes required in sum insured, address changes or coverage if any.',
        ],
        style: 'note',
      },
    ],
  };
}

/**
 * The Data Sheet sent to the client: Public Liability's own sheet, or a sheet per proposal form
 * of the product with the answers recorded (the case's details where a question is unanswered).
 */
function dataSheets(record: LiabilityCase): SheetModel[] {
  if (record.product === 'PUBLIC') return [publicDataSheet(record)];
  const taken = new Set<string>();
  // The policy in force follows the first form, as Public Liability's own sheet prints it.
  return LIABILITY_QUESTIONNAIRES[record.product].map((form, index) => {
    const sheet = questionnaireSheet(record, form, sheetName(form.title, taken));
    return index === 0
      ? { ...sheet, rows: [...sheet.rows, ...expiringRows(record, record.print.lastYearPremium)] }
      : sheet;
  });
}

/** Whether the RFQ prints a line of the block: an exclusion, unless its wording says warranty. */
function printsExclusion({ print }: LiabilityCase, row: LiabilityTerm): boolean {
  const warranty = /warrant/i.test(row.label);
  const exclusion = !warranty || /exclu/i.test(row.label);
  return (warranty && print.warranties) || (exclusion && print.exclusions);
}

/** The RFQ: the risk, the limits to quote, and every line with an Insurer Response column. */
function rfqSheet(record: LiabilityCase): SheetModel {
  const withExisting = Boolean(continuing(record));
  const span = withExisting ? 4 : 3;
  const widths = withExisting ? [56, 22, 22, 26] : [60, 24, 28];
  const blank = () => ({ net: [null], gst: [null], total: [null] });
  return {
    name: 'RFQ',
    widths,
    rows: [
      { cells: [policyNoLine(record)] },
      {
        cells: pad([`Request for Quotation — ${LIABILITY_POLICY_TYPES[record.product]}`], span),
        style: 'title',
      },
      ...insuredRows(record, { dueDate: true }),
      ...premiumRows(record, span, blank, ['Insurer Response']),
      ...termRows(
        'Excess / Deductibles',
        record.deductibles,
        record,
        ['Insurer Response'],
        () => [null],
        span,
      ),
      ...termRows('Coverages', record.coverages, record, ['Insurer Response'], () => [null], span),
      ...termRows(
        'Exclusions & Warranties',
        record.exclusions.filter((row) => printsExclusion(record, row)),
        record,
        ['Insurer Response'],
        () => [null],
        span,
      ),
      ...liftRows(record),
      ...listRows('Subjectivity', record.subjectivities),
      ...expiringRows(record, record.print.lastYearPremium),
    ],
  };
}

/**
 * The QCR: the RFQ's lines with a column per insurer that quoted — premiums (net, GST, total),
 * deductibles, coverages and exclusions as each insurer answered them — the payee, the lowest
 * total per premium line and the recommendation.
 */
function qcrSheet(record: LiabilityCase): SheetModel {
  const quotes = record.quotes;
  const withExisting = Boolean(continuing(record));
  const lead = withExisting ? 3 : 2;
  const span = lead + Math.max(1, quotes.length);
  const widths = [
    46,
    ...new Array<number>(lead - 1).fill(18),
    ...new Array<number>(span - lead).fill(22),
  ];
  const insurerCells = (optionId: string, variantId: string | null) => {
    const figures = quotes.map((quote) => {
      const net = liabilityNetPremium(quote, optionId, variantId);
      return net ? liabilityPremium(net, record.gstRatePercent) : null;
    });
    return {
      net: figures.map((item) => (item ? money(item.netPremium, true) : 'Not quoted')),
      gst: figures.map((item) => (item ? money(item.gst, true) : null)),
      total: figures.map((item) => (item ? money(item.totalPremium, true) : null)),
    };
  };
  const responseCells = (row: LiabilityTerm) =>
    quotes.map((quote) => quote.responses[row.id] ?? '—');
  const lowest = liabilityPremiumLines(record).flatMap(({ optionId, variantId }) => {
    const insurerId = liabilityLowestInsurer(quotes, optionId, variantId);
    const quote = quotes.find((item) => item.insurerId === insurerId);
    const net = quote ? liabilityNetPremium(quote, optionId, variantId) : null;
    if (!quote || !net) return [];
    return [
      label(
        liabilityLineLabel(record, optionId, variantId),
        `${quote.insurerName} – ${rupees(liabilityPremium(net, record.gstRatePercent).totalPremium)} incl GST`,
      ),
    ];
  });
  const recommended = quotes.find((quote) => quote.insurerId === record.recommendedInsurerId);
  const headings = quotes.length > 0 ? quotes.map((quote) => quote.insurerName) : ['Insurer'];
  return {
    name: 'QCR',
    widths,
    rows: [
      { cells: [policyNoLine(record)] },
      {
        cells: pad([`Quote Comparison — ${LIABILITY_POLICY_TYPES[record.product]}`], span),
        style: 'title',
      },
      ...insuredRows(record),
      ...(quotes.length === 0 ? [label('Insurance Company', 'No quotes recorded yet')] : []),
      ...premiumRows(record, span, insurerCells, headings),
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
      ...termRows(
        'Excess / Deductibles',
        record.deductibles,
        record,
        headings,
        responseCells,
        span,
      ),
      ...termRows('Coverages', record.coverages, record, headings, responseCells, span),
      ...termRows(
        'Exclusions & Warranties',
        record.exclusions,
        record,
        headings,
        responseCells,
        span,
      ),
      ...liftRows(record),
      ...listRows('Subjectivity', record.subjectivities),
      ...expiringRows(record),
    ],
  };
}

/**
 * The placement slip, to the insurer placed: the risk, the option and premium accepted, the
 * payee, the policy when issued, and every line with the terms that insurer quoted.
 */
function placementSheet(record: LiabilityCase): SheetModel {
  const placement = record.placement;
  const span = 3;
  const quote = record.quotes.find((item) => item.insurerId === placement?.insurerId);
  const policyPeriod =
    placement?.policyStart && placement.policyEnd
      ? `${formatDate(placement.policyStart)} to ${formatDate(placement.policyEnd)}`
      : period(record);
  const agreed = (heading: string, rows: readonly LiabilityTerm[]): SheetRow[] =>
    rows.length === 0
      ? []
      : [
          { cells: [heading, 'Proposed', 'As quoted by the insurer'], style: 'header' },
          ...grouped(rows).flatMap(({ group, rows: lines }) => [
            ...(group ? [{ cells: [group], style: 'section' as const }] : []),
            ...lines.map((row) => ({
              cells: [row.label, row.proposed ?? '—', quote?.responses[row.id] ?? '—'],
            })),
          ]),
        ];
  return {
    name: 'Placement Slip',
    widths: [56, 26, 30],
    rows: [
      { cells: [policyNoLine(record)] },
      {
        cells: pad([`Placement Slip — ${LIABILITY_POLICY_TYPES[record.product]}`], span),
        style: 'title',
      },
      ...insuredRows(record).filter((row) => row.cells[0] !== 'Policy Period'),
      label('Policy Period', policyPeriod),
      { cells: ['Placement'], style: 'section' },
      label('Insurance Company', placement?.insurerName ?? '—'),
      label('Option accepted', placement?.choiceLabel ?? '—'),
      label('Net Premium', rupees(placement?.premium?.netPremium)),
      label(`GST ${record.gstRatePercent}%`, rupees(placement?.premium?.gst)),
      label('Total Premium Payable', rupees(placement?.premium?.totalPremium)),
      label('Cheque / Payment in favour of', placement?.paymentInFavourOf ?? '—'),
      ...(placement?.policyNumber ? [label('Policy No', placement.policyNumber)] : []),
      ...agreed('Excess / Deductibles', record.deductibles),
      ...agreed('Coverages', record.coverages),
      ...agreed('Exclusions & Warranties', record.exclusions),
      ...liftRows(record),
      ...listRows('Subjectivity', record.subjectivities),
    ],
  };
}

const TITLES: Record<LiabilityDocumentKind, string> = {
  'data-sheet': 'Data Sheet',
  rfq: 'RFQ',
  qcr: 'QCR',
  'placement-slip': 'Placement Slip',
};

/** One of the documents of a case. */
export function liabilityDocument(
  record: LiabilityCase,
  kind: LiabilityDocumentKind,
): DocumentModel {
  const sheets =
    kind === 'data-sheet'
      ? dataSheets(record)
      : kind === 'rfq'
        ? [rfqSheet(record)]
        : kind === 'qcr'
          ? [qcrSheet(record)]
          : [placementSheet(record)];
  const prefix = LIABILITY_REFERENCE_PREFIXES[record.product];
  return {
    title: `${LIABILITY_PRODUCT_LABELS[record.product]} ${TITLES[kind]} ${record.reference} — ${record.client.name}`,
    fileBase: `${prefix}-${TITLES[kind].replace(/\s+/g, '-')}-${record.reference}${kind === 'data-sheet' && record.dataSheetVersion > 1 ? `-v${record.dataSheetVersion}` : ''}`,
    sheets,
  };
}
