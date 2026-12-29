import { MAX_FLOATER_LOCATIONS, type FloaterImport } from '../../shared/index.ts';
import ExcelJS from 'exceljs';
import { Readable } from 'node:stream';
import { validationError } from '../../lib/errors.ts';
import { Decimal } from '../../lib/decimal.ts';
import { cellText, isCovered, labelKey, openTemplate } from '../documents/excel-template.ts';

// The places a floater covers, read from the client's list (client review, 28 Dec 2026: more than
// ten locations are uploaded rather than typed). Any .xlsx or .csv with a heading row that has a
// location or address column; pincode and sum insured are read when it has them. Nothing is saved.

const ADDRESS = /^(address|location|place|risk location|godown|warehouse|store|site|branch)/;
const PINCODE = /^(pin|postal|zip)/;
const SUM = /^(sum insured|si$|value|amount|stock value|floater sum)/;
const MAX_ADDRESS = 500;

const bad = (message: string) => validationError([{ location: 'body', path: 'file', message }]);

async function sheetsOf(data: Buffer): Promise<ExcelJS.Worksheet[]> {
  if (data.length >= 4 && data.readUInt32LE(0) === 0x04034b50) {
    try {
      const workbook = await openTemplate(data);
      return workbook.worksheets.filter((sheet) => sheet.state !== 'hidden');
    } catch {
      throw bad(
        'The workbook could not be read. Open it in Excel, save it as .xlsx and try again.',
      );
    }
  }
  // Text only: an .xls, a PDF or a picture has bytes no list has.
  if (data.length === 0 || data.includes(0) || data.subarray(0, 4).toString('latin1') === '%PDF') {
    throw bad('Upload the list of locations as an Excel workbook (.xlsx) or a .csv file.');
  }
  const workbook = new ExcelJS.Workbook();
  // Every cell as written: a pincode or an amount is checked here, not guessed at.
  const sheet = await workbook.csv.read(
    Readable.from([data.toString('utf8').replace(/^\uFEFF/, '')]),
    {
      map: (value: unknown) => value,
    },
  );
  return [sheet];
}

export async function readFloaterLocations(data: Buffer): Promise<FloaterImport> {
  for (const sheet of await sheetsOf(data)) {
    const text = (row: number, column: number | undefined) => {
      if (!column) return '';
      const cell = sheet.getCell(row, column);
      return isCovered(cell) ? '' : cellText(cell).replace(/\s+/g, ' ').trim();
    };
    const columnCount = Math.min(sheet.columnCount, 50);
    // The heading row: the first of the top rows with a location or address column beside another.
    for (let header = 1; header <= Math.min(sheet.rowCount, 20); header += 1) {
      const find = (words: RegExp) => {
        for (let column = 1; column <= columnCount; column += 1) {
          if (words.test(labelKey(text(header, column)))) return column;
        }
        return undefined;
      };
      const addressColumns = Array.from({ length: columnCount }, (_, index) => index + 1).filter(
        (column) => {
          const key = labelKey(text(header, column));
          return ADDRESS.test(key) && key.length <= 40;
        },
      );
      if (addressColumns.length === 0) continue;
      const others = [/^city|^town|^district/, /^state/].flatMap((words) => find(words) ?? []);
      const parts = [...new Set([...addressColumns, ...others])];
      const pincodeColumn = find(PINCODE);
      const sumColumn = find(SUM);
      const warnings: string[] = [];
      const items: FloaterImport['items'] = [];
      for (let row = header + 1; row <= sheet.rowCount; row += 1) {
        const address = parts
          .map((column) => text(row, column))
          .filter(Boolean)
          .join(', ');
        if (/^(grand )?total/i.test(address)) continue;
        const pin = text(row, pincodeColumn).replace(/\s/g, '');
        const sum = text(row, sumColumn);
        if (!address) {
          if (sum && !/total/i.test(text(row, 1)))
            warnings.push(`Row ${row}: no location, so it is not read.`);
          continue;
        }
        if (items.length === MAX_FLOATER_LOCATIONS) {
          warnings.push(`Only the first ${MAX_FLOATER_LOCATIONS} locations are read.`);
          break;
        }
        const pincode = /^\d{6}$/.test(pin) ? pin : null;
        if (pin && !pincode)
          warnings.push(`Row ${row}: "${pin}" is not a 6-digit pincode; left blank.`);
        const cleaned = sum.replace(/₹|rs\.?|inr|,|\s|\/-/gi, '');
        const amount = /^\d+(\.\d+)?$/.test(cleaned)
          ? new Decimal(cleaned).toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
          : null;
        if (sum && !amount) warnings.push(`Row ${row}: "${sum}" is not an amount; left blank.`);
        if (address.length > MAX_ADDRESS)
          warnings.push(`Row ${row}: the address is shortened to ${MAX_ADDRESS} characters.`);
        items.push({
          address: address.slice(0, MAX_ADDRESS),
          pincode,
          sumInsured: amount ? amount.toFixed() : null,
        });
      }
      if (items.length > 0) return { items, warnings };
    }
  }
  throw bad(
    'No locations found: the list needs a heading row with a "Location" or "Address" column (and "Pincode" and "Sum Insured", if known), then one location on each row.',
  );
}
