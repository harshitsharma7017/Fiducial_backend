import { continuesPolicy } from '../../shared/case-types.ts';
import {
  ANNEXURE_SECTIONS,
  BURGLARY_BASIS_LABELS,
  FIRE_ITEMS,
  FIRE_ITEM_HEADINGS,
  FIRST_FIRE_EXTRA_NUMBER,
  HYPOTHECATION_LABEL,
  OPEN_STOCK_LABEL,
  PDF_CONTENT_TYPE,
  RISK_DETAIL_FIELDS,
  SECTION_LINES,
  XLSX_CONTENT_TYPE,
  formatDate,
  hasBasis,
  isSectionShown,
  type AnnexureSection,
  type FireGroup,
  type ProposalRecord,
  type RiskDetailKey,
  type SectionWithLines,
} from '../../shared/index.ts';
import ExcelJS from 'exceljs';
import type { ClientDoc } from '../clients/client.model.ts';
import { withBrokerLetterhead } from '../documents/broker-letterhead.ts';
import { addExcelLetterhead } from '../documents/excel-letterhead.ts';
import {
  cellText,
  centreMiddle,
  labelKey,
  rightAlignFigures,
  saveWorkbook,
} from '../documents/excel-template.ts';
import { workbookToPdf, type Letterhead } from '../documents/sheet-pdf.ts';
import { EXISTING_HEADING, EXPIRING_LABELS, SECTION_TITLES, TITLE } from './data-sheet-import.ts';
import { addExpiringPolicy, addLocationSheets } from './rfq-extras.ts';
import { RUPEES, header, sectionHeading, title } from './rfq-workbook.ts';

// The case's Data Sheet in the client's Data Sheet layout (one sheet per risk location, the other
// sections on the first, then the Annexure), as Excel or as a PDF of the same sheets. Filled with
// what the case holds, or with Proposed left blank for the client to fill; the workbook is
// imported back with the Data Sheet import, which finds everything by the same labels.

/** The risk features under the labels the import reads them by, one row per risk detail. */
const RISK_LABELS: Record<RiskDetailKey, string> = {
  fireFighting: 'Fire fighting arrangement',
  buildingAge: 'Age of building',
  construction: 'Type of construction',
  electrical: 'Type of electrical installation',
  claimExperience: 'Claim experience',
  watchAndWard: 'Watch and ward',
  workingHours: 'Working hours / shifts',
  stockComposition: 'Stock composition',
  basementExposure: 'Basement exposure towards contents',
};

/** The Fire lines that are one item, or one with a sub-item: their Existing is on the item. */
const EXISTING_ON_ITEM: Partial<Record<string, FireGroup>> = {
  FFF: 'FFF',
  OFFICE_EQUIPMENT: 'OFFICE_EQUIPMENT',
  ELECTRICAL: 'ELECTRICAL',
  STOCKS: 'STOCKS',
  OTHER: 'OTHER',
};

/** Blank rows after item 7, for the client to describe anything else. */
const BLANK_EXTRAS = 2;

/** True when the import reads a section by this title. */
const importable = (name: string) =>
  SECTION_TITLES.some(([words]) => labelKey(name).startsWith(words));

const number = (value: string | null | undefined) =>
  value === null || value === undefined || value === '' ? null : Number(value);

function addressOf(address: {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
}) {
  return [address.line1, address.line2, address.city, `${address.state} ${address.pincode}`]
    .filter(Boolean)
    .join(', ');
}

/** A sheet name Excel accepts: at most 31 characters, none of []:*?/\, and not taken. */
function sheetName(workbook: ExcelJS.Workbook, wanted: string): string {
  const base =
    wanted
      .replace(/[[\]:*?/\\]/g, ' ')
      .slice(0, 31)
      .trim() || 'Data Sheet';
  let name = base;
  for (let n = 2; workbook.worksheets.some((sheet) => sheet.name === name); n += 1) {
    name = `${base.slice(0, 27)} (${n})`;
  }
  return name;
}

export interface DataSheetOptions {
  format: 'xlsx' | 'pdf';
  /** blank: the Proposed column (with its areas and rates) is left for the client to fill. */
  proposed: 'blank' | 'filled';
}

