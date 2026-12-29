import {
  LiabilityDataSheetInputSchema,
  SpecialtyDataSheetInputSchema,
  WcDataSheetInputSchema,
  censusRelationshipRows,
  type DataSheetVersionsResponse,
  type LiabilityCase,
  type SpecialtyCase,
  type SpecialtyProduct,
  type WcCase,
} from '../src/shared/index.ts';
import type ExcelJS from 'exceljs';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { cellText } from '../src/modules/documents/excel-template.ts';
import { summarizeCensus } from '../src/modules/ghi/census-summary.ts';
import { bearer, createTestApp, useTestDatabase } from './helpers/app.ts';
import {
  binary,
  createEbCase,
  ebPath,
  gpaSheet,
  readWorkbook,
  setUpWorld,
  type EbWorld,
} from './helpers/eb.ts';

// The client's review of 28 Dec 2026, every line but Property: Data Sheets revised after their RFQ
// went out, the enable/disable options of the documents, the QCR's order and ticks, the terms that
// differ from the existing policy, and Employee Benefits' census, carry-over and unmailed quotes.

useTestDatabase();
const app = createTestApp();
let world: EbWorld;
const dates = { dueDate: '2027-01-10', policyStart: '2027-02-01', policyEnd: '2028-01-31' };

type Line = 'liability' | 'specialty' | 'wc';
interface AnyCase {
  id: string;
  dataSheetVersion: number;
  rfqInsurers: { insurerId: string; sentOn: string | null }[];
}
const INPUTS = {
  liability: LiabilityDataSheetInputSchema,
  specialty: SpecialtyDataSheetInputSchema,
  wc: WcDataSheetInputSchema,
};

const create = async <T>(line: Line, body: Record<string, unknown>): Promise<T> =>
  (
    await request(app)
      .post(`/api/v1/${line}/cases`)
      .set(bearer(world.manager))
      .send({ clientId: world.clientId, ...body })
      .expect(201)
  ).body as T;

/** Saves the case's Data Sheet as it stands, with changes. */
const save = async <T extends AnyCase>(
  line: Line,
  current: T,
  overrides: Record<string, unknown> = {},
  status = 200,
): Promise<T> => {
  const known = Object.keys(INPUTS[line].shape);
  const sheet = Object.fromEntries(Object.entries(current).filter(([key]) => known.includes(key)));
  return (
    await request(app)
      .put(`/api/v1/${line}/cases/${current.id}/data-sheet`)
      .set(bearer(world.manager))
      .send({ ...sheet, ...overrides })
      .expect(status)
  ).body as T;
};

const send = async <T>(line: Line, id: string, sentOn: string | null = '2026-12-28'): Promise<T> =>
  (
    await request(app)
      .put(`/api/v1/${line}/cases/${id}/rfq`)
      .set(bearer(world.manager))
      .send({ insurers: [{ insurerId: world.insurers[0], sentOn }] })
      .expect(200)
  ).body as T;

const document = async (
  line: Line,
  id: string,
  kind: string,
  query = '',
): Promise<ExcelJS.Worksheet> => {
  const file = await binary(
    request(app)
      .get(`/api/v1/${line}/cases/${id}/documents/${kind}?format=xlsx${query}`)
      .set(bearer(world.manager)),
  ).expect(200);
  return (await readWorkbook(file.body as Buffer)).worksheets[0]!;
};

/** The sheet's rows as text, merged cells once. */
const rowsOf = (sheet: ExcelJS.Worksheet) => {
  const rows: string[] = [];
  sheet.eachRow((row) => {
    const cells: string[] = [];
    row.eachCell((cell) => {
      if (!cell.isMerged || cell.master === cell) cells.push(cellText(cell).trim());
    });
    rows.push(cells.join(' | '));
  });
  return rows;
};
const rowNamed = (sheet: ExcelJS.Worksheet, name: string) => {
  let found: ExcelJS.Row | undefined;
  sheet.eachRow((row) => {
    if (cellText(row.getCell(1)).trim() === name) found ??= row;
  });
  if (!found) throw new Error(`No row "${name}"`);
  return found;
};
const fillOf = (cell: ExcelJS.Cell) =>
  cell.fill?.type === 'pattern' ? cell.fill.fgColor?.argb : undefined;

