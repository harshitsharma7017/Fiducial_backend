import { continuesPolicy, renewalWord } from '../../shared/case-types.ts';
import {
  formatIndianNumber,
  wholeRupees,
  ADDON_LIST_LABELS,
  BURGLARY_BASES,
  BURGLARY_BASIS_LABELS,
  DEFAULT_FIRE_COVERS,
  FIRE_GROUP_LABELS,
  ANNEXURE_SECTIONS,
  FIRE_ITEM_HEADINGS,
  FIRE_ITEMS,
  HYPOTHECATION_LABEL,
  OPEN_STOCK_LABEL,
  RISK_DETAIL_FIELDS,
  SECTION_LINES,
  SUM_INSURED_LINE,
  annexureColumnLabel,
  isAnnexureSection,
  isSectionShown,
  rfqAttributionRows,
  sectionNamed,
  type AnnexureColumn,
  type AnnexureSection,
  type RfqAttribution,
  type SectionWithLines,
  formatDate,
  quoteOptionsOf,
  type CatalogItem,
  type Cover,
  type FireGroup,
  type ProposalRecord,
} from '../../shared/index.ts';
import ExcelJS from 'exceljs';
import type { ClientDoc } from '../clients/client.model.ts';
import { occupancyText } from '../clients/clients.mapper.ts';
import {
  BURGLARY_CONTENTS_LABEL,
  STOCK_TOTAL_LABEL,
  burglaryContentsLines,
  measure,
} from './burglary-breakdown.ts';
import {
  COVER_TICK,
  COVER_TICK_ARGB,
  SECTION_HEADING_FILL_ARGB,
  TABLE_HEADER_FILL_ARGB,
} from '../documents/document-theme.ts';
import { Decimal } from '../../lib/decimal.ts';
import { cellText, frameSheet, isCovered, restyle } from '../documents/excel-template.ts';

// The RFQ in the client's layout (document 07): premium details for the insurer to fill in,
// the schedule, Fire by location, risk details and claim details. Amounts are whole rupees.
// Products, section add-ons and notes come from the product and cover masters; until those are
// uploaded, the wording of the client's RFQ format is used.

/** The masters the RFQ prints from. */
export interface RfqMasters {
  gstRatePercent: string;
  products: readonly CatalogItem<'products'>[];
  sections: readonly CatalogItem<'sections'>[];
  notes: readonly CatalogItem<'notes'>[];
  /** The clause library; without it the template's own clauses are kept. */
  clauses?: readonly CatalogItem<'clauses'>[];
}

/** Indian digit grouping (1,23,45,678) for whole rupees. */
export const RUPEES = '[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0';
// The header tint is the shared document theme's table-header colour (one source for Q2), so the
// workbook-derived PDFs and the directly-drawn Coverage Confirmation Letter match.
const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: TABLE_HEADER_FILL_ARGB },
};

const amount = (value: string | null) => (value === null ? null : Number(value));

/** A figure worth printing: documents leave out what is blank or zero. */
export const filled = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== '' && Number(value) !== 0;

/** The Terrorism cover answered as not required: its premium band is not asked for. */
export const terrorismRefused = (record: ProposalRecord) =>
  record.fire.covers.some((cover) => /terrorism/i.test(cover.name) && cover.required === false);

/**
 * Burglary's rows by basis: one when every option is on the same basis, else one for each basis
 * with the figures of the options on it (client review, 28 Dec 2026).
 */
export function burglaryBasisRows(section: ProposalRecord['sections'][number]) {
  const { basis, basisAmounts } = section;
  if (!basis || !basisAmounts) return [];
  if (![basisAmounts.proposed1, basisAmounts.proposed2].some(filled)) return [];
  const second = section.basis2 ?? basis;
  const last = section.existingBasis ?? basis;
  return BURGLARY_BASES.map((code) => ({
    basis: code,
    existing:
      code !== last
        ? null
        : section.existingBasis
          ? (basisAmounts.existing ?? null)
          : section.existing,
    proposed1: code === basis ? basisAmounts.proposed1 : null,
    proposed2: code === second ? basisAmounts.proposed2 : null,
  })).filter((row) => [row.existing, row.proposed1, row.proposed2].some(filled));
}

/**
 * The clause library's clauses a document prints: active, marked for it, and of a section the
 * case quotes (or of none). The RFQ leaves out clauses, and those headed Warranties, Exclusions or
 * Conditions, as the case's print options say. The Agreed Bank Clause names the bank, and is
 * left out without one.
 */
export function clausesFor(
  record: ProposalRecord,
  masters: RfqMasters,
  document: 'RFQ' | 'QCR' | 'PLACEMENT_SLIP',
): { heading: string; text: string }[] {
  const quoted = new Set<string>([
    'FIRE',
    ...record.sections.filter((section) => section.included).map((section) => section.code),
  ]);
  const banks = [...new Set(record.locations.flatMap((location) => location.hypothecation ?? []))];
  const printed = (heading: string) => {
    if (document !== 'RFQ') return true;
    if (/warrant/i.test(heading)) return record.print.warranties;
    if (/exclusion/i.test(heading)) return record.print.exclusions;
    if (/condition/i.test(heading)) return record.print.conditions;
    return record.print.clauses;
  };
  return (masters.clauses ?? []).flatMap((clause) => {
    const marked =
      document === 'QCR'
        ? clause.onQcr
        : document === 'PLACEMENT_SLIP'
          ? clause.onPlacementSlip
          : clause.onRfq;
    const applies =
      clause.sections.length === 0 ||
      clause.sections.some((name) => {
        const code = sectionNamed(name, masters.sections);
        return code !== null && quoted.has(code);
      });
    if (!clause.active || !marked || !applies || !printed(clause.heading)) return [];
    if (!/^agreed bank clause/i.test(clause.text)) {
      return [{ heading: clause.heading, text: clause.text }];
    }
    return banks.length > 0
      ? [{ heading: clause.heading, text: `Agreed Bank Clause: ${banks.join('; ')}` }]
      : [];
  });
}