interface Layout extends DataSheetOptions {
  /** On each sheet of the workbook; the PDF has it on every page instead. */
  letterhead: Letterhead | null;
}

type Location = ProposalRecord['locations'][number];

/** The rows added up, as an Excel formula: SUM(F12:F15,F18). */
function sumFormula(column: string, rows: readonly number[]): string {
  const runs: [number, number][] = [];
  for (const row of rows) {
    const last = runs.at(-1);
    if (last && last[1] === row - 1) last[1] = row;
    else runs.push([row, row]);
  }
  const ranges = runs.map(([from, to]) =>
    from === to ? `${column}${from}` : `${column}${from}:${column}${to}`,
  );
  return `SUM(${ranges.join(',')})`;
}

function locationSheet(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  client: ClientDoc,
  location: Location,
  first: boolean,
  layout: Layout,
) {
  const filled = layout.proposed === 'filled';
  const many = record.locations.length > 1;
  // The Existing column is a continuing case's only (hard rule, client 16 Nov 2026), and the
  // expiring policy's figures are for all of its locations: they stand on the first sheet.
  const existing = continuesPolicy(record.type) && first;
  const place = location.location;
  const sheet = workbook.addWorksheet(
    sheetName(workbook, many ? `Data Sheet - ${place?.name ?? 'Location'}` : 'Data Sheet'),
  );
  const span = existing ? 6 : 5;
  const proposedAt = span;
  const proposedColumn = existing ? 'F' : 'E';
  sheet.columns = [
    { width: 26 },
    { width: 60 },
    { width: 14 },
    { width: 16 },
    ...(existing ? [{ width: 20 }] : []),
    { width: 20 },
  ];
  if (layout.letterhead) addExcelLetterhead(workbook, sheet, layout.letterhead, span);
  title(sheet, TITLE, span);
  const label = (name: string, value: string | number | null) => {
    const row = sheet.addRow([name, value]);
    row.getCell(1).font = { bold: true };
    sheet.mergeCells(row.number, 2, row.number, span);
    row.getCell(2).alignment = { wrapText: true, horizontal: 'left' };
    row.getCell(2).numFmt = RUPEES;
  };
  /** S No, description, sq ft, rate, existing and proposed. */
  const line = (
    sNo: string | null,
    description: string | null,
    values: {
      sqFt?: string | null;
      rate?: string | null;
      existing?: string | null;
      proposed?: string | number | null;
    } = {},
  ) => {
    const row = sheet.addRow([
      sNo,
      description,
      filled ? number(values.sqFt) : null,
      filled ? number(values.rate) : null,
      ...(existing ? [number(values.existing)] : []),
      filled && values.proposed !== undefined && values.proposed !== null
        ? Number(values.proposed)
        : null,
    ]);
    row.getCell(1).alignment = { horizontal: 'center' };
    row.getCell(2).alignment = { wrapText: true };
    for (let column = 3; column <= span; column += 1) row.getCell(column).numFmt = RUPEES;
    return row;
  };

  label('Name of the Insured', record.client.name);
  label('GST No', record.client.gstin ?? '');
  label('Communication Address', addressOf(client.address));
  label('Risk Location', place ? `${place.name}, ${addressOf(place.address)}` : '');
  label('Nature of Business', client.natureOfBusiness ?? '');
  label(
    'Policy Period',
    record.policyStart && record.policyEnd
      ? `${formatDate(record.policyStart)} to ${formatDate(record.policyEnd)}`
      : '',
  );
  if (existing) {
    label(EXPIRING_LABELS.insurer, record.existing?.insurer ?? '');
    label(EXPIRING_LABELS.policyNumber, record.existing?.policyNumber ?? '');
    if (record.print.lastYearPremium) {
      label(EXPIRING_LABELS.netPremium, number(record.existing?.netPremium));
      label(EXPIRING_LABELS.premiumInclGst, number(record.existing?.premiumInclGst));
    }
  }
  sheet.addRow([]);
  sectionHeading(sheet, 'Fire & Burglary', span);
  header(sheet, [
    'S No',
    'Description',
    'Sq Feet',
    'Rate per Sq Ft',
    ...(existing ? [many ? `${EXISTING_HEADING} (all locations)` : EXISTING_HEADING] : []),
    'Sum Insured - Proposed',
  ]);

  // The Fire items, in the Data Sheet's order; each building on a row of its own under item 1.
  const saved = new Map(location.fire.map((item) => [item.key as string, item]));
  const before = new Map(record.fire.groups.map((group) => [group.group, group.existing]));
  const items: number[] = [];
  /** A row with an area: its sum insured is area × rate until another is typed over it. */
  const measured = (
    sNo: string | null,
    description: string,
    values:
      | {
          sqFt: string | null;
          ratePerSqFt: string | null;
          amount: string | null;
          sumInsured: string;
        }
      | undefined,
  ) => {
    const row = line(sNo, description, {
      sqFt: values?.sqFt ?? null,
      rate: values?.ratePerSqFt ?? null,
      proposed: values?.sumInsured ?? null,
    });
    if (!filled || !values || values.amount === null) {
      const at = row.number;
      row.getCell(proposedAt).value = {
        formula: `IF(AND(ISNUMBER(C${at}),ISNUMBER(D${at})),C${at}*D${at},"")`,
        result: filled && values ? Number(values.sumInsured) : '',
      };
    }
    items.push(row.number);
  };
  /** A heading row with the total of the rows under it, once they are written. */
  const headed = (group: FireGroup, write: () => void) => {
    const heading = FIRE_ITEM_HEADINGS[group];
    const row = line(heading?.number ?? null, heading?.label ?? '', {
      existing: before.get(group) ?? null,
    });
    row.font = { bold: true };
    const from = items.length;
    write();
    const under = items.slice(from);
    const total = under.reduce((sum, item) => {
      const cell = sheet.getCell(item, proposedAt).value;
      const value =
        cell !== null && typeof cell === 'object' && 'result' in cell ? cell.result : cell;
      return sum + (typeof value === 'number' ? value : 0);
    }, 0);
    row.getCell(proposedAt).value = {
      formula: sumFormula(proposedColumn, under),
      result: total,
    };
  };
  const item = (key: string) => {
    const spec = FIRE_ITEMS.find((candidate) => candidate.key === key);
    if (!spec) return;
    const values = saved.get(key);
    if (spec.measured) {
      measured(spec.number, spec.label, values);
      return;
    }
    const group = EXISTING_ON_ITEM[key];
    const row = line(spec.number, spec.label, {
      existing: group ? (before.get(group) ?? null) : null,
      proposed: values?.sumInsured ?? null,
    });
    items.push(row.number);
  };
  for (const group of [...new Set(FIRE_ITEMS.map((entry) => entry.group))]) {
    const keys = FIRE_ITEMS.filter((entry) => entry.group === group).map((entry) => entry.key);
    if (!FIRE_ITEM_HEADINGS[group]) {
      keys.forEach(item);
      continue;
    }
    headed(group, () => {
      if (group === 'BUILDING') {
        location.buildings.forEach((building, index) => {
          const name = building.name?.trim() || `Building ${index + 1}`;
          measured(
            null,
            labelKey(name).startsWith('building') ? name : `Building - ${name}`,
            building,
          );
        });
        // Somewhere to write a building when the case has none yet.
        if (location.buildings.length === 0) measured(null, 'Building 1', undefined);
      }
      keys.forEach(item);
    });
  }
  // The items added after item 7, then room for anything else.
  const amounts = new Map(location.extras.map((extra) => [extra.id, extra.amount]));
  record.fire.extras.forEach((extra, index) => {
    const row = line(String(FIRST_FIRE_EXTRA_NUMBER + index), extra.description, {
      existing: extra.existing,
      proposed: amounts.get(extra.id) ?? null,
    });
    items.push(row.number);
  });
  if (layout.format === 'xlsx') {
    for (let index = 0; index < BLANK_EXTRAS; index += 1) {
      const row = line(String(FIRST_FIRE_EXTRA_NUMBER + record.fire.extras.length + index), null);
      items.push(row.number);
    }
  }
  const total = line(null, 'Total sum insured', { existing: record.fire.existing });
  total.getCell(proposedAt).value = {
    formula: sumFormula(proposedColumn, items),
    result: filled ? Number(location.fireTotal) : 0,
  };
  total.font = { bold: true };
  const written = (name: string, value: string | null) => {
    const row = sheet.addRow([null, name]);
    row.getCell(proposedAt).value = value ?? '';
    row.getCell(proposedAt).alignment = { wrapText: true };
    row.getCell(2).alignment = { wrapText: true };
  };
  written(HYPOTHECATION_LABEL, location.hypothecation);
  written(OPEN_STOCK_LABEL, location.openStock);

  // The other sections, on the first sheet only (the import takes them from there).
  if (first) {
    for (const section of record.sections.filter(isSectionShown)) {
      sheet.addRow([]);
      sectionHeading(sheet, section.name, span);
      if (hasBasis(section.code) && section.basis) {
        const basis = BURGLARY_BASIS_LABELS[section.basis];
        line(null, `On the Fire contents, except building: ${basis}`, {
          existing: section.existing,
          proposed: section.basisAmounts?.proposed1 ?? section.proposed1,
        });
        continue;
      }
      const lines = importable(section.name)
        ? (SECTION_LINES[section.code as SectionWithLines] ?? [])
        : [];
      for (const entry of lines) {
        line(null, entry.label, {
          existing:
            section.existingLines[entry.key] ??
            (lines.length === 1 && entry.kind === 'rupees' ? section.existing : null),
          proposed: section.lines[entry.key] ?? null,
        });
      }
      if (lines.some((entry) => section.lines[entry.key])) continue;
      const annexed = section.code in ANNEXURE_SECTIONS;
      if (lines.length === 0) {
        line(
          null,
          // The rows of the Annexure make the figure, so the import does not read it from here.
          section.annexure.length > 0
            ? 'Total as per annexure'
            : annexed
              ? 'As per annexure'
              : 'Sum insured',
          { existing: section.existing, proposed: section.proposed1 },
        );
      }
    }
  }

  // The risk features, as the client's format asks them.
  sheet.addRow([]);
  const features = header(sheet, [
    'S No',
    'Details of risk features',
    'Please provide the details',
  ]);
  sheet.mergeCells(features.number, 3, features.number, span);
  RISK_DETAIL_FIELDS.forEach((field, index) => {
    const row = sheet.addRow([index + 1, RISK_LABELS[field.key], location.risk[field.key] ?? '']);
    sheet.mergeCells(row.number, 3, row.number, span);
    row.getCell(1).alignment = { horizontal: 'center' };
    row.getCell(3).alignment = { wrapText: true };
  });
  frame(sheet, span, layout);
}