const DEFAULT_PRINT = {
  clauses: true,
  warranties: false,
  exclusions: false,
  conditions: false,
  lastYearPremium: true,
  lowestPremium: true,
};

beforeAll(async () => {
  world = await setUpWorld(app);
});

describe('Data Sheets revised after the RFQ went out', () => {
  it.each([
    ['liability', { product: 'CGL', type: 'NEW', ...dates }, { natureOfBusiness: 'Trading' }],
    ['specialty', { product: 'CPM', type: 'NEW', ...dates }, { notes: ['Revised crane list'] }],
    ['wc', { type: 'NEW' }, { natureOfBusiness: 'Trading' }],
  ] as const)('keeps every version of a %s Data Sheet', async (line, body, change) => {
    const created = await create<AnyCase>(line, body);
    expect(created.dataSheetVersion).toBe(1);
    // Edited before the RFQ goes: still version 1.
    const edited = await save(line, created, line === 'wc' ? withPersons(created) : ready(created));
    expect(edited.dataSheetVersion).toBe(1);
    const sent = await send<AnyCase>(line, created.id);
    expect(sent.rfqInsurers[0]!.sentOn).toBe('2026-12-28');

    // The QCR's own option is no change to what the insurers were asked.
    const unchanged = await save(line, sent, {
      print: { ...DEFAULT_PRINT, lowestPremium: false },
    });
    expect(unchanged).toMatchObject({ dataSheetVersion: 1, print: { lowestPremium: false } });

    const revised = await save(line, unchanged, change);
    expect(revised.dataSheetVersion).toBe(2);
    // The revised RFQ has yet to go out; edits until then stay version 2.
    expect(revised.rfqInsurers).toEqual([
      expect.objectContaining({ insurerId: world.insurers[0], sentOn: null }),
    ]);
    expect(
      (await save(line, revised, { print: { ...DEFAULT_PRINT, warranties: true } }))
        .dataSheetVersion,
    ).toBe(2);

    const versions = (
      await request(app)
        .get(`/api/v1/${line}/cases/${created.id}/data-sheet/versions`)
        .set(bearer(world.readOnly))
        .expect(200)
    ).body as DataSheetVersionsResponse;
    expect(versions).toMatchObject({ current: 2, items: [{ version: 1 }] });
    const changed = Object.values(change).flat()[0]!;
    expect(rowsOf(await document(line, created.id, 'data-sheet')).join('\n')).toContain(
      'Version 2',
    );
    const first = rowsOf(await document(line, created.id, 'data-sheet', '&version=1')).join('\n');
    expect(first).not.toContain('Version 2');
    expect(first).not.toContain(changed);
    await request(app)
      .get(`/api/v1/${line}/cases/${created.id}/documents/data-sheet?version=7`)
      .set(bearer(world.manager))
      .expect(404);
  });

  it('locks the Data Sheet once the policy number is recorded', async () => {
    let record = await create<WcCase>('wc', { type: 'NEW' });
    record = await save('wc', record, withPersons(record));
    // Quoted without the RFQ marked as sent: mailing it is not a condition for the next step.
    await send('wc', record.id, null);
    await quoteWc(record, ['15000']);
    record = (
      await request(app)
        .put(`/api/v1/wc/cases/${record.id}/placement`)
        .set(bearer(world.manager))
        .send({
          insurerId: world.insurers[0],
          optionId: record.coverageOptions[0]!.id,
          policyNumber: 'WC/2027/1',
          policyStart: null,
          policyEnd: null,
        })
        .expect(200)
    ).body as WcCase;
    expect(record).toMatchObject({ stage: 'PLACED', locked: true });
    await save('wc', record, { workingHeight: '20 m' }, 409);
  });
});

