import {
  OTHER_SECTIONS,
  RISK_DETAIL_FIELDS,
  XLSX_CONTENT_TYPE,
  type ProposalRecord,
} from '../src/shared/index.ts';
import ExcelJS from 'exceljs';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { cellText } from '../src/modules/documents/excel-template.ts';
import { RfqVersionModel } from '../src/modules/rfq/rfq.model.ts';
import type {
  ExistingPolicyResult,
  ExistingPolicySource,
} from '../src/modules/proposals/existing-policy-source.ts';
import { bearer, createTestApp, tokenFor, useTestDatabase } from './helpers/app.ts';
import { seedMasters } from './helpers/masters.ts';
import { approveRfq } from './helpers/rfq.ts';

// The client's review of 28 Dec 2026, property: items added after item 7, every section split by
// location, floaters over many places, Burglary on two bases, the expiring policy, what a case
// prints, the Data Sheet to fill and its versions, and several GSTINs and occupancies.

useTestDatabase();

const LAST_YEAR: ExistingPolicyResult = {
  status: 'FOUND',
  policy: {
    source: 'PolicyDesk',
    insurer: 'Example General Insurance, Fort',
    policyNumber: 'EGI/FIRE/2025/0042',
    product: 'BLUS',
    periodStart: '2025-11-01',
    periodEnd: '2026-10-31',
    sections: [{ code: 'FIRE', sumInsured: '150000000', premium: '96000' }],
    fireLines: [
      { group: 'BUILDING', sumInsured: '100000000' },
      { group: 'STOCKS', sumInsured: '50000000' },
    ],
    totalSumInsured: '150000000',
    netPremium: '96000',
    gst: '17280',
    totalPremium: '113280',
  },
};
const source: ExistingPolicySource = { latest: () => Promise.resolve(LAST_YEAR) };
const app = createTestApp({}, source);

let admin: string;
let manager: string;
let clientId: string;
let insurerId: string;
const places: string[] = [];

const GSTINS = ['27AAPFU0939F1ZV', '29AAPFU0939F1ZR'];

beforeAll(async () => {
  await seedMasters();
  admin = (await tokenFor(app, ['ADMIN'])).token;
  manager = (await tokenFor(app, ['ACCOUNT_MANAGER'])).token;
  const client = await request(app)
    .post('/api/v1/clients')
    .set(bearer(admin))
    .send({
      name: 'December Review Mills',
      gstin: GSTINS[0],
      otherGstins: [GSTINS[1]],
      address: {
        line1: '1 Mill Road',
        line2: '',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
      },
      contacts: [],
      natureOfBusiness: 'Weaving',
      occupancyCode: '2001',
      otherOccupancyCodes: [],
    })
    .expect(201);
  clientId = client.body.id as string;
  expect(client.body.otherGstins).toEqual([GSTINS[1]]);
  for (const name of ['Plant 1', 'Plant 2']) {
    const location = await request(app)
      .post(`/api/v1/clients/${clientId}/locations`)
      .set(bearer(admin))
      .send({
        name,
        line1: `${name} Road`,
        line2: null,
        city: 'Mumbai',
        pincode: '400001',
        occupancyCode: null,
      })
      .expect(201);
    places.push(location.body.id as string);
  }
  const insurer = await request(app)
    .post('/api/v1/insurers')
    .set(bearer(admin))
    .send({
      company: 'December General',
      branch: 'Fort',
      rfqEmails: ['fort@december.example'],
      contacts: [],
    })
    .expect(201);
  insurerId = insurer.body.id as string;
});

async function newCase(type: 'NEW' | 'EXISTING' = 'NEW', gstin?: string) {
  const response = await request(app)
    .post('/api/v1/proposals')
    .set(bearer(manager))
    .send({
      type,
      clientId,
      locationIds: places,
      dueDate: '2027-01-20',
      policyStart: '2027-02-01',
      policyEnd: '2028-01-31',
      ...(gstin ? { gstin } : {}),
    })
    .expect(201);
  return response.body as ProposalRecord;
}

const place = (index: number, amount: string, extras: { id: string; amount: string }[] = []) => ({
  locationId: places[index],
  buildings: [{ name: 'Building 1', sqFt: '1000', ratePerSqFt: '2000', amount: null }],
  fire: [{ key: 'STOCKS', sqFt: null, ratePerSqFt: null, amount }],
  extras,
  hypothecation: null,
  openStock: null,
  risk: Object.fromEntries(RISK_DETAIL_FIELDS.map((field) => [field.key, 'Yes'])),
});