// Headings are dark and sub-headings light (client review, 28 Oct 2026): the title and the column
// headings are white on navy; a section heading within a table is navy on the light-blue tint.
const HEADING_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: SECTION_HEADING_FILL_ARGB },
};
const WHITE = { argb: 'FFFFFFFF' };
const NAVY = { argb: SECTION_HEADING_FILL_ARGB };

/** A sub-heading row across the table: navy bold text on the light tint, centred. */
export function sectionHeading(sheet: ExcelJS.Worksheet, text: string, span: number) {
  const row = sheet.addRow([text]);
  if (span > 1) sheet.mergeCells(row.number, 1, row.number, span);
  const cell = row.getCell(1);
  cell.fill = HEADER_FILL;
  cell.font = { bold: true, color: NAVY };
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  row.height = 18;
  return row;
}

/** The mid-blue of the premium bands ("Premium without terrorism") in the client's format. */
const PREMIUM_BAND: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF5B7FBA' },
};
/** The red of a Total Premium row in the client's format. */
export const TOTAL_RED = { argb: 'FFC00000' };

/** A band across the table naming a premium block: white bold text on mid blue, centred. */
export function premiumBand(sheet: ExcelJS.Worksheet, text: string, span: number) {
  const row = sheet.addRow([text]);
  if (span > 1) sheet.mergeCells(row.number, 1, row.number, span);
  const cell = row.getCell(1);
  cell.fill = PREMIUM_BAND;
  cell.font = { bold: true, color: WHITE };
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  row.height = 18;
  return row;
}

/** The sheet's title: a larger heading, white on navy. */
export function title(sheet: ExcelJS.Worksheet, text: string, span: number) {
  const row = sectionHeading(sheet, text, span);
  const cell = row.getCell(1);
  cell.fill = HEADING_FILL;
  cell.font = { bold: true, size: 12, color: WHITE };
  row.height = 22;
}

/** A table's column headings: white bold text on navy, centred. */
export function header(sheet: ExcelJS.Worksheet, values: (string | null)[]) {
  const row = sheet.addRow(values);
  row.font = { bold: true, color: WHITE };
  row.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = HEADING_FILL;
  });
  return row;
}

const isHeaderRow = (row: ExcelJS.Row) => {
  const { fill, isMerged } = row.getCell(1);
  return fill?.type === 'pattern' && fill.fgColor?.argb === SECTION_HEADING_FILL_ARGB && !isMerged;
};

const isFigure = (cell: ExcelJS.Cell) =>
  typeof cell.value === 'number' ||
  (typeof cell.value === 'object' && cell.value !== null && 'formula' in cell.value) ||
  cellText(cell).trim() === COVER_TICK;

/**
 * Centres a sheet's tables (client review, 28 Oct 2026): the S No column, and every column holding
 * figures or ticks, so amounts and ticks line up down each column. Text columns (a description, a
 * section name) stay left, as long lines read better so. Each table runs from its column headings
 * to the next; rows above the first (the insured's details) are left as they are.
 */
export function centreTables(sheet: ExcelJS.Worksheet, columns: number): void {
  const tables: { from: number; to: number; numbered: boolean }[] = [];
  sheet.eachRow((row) => {
    if (isHeaderRow(row)) {
      const last = tables.at(-1);
      if (last) last.to = row.number - 1;
      tables.push({
        from: row.number + 1,
        to: sheet.rowCount,
        numbered: cellText(row.getCell(1)).trim() === 'S No',
      });
    }
  });
  for (const table of tables) {
    const centred = new Set<number>(table.numbered ? [1] : []);
    for (let number = table.from; number <= table.to; number += 1) {
      for (let column = 1; column <= columns; column += 1) {
        if (isFigure(sheet.getCell(number, column))) centred.add(column);
      }
    }
    for (let number = table.from; number <= table.to; number += 1) {
      for (const column of centred) {
        const cell = sheet.getCell(number, column);
        // A heading or line of text merged across columns (a recommendation, a remark) keeps its
        // own alignment; a merged total is still a figure.
        if (isCovered(cell) || cellText(cell) === '' || (cell.isMerged && !isFigure(cell))) {
          continue;
        }
        restyle(cell, {
          alignment: { ...cell.alignment, horizontal: 'center', vertical: 'middle' },
        });
      }
    }
  }
}

/** The Fire sum insured of every location added up, to the rupee. */
export function locationsTotal(record: ProposalRecord): string {
  return wholeRupees(
    record.locations
      .reduce((total, location) => total.plus(location.fireTotal), new Decimal(0))
      .toFixed(),
  );
}

/** A label and its value; nothing is printed when the value is blank. */
export function labelled(sheet: ExcelJS.Worksheet, label: string, value: string, span: number) {
  if (!value.trim()) return;
  const row = sheet.addRow([label, value]);
  row.getCell(1).font = { bold: true };
  row.getCell(2).alignment = { wrapText: true, vertical: 'top' };
  if (span > 2) sheet.mergeCells(row.number, 2, row.number, span);
}