/** What a Data Sheet needs before its RFQ goes out. */
function ready(record: unknown): Record<string, unknown> {
  const { items, fields } = record as SpecialtyCase;
  if (items) {
    return {
      fields: { ...fields, riskLocation: 'Yard 4, Pune' },
      items: items.map((item) => ({ ...item, proposed: '1000000' })),
    };
  }
  const { options } = record as LiabilityCase;
  return { options: options.map((option) => ({ ...option, limit: '10000000' })) };
}
function withPersons(record: unknown) {
  return {
    categories: (record as WcCase).categories.map((row) => ({
      ...row,
      persons: 5,
      monthlyWage: '15000',
    })),
  };
}
async function quoteWc(record: WcCase, premiums: string[]) {
  await request(app)
    .put(`/api/v1/wc/cases/${record.id}/rfq`)
    .set(bearer(world.manager))
    .send({
      insurers: premiums.map((_premium, index) => ({
        insurerId: world.insurers[index],
        sentOn: null,
      })),
    })
    .expect(200);
  await request(app)
    .put(`/api/v1/wc/cases/${record.id}/quotes`)
    .set(bearer(world.manager))
    .send({
      quotes: premiums.map((premium, index) => ({
        insurerId: world.insurers[index],
        paymentInFavourOf: null,
        premiums: [{ optionId: record.coverageOptions[0]!.id, premium }],
      })),
      recommendedInsurerId: null,
      remarks: null,
    })
    .expect(200);
}

describe('Marine', () => {
  it('orders the QCR, ticks the existing and proposed terms, and shades what changes', async () => {
    let record = await create<SpecialtyCase>('specialty', {
      product: 'MARINE_STOP' satisfies SpecialtyProduct,
      type: 'RENEWAL',
      ...dates,
    });
    const [first, second, ...others] = record.conditions;
    record = await save('specialty', record, {
      items: record.items.map((item) => ({ ...item, existing: '5000000', proposed: '8000000' })),
      excesses: [
        { id: 'e1', group: null, label: 'Excess', existing: '₹5,000', proposed: '₹10,000' },
        { id: 'e2', group: null, label: 'Theft excess', existing: 'Nil', proposed: 'nil' },
      ],
      conditions: [first, { ...second, existing: false }, ...others],
      existing: {
        policyNumber: 'STOP/25/1',
        insurer: 'Alpha',
        sumInsured: '5000000',
        premium: '118000',
        policyPeriod: null,
        changes: null,
        projectCompletion: null,
        policyExtension: null,
        claims: null,
      },
    });
    const [alpha, beta] = world.insurers as [string, string];
    await request(app)
      .put(`/api/v1/specialty/cases/${record.id}/rfq`)
      .set(bearer(world.manager))
      .send({ insurers: [alpha, beta].map((insurerId) => ({ insurerId, sentOn: null })) })
      .expect(200);
    const quote = (insurerId: string, rate: string, accepted: string[]) => ({
      insurerId,
      paymentInFavourOf: null,
      premiums: [
        {
          optionId: record.options[0]!.id,
          rate,
          netPremium: null,
          stampDuty: '1',
          installments: [],
        },
      ],
      responses: {},
      accepted,
      extraConditions: [],
    });
    const quoted = (
      await request(app)
        .put(`/api/v1/specialty/cases/${record.id}/quotes`)
        .set(bearer(world.manager))
        .send({
          quotes: [quote(alpha, '0.02', [first!.id]), quote(beta, '0.03', [])],
          recommendedInsurerId: null,
          remarks: null,
        })
        .expect(200)
    ).body as SpecialtyCase;
    expect(quoted.stage).toBe('QUOTES');

    const qcr = await document('specialty', record.id, 'qcr');
    const rows = rowsOf(qcr);
    const at = (start: string) => rows.findIndex((row) => row.startsWith(start));
    const order = [
      'Description',
      'Premium details',
      'Lowest total premium',
      'Excess / Deductible',
      'Coverages',
      'Warranties, exclusions, clauses & conditions',
    ].map(at);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order).not.toContain(-1);
    // Existing, proposed, then the insurer.
    expect(rows).toContain(`${first!.label} | ✓ | ✓ | ✓ | ✗`);
    expect(rows).toContain(`${second!.label} | ✗ | ✓ | ✗ | ✗`);
    // ₹5,000 to ₹10,000 is shaded in the Proposed column; "Nil" to "nil" is not a change.
    expect(fillOf(rowNamed(qcr, 'Excess').getCell(3))).toBeDefined();
    expect(fillOf(rowNamed(qcr, 'Theft excess').getCell(3))).toBeUndefined();
    // Every heading is centred both ways.
    const heading = rowNamed(qcr, 'Excess / Deductible');
    for (let column = 1; column <= 4; column += 1) {
      expect(heading.getCell(column).alignment).toMatchObject({
        horizontal: 'center',
        vertical: 'middle',
      });
    }

    await save('specialty', record, { print: { ...DEFAULT_PRINT, lowestPremium: false } });
    expect(rowsOf(await document('specialty', record.id, 'qcr'))).not.toContain(
      'Lowest total premium',
    );
  });

  it('prints on the RFQ only the wording switched on', async () => {
    const record = await create<SpecialtyCase>('specialty', {
      product: 'MARINE_MOP',
      type: 'NEW',
      ...dates,
    });
    const has = async () => {
      const rows = rowsOf(await document('specialty', record.id, 'rfq'));
      return ['Warranties', 'Exclusion', 'Additional clauses to be attached'].filter((group) =>
        rows.includes(group),
      );
    };
    expect(await has()).toEqual(['Additional clauses to be attached']);
    await save('specialty', record, {
      print: { ...DEFAULT_PRINT, clauses: false, warranties: true, exclusions: true },
    });
    expect(await has()).toEqual(['Warranties', 'Exclusion']);
  });
});