function sheet(sections: (Record<string, unknown> & { code: string })[] = [], extra: object = {}) {
  const given = new Map(sections.map((section) => [section.code, section]));
  return {
    dueDate: '2027-01-20',
    policyStart: '2027-02-01',
    policyEnd: '2028-01-31',
    locations: [
      place(0, '5000000', [{ id: 'x1', amount: '300000' }]),
      place(1, '1000000', [{ id: 'x1', amount: '200000' }]),
    ],
    fireExtras: [{ id: 'x1', description: 'Solar panels on the roof', option2: '700000' }],
    fireOption2: [],
    claims: [],
    notes: 'Quote for both plants on one policy.',
    ...extra,
    sections: OTHER_SECTIONS.map((code) => ({
      code,
      included: false,
      proposed1: null,
      proposed2: null,
      ...given.get(code),
    })),
  };
}

const save = (id: string, body: object) =>
  request(app).put(`/api/v1/proposals/${id}/data-sheet`).set(bearer(manager)).send(body);

const sectionOf = (record: ProposalRecord, code: string) =>
  record.sections.find((section) => section.code === code)!;

async function binary(path: string): Promise<Buffer> {
  const response = await request(app)
    .get(path)
    .set(bearer(manager))
    .buffer(true)
    .parse((res, done) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    })
    .expect(200);
  return response.body as Buffer;
}

async function workbookOf(path: string): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load((await binary(path)) as never);
  return workbook;
}

/** Every row of the workbook, as its cells' text. */
const rowsOf = (sheets: readonly ExcelJS.Worksheet[]) =>
  sheets.flatMap((item) =>
    Array.from({ length: item.rowCount }, (_, index) =>
      Array.from({ length: Math.max(item.columnCount, 8) }, (_unused, column) => {
        const cell = item.getCell(index + 1, column + 1);
        return cell.isMerged && cell.master !== cell ? '' : cellText(cell);
      }),
    ),
  );
const rowWith = (rows: string[][], text: string) =>
  rows.find((row) => row.some((cell) => cell.startsWith(text)));

const readSheet = (id: string, data: Buffer) =>
  request(app)
    .post(`/api/v1/proposals/${id}/data-sheet/import?fileName=sheet.xlsx`)
    .set(bearer(manager))
    .set('Content-Type', XLSX_CONTENT_TYPE)
    .send(data);

describe('items added after item 7, and every section by location', () => {
  it('adds them to the Fire sum insured, prints them and splits the sections', async () => {
    const { id } = await newCase();
    const saved = await save(
      id,
      sheet([
        {
          code: 'BURGLARY',
          included: true,
          basis: 'FULL',
        },
        {
          code: 'MONEY',
          included: true,
          byLocation: [
            { locationId: places[0], amount: '300000' },
            { locationId: places[1], amount: '200000' },
          ],
        },
      ]),
    ).expect(200);
    const record = saved.body as ProposalRecord;
    // Two buildings at 20,00,000 each, stock 60,00,000 and the item added 5,00,000.
    expect(record.fire.proposed1).toBe('10500000');
    expect(record.fire.extras).toEqual([
      expect.objectContaining({
        description: 'Solar panels on the roof',
        proposed1: '500000',
        proposed2: '700000',
      }),
    ]);
    expect(sectionOf(record, 'MONEY').proposed1).toBe('500000');
    // Burglary is the contents: everything but the buildings.
    expect(sectionOf(record, 'BURGLARY').proposed1).toBe('6500000');

    const rfq = await workbookOf(`/api/v1/proposals/${id}/rfq?format=xlsx`);
    const rows = rowsOf(rfq.worksheets);
    expect(rowWith(rows, 'Solar panels on the roof')).toBeDefined();
    expect(rowWith(rows, 'Note to Insurer')?.join(' ')).toContain('Quote for both plants');
    const split = rowsOf([rfq.getWorksheet('sum insured by location')!]);
    expect(rowWith(split, 'Money')?.slice(1, 4)).toEqual(['300000', '200000', '500000']);
    // The policy chosen by the sum insured is not printed.
    expect(rows.some((row) => /^Above ₹|^Upto ₹/.test(row[1] ?? ''))).toBe(false);
  });

  it('refuses an item without a description, and one listed twice', async () => {
    const { id } = await newCase();
    await save(id, sheet([], { fireExtras: [{ id: 'x1', description: ' ' }] })).expect(400);
    await save(
      id,
      sheet([], {
        fireExtras: [
          { id: 'x1', description: 'A' },
          { id: 'x1', description: 'B' },
        ],
      }),
    ).expect(400);
  });
});