export function money(row: ExcelJS.Row, columns: number[]) {
  for (const column of columns) row.getCell(column).numFmt = RUPEES;
}

function addressLine(location: NonNullable<ProposalRecord['locations'][number]['location']>) {
  const { address } = location;
  return [address.line1, address.line2, address.city, `${address.state} ${address.pincode}`]
    .filter(Boolean)
    .join(', ');
}

function premiumDetails(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  gstRate: number,
  heading?: string,
  attribution?: RfqAttribution,
) {
  const sheet = workbook.addWorksheet('premium details');
  sheet.columns = [{ width: 50 }, { width: 30 }];
  const renewal = continuesPolicy(record.type);
  title(
    sheet,
    heading ??
      (renewal
        ? `RFQ FOR ${renewalWord(record.type)} — PROPERTY INSURANCE`
        : 'RFQ FOR NEW BUSINESS — PROPERTY INSURANCE'),
    4,
  );
  labelled(sheet, 'Insured Name:', record.client.name, 2);
  labelled(sheet, 'Reference:', record.reference, 2);
  // A2: who approved the RFQ. Reflects the actual records, not whoever exports it.
  if (attribution) {
    for (const [label, value] of rfqAttributionRows(attribution)) {
      labelled(sheet, `${label}:`, value, 2);
    }
  }
  if (renewal && record.existing) {
    const existing = record.existing;
    labelled(
      sheet,
      'Existing policy:',
      `${existing.policyNumber ? `${existing.policyNumber} with ` : ''}${existing.insurer}`,
      2,
    );
    const premium = record.existing.premiumInclGst;
    if (premium && record.print.lastYearPremium) {
      const row = sheet.addRow(['Existing premium:', amount(premium)]);
      row.getCell(1).font = { bold: true };
      money(row, [2]);
    }
  }
  labelled(sheet, 'Quotes needed by:', formatDate(record.dueDate), 2);
  const asked = quoteOptionsOf(record);

  for (const [option, number] of [
    ['P1', 1],
    ['P2', 2],
    ['P3', 3],
  ] as const) {
    if (!asked.includes(option)) continue;
    sheet.addRow([]);
    sectionHeading(sheet, `Quote Option ${number}: For Proposed Sum Insured Option ${number}`, 2);
    header(sheet, ['Coverage Section', 'Sum Insured']);
    const fire =
      option === 'P1'
        ? record.fire.proposed1
        : option === 'P2'
          ? record.fire.proposed2
          : record.fire.proposed3;
    if (filled(fire)) money(sheet.addRow(['Fire', amount(fire)]), [2]);
    // B5: only sections marked required appear; Not-required ones are omitted entirely, and so
    // is a section with no sum insured for this option. Option 3 is Fire's: the other sections
    // are quoted at their Option 1 figures in it.
    for (const section of record.sections.filter(isSectionShown)) {
      const value = option === 'P2' ? section.proposed2 : section.proposed1;
      if (!filled(value)) continue;
      const row = sheet.addRow([section.name, amount(value)]);
      money(row, [2]);
    }
    terrorismTotals(sheet, gstRate, terrorismRefused(record));
  }
}

/**
 * The totals of a quote block as the client reads them (27 and 28 Oct 2026): a "Premium without
 * terrorism" band then a "Premium with terrorism" band, each with its Net Premium (filled in by
 * the insurer), Add: GST and Total Premium as formulas. The premiums are not repeated against the
 * sections above; the same layout as the QCR.
 */
function terrorismTotals(sheet: ExcelJS.Worksheet, gstRate: number, refused: boolean) {
  // Without the Terrorism cover only the premium without it is asked for.
  const bands = ['Premium without terrorism', ...(refused ? [] : ['Premium with terrorism'])];
  for (const label of bands) {
    premiumBand(sheet, label, 2);
    const at = sheet.rowCount + 1;
    const rows = [
      sheet.addRow(['Net Premium', null]),
      sheet.addRow([`Add: GST ${gstRate}%`, { formula: `ROUND(B${at}*${gstRate / 100},2)` }]),
      sheet.addRow(['Total Premium', { formula: `B${at}+B${at + 1}` }]),
    ];
    for (const row of rows) money(row, [2]);
    rows[2]!.font = { bold: true, color: TOTAL_RED };
  }
}