describe('Liability and workmen compensation', () => {
  it('leaves exclusions off the RFQ until switched on, and last year’s premium on', async () => {
    let record = await create<LiabilityCase>('liability', {
      product: 'PRODUCT',
      type: 'RENEWAL',
      ...dates,
    });
    record = await save('liability', record, {
      ...ready(record),
      coverages: record.coverages.map((row, index) => ({
        ...row,
        existing: 'Covered',
        proposed: index === 0 ? 'Up to ₹50 lakh' : 'Covered',
      })),
      existing: { ...record.existing, insurer: 'Alpha', limit: '5000000', netPremium: '100000' },
    });
    const rfq = await document('liability', record.id, 'rfq');
    expect(rowsOf(rfq).join('\n')).not.toContain('Exclusions & Warranties');
    expect(rowsOf(rfq)).toContain('Premium incl GST: | ₹1,18,000.00');
    // Rows left for the insurer keep their cells: nothing filled in is not one wide cell.
    let lastNet: ExcelJS.Row | undefined;
    rfq.eachRow((row) => {
      if (cellText(row.getCell(1)).trim() === 'Net Premium') lastNet = row;
    });
    expect(lastNet!.getCell(4).isMerged).toBe(false);
    expect(rowsOf(await document('liability', record.id, 'data-sheet'))).toContain(
      'Premium incl GST: | ₹1,18,000.00',
    );
    expect(fillOf(rowNamed(rfq, record.coverages[0]!.label).getCell(3))).toBeDefined();
    expect(fillOf(rowNamed(rfq, record.coverages[1]!.label).getCell(3))).toBeUndefined();

    await save('liability', record, {
      print: { ...DEFAULT_PRINT, exclusions: true, lastYearPremium: false },
    });
    const changed = rowsOf(await document('liability', record.id, 'rfq')).join('\n');
    expect(changed).toContain('Exclusions & Warranties');
    expect(changed).not.toContain('Premium incl GST:');
    // The QCR always compares them.
    expect(rowsOf(await document('liability', record.id, 'qcr')).join('\n')).toContain(
      'Exclusions & Warranties',
    );
  });

  it('prints the WC clauses but not its conditions, and lines up three quotes', async () => {
    let record = await create<WcCase>('wc', { type: 'RENEWAL' });
    record = await save('wc', record, {
      ...withPersons(record),
      expiringPolicy: { ...record.expiringPolicy, insurer: 'Alpha', premiumInclGst: '14891.60' },
    });
    const rfq = rowsOf(await document('wc', record.id, 'rfq'));
    expect(rfq).toContain('Clauses to be attached');
    expect(rfq).not.toContain('Conditions');
    expect(rowsOf(await document('wc', record.id, 'data-sheet'))).toContain(
      'Premium incl GST: | ₹14,891.60',
    );
    await quoteWc(record, ['15000', '14000', '16000']);
    const qcr = await document('wc', record.id, 'qcr');
    const heading = rowNamed(qcr, 'Insurance Company');
    // The heading runs across the S No and Coverage columns, an insurer over each premium.
    expect(heading.getCell(2).master).toBe(heading.getCell(1));
    expect([3, 4, 5].map((column) => cellText(heading.getCell(column)))).toEqual([
      expect.stringContaining('Alpha'),
      expect.stringContaining('Beta'),
      expect.stringContaining('Gamma'),
    ]);
    expect(rowsOf(qcr)).toContain('Lowest premium');
    await save('wc', record, { print: { ...DEFAULT_PRINT, lowestPremium: false } });
    expect(rowsOf(await document('wc', record.id, 'qcr'))).not.toContain('Lowest premium');
  });
});

