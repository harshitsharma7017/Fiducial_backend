import { continuesPolicy } from '../../shared/case-types.ts';
import { formatDate, isSectionShown, type ProposalRecord } from '../../shared/index.ts';
import type ExcelJS from 'exceljs';
import { Decimal } from '../../lib/decimal.ts';
import type { ClientDoc } from '../clients/client.model.ts';
import { occupancyText } from '../clients/clients.mapper.ts';
import {
  COVER_CROSS,
  COVER_CROSS_ARGB,
  COVER_TICK,
  COVER_TICK_ARGB,
} from '../documents/document-theme.ts';
import { frameSheet } from '../documents/excel-template.ts';
import {
  RUPEES,
  TOTAL_RED,
  centreTables,
  filled,
  header,
  labelled,
  money,
  sectionHeading,
} from './rfq-workbook.ts';

// Sections added to the RFQ whichever layout it is drawn in (change requests RFQ-4, RFQ-5).
// They are separate sheets of their own, so the client's template and the built-in layout both get
// them without either being rearranged.

const amount = (value: string | null | undefined) =>
  value === null || value === undefined || value === '' ? null : Number(value);

/**
 * The expiring policy (client review, 28 Dec 2026): its number, insurer, sum insured, premium,
 * changes and claims, then last year's premium section by section when the policy software gives
 * it (RFQ-4). Continuing cases only (hard rule, client 16 Nov 2026).
 */
export function addExpiringPolicy(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  withPremium: boolean,
): void {
  const { existing } = record;
  if (!continuesPolicy(record.type) || !existing) return;
  const copy = record.existingPolicy;
  const sum = [
    record.fire.existing,
    ...record.sections.filter(isSectionShown).map((section) => section.existing),
  ]
    .filter(filled)
    .reduce((total, value) => total.plus(value), new Decimal(0));
  const figures: [string, string | null][] = [
    ['Total sum insured', sum.isZero() ? null : sum.toFixed()],
    ['Net premium', withPremium ? existing.netPremium : null],
    ['Premium including GST', withPremium ? existing.premiumInclGst : null],
  ];
  const sections = withPremium
    ? (copy?.sections.filter((section) => filled(section.premium)) ?? [])
    : [];
  const given = figures.filter(([, value]) => filled(value));
  if (!existing.insurer && !existing.policyNumber && given.length === 0) return;

  const sheet = workbook.addWorksheet('expiring policy');
  sheet.columns = [{ width: 44 }, { width: 22 }, { width: 22 }];
  sectionHeading(sheet, 'Expiring policy', 3);
  labelled(sheet, 'Policy number', existing.policyNumber ?? '', 3);
  labelled(sheet, 'Insurer', existing.insurer, 3);
  labelled(
    sheet,
    'Policy period',
    copy?.periodStart && copy.periodEnd
      ? `${formatDate(copy.periodStart)} to ${formatDate(copy.periodEnd)}`
      : '',
    3,
  );
  for (const [label, value] of given) {
    const row = sheet.addRow([label, amount(value)]);
    sheet.mergeCells(row.number, 2, row.number, 3);
    row.getCell(1).font = { bold: true };
    row.getCell(2).numFmt = RUPEES;
  }
  labelled(sheet, 'Changes now asked for', existing.changes ?? '', 3);
  labelled(sheet, 'Claims', existing.claims ?? '', 3);
  if (sections.length > 0) {
    sheet.addRow([]);
    header(sheet, ['Last year premium', 'Sum Insured', 'Premium paid']);
    for (const section of sections) {
      const name =
        section.code === 'FIRE'
          ? 'Fire & Allied Perils'
          : (record.sections.find((item) => item.code === section.code)?.name ?? section.code);
      money(sheet.addRow([name, amount(section.sumInsured), amount(section.premium)]), [2, 3]);
    }
    const totals: [string, string | null | undefined][] = [
      ['Net Premium', copy?.netPremium],
      ['GST', copy?.gst],
      ['Total Premium', copy?.totalPremium],
    ];
    for (const [label, value] of totals) {
      if (!value) continue;
      const row = sheet.addRow([label, null, amount(value)]);
      row.getCell(3).numFmt = RUPEES;
      row.font = label === 'Total Premium' ? { bold: true, color: TOTAL_RED } : { bold: true };
    }
  }
  centreTables(sheet, 3);
  frameSheet(sheet, 3);
}

/** Locations side by side in one table; more go in the next. */
const LOCATIONS_PER_TABLE = 4;

/**
 * Every section's sum insured split by risk location (client review, 28 Dec 2026), when the case
 * has several and a section besides Fire is split. Option 1's figures.
 */