describe('floaters over many places', () => {
  it('adds up the places typed, and prints them', async () => {
    const { id } = await newCase();
    const saved = await save(
      id,
      sheet([
        {
          code: 'FIRE_FLOATER',
          included: true,
          floater: [
            { address: 'Godown A, Bhiwandi', pincode: '421302', sumInsured: '4000000' },
            { address: 'Godown B, Vapi', pincode: '', sumInsured: '1000000' },
          ],
        },
      ]),
    ).expect(200);
    expect(sectionOf(saved.body as ProposalRecord, 'FIRE_FLOATER').proposed1).toBe('5000000');
    const rfq = await workbookOf(`/api/v1/proposals/${id}/rfq?format=xlsx`);
    const rows = rowsOf([rfq.getWorksheet('floater locations')!]);
    expect(rowWith(rows, 'Godown A, Bhiwandi')?.slice(0, 4)).toEqual([
      '1',
      'Godown A, Bhiwandi',
      '421302',
      '4000000',
    ]);
    // Only a floater has places.
    await save(
      id,
      sheet([{ code: 'MONEY', included: true, floater: [{ address: 'Godown A' }] }]),
    ).expect(400);
  });

  it('reads a list of places from Excel or CSV, and saves nothing', async () => {
    const { id } = await newCase();
    const upload = (data: Buffer, name: string) =>
      request(app)
        .post(
          `/api/v1/proposals/${id}/data-sheet/floater-import?fileName=${encodeURIComponent(name)}`,
        )
        .set(bearer(manager))
        .set('Content-Type', 'application/octet-stream')
        .send(data);
    const workbook = new ExcelJS.Workbook();
    const list = workbook.addWorksheet('Godowns');
    list.addRow(['Stock locations of the insured']);
    list.addRow(['S No', 'Location Address', 'City', 'Pin code', 'Sum Insured (Rs)']);
    for (let n = 1; n <= 14; n += 1) list.addRow([n, `Godown ${n}`, 'Pune', 411000 + n, 100000]);
    list.addRow([15, 'Godown 15', 'Pune', '41', 'n/a']);
    list.addRow([null, 'Total', null, null, 1400000]);
    const read = await upload(Buffer.from(await workbook.xlsx.writeBuffer()), 'g.xlsx').expect(200);
    expect(read.body.items).toHaveLength(15);
    expect(read.body.items[0]).toEqual({
      address: 'Godown 1, Pune',
      pincode: '411001',
      sumInsured: '100000',
    });
    expect(read.body.items[14]).toMatchObject({ pincode: null, sumInsured: null });
    expect(read.body.warnings).toHaveLength(2);

    const csv = await upload(
      Buffer.from('Address,Pincode,Sum Insured\n"Shed 4, Vapi",396191,"12,50,000"\n'),
      'g.csv',
    ).expect(200);
    expect(csv.body).toEqual({
      items: [{ address: 'Shed 4, Vapi', pincode: '396191', sumInsured: '1250000' }],
      warnings: [],
    });
    await upload(Buffer.from('%PDF-1.4 not a list'), 'g.pdf').expect(400);
    await upload(Buffer.from('just,some\ntext,here\n'), 'g.csv').expect(400);
    const after = await request(app).get(`/api/v1/proposals/${id}`).set(bearer(manager));
    expect(sectionOf(after.body as ProposalRecord, 'FIRE_FLOATER').floater).toEqual([]);
  });
});