describe('Employee Benefits', () => {
  it('counts the first, second and third children in the census summary', () => {
    const member = (employeeKey: string, relationship: 'SELF' | 'CHILD') => ({
      employeeKey,
      relationship,
      dateOfBirth: '1990-01-01',
      sumInsured: '500000',
    });
    const summary = summarizeCensus(
      [
        member('E1', 'SELF'),
        member('E1', 'CHILD'),
        member('E1', 'CHILD'),
        member('E2', 'SELF'),
        member('E2', 'CHILD'),
      ],
      {
        coverageType: 'FLOATER',
        referenceDate: '2026-12-28',
        declaredEmployees: null,
        revision: 1,
      },
    );
    expect(summary.byChild).toEqual([2, 1, 0]);
    expect(censusRelationshipRows(summary).filter((row) => row.label.startsWith('Child'))).toEqual([
      { label: 'Child 1', lives: 2 },
      { label: 'Child 2', lives: 1 },
      { label: 'Child 3', lives: 0 },
    ]);
  });

  it('starts a renewal from the client’s last coverages, and a new case blank', async () => {
    const first = await createEbCase(app, world.manager, 'GPA', world.otherClientId);
    await request(app)
      .put(ebPath('GPA', first.id, '/requirements'))
      .set(bearer(world.manager))
      .send(gpaSheet())
      .expect(200);
    const read = async (type: 'NEW' | 'RENEWAL') => {
      const created = await createEbCase(app, world.manager, 'GPA', world.otherClientId, {
        type,
        ...(type === 'RENEWAL' ? { existingInsurer: 'Alpha' } : {}),
      });
      return (
        await request(app).get(ebPath('GPA', created.id)).set(bearer(world.manager)).expect(200)
      ).body;
    };
    const renewal = await read('RENEWAL');
    expect(renewal.requirements).toMatchObject({
      employeeCount: null,
      sumInsuredBasis: { kind: 'FLAT', amount: '500000' },
      covers: { accidentalDeath: 'REQUIRED', permanentTotal: 'REQUIRED' },
    });
    expect((await read('NEW')).requirements.covers.accidentalDeath).toBeNull();
  });

  it('takes a decline from an insurer the RFQ was not mailed to', async () => {
    const { id } = await createEbCase(app, world.manager, 'GPA', world.clientId);
    await request(app)
      .put(ebPath('GPA', id, '/insurers'))
      .set(bearer(world.manager))
      .send({ insurerIds: [world.insurers[0]] })
      .expect(200);
    const declined = await request(app)
      .post(ebPath('GPA', id, `/insurers/${world.insurers[0]}/decline`))
      .set(bearer(world.manager))
      .send({ reason: 'Told us by phone' })
      .expect(200);
    expect(declined.body.insurers[0].status).toBe('DECLINED');
  });
});