const THIN = { style: 'thin' as const };

/**
 * Every row with something in it ruled across the sheet's columns, except the letterhead. (Not
 * frameSheet, which merges a row holding only its S No: those are the rows left to fill in.)
 */
function frame(sheet: ExcelJS.Worksheet, span: number, layout: Layout) {
  sheet.eachRow((row) => {
    if (layout.letterhead && row.number === 1) return;
    const cells = Array.from({ length: span }, (_, index) => row.getCell(index + 1));
    if (cells.every((cell) => cellText(cell) === '')) return;
    for (const cell of cells) cell.border = { top: THIN, left: THIN, bottom: THIN, right: THIN };
  });
}

function annexureSheet(workbook: ExcelJS.Workbook, record: ProposalRecord, layout: Layout) {
  const filled = layout.proposed === 'filled';
  const sections = record.sections.filter(
    (section) =>
      isSectionShown(section) &&
      section.code in ANNEXURE_SECTIONS &&
      (section.annexure.length > 0 || layout.format === 'xlsx'),
  );
  if (sections.length === 0) return;
  const sheet = workbook.addWorksheet('Annexure');
  sheet.columns = [
    { width: 26 },
    { width: 40 },
    { width: 12 },
    { width: 16 },
    { width: 20 },
    { width: 16 },
    { width: 10 },
    { width: 18 },
  ];
  const span = 8;
  if (layout.letterhead) addExcelLetterhead(workbook, sheet, layout.letterhead, span);
  for (const section of sections) {
    const spec = ANNEXURE_SECTIONS[section.code as AnnexureSection];
    // The title in the first cell, as the import reads it.
    sectionHeading(sheet, spec.title, span);
    header(sheet, [
      'S No',
      'Description',
      'No of items',
      'Dimensions',
      'Make & model',
      'Serial no',
      'Year',
      'Sum insured',
    ]);
    section.annexure.forEach((entry, index) => {
      const row = sheet.addRow([
        index + 1,
        entry.description,
        number(entry.quantity),
        entry.dimensions ?? '',
        entry.makeModel ?? '',
        entry.serialNo ?? '',
        entry.year ?? '',
        filled ? number(entry.sumInsured) : null,
      ]);
      row.getCell(1).alignment = { horizontal: 'center' };
      row.getCell(2).alignment = { wrapText: true };
      row.getCell(8).numFmt = RUPEES;
    });
    // Room to add items; the import skips a row without a description.
    if (section.annexure.length === 0) for (let n = 1; n <= 5; n += 1) sheet.addRow([n]);
    sheet.addRow([]);
  }
  frame(sheet, span, layout);
}