export function addLocationSplit(workbook: ExcelJS.Workbook, record: ProposalRecord): void {
  const split = record.sections.filter(
    (section) => isSectionShown(section) && section.byLocation.length > 0,
  );
  if (record.locations.length < 2 || split.length === 0) return;
  const rows = [
    {
      name: 'Fire & Allied Perils',
      at: new Map(record.locations.map((item) => [item.locationId, item.fireTotal])),
    },
    ...split.map((section) => ({
      name: section.name,
      at: new Map(section.byLocation.map((entry) => [entry.locationId, entry.amount])),
    })),
  ];
  const span = 2 + Math.min(LOCATIONS_PER_TABLE, record.locations.length);
  const sheet = workbook.addWorksheet('sum insured by location');
  sheet.columns = [{ width: 34 }, ...Array.from({ length: span - 1 }, () => ({ width: 20 }))];
  sectionHeading(sheet, 'Sum insured by location', span);
  for (let from = 0; from < record.locations.length; from += LOCATIONS_PER_TABLE) {
    const locations = record.locations.slice(from, from + LOCATIONS_PER_TABLE);
    const last = from + LOCATIONS_PER_TABLE >= record.locations.length;
    if (from > 0) sheet.addRow([]);
    header(sheet, [
      'Coverage Section',
      ...locations.map((item, index) => item.location?.name ?? `Location ${from + index + 1}`),
      // The total of every location stands on the last table.
      ...(last ? ['Total'] : []),
    ]);
    const add = (name: string, values: (string | null)[]) => {
      const row = sheet.addRow([name, ...values.map(amount)]);
      money(
        row,
        values.map((_, index) => index + 2),
      );
      return row;
    };
    const sumOf = (values: Iterable<string>) =>
      [...values].reduce((total, value) => total.plus(value), new Decimal(0)).toFixed();
    for (const { name, at } of rows) {
      add(name, [
        ...locations.map((item) => at.get(item.locationId) ?? null),
        ...(last ? [sumOf(at.values())] : []),
      ]);
    }
    const totals = add('Total', [
      ...locations.map((item) => sumOf(rows.flatMap(({ at }) => at.get(item.locationId) ?? []))),
      ...(last ? [sumOf(rows.flatMap(({ at }) => [...at.values()]))] : []),
    ]);
    totals.font = { bold: true };
  }
  centreTables(sheet, span);
  frameSheet(sheet, span);
}

/** The places each floater covers, all of one occupancy (client review, 28 Dec 2026). */
export function addFloaterLocations(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  occupancy: string | null,
): void {
  const floaters = record.sections.filter(
    (section) => isSectionShown(section) && section.floater.length > 0,
  );
  if (floaters.length === 0) return;
  const sheet = workbook.addWorksheet('floater locations');
  sheet.columns = [{ width: 8 }, { width: 62 }, { width: 14 }, { width: 22 }];
  floaters.forEach((section, index) => {
    if (index > 0) sheet.addRow([]);
    sectionHeading(
      sheet,
      `${section.name} — ${section.floater.length} ${section.floater.length === 1 ? 'location' : 'locations'}`,
      4,
    );
    labelled(sheet, 'Occupancy', occupancy ?? '', 4);
    header(sheet, ['S No', 'Location', 'Pincode', 'Sum Insured']);
    section.floater.forEach((place, at) => {
      const row = sheet.addRow([at + 1, place.address, place.pincode, amount(place.sumInsured)]);
      row.getCell(2).alignment = { wrapText: true };
      money(row, [4]);
    });
    if (section.proposed1) {
      const total = sheet.addRow([null, 'Total sum insured', null, amount(section.proposed1)]);
      total.font = { bold: true };
      money(total, [4]);
    }
  });
  centreTables(sheet, 4);
  frameSheet(sheet, 4);
}

/** Where the sums insured are: by risk location, and the places of the floaters. */
export function addLocationSheets(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  client: ClientDoc,
): void {
  addLocationSplit(workbook, record);
  addFloaterLocations(workbook, record, occupancyText({ occupancy: client.occupancy }));
}

/** The last three years' claim experience: a tick or a cross for each year, and the amount (RFQ-5). */
export function addClaimExperience(workbook: ExcelJS.Workbook, record: ProposalRecord): void {
  if (record.claims.length === 0) return;
  const sheet = workbook.addWorksheet('claim experience');
  sheet.columns = [{ width: 18 }, { width: 18 }, { width: 22 }, { width: 44 }];
  sectionHeading(sheet, 'Last 3 years claim experience', 4);
  header(sheet, ['Policy Year', 'Claim made', 'Claim amount', 'Remarks']);
  for (const claim of record.claims) {
    const claimed = Number(claim.claimedAmount ?? 0) > 0;
    const row = sheet.addRow([
      claim.period,
      claimed ? COVER_TICK : COVER_CROSS,
      claimed ? amount(claim.claimedAmount) : null,
      claim.remarks,
    ]);
    row.getCell(3).numFmt = RUPEES;
    row.getCell(2).font = {
      bold: true,
      color: { argb: claimed ? COVER_TICK_ARGB : COVER_CROSS_ARGB },
    };
    row.getCell(2).alignment = { horizontal: 'center' };
  }
  centreTables(sheet, 4);
  frameSheet(sheet, 4);
}

/** All of the RFQ's added sections. */
export function addRfqExtras(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  client: ClientDoc,
): void {
  addLocationSheets(workbook, record, client);
  addExpiringPolicy(workbook, record, record.print.lastYearPremium);
  addClaimExperience(workbook, record);
}
