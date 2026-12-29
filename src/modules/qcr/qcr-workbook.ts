import { continuesPolicy } from '../../shared/case-types.ts';
import {
  QUOTE_OPTION_LABELS,
  formatDate,
  formatIndianNumber,
  wholeRupees,
  type CatalogItem,
  type ProposalRecord,
  type Qcr,
} from '../../shared/index.ts';
import ExcelJS from 'exceljs';
import type { ClientDoc } from '../clients/client.model.ts';
import { Decimal } from '../../lib/decimal.ts';
import { NOTE_FILL_ARGB } from '../documents/document-theme.ts';
import { fillTerrorismNote } from './qcr-notes.ts';
import { documentNotes, fillContextOf } from '../proposals/rfq-template.ts';
import { addExpiringPolicy, addLocationSheets } from '../proposals/rfq-extras.ts';
import {
  addonCovers,
  annexure,
  frameWorkbook,
  header,
  labelled,
  money,
  premiumBand,
  riskDetails,
  sectionHeading,
  schedule,
  title,
  TOTAL_RED,
  type RfqMasters,
} from '../proposals/rfq-workbook.ts';

// The built-in QCR, used until the client's QCR template is uploaded: the premium comparison per
// option (existing policy and insurers side by side), the broker's
// recommendation, remarks and payment, then the schedule, annexure and risk details.

/** Each insurer's deductibles and conditions, from its latest quote. */
export type InsurerTerms = ReadonlyMap<
  string,
  { deductibles: string | null; conditions: string | null }
>;

/** The sum insured column of each option's block (client, Dec 2026). */
const SUM_INSURED_LABELS: Record<Qcr['options'][number]['option'], string> = {
  EXISTING: 'Existing Sum Insured',
  P1: 'Proposed Sum Insured (Option 1)',
  P2: 'Proposed Sum Insured (Option 2)',
  P3: 'Proposed Sum Insured (Option 3)',
};

/** An option's total sum insured, from the sections the QCR compares; null when none. */
function optionTotal(qcr: Qcr, option: Qcr['options'][number]['option']): string | null {
  const sections = qcr.options.find((item) => item.option === option)?.sections ?? [];
  if (sections.length === 0) return null;
  return sections
    .reduce((total, section) => total.plus(section.sumInsured ?? '0'), new Decimal(0))
    .toFixed();
}

/**
 * The first page's header: the insured, the existing policy, the policy period and name on the
 * left; the sums insured in a block at the right, its text centred (client, Dec 2026).
 */
function headerWithSumInsured(
  sheet: ExcelJS.Worksheet,
  record: ProposalRecord,
  qcr: Qcr,
  span: number,
) {
  const period =
    record.policyStart && record.policyEnd
      ? `${formatDate(record.policyStart)} to ${formatDate(record.policyEnd)}`
      : record.policyStart
        ? `From ${formatDate(record.policyStart)}, for 1 year`
        : 'For 1 year from the date of payment';
  const left: [string, string][] = [
    ['Insured Name:', record.client.name],
    ...(record.existing
      ? ([
          ['Existing Insurer:', record.existing.insurer],
          ['Existing Policy No:', record.existing.policyNumber ?? ''],
        ] as [string, string][])
      : []),
    ['Policy Period:', period],
    [
      'Policy Name:',
      record.product ? `Property Insurance (${record.product.name})` : 'Property Insurance',
    ],
  ];
  const rupees = (value: string) => `₹${formatIndianNumber(wholeRupees(value), 0)}`;
  const sums = (['EXISTING', 'P1', 'P2', 'P3'] as const).flatMap((option) => {
    const total = optionTotal(qcr, option);
    return total === null ? [] : [[SUM_INSURED_LABELS[option], rupees(total)] as const];
  });
  const right: string[] =
    sums.length > 0 ? ['Sum Insured', ...sums.flatMap(([label, value]) => [label, value])] : [];
  // The block takes the last column, or the last two when the table is wide enough.
  const blockWidth = right.length === 0 ? 0 : span >= 5 ? 2 : 1;
  const blockStart = span - blockWidth + 1;
  const valueEnd = blockWidth === 0 ? span : blockStart - 1;
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const row = sheet.addRow([]);
    const pair = left[index];
    if (pair) {
      row.getCell(1).value = pair[0];
      row.getCell(1).font = { bold: true };
      row.getCell(2).value = pair[1];
      row.getCell(2).alignment = { wrapText: true, vertical: 'top' };
    }
    if (valueEnd > 2) sheet.mergeCells(row.number, 2, row.number, valueEnd);
    const text = right[index];
    if (blockWidth > 0) {
      if (blockWidth > 1) sheet.mergeCells(row.number, blockStart, row.number, span);
      const cell = row.getCell(blockStart);
      cell.value = text ?? null;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      // The heading and the labels bold; the figures plain.
      cell.font = { bold: index === 0 || index % 2 === 1 };
    }
  }
}
const amount = (value: string | null) => (value === null ? null : Number(value));

