import { DEFAULT_DOCUMENT_BRAND } from '../../shared/index.ts';
import type ExcelJS from 'exceljs';
import { SECTION_HEADING_FILL_ARGB } from './document-theme.ts';
import { bundledLogo, type Letterhead } from './sheet-pdf.ts';

// The PDF letterhead's logo and address as the first row of an Excel sheet, so the workbook sent
// out looks like its PDF (client review, 28 Dec 2026: "excel: logo missing").

/** The box the logo is fitted in, in pixels. */
const LOGO_BOX = { width: 190, height: 58 };

/** An image's size in pixels from its header (PNG or JPEG); null when it cannot be read. */
export function imageSize(data: Buffer): { width: number; height: number } | null {
  if (data.length >= 24 && data.readUInt32BE(0) === 0x89504e47) {
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  if (data.length < 4 || data.readUInt16BE(0) !== 0xffd8) return null;
  // JPEG: the size is in the first start-of-frame segment.
  for (let at = 2; at + 9 < data.length && data[at] === 0xff;) {
    const marker = data[at + 1] ?? 0;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: data.readUInt16BE(at + 5), width: data.readUInt16BE(at + 7) };
    }
    at += 2 + data.readUInt16BE(at + 2);
  }
  return null;
}

/** Adds the letterhead as the next row of the sheet: the logo at the left, the address beside it. */
export function addExcelLetterhead(
  workbook: ExcelJS.Workbook,
  sheet: ExcelJS.Worksheet,
  letterhead: Letterhead,
  span: number,
): void {
  const brand = letterhead.brand ?? DEFAULT_DOCUMENT_BRAND;
  const logo = letterhead.logo ?? bundledLogo();
  const from = Math.max(2, span - 2);
  const row = sheet.addRow([]);
  row.height = 62;
  sheet.mergeCells(row.number, 1, row.number, from - 1);
  sheet.mergeCells(row.number, from, row.number, span);
  const address = row.getCell(from);
  address.value = [brand.companyName, ...brand.addressLines].join('\n');
  address.alignment = { wrapText: true, vertical: 'middle', horizontal: 'left' };
  address.font = { bold: true, size: 9 };
  if (!logo) {
    const name = row.getCell(1);
    name.value = 'Fiducial';
    name.font = { bold: true, size: 20, color: { argb: SECTION_HEADING_FILL_ARGB } };
    name.alignment = { vertical: 'middle' };
    return;
  }
  const size = imageSize(logo.data) ?? LOGO_BOX;
  const scale = Math.min(LOGO_BOX.width / size.width, LOGO_BOX.height / size.height);
  const image = workbook.addImage({
    base64: logo.data.toString('base64'),
    extension: logo.extension === 'png' ? 'png' : 'jpeg',
  });
  sheet.addImage(image, {
    tl: { col: 0.1, row: row.number - 1 + 0.1 },
    ext: { width: size.width * scale, height: size.height * scale },
  });
}