export function schedule(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  client: ClientDoc,
  masters: RfqMasters,
  document: 'RFQ' | 'QCR' = 'RFQ',
  /** The QCR leaves out an option column no insurer quoted on. */
  options: { option2?: boolean; option3?: boolean } = {},
) {
  const sectionMaster = new Map(masters.sections.map((section) => [section.code, section]));
  // The client format's "Existing Sum Insured" column: only for continuing cases (renewals and
  // roll overs, client rule 16/25 Nov 2026); new business never shows an Existing column.
  const withExisting = continuesPolicy(record.type) && record.existing !== null;
  const existing = record.existing;
  const copy = record.existingPolicy;
  // Option 2's column only when the case asks for Option 2 (a Fire line or an included section has
  // an Option 2 figure), as its quote block; Option 3 is a Fire figure: its column is there only
  // when a Fire line has one.
  const withOption2 = quoteOptionsOf(record).includes('P2') && (options.option2 ?? true);
  const withOption3 = record.fire.proposed3 !== null && (options.option3 ?? true);
  const span = (withExisting ? 4 : 3) + (withOption2 ? 1 : 0) + (withOption3 ? 1 : 0);
  const amountColumns = Array.from({ length: span - 2 }, (_, index) => index + 3);
  const figures = (
    existingValue: string | null | undefined,
    p1: string | null | undefined,
    p2: string | null | undefined,
    p3: string | null | undefined = null,
  ) => [
    ...(withExisting ? [amount(existingValue ?? null)] : []),
    amount(p1 ?? null),
    ...(withOption2 ? [amount(p2 ?? null)] : []),
    ...(withOption3 ? [amount(p3 ?? null)] : []),
  ];
  // The S No column is centred (client review, 27 Oct 2026).
  const numbered = (row: ExcelJS.Row) => {
    row.getCell(1).alignment = { horizontal: 'center', vertical: 'top' };
    return row;
  };
  // C-6: the add-on covers asked for, a green tick in each option column; those not required, or
  // not answered, are left out.
  const covers = (list: readonly Cover[], option2: boolean, option3 = false) => {
    list
      .filter((cover) => cover.required === true)
      .forEach((cover, index) => {
        const row = sheet.addRow([
          index === 0 ? 'Addon coverages' : null,
          cover.name,
          ...(withExisting ? [COVER_TICK] : []),
          COVER_TICK,
          ...(withOption2 ? [option2 ? COVER_TICK : null] : []),
          ...(withOption3 ? [option3 ? COVER_TICK : null] : []),
        ]);
        row.eachCell((cell) => {
          if (cell.value !== COVER_TICK) return;
          cell.font = { bold: true, color: { argb: COVER_TICK_ARGB } };
          cell.alignment = { horizontal: 'center' };
        });
      });
  };
  const sheet = workbook.addWorksheet('schedule');
  // The description is narrower than the client's sheet so the PDF keeps a readable size.
  sheet.columns = [
    { width: 16 },
    { width: 52 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
  ].slice(0, span);
  // No policy number above the title: it is in the Existing Policy row.
  title(
    sheet,
    document === 'QCR'
      ? 'QUOTE COMPARISON - SCHEDULE FOR PROPERTY INSURANCE'
      : 'RFQ - SCHEDULE FOR PROPERTY INSURANCE',
    span,
  );
  labelled(sheet, 'Insured Name', client.name, span);
  labelled(sheet, 'Insured GST No', record.client.gstin ?? '', span);
  const { address } = client;
  labelled(
    sheet,
    'Communication Address',
    [address.line1, address.line2, address.city, `${address.state} ${address.pincode}`]
      .filter(Boolean)
      .join(', '),
    span,
  );
  // With several locations, each one's Fire sum insured, then the total of all of them.
  const several = record.locations.length > 1;
  record.locations.forEach((location, index) => {
    const text = location.location
      ? `${location.location.name}: ${addressLine(location.location)}`
      : location.locationId;
    const total = several
      ? ` — Fire sum insured ₹${formatIndianNumber(wholeRupees(location.fireTotal), 0)}`
      : '';
    labelled(sheet, index === 0 ? 'Risk Location' : '', `${text}${total}`, span);
  });
  if (several) {
    labelled(
      sheet,
      'Total Sum Insured (all locations)',
      `₹${formatIndianNumber(locationsTotal(record), 0)}`,
      span,
    );
  }
  labelled(
    sheet,
    'Policy Period',
    record.policyStart && record.policyEnd
      ? `${formatDate(record.policyStart)} to ${formatDate(record.policyEnd)}`
      : record.policyStart
        ? `For 1 year from ${formatDate(record.policyStart)}`
        : 'For 1 year from date of payment',
    span,
  );
  if (withExisting && existing) {
    const period =
      copy?.periodStart && copy.periodEnd
        ? `${formatDate(copy.periodStart)} to ${formatDate(copy.periodEnd)}`
        : null;
    const premium =
      existing.premiumInclGst && (document === 'QCR' || record.print.lastYearPremium)
        ? `premium ₹${formatIndianNumber(wholeRupees(existing.premiumInclGst), 0)} including GST`
        : null;
    // The existing insurance company on a row of its own, then the policy it holds.
    labelled(sheet, 'Existing Insurer', existing.insurer, span);
    labelled(
      sheet,
      'Existing Policy',
      [existing.policyNumber, period, premium].filter(Boolean).join(', '),
      span,
    );
  }
  labelled(sheet, 'Nature of business', client.natureOfBusiness ?? '—', span);
  labelled(sheet, 'Occupancy', occupancyText(client) ?? '—', span);

  // The Data Sheet's note is for the insurer: on the RFQ, never the QCR (28 Dec 2026).
  if (document === 'RFQ' && record.notes) {
    labelled(sheet, 'Note to Insurer', record.notes, span);
  }

  sheet.addRow([]);
  header(sheet, [
    'S No',
    'Description',
    ...(withExisting ? ['Existing Sum Insured'] : []),
    'Proposed Sum Insured - Option 1',
    ...(withOption2 ? ['Proposed Sum Insured - Option 2'] : []),
    ...(withOption3 ? ['Proposed Sum Insured - Option 3'] : []),
  ]);
  sectionHeading(sheet, 'Fire & Allied Perils', span);
  // Lines with no figure are left out; the others are numbered in order.
  let fireNumber = 0;
  for (const line of record.fire.groups) {
    if (![line.existing, line.proposed1, line.proposed2, line.proposed3].some(filled)) continue;
    fireNumber += 1;
    const row = numbered(
      sheet.addRow([
        fireNumber,
        FIRE_GROUP_LABELS[line.group],
        ...figures(line.existing, line.proposed1, line.proposed2, line.proposed3),
      ]),
    );
    row.getCell(2).alignment = { wrapText: true };
    money(row, amountColumns);
  }
  // The items added on the case, each a line of its own.
  for (const extra of record.fire.extras) {
    if (![extra.existing, extra.proposed1, extra.proposed2, extra.proposed3].some(filled)) continue;
    fireNumber += 1;
    const row = numbered(
      sheet.addRow([
        fireNumber,
        extra.description,
        ...figures(extra.existing, extra.proposed1, extra.proposed2, extra.proposed3),
      ]),
    );
    row.getCell(2).alignment = { wrapText: true };
    money(row, amountColumns);
  }
  const total = sheet.addRow([
    null,
    'Total Sum Insured - Fire & Allied Perils',
    ...figures(
      record.fire.existing,
      record.fire.proposed1,
      record.fire.proposed2,
      record.fire.proposed3,
    ),
  ]);
  total.font = { bold: true };
  money(total, amountColumns);
  const fire = sectionMaster.get('FIRE');
  covers(
    record.fire.covers.length > 0
      ? record.fire.covers
      : (fire ? fire.addons : DEFAULT_FIRE_COVERS).map((name) => ({ name, required: null })),
    record.fire.proposed2 !== null,
    withOption3,
  );
  // The policy (its sum insured range) is not printed (client review, 28 Dec 2026). The additional
  // add-on cover row is the RFQ's: the QCR leaves it out (QCR-5).
  if (document === 'RFQ' && record.addons.length > 0) {
    sheet.addRow(['Additional Addon cover', 'Details as per attached list of addons']);
  }
  // The RFQ prints the Data Sheet's Fire & Burglary table under Burglary (with hypothecation and
  // stock in the open), when Burglary is the Fire contents.
  const contentsTable =
    document === 'RFQ' &&
    record.sections.some((section) => section.code === 'BURGLARY' && isSectionShown(section))
      ? burglaryContentsLines(record)
      : [];
  for (const location of contentsTable.length > 0 ? [] : record.locations) {
    const name = location.location?.name ?? location.locationId;
    if (location.hypothecation)
      sheet.addRow(['Hypothecation', `${name}: ${location.hypothecation}`]);
    if (location.openStock)
      sheet.addRow(['Stock kept at open space', `${name}: ${location.openStock}`]);
  }

  const included = record.sections.filter(isSectionShown);
  for (const section of included) {
    // The Data Sheet's lines for the section (D-4), then its sum insured; blank lines are left
    // out, and so is a section with nothing in it.
    const lines = (SECTION_LINES[section.code as SectionWithLines] ?? []).filter(
      (line) =>
        SUM_INSURED_LINE[section.code] !== line.key &&
        [section.existingLines[line.key], section.lines[line.key], section.lines2[line.key]].some(
          filled,
        ),
    );
    const annexureItems = isAnnexureSection(section.code) ? section.annexure.length : 0;
    const sumInsured =
      [section.existing, section.proposed1, section.proposed2].some(filled) || annexureItems > 0;
    const asked = section.covers.some((cover) => cover.required === true);
    if (lines.length === 0 && !sumInsured && !asked) continue;
    sheet.addRow([]);
    sectionHeading(sheet, section.name, span);
    let number = 1;
    for (const line of lines) {
      const row = numbered(
        sheet.addRow([
          number,
          line.label,
          ...figures(
            section.existingLines[line.key],
            section.lines[line.key],
            section.lines2[line.key],
          ),
        ]),
      );
      if (line.kind === 'rupees') money(row, amountColumns);
      number += 1;
    }
    const breakdown =
      section.code === 'BURGLARY' ? contentsTable.filter((line) => line.kind === 'total') : [];
    let breakdownSeq = 1;
    for (const line of breakdown) {
      const isNumbered = line.number !== null && /^\d+$/.test(line.number);
      const seqNumber = isNumbered ? breakdownSeq++ : line.number;
      const row = sheet.addRow([
        seqNumber,
        line.label,
        ...figures(line.existing, line.proposed1, line.proposed2),
      ]);
      row.getCell(1).alignment = { horizontal: 'center', vertical: 'top' };
      row.getCell(2).alignment = { wrapText: true, indent: line.kind === 'sub' ? 2 : 0 };
      if (line.kind === 'heading' || line.kind === 'total') row.font = { bold: true };
      money(row, amountColumns);
    }
    if (sumInsured) {
      const sumInsuredLine = SECTION_LINES[section.code as SectionWithLines]?.find(
        (line) => line.key === SUM_INSURED_LINE[section.code],
      );
      const row = sheet.addRow([
        // Under the Data Sheet's table, Burglary's own sum insured is a total, not numbered.
        breakdown.length > 0 ? null : number,
        isAnnexureSection(section.code)
          ? `As per Annexure${annexureItems > 0 ? ` (${annexureItems} ${annexureItems === 1 ? 'item' : 'items'})` : ''}`
          : breakdown.length > 0
            ? BURGLARY_CONTENTS_LABEL
            : (sumInsuredLine?.label ?? 'Sum insured'),
        ...figures(section.existing, section.proposed1, section.proposed2),
      ]);
      if (breakdown.length > 0) row.font = { bold: true };
      money(numbered(row), amountColumns);
    }
    // C-3: the sum insured on the chosen basis (100% or first loss), or on each of them.
    for (const row of burglaryBasisRows(section)) {
      money(
        sheet.addRow([
          null,
          `Total Sum Insured - Burglary on ${BURGLARY_BASIS_LABELS[row.basis]}`,
          ...figures(row.existing, row.proposed1, row.proposed2),
        ]),
        amountColumns,
      );
    }
    covers(section.covers, section.proposed2 !== null);
  }
  // The clause library on the RFQ, grouped under its headings.
  const clauses = document === 'RFQ' ? clausesFor(record, masters, 'RFQ') : [];
  if (clauses.length > 0) {
    sheet.addRow([]);
    sectionHeading(sheet, 'Clauses to be attached', span);
    clauses.forEach((clause, index) => {
      const row = sheet.addRow([
        clause.heading === clauses[index - 1]?.heading ? null : clause.heading,
        clause.text,
      ]);
      row.getCell(1).alignment = { wrapText: true, vertical: 'middle' };
      sheet.mergeCells(row.number, 2, row.number, span);
      row.getCell(2).alignment = { wrapText: true, vertical: 'middle' };
      row.height = Math.max(15, Math.ceil(clause.text.length / 90) * 15);
    });
  }
  // B5: the "Not required: …" line is removed; Not-required sections are simply omitted. The
  // notes are not on the schedule (client review, 27 Oct 2026): the RFQ has none, the QCR shows
  // them on its premium comparison.
}

/**
 * Fire & Burglary per location in the client's Data Sheet layout: the 7 numbered items with their
 * sub-items (headings 1, 2 and 5 show the sum of theirs), the total,
 * then hypothecation and stock in open space.
 *
 * Two columns: Proposed Option 1 (each item's sum insured at the location) and Proposed Option 2,
 * the latter only when the case asks for Option 2, as on the schedule. Option 2 is entered per Fire
 * line for the whole case, not per item or location, so it sits on the row that stands for the
 * line (headings 1 and 5, the single-item lines, item 6 or its stock total with 6a) and on the
 * total. With several locations it cannot be split between them: the column then stays blank and
 * a note points to the schedule.
 */
function fireByLocation(workbook: ExcelJS.Workbook, record: ProposalRecord) {
  const sheet = workbook.addWorksheet('fire by location');
  const withOption2 = quoteOptionsOf(record).includes('P2');
  const span = withOption2 ? 4 : 3;
  const amountColumns = withOption2 ? [3, 4] : [3];
  sheet.columns = [
    { width: 6 },
    { width: 70 },
    { width: 22 },
    ...(withOption2 ? [{ width: 22 }] : []),
  ];
  title(sheet, 'FIRE & BURGLARY — SUM INSURED BY LOCATION', span);
  // Option 2 per line is the case's: placed per location only when the case has one location.
  const single = record.locations.length === 1;
  const lineOf = new Map(record.fire.groups.map((line) => [line.group, line]));
  const option2Of = (group: FireGroup) => (single ? (lineOf.get(group)?.proposed2 ?? null) : null);
  const figures = (option1: string | number | null, option2: string | null = null) => [
    option1,
    ...(withOption2 ? [option2 === null ? null : amount(option2) || null] : []),
  ];
  if (withOption2 && !single) {
    const note = sheet.addRow([
      null,
      'Proposed Option 2 is entered per Fire line for all the locations together; see the schedule for its figures.',
    ]);
    note.getCell(2).alignment = { wrapText: true };
    note.font = { italic: true };
  }
  for (const location of record.locations) {
    sheet.addRow([]);
    const place = location.location;
    // No heading with the location's name: its address opens the block.
    if (place) {
      sheet.addRow([addressLine(place)]);
      sheet.addRow([
        [
          place.district ? `District ${place.district}` : null,
          place.eqZone ? `EQ zone ${place.eqZone}` : null,
          place.occupancy
            ? `Occupancy ${place.occupancy.tacCode} — ${place.occupancy.description}`
            : null,
        ]
          .filter(Boolean)
          .join(' · '),
      ]);
    }
    header(sheet, [
      'S No',
      'Description',
      'Proposed Option 1',
      ...(withOption2 ? ['Proposed Option 2'] : []),
    ]);
    const saved = new Map(location.fire.map((item) => [item.key, item]));
    // Items with no area, rate or sum insured are left out, and so is a heading with nothing under it.
    const itemFilled = (key: string) => {
      const values = saved.get(key as never);
      return Boolean(
        values &&
        [values.sqFt, values.ratePerSqFt, values.sumInsured].some((value) => filled(value)),
      );
    };
    const buildings = location.buildings.filter((building) => filled(building.sumInsured));
    const headed = new Set<string>();
    const groupSubSeq = new Map<string, number>();
    let itemSeq = 1;
    for (const item of FIRE_ITEMS) {
      const groupFilled =
        FIRE_ITEMS.some((other) => other.group === item.group && itemFilled(other.key)) ||
        (item.group === 'BUILDING' && buildings.length > 0) ||
        option2Of(item.group) !== null;
      if (!groupFilled) continue;
      const heading = FIRE_ITEM_HEADINGS[item.group];
      if (heading && !headed.has(item.group)) {
        headed.add(item.group);
        // D1: the Building heading's subtotal is its civil-structure sub-items plus the buildings.
        const itemsSubtotal = FIRE_ITEMS.filter((other) => other.group === item.group)
          .map((other) => saved.get(other.key)?.sumInsured ?? '0')
          .reduce((total, value) => total + Number(value), 0);
        const buildingsSubtotal = item.group === 'BUILDING' ? Number(location.buildingsTotal) : 0;
        const subtotal = itemsSubtotal + buildingsSubtotal;
        const row = sheet.addRow([
          String(itemSeq++),
          heading.label,
          ...figures(subtotal || null, option2Of(item.group)),
        ]);
        row.font = { bold: true };
        row.getCell(1).alignment = { horizontal: 'center' };
        row.getCell(2).alignment = { wrapText: true };
        money(row, amountColumns);
        // D1: list each building under the Building heading, with its area, rate and sum insured.
        if (item.group === 'BUILDING') {
          buildings.forEach((building, index) => {
            const buildingRow = sheet.addRow([
              null,
              `${building.name ?? `Building ${index + 1}`}${measure(building.sqFt, building.ratePerSqFt)}`,
              ...figures(amount(building.sumInsured) || null),
            ]);
            buildingRow.getCell(2).alignment = { wrapText: true, indent: 2 };
            money(buildingRow, amountColumns);
          });
        }
      }
      // An item's own line stays, without figures, when only its sub-items are filled (6 over 6a).
      const parent = heading === undefined && item.number.length === 1;
      if (!itemFilled(item.key) && !parent) continue;
      // The line's Option 2 goes on its own item, or on a stock total when 6a is shown too.
      const subsShown =
        parent &&
        FIRE_ITEMS.some(
          (other) => other.group === item.group && other.number.length > 1 && itemFilled(other.key),
        );
      const values = saved.get(item.key);
      const sub = heading !== undefined || item.number.length > 1;
      let subLetter = '';
      if (sub) {
        const nextIndex = groupSubSeq.get(item.group) ?? 0;
        subLetter = String.fromCharCode(97 + nextIndex); // 0 -> 'a', 1 -> 'b', 2 -> 'c', ...
        groupSubSeq.set(item.group, nextIndex + 1);
      }
      // The S No column holds the items' numbers only; a sub-item's letter opens its description,
      // indented under its item, sequentially as a), b), c), so points and sub-points line up.
      const row = sheet.addRow([
        sub ? null : String(itemSeq++),
        `${sub ? `${subLetter}) ` : ''}${item.label}${values ? measure(values.sqFt, values.ratePerSqFt) : ''}`,
        ...figures(
          values ? amount(values.sumInsured) || null : null,
          parent && !subsShown ? option2Of(item.group) : null,
        ),
      ]);
      row.getCell(1).alignment = { horizontal: 'center' };
      row.getCell(2).alignment = { wrapText: true, indent: sub ? 2 : 0 };
      money(row, amountColumns);
      // After the last shown sub-item of 6: the line's total, carrying its Option 2.
      const lastOfGroup = !FIRE_ITEMS.slice(FIRE_ITEMS.indexOf(item) + 1).some(
        (other) => other.group === item.group && itemFilled(other.key),
      );
      if (sub && heading === undefined && lastOfGroup && option2Of(item.group) !== null) {
        const groupTotal = FIRE_ITEMS.filter((other) => other.group === item.group)
          .map((other) => saved.get(other.key)?.sumInsured ?? '0')
          .reduce((total, value) => total + Number(value), 0);
        const stockTotal = sheet.addRow([
          null,
          STOCK_TOTAL_LABEL,
          ...figures(groupTotal || null, option2Of(item.group)),
        ]);
        stockTotal.font = { bold: true };
        money(stockTotal, amountColumns);
      }
    }
    // The items added on the case, numbered after the Data Sheet's.
    record.fire.extras.forEach((extra) => {
      const here = location.extras.find((item) => item.id === extra.id)?.amount ?? null;
      const second = single ? extra.proposed2 : null;
      if (![here, second].some(filled)) return;
      const row = sheet.addRow([
        String(itemSeq++),
        extra.description,
        ...figures(amount(here), second),
      ]);
      row.getCell(1).alignment = { horizontal: 'center' };
      row.getCell(2).alignment = { wrapText: true };
      money(row, amountColumns);
    });
    const total = sheet.addRow([
      null,
      'Total sum insured',
      ...figures(amount(location.fireTotal), single ? record.fire.proposed2 : null),
    ]);
    total.font = { bold: true };
    money(total, amountColumns);
    const extras = [
      [HYPOTHECATION_LABEL, location.hypothecation],
      [OPEN_STOCK_LABEL, location.openStock],
    ] as const;
    for (const [index, [label, value]] of extras.filter(([, text]) => text?.trim()).entries()) {
      const row = sheet.addRow([String(index + 1), label, value]);
      row.getCell(1).alignment = { horizontal: 'center' };
      row.getCell(3).alignment = { wrapText: true, vertical: 'top' };
    }
  }
}