describe('what a renewal prints: the expiring policy and Burglary on two bases', () => {
  const burglary = {
    code: 'BURGLARY',
    included: true,
    basis: 'FULL',
    basis2: 'FIRST_LOSS_25',
    existingBasis: 'FIRST_LOSS_50',
  };
  const existing = {
    insurer: 'Example General Insurance, Fort',
    policyNumber: 'EGI/FIRE/2025/0042',
    netPremium: '96000',
    premiumInclGst: '113280',
    claims: 'One claim, ₹2,00,000 paid',
    changes: 'Add Plant 2',
    fireLines: [{ group: 'STOCKS', amount: '50000000' }],
    fireTotal: null,
  };

  it('prints the expiring policy, and leaves the premium out when switched off', async () => {
    const { id } = await newCase('EXISTING');
    await save(id, sheet([burglary], { existing })).expect(200);
    const on = rowsOf([
      (await workbookOf(`/api/v1/proposals/${id}/rfq?format=xlsx`)).getWorksheet(
        'expiring policy',
      )!,
    ]);
    expect(rowWith(on, 'Premium including GST')?.[1]).toBe('113280');
    expect(rowWith(on, 'Changes now asked for')?.[1]).toBe('Add Plant 2');
    await save(id, sheet([burglary], { existing, print: { lastYearPremium: false } })).expect(200);
    const off = rowsOf([
      (await workbookOf(`/api/v1/proposals/${id}/rfq?format=xlsx`)).getWorksheet(
        'expiring policy',
      )!,
    ]);
    expect(rowWith(off, 'Premium including GST')).toBeUndefined();
    expect(rowWith(off, 'Policy number')?.[1]).toBe('EGI/FIRE/2025/0042');
  });

  it('keeps no expiring policy or existing basis on new business', async () => {
    const { id } = await newCase('NEW');
    const saved = await save(id, sheet([burglary], { existing })).expect(200);
    const record = saved.body as ProposalRecord;
    expect(record.existing).toBeNull();
    expect(sectionOf(record, 'BURGLARY')).toMatchObject({
      basis2: 'FIRST_LOSS_25',
      existingBasis: null,
    });
    const names = (await workbookOf(`/api/v1/proposals/${id}/rfq?format=xlsx`)).worksheets.map(
      (item) => item.name,
    );
    expect(names).not.toContain('expiring policy');
  });

  it('downloads the Data Sheet filled or to fill, with the Existing column, and reads it back', async () => {
    const { id } = await newCase('EXISTING');
    await save(
      id,
      sheet(
        [
          burglary,
          { code: 'MONEY', included: true, lines: { cashInSafe: '200000' }, existing: '150000' },
        ],
        { existing },
      ),
    ).expect(200);
    const base = `/api/v1/proposals/${id}/data-sheet/download`;

    const blank = await workbookOf(`${base}?proposed=blank`);
    const first = blank.getWorksheet('Data Sheet - Plant 1')!;
    // The logo or name of the broker heads the Excel as it does the PDF.
    expect(cellText(first.getCell(1, 4))).toContain('Fiducial');
    const toFill = rowsOf([first]);
    expect(rowWith(toFill, 'All types of stock')?.slice(4, 6)).toEqual(['50000000', '']);
    expect(rowWith(toFill, 'Last Year Premium (including GST)')?.[1]).toBe('113280');
    expect(rowWith(toFill, 'Burglary')).toBeDefined();
    // The second location has no Existing column: the policy's figures are for all of them.
    const second = rowsOf([blank.getWorksheet('Data Sheet - Plant 2')!]);
    expect(rowWith(second, 'Description') ?? rowWith(second, 'S No')).not.toContain(
      'Existing Sum Insured',
    );

    // Filled, changed by the client and sent back.
    const full = await workbookOf(base);
    const page = full.getWorksheet('Data Sheet - Plant 1')!;
    const at = (label: string) =>
      Array.from({ length: page.rowCount }, (_, index) => index + 1).find((row) =>
        cellText(page.getCell(row, 2)).startsWith(label),
      )!;
    expect(cellText(page.getCell(at('Total sum insured'), 6))).toBe('7300000');
    page.getCell(at('Solar panels'), 6).value = 350000;
    page.getCell(at('Solar panels') + 1, 2).value = 'Weighbridge';
    page.getCell(at('Solar panels') + 1, 6).value = 900000;
    const read = await readSheet(id, Buffer.from(await full.xlsx.writeBuffer())).expect(200);
    expect(read.body.warnings).toEqual([]);
    expect(read.body.locations[0].extras).toEqual([
      { description: 'Solar panels on the roof', amount: '350000', existing: null },
      { description: 'Weighbridge', amount: '900000', existing: null },
    ]);
    expect(read.body.locations[0].buildings).toEqual([
      { name: 'Building 1', sqFt: '1000', ratePerSqFt: '2000', amount: null },
    ]);
    expect(
      read.body.locations.map((l: { suggestedLocationId: string }) => l.suggestedLocationId),
    ).toEqual(places);
    expect(read.body.existing).toMatchObject({
      insurer: 'Example General Insurance, Fort',
      netPremium: '96000',
      premiumInclGst: '113280',
      fireLines: [{ group: 'STOCKS', amount: '50000000' }],
    });
    expect((await binary(`${base}?format=pdf`)).subarray(0, 4).toString()).toBe('%PDF');
  });
});

