import {
  ANNEXURE_SECTIONS,
  FIRE_ITEMS,
  HYPOTHECATION_LABEL,
  OPEN_STOCK_LABEL,
  RISK_DETAIL_FIELDS,
  SECTION_LINES,
  type AnnexureSection,
  type ProposalRecord,
  type RiskDetailKey,
  type SectionWithLines,
} from '../../shared/index.ts';
import ExcelJS from 'exceljs';
import { labelKey } from '../documents/excel-template.ts';
import { SECTION_TITLES, TITLE } from './data-sheet-import.ts';

// The case's Data Sheet as an Excel workbook in the client's Data Sheet layout (one sheet per risk
// location, the other sections on the first, then the Annexure), filled with what the case holds:
// sent to the client to update (a changed sum insured, say) and imported back with the Data
// Sheet import, which finds everything by the same labels.

const NAVY = 'FF12285E';
const WHITE = { argb: 'FFFFFFFF' };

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

/** True when the import reads a section by this title. */
const importable = (title: string) =>
  SECTION_TITLES.some(([words]) => labelKey(title).startsWith(words));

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

function heading(row: ExcelJS.Row) {
  row.font = { bold: true, color: WHITE };
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  });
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

/** The client master's address and business, which the case record does not carry. */
export interface DataSheetClient {
  address: { line1: string; line2?: string | null; city: string; state: string; pincode: string };
  natureOfBusiness: string | null;
}