const NO_LOCATION = {
  locationId: '',
  location: null,
  fire: [],
  buildings: [],
  extras: [],
  fireTotal: '0',
  hypothecation: null,
  openStock: null,
  risk: {},
} as unknown as Location;

/** The case's Data Sheet: Excel to send to the client and import back, or a PDF of it. */
export async function dataSheetDocument(
  record: ProposalRecord,
  client: ClientDoc,
  options: DataSheetOptions,
): Promise<{ fileName: string; contentType: string; data: Buffer }> {
  const letterhead = await withBrokerLetterhead({ logo: null, address: null });
  const layout: Layout = {
    ...options,
    letterhead: options.format === 'xlsx' ? letterhead : null,
  };
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Fiducial';
  const locations = record.locations.length > 0 ? record.locations : [NO_LOCATION];
  locations.forEach((location, index) => {
    locationSheet(workbook, record, client, location, index === 0, layout);
  });
  annexureSheet(workbook, record, layout);
  if (options.proposed === 'filled') addLocationSheets(workbook, record, client);
  if (record.print.lastYearPremium) addExpiringPolicy(workbook, record, true);
  rightAlignFigures(workbook);
  centreMiddle(workbook);

  const version = record.dataSheetVersion > 1 ? `-v${record.dataSheetVersion}` : '';
  const name = `Data-Sheet-${record.reference}${version}`;
  if (options.format === 'pdf') {
    return {
      fileName: `${name}.pdf`,
      contentType: PDF_CONTENT_TYPE,
      data: await workbookToPdf(workbook, {
        // Each Data Sheet opens with its own title.
        withoutHeading: workbook.worksheets.filter((sheet) => sheet.name.startsWith('Data Sheet')),
        letterhead,
        title: `Data Sheet ${record.reference} — ${record.client.name}`,
        footer: `Data Sheet ${record.reference}${record.dataSheetVersion > 1 ? ` (version ${record.dataSheetVersion})` : ''} · ${record.client.name}`,
      }),
    };
  }
  const instructions = workbook.addWorksheet('Instructions');
  instructions.columns = [{ width: 110 }];
  for (const text of [
    'Fill in or update the figures (sums insured, areas and rates) and the risk details. Keep the labels, the row order and the sheets as they are.',
    'Anything not listed: describe it on the blank rows after item 7, with its sum insured.',
    'Return the file: it is imported back on the case’s Data Sheet (Import Data Sheet), which checks every figure before anything is saved.',
  ]) {
    instructions.addRow([text]).getCell(1).alignment = { wrapText: true };
  }
  return {
    fileName: `${name}.xlsx`,
    contentType: XLSX_CONTENT_TYPE,
    data: await saveWorkbook(workbook),
  };
}