function comparison(
  workbook: ExcelJS.Workbook,
  record: ProposalRecord,
  qcr: Qcr,
  notes: readonly string[],
  terms: InsurerTerms,
) {
  const renewal = continuesPolicy(record.type);
  // Each option compares the insurers on its own sum insured: the existing policy's sum insured
  // and premium are not repeated in its blocks (client review); its insurer and number are above.
  const sheet = workbook.addWorksheet('premium details');
  const span = 2 + qcr.insurers.length;
  sheet.columns = [{ width: 26 }, { width: 18 }, ...qcr.insurers.map(() => ({ width: 22 }))];
  // The reference above the heading, the number only, at the right (client, 16 Nov 2026); not
  // boxed, as it is outside the table.
  const reference = sheet.addRow([record.reference]);
  if (span > 1) sheet.mergeCells(reference.number, 1, reference.number, span);
  const referenceCell = reference.getCell(1);
  referenceCell.alignment = { horizontal: 'right', vertical: 'middle' };
  referenceCell.font = { bold: true };
  referenceCell.border = { top: {}, left: {}, bottom: {}, right: {} };
  // The heading by the kind of policy (client, Dec 2026): a renewal or roll over, or new.
  title(
    sheet,
    renewal ? 'Premium Comparison – For Renewal Policy' : 'Premium Comparison – For New Policy',
    span,
  );
  headerWithSumInsured(sheet, record, qcr, span);
  const name = (insurerId: string) => {
    const insurer = qcr.insurers.find((item) => item.insurerId === insurerId);
    return insurer ? `${insurer.company}, ${insurer.branch}` : '';
  };

  for (const option of qcr.options.filter((item) => item.quotes.length > 0)) {
    sheet.addRow([]);
    sectionHeading(sheet, QUOTE_OPTION_LABELS[option.option], span);
    const quotes = qcr.insurers.map((insurer) =>
      option.quotes.find((quote) => quote.insurerId === insurer.insurerId),
    );
    header(sheet, [
      'Coverage Section',
      // The renewal's Existing block compares the insurers on last year's sum insured.
      SUM_INSURED_LABELS[option.option],
      // No lowest premium marked (client, Dec 2026).
      ...qcr.insurers.map((insurer) => `${insurer.company}, ${insurer.branch}`),
    ]);
    const moneyColumns = Array.from({ length: span - 1 }, (_, index) => index + 2);
    const quoted = (premium: string | null | undefined) =>
      premium ? Number(premium) : 'Not quoted';
    for (const section of option.sections) {
      if (section.code === 'FIRE') {
        // One plain "Fire" row (change request QCR-3, QCR-4): Fire with terrorism where the
        // insurer quoted it so, else the one figure it gave. The premium bands below show the
        // totals with and without terrorism.
        money(
          sheet.addRow([
            section.name,
            amount(section.sumInsured),
            ...quotes.map((quote) =>
              quote ? quoted(quote.fire.withTerrorism ?? quote.fire.withoutTerrorism) : null,
            ),
          ]),
          moneyColumns,
        );
        continue;
      }
      const row = sheet.addRow([
        section.name,
        amount(section.sumInsured),
        ...quotes.map((quote) =>
          quote ? quoted(quote.premiums.find((item) => item.code === section.code)?.premium) : null,
        ),
      ]);
      money(row, moneyColumns);
    }

    // Net, GST and total with terrorism and without (Fire is the only section it changes). The
    // comparison, and the lowest total, use Fire without terrorism where the insurer quoted it so.
    type Quote = (typeof option.quotes)[number];
    type Totals = Quote['totals'];
    const hasFire = option.sections.some((section) => section.code === 'FIRE');
    const withTerrorism = (quote: Quote): Totals | null =>
      quote.fire.withTerrorism === null
        ? quote.fire.withoutTerrorism === null
          ? quote.totals
          : null
        : quote.fire.withoutTerrorism === null
          ? quote.totals
          : quote.totalsWithTerrorism;
    const withoutTerrorism = (quote: Quote): Totals | null =>
      quote.fire.withoutTerrorism !== null || quote.fire.withTerrorism === null
        ? quote.totals
        : null;
    const totalRows = (band: string, pick: (quote: Quote) => Totals | null) => {
      premiumBand(sheet, band, span);
      const values = (key: keyof Totals) => [
        null,
        ...quotes.map((quote) => {
          if (!quote) return null;
          const totals = pick(quote);
          return totals ? Number(totals[key]) : 'Not quoted';
        }),
      ];
      const rows = [
        sheet.addRow(['Net Premium', ...values('net')]),
        sheet.addRow([`Add: GST ${qcr.gstRatePercent}%`, ...values('gst')]),
        sheet.addRow(['Total Premium', ...values('total')]),
      ];
      for (const row of rows) {
        row.font = { bold: true };
        money(row, moneyColumns);
      }
      // The total in red, as the client's format.
      rows[2]!.font = { bold: true, color: TOTAL_RED };
      return rows[2]!;
    };
    // Each block when at least one insurer has its figures.
    const any = (pick: (quote: Quote) => Totals | null) =>
      quotes.some((quote) => quote && pick(quote) !== null);
    // "Premium without terrorism" first, then "Premium with terrorism", as the client's format.
    if (!hasFire) totalRows('Premium', (quote) => quote.totals);
    else if (any(withoutTerrorism)) totalRows('Premium without terrorism', withoutTerrorism);
    if (hasFire && any(withTerrorism)) totalRows('Premium with terrorism', withTerrorism);
    // B2: the terrorism cover's own extra net premium, per insurer that quoted both Fire figures.
    // Only what it adds: an insurer whose premium with terrorism is lower has no extra to show.
    const extra = (quote: Quote | undefined) =>
      quote?.terrorismExtra && Number(quote.terrorismExtra) > 0 ? quote.terrorismExtra : null;
    if (quotes.some((quote) => extra(quote) !== null)) {
      const terrorismRow = sheet.addRow([
        'Terrorism, extra net premium',
        null,
        ...quotes.map((quote) => amount(extra(quote))),
      ]);
      terrorismRow.font = { italic: true };
      money(terrorismRow, moneyColumns);
    }
    // The coverage differences are not printed (client review); the QCR tab shows them.
  }
  // Each insurer's excess (deductibles) and conditions, under its premiums (28 Dec 2026).
  const termRows = [
    ['Excess / Deductibles', 'deductibles'],
    ['Conditions', 'conditions'],
  ] as const;
  const stated = termRows.filter(([, key]) =>
    qcr.insurers.some((insurer) => terms.get(insurer.insurerId)?.[key]),
  );
  if (stated.length > 0) {
    sheet.addRow([]);
    const heading = header(sheet, [
      'Excess and conditions',
      null,
      ...qcr.insurers.map((insurer) => `${insurer.company}, ${insurer.branch}`),
    ]);
    sheet.mergeCells(heading.number, 1, heading.number, 2);
    for (const [label, key] of stated) {
      const row = sheet.addRow([
        label,
        null,
        ...qcr.insurers.map((insurer) => terms.get(insurer.insurerId)?.[key] ?? '—'),
      ]);
      sheet.mergeCells(row.number, 1, row.number, 2);
      row.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' };
      row.getCell(1).font = { bold: true };
      const longest = Math.max(
        ...qcr.insurers.map((insurer) => terms.get(insurer.insurerId)?.[key]?.length ?? 0),
      );
      row.height = Math.max(18, Math.ceil(longest / 22) * 14);
    }
  }
  sheet.addRow([]);
  labelled(sheet, 'Cheque / payment in favour of:', qcr.paymentInFavourOf ?? '', span);
  if (qcr.recommendedInsurerId && qcr.recommendedOption) {
    labelled(
      sheet,
      'Our recommendation:',
      `${name(qcr.recommendedInsurerId)}, ${QUOTE_OPTION_LABELS[qcr.recommendedOption]}${qcr.recommendation ? `. ${qcr.recommendation}` : ''}`,
      span,
    );
  }
  if (qcr.remarks) labelled(sheet, 'Remarks:', qcr.remarks, span);
  // The note section, highlighted, directly under the recommendation (client review, 27 Oct
  // 2026).
  if (notes.length > 0) {
    const fill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: NOTE_FILL_ARGB },
    };
    ['NOTE:', ...notes].forEach((text, index) => {
      const row = sheet.addRow([text]);
      sheet.mergeCells(row.number, 1, row.number, span);
      const cell = row.getCell(1);
      cell.fill = fill;
      cell.font = { bold: index === 0 };
      cell.alignment = { wrapText: true, vertical: 'top' };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
      if (index > 0) row.height = Math.max(15, Math.ceil(text.length / 110) * 15);
    });
  }
}