function locationSheet(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  client: DataSheetClient,
  location: ProposalRecord['locations'][number],
  first: boolean,
) {
  const many = record.locations.length > 1;
  const place = location.location;
  const sheet = workbook.addWorksheet(
    sheetName(workbook, many ? `Data Sheet - ${place?.name ?? 'Location'}` : 'Data Sheet'),
  );
  sheet.columns = [{ width: 8 }, { width: 60 }, { width: 14 }, { width: 16 }, { width: 20 }];
  const title = sheet.addRow([TITLE]);
  sheet.mergeCells(title.number, 1, title.number, 5);
  heading(title);
  const label = (name: string, value: string) => {
    const row = sheet.addRow([name, value]);
    row.getCell(1).font = { bold: true };
    sheet.mergeCells(row.number, 2, row.number, 5);
  };
  // Column A is narrow: the labels run into B as the client's format has them.
  sheet.getColumn(1).width = 26;
  label('Name of the Insured', record.client.name);
  label('GST No', record.client.gstin ?? '');
  label('Communication Address', addressOf(client.address));
  label('Risk Location', place ? `${place.name}, ${addressOf(place.address)}` : '');
  label('Nature of Business', client.natureOfBusiness ?? '');
  label(
    'Policy Period',
    record.policyStart && record.policyEnd ? `${record.policyStart} to ${record.policyEnd}` : '',
  );
  sheet.addRow([]);
  heading(sheet.addRow(['S No', 'Description', 'Sq Feet', 'Rate per Sq Ft', 'Sum Insured']));

  // The Fire items, in the Data Sheet's order; each building on a row of its own under item 1.
  const saved = new Map(location.fire.map((item) => [item.key, item]));
  location.buildings.forEach((building, index) => {
    const name = building.name?.trim() || `Building ${index + 1}`;
    sheet.addRow([
      index === 0 ? '1' : null,
      labelKey(name).startsWith('building') ? name : `Building - ${name}`,
      number(building.sqFt),
      number(building.ratePerSqFt),
      number(building.sumInsured),
    ]);
  });
  for (const item of FIRE_ITEMS) {
    const values = saved.get(item.key);
    sheet.addRow([
      item.number,
      item.label,
      item.measured ? number(values?.sqFt) : null,
      item.measured ? number(values?.ratePerSqFt) : null,
      number(values?.sumInsured ?? null),
    ]);
  }
  const total = sheet.addRow([null, 'Total sum insured', null, null, number(location.fireTotal)]);
  total.font = { bold: true };
  sheet.addRow([null, HYPOTHECATION_LABEL, null, null, location.hypothecation ?? '']);
  sheet.addRow([null, OPEN_STOCK_LABEL, null, null, location.openStock ?? '']);

  // The other sections, on the first sheet only (the import takes them from there).
  if (first) {
    for (const section of record.sections.filter((item) => item.included)) {
      if (section.code === 'BURGLARY' || section.code === 'BURGLARY_FLOATER') continue;
      sheet.addRow([]);
      const titleRow = sheet.addRow([section.name]);
      titleRow.font = { bold: true };
      sheet.mergeCells(titleRow.number, 1, titleRow.number, 4);
      if (!importable(section.name)) {
        sheet.addRow([null, 'Sum insured', null, null, number(section.proposed1)]);
        continue;
      }
      const lines = SECTION_LINES[section.code as SectionWithLines] ?? [];
      const given = lines.filter((line) => section.lines[line.key]);
      for (const line of lines) {
        sheet.addRow([null, line.label, null, null, number(section.lines[line.key] ?? null)]);
      }
      if (given.length === 0 && section.annexure.length === 0) {
        sheet.addRow([null, 'As per annexure', null, null, number(section.proposed1)]);
      }
    }
  }

  // The risk features, as the client's format asks them.
  sheet.addRow([]);
  heading(sheet.addRow([null, 'Details of risk features', 'Please provide the details']));
  RISK_DETAIL_FIELDS.forEach((field, index) => {
    const row = sheet.addRow([index + 1, RISK_LABELS[field.key], location.risk[field.key] ?? '']);
    sheet.mergeCells(row.number, 3, row.number, 5);
    row.getCell(3).alignment = { wrapText: true, vertical: 'top' };
  });
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

function annexureSheet(workbook: ExcelJS.Workbook, record: ProposalRecord) {
  const sections = record.sections.filter(
    (section) =>
      section.included && section.code in ANNEXURE_SECTIONS && section.annexure.length > 0,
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
  for (const section of sections) {
    const spec = ANNEXURE_SECTIONS[section.code as AnnexureSection];
    const title = sheet.addRow([spec.title]);
    title.font = { bold: true };
    heading(
      sheet.addRow([
        null,
        'Description',
        'No of items',
        'Dimensions',
        'Make & model',
        'Serial no',
        'Year',
        'Sum insured',
      ]),
    );
    for (const row of section.annexure) {
      sheet.addRow([
        null,
        row.description,
        number(row.quantity),
        row.dimensions ?? '',
        row.makeModel ?? '',
        row.serialNo ?? '',
        row.year ?? '',
        number(row.sumInsured),
      ]);
    }
    sheet.addRow([]);
  }
}

/** The case's Data Sheet workbook, to send to the client and import back. */
export async function dataSheetWorkbook(
  record: ProposalRecord,
  client: DataSheetClient,
): Promise<{ fileName: string; data: Buffer }> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Fiducial';
  record.locations.forEach((location, index) => {
    locationSheet(workbook, record, client, location, index === 0);
  });
  if (record.locations.length === 0) {
    locationSheet(
      workbook,
      record,
      client,
      {
        locationId: '',
        location: null,
        fire: [],
        buildings: [],
        fireTotal: '0',
        hypothecation: null,
        openStock: null,
        risk: {},
      } as unknown as ProposalRecord['locations'][number],
      true,
    );
  }
  annexureSheet(workbook, record);
  const instructions = workbook.addWorksheet('Instructions');
  instructions.columns = [{ width: 110 }];
  for (const line of [
    'Update the figures that changed (sums insured, areas and rates), and the risk details. Keep the labels, the row order and the sheets as they are.',
    'Return the file: it is imported back on the case’s Data Sheet (Import Data Sheet), which checks every figure before anything is saved.',
  ]) {
    instructions.addRow([line]);
  }
  const data = Buffer.from(await workbook.xlsx.writeBuffer());
  return { fileName: `Data-Sheet-${record.reference}.xlsx`, data };
}