/** The client's Annexure sheet (D-5): each included annexure section's items and their total. */
export function annexure(workbook: ExcelJS.Workbook, record: ProposalRecord) {
  const sections = record.sections.filter(
    (section) => section.included && isAnnexureSection(section.code) && section.annexure.length > 0,
  );
  if (sections.length === 0) return;
  const sheet = workbook.addWorksheet('Annexure');
  sheet.columns = [
    { width: 6 },
    { width: 40 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
  ];
  title(sheet, 'ANNEXURE', 6);
  for (const section of sections) {
    const code = section.code as AnnexureSection;
    const columns = ANNEXURE_SECTIONS[code].columns as readonly AnnexureColumn[];
    sheet.addRow([]);
    sectionHeading(sheet, ANNEXURE_SECTIONS[code].title, 6);
    header(sheet, [
      'S No',
      ...columns.map((column) => annexureColumnLabel(code, column)),
      'Sum Insured',
    ]);
    section.annexure.forEach((row, index) => {
      const values = columns.map((column) =>
        column === 'quantity' && row.quantity !== null ? Number(row.quantity) : row[column],
      );
      const added = sheet.addRow([index + 1, ...values, amount(row.sumInsured)]);
      added.getCell(2).alignment = { wrapText: true };
      money(added, [columns.length + 2]);
    });
    const total = sheet.addRow([
      null,
      'Total',
      ...columns.slice(1).map(() => null),
      amount(section.proposed1),
    ]);
    total.font = { bold: true };
    money(total, [columns.length + 2]);
  }
}

export function riskDetails(workbook: ExcelJS.Workbook, record: ProposalRecord) {
  // Questions no location answered are left out; with none answered there is no sheet.
  const answered = RISK_DETAIL_FIELDS.filter((field) =>
    record.locations.some((location) => location.risk[field.key]?.trim()),
  );
  if (answered.length === 0) return;
  const sheet = workbook.addWorksheet('risk details');
  sheet.columns = [{ width: 6 }, { width: 40 }, ...record.locations.map(() => ({ width: 32 }))];
  header(sheet, [
    null,
    null,
    ...record.locations.map((l, i) => l.location?.name ?? `Location ${i + 1}`),
  ]);
  answered.forEach((field, index) => {
    const row = sheet.addRow([
      index + 1,
      field.label,
      ...record.locations.map((l) => l.risk[field.key] ?? ''),
    ]);
    row.alignment = { wrapText: true, vertical: 'top' };
  });
}

function claimDetails(workbook: ExcelJS.Workbook, record: ProposalRecord) {
  // No claims, no sheet.
  if (record.claims.length === 0) return;
  const sheet = workbook.addWorksheet('claim details');
  sheet.columns = [
    { width: 14 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 36 },
    { width: 28 },
  ];
  sheet.addRow(['Past 3 years claim details:']).font = { bold: true };
  header(sheet, [
    'Policy Period',
    'Policy Type',
    'Sum Insured',
    'Premium before tax',
    'Claimed Amount',
    'Claim Remarks',
    'Insurer',
  ]);
  for (const claim of record.claims) {
    const row = sheet.addRow([
      claim.period,
      claim.policyType,
      amount(claim.sumInsured),
      amount(claim.premium),
      amount(claim.claimedAmount),
      claim.remarks,
      claim.insurer,
    ]);
    money(row, [3, 4, 5]);
  }
}

/** The add-on covers chosen on the case (C-4), with their limits where the master gives them. */
export function addonCovers(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  addons: readonly CatalogItem<'addons'>[],
  /** The column naming the add-on list each cover is from; the RFQ leaves it out. */
  options: { list?: boolean } = {},
) {
  const withList = options.list ?? true;
  if (record.addons.length === 0) return;
  const limitOf = (addon: (typeof record.addons)[number]) =>
    addons.find(
      (item) => item.list === addon.list && item.name.toLowerCase() === addon.name.toLowerCase(),
    )?.limit ?? null;
  // The limit column only when some cover has a limit.
  const limits = record.addons.some((addon) => limitOf(addon));
  const span = 2 + (withList ? 1 : 0) + (limits ? 1 : 0);
  const sheet = workbook.addWorksheet('add-on covers');
  sheet.columns = [
    { width: 6 },
    ...(withList ? [{ width: 18 }] : []),
    { width: 60 },
    ...(limits ? [{ width: 50 }] : []),
  ];
  title(sheet, `ADD-ON COVERS${record.product ? ` — ${record.product.name}` : ''}`, span);
  header(sheet, [
    'S No',
    ...(withList ? ['List'] : []),
    'Addon cover',
    ...(limits ? ['Sum insured limit'] : []),
  ]);
  record.addons.forEach((addon, index) => {
    const row = sheet.addRow([
      index + 1,
      ...(withList ? [ADDON_LIST_LABELS[addon.list]] : []),
      addon.name,
      ...(limits ? [limitOf(addon)] : []),
    ]);
    row.alignment = { wrapText: true, vertical: 'top' };
  });
}

/** The built-in RFQ layout, used until the client's RFQ template is uploaded. */
export function buildRfqWorkbookDocument(
  record: ProposalRecord,
  client: ClientDoc,
  masters: RfqMasters & { addons?: readonly CatalogItem<'addons'>[] },
  options: { title?: string; attribution?: RfqAttribution } = {},
): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Fiducial';
  premiumDetails(
    workbook,
    record,
    Number(masters.gstRatePercent),
    options.title,
    options.attribution,
  );
  schedule(workbook, record, client, masters);
  fireByLocation(workbook, record);
  annexure(workbook, record);
  riskDetails(workbook, record);
  claimDetails(workbook, record);
  addonCovers(workbook, record, masters.addons ?? [], { list: false });
  frameWorkbook(workbook);
  return workbook;
}

/** Boxes every sheet of a built-in document across its own columns (as the client's formats). */
export function frameWorkbook(workbook: ExcelJS.Workbook): void {
  for (const sheet of workbook.worksheets) {
    centreTables(sheet, sheet.columns.length);
    frameSheet(sheet, sheet.columns.length);
  }
}

export async function buildRfqWorkbook(
  record: ProposalRecord,
  client: ClientDoc,
  masters: RfqMasters,
): Promise<Buffer> {
  return Buffer.from(await buildRfqWorkbookDocument(record, client, masters).xlsx.writeBuffer());
}