/** The schedule's Option 2 and 3 columns, only for an option some insurer quoted on. */
export function quotedOptions(qcr: Qcr): { option2: boolean; option3: boolean } {
  const quoted = (option: string) =>
    qcr.options.some((item) => item.option === option && item.quotes.length > 0);
  return { option2: quoted('P2'), option3: quoted('P3') };
}

/** The built-in QCR layout. */
export function buildQcrWorkbookDocument(
  record: ProposalRecord,
  client: ClientDoc,
  masters: RfqMasters & { addons: readonly CatalogItem<'addons'>[] },
  qcr: Qcr,
  terms: InsurerTerms = new Map(),
): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Fiducial';
  comparison(
    workbook,
    record,
    qcr,
    documentNotes(fillContextOf(record, client, masters, 'QCR')).flatMap((note) => {
      const filled = fillTerrorismNote(note, qcr);
      return filled ? [filled] : [];
    }),
    terms,
  );
  schedule(workbook, record, client, masters, 'QCR', quotedOptions(qcr));
  annexure(workbook, record);
  riskDetails(workbook, record);
  addonCovers(workbook, record, masters.addons, { list: false });
  addLocationSheets(workbook, record, client);
  addExpiringPolicy(workbook, record, true);
  frameWorkbook(workbook);
  return workbook;
}
