import {
  CLAIMS_COLUMNS,
  CLAIMS_SHEET,
  GHI_CLAIM_YEARS,
  GhiClaimYearInputSchema,
  type ClaimsImport,
  type GhiClaimYearInput,
} from '../../shared/index.ts';
import ExcelJS from 'exceljs';
import { validationError } from '../../lib/errors.ts';
import { withoutNotes } from '../imports/strip-notes.ts';
import { cellText, readCell } from '../masters/import/cells.ts';
import { loadCase } from './ghi-common.ts';

// Previous years' premium and claims from Excel (see shared/ghi.ts, CLAIMS_SHEET).

const key = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The template: one row per policy year, filled with the case's previous years. */
export async function claimsTemplate(id: string): Promise<{ fileName: string; data: Buffer }> {
  const doc = await loadCase(id);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(CLAIMS_SHEET);
  sheet.columns = CLAIMS_COLUMNS.map((column) => ({
    header: column.label,
    key: column.key,
    width: column.key === 'insurer' ? 36 : 22,
  }));
  for (const claim of doc.requirements.claims) {
    sheet.addRow({
      ...claim,
      livesCovered: claim.livesCovered ?? '',
      claimCount: claim.claimCount ?? '',
    });
  }
  // Text, so 2025-26 is not read as a date.
  sheet.getColumn('policyYear').numFmt = '@';
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF12285E' } };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  const notes = workbook.addWorksheet('Instructions');
  notes.columns = [{ width: 110 }];
  for (const line of [
    `One row per policy year, at most ${GHI_CLAIM_YEARS} (the last three years). Amounts in rupees; blank where not known.`,
    'Keep the column headings as they are, then import the file on the case’s Data Sheet. The rows fill the form; save the Data Sheet to keep them.',
  ]) {
    notes.addRow([line]);
  }
  const data = Buffer.from(await workbook.xlsx.writeBuffer());
  return { fileName: `Previous-years-${doc.reference}.xlsx`, data };
}

const amount = (value: string | null) =>
  value === null ? null : value.replace(/[₹,\s]/g, '').replace(/^Rs\.?/i, '') || null;
const whole = (value: string | null) => {
  const clean = amount(value);
  return clean === null ? null : Number(clean);
};

/** Reads the previous years from an uploaded workbook; a row that fails is reported, not taken. */
export async function importClaims(id: string, data: Buffer): Promise<ClaimsImport> {
  await loadCase(id);
  const unreadable = () =>
    validationError([
      {
        location: 'body',
        path: 'file',
        message:
          'This is not the previous years workbook (.xlsx). Download the template from the Data Sheet, fill it and import it again.',
      },
    ]);
  if (data.length < 4 || data.readUInt32LE(0) !== 0x04034b50) throw unreadable();
  const workbook = new ExcelJS.Workbook();
  try {
    const readable = await withoutNotes(data);
    await workbook.xlsx.load(readable as unknown as Parameters<ExcelJS.Xlsx['load']>[0]);
  } catch {
    throw unreadable();
  }
  const sheet =
    workbook.worksheets.find((item) => key(item.name) === key(CLAIMS_SHEET)) ??
    workbook.worksheets.find((item) => item.state !== 'hidden');
  if (!sheet) throw unreadable();
  // The columns by their headings, wherever they are.
  const columnOf = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, column) => {
    const heading = key(cellText(readCell(cell)) ?? '');
    const match = CLAIMS_COLUMNS.find(
      (item) => key(item.label) === heading || key(item.label).startsWith(heading + ' '),
    );
    if (match && heading) columnOf.set(match.key, column);
  });
  if (!columnOf.has('policyYear')) throw unreadable();

  const result: ClaimsImport = { claims: [], issues: [] };
  const years = new Set<string>();
  sheet.eachRow((row, number) => {
    if (number === 1) return;
    const text = (column: string) => {
      const at = columnOf.get(column);
      return at ? cellText(readCell(row.getCell(at))) : null;
    };
    const values = CLAIMS_COLUMNS.map((column) => text(column.key));
    if (values.every((value) => value === null)) return;
    const candidate = {
      policyYear: text('policyYear') ?? '',
      insurer: text('insurer'),
      livesCovered: whole(text('livesCovered')),
      premium: amount(text('premium')),
      claimsPaid: amount(text('claimsPaid')),
      claimsOutstanding: amount(text('claimsOutstanding')),
      claimCount: whole(text('claimCount')),
    };
    const parsed = GhiClaimYearInputSchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const column = CLAIMS_COLUMNS.find((item) => item.key === issue?.path[0]);
      result.issues.push({
        row: number,
        message: `${column ? `${column.label}: ` : ''}${issue?.message ?? 'This row is not valid'}`,
      });
      return;
    }
    if (years.has(parsed.data.policyYear)) {
      result.issues.push({ row: number, message: `${parsed.data.policyYear} is given twice` });
      return;
    }
    if (result.claims.length >= GHI_CLAIM_YEARS) {
      result.issues.push({
        row: number,
        message: `At most ${GHI_CLAIM_YEARS} years are kept: this row is left out`,
      });
      return;
    }
    years.add(parsed.data.policyYear);
    result.claims.push(parsed.data satisfies GhiClaimYearInput);
  });
  return result;
}