describe('what the RFQ prints is chosen on the case', () => {
  it('leaves warranties, exclusions and conditions out until switched on', async () => {
    const { id } = await newCase();
    const saved = await save(id, sheet()).expect(200);
    expect((saved.body as ProposalRecord).print).toEqual({
      clauses: true,
      warranties: false,
      exclusions: false,
      conditions: false,
      lastYearPremium: true,
      lowestPremium: true,
    });
    const changed = await save(id, sheet([], { print: { warranties: true } })).expect(200);
    expect((changed.body as ProposalRecord).print.warranties).toBe(true);
  });
});

describe('a Data Sheet revised after the RFQ has gone out', () => {
  it('keeps the earlier version, and downloads it as it was', async () => {
    const { id } = await newCase();
    await save(id, sheet()).expect(200);
    await request(app)
      .put(`/api/v1/proposals/${id}/insurers`)
      .set(bearer(manager))
      .send({ insurerIds: [insurerId] })
      .expect(200);
    await approveRfq(app, id, manager, admin);
    await request(app)
      .post(`/api/v1/proposals/${id}/rfq/sent`)
      .set(bearer(manager))
      .send({ insurerIds: [insurerId] })
      .expect(200);
    // What it prints is not a change of the Data Sheet.
    const printed = await save(id, sheet([], { print: { conditions: true } })).expect(200);
    expect(printed.body).toMatchObject({ dataSheetVersion: 1, issued: true, locked: false });
    const revised = await save(
      id,
      sheet([], { locations: [place(0, '9000000'), place(1, '1000000')], fireExtras: [] }),
    ).expect(200);
    expect(revised.body.dataSheetVersion).toBe(2);
    expect(revised.body.insurers[0]).toMatchObject({ status: 'SENT', rfqDue: true });

    const path = `/api/v1/proposals/${id}/data-sheet/download`;
    const stock = async (query: string) =>
      rowWith(rowsOf((await workbookOf(`${path}${query}`)).worksheets), 'All types of stock')?.[4];
    expect(await stock('?version=1')).toBe('5000000');
    expect(await stock('')).toBe('9000000');
    await request(app).get(`${path}?version=7`).set(bearer(manager)).expect(404);
  });
});

describe('an RFQ version saved before this review', () => {
  it('still opens and downloads, printing everything as it did when approved', async () => {
    const { id } = await newCase();
    await save(id, sheet()).then((response) => expect(response.status).toBe(200));
    await approveRfq(app, id, manager, admin);
    await RfqVersionModel.updateOne(
      { proposalId: id },
      {
        $unset: {
          'record.print': 1,
          'record.dataSheetVersion': 1,
          'record.issued': 1,
          'record.fire.extras': 1,
          'record.locations.$[].extras': 1,
          'record.sections.$[].basis2': 1,
          'record.sections.$[].existingBasis': 1,
          'record.sections.$[].byLocation': 1,
          'record.sections.$[].floater': 1,
        },
      },
    );
    const base = `/api/v1/proposals/${id}/rfq/versions/1`;
    const version = await request(app).get(base).set(bearer(manager)).expect(200);
    expect(version.body.record.print).toMatchObject({ warranties: true, conditions: true });
    expect((await binary(`${base}/file?format=xlsx`)).length).toBeGreaterThan(1000);
    expect((await binary(`${base}/file?format=pdf`)).length).toBeGreaterThan(1000);
  });
});

describe('a client with several GST registrations', () => {
  it('starts the case on the one chosen, and refuses another client’s', async () => {
    expect((await newCase('NEW', GSTINS[1])).client.gstin).toBe(GSTINS[1]);
    expect((await newCase()).client.gstin).toBe(GSTINS[0]);
    await request(app)
      .post('/api/v1/proposals')
      .set(bearer(manager))
      .send({
        clientId,
        locationIds: places,
        dueDate: '2027-01-20',
        policyStart: null,
        policyEnd: null,
        gstin: '24AAPFU0939F1Z1',
      })
      .expect(400);
  });
});
