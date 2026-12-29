import {
  SPECIALTY_PRODUCTS,
  specialtyBasisAmount,
  specialtyPremium,
  specialtyRatePremium,
  type SpecialtyCase,
  type SpecialtyProduct,
  type SpecialtyTemplate,
} from '../src/shared/index.ts';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { AuditLogModel } from '../src/modules/audit/audit.model.ts';
import { bearer, createTestApp, useTestDatabase } from './helpers/app.ts';
import { binary, readWorkbook, setUpWorld, type EbWorld } from './helpers/eb.ts';

useTestDatabase();
const app = createTestApp();
let world: EbWorld;
const base = '/api/v1/specialty';
const dates = { dueDate: '2027-01-10', policyStart: '2027-02-01', policyEnd: '2028-01-31' };

/** The Data Sheet input as the case stands, with changes. */
const sheetOf = (current: SpecialtyCase, overrides: Record<string, unknown> = {}) => ({
  dueDate: current.dueDate,
  policyStart: current.policyStart,
  policyEnd: current.policyEnd,
  fields: current.fields,
  items: current.items,
  covers: current.covers,
  excesses: current.excesses,
  conditions: current.conditions,
  tables: current.tables,
  options: current.options,
  hideRate: current.hideRate,
  notes: current.notes,
  existing: current.existing,
  answers: current.answers,
  ...overrides,
});

/** Every sheet's rows of a document as text, merged cells once. */
const texts = async (id: string, kind: string) => {
  const response = await binary(
    request(app)
      .get(`${base}/cases/${id}/documents/${kind}?format=xlsx`)
      .set(bearer(world.manager)),
  ).expect(200);
  const workbook = await readWorkbook(response.body as Buffer);
  return workbook.worksheets
    .flatMap((sheet) => {
      const rows: string[] = [];
      sheet.eachRow((row) => {
        const cells: string[] = [];
        row.eachCell((cell) => {
          if (cell.isMerged && cell.master !== cell) return;
          cells.push(cell.text.trim());
        });
        rows.push(cells.join(' | '));
      });
      return rows;
    })
    .join('\n');
};

const create = async (product: SpecialtyProduct, type = 'NEW') =>
  (
    await request(app)
      .post(`${base}/cases`)
      .set(bearer(world.manager))
      .send({ product, clientId: world.clientId, type, ...dates })
      .expect(201)
  ).body as SpecialtyCase;

const save = async (record: SpecialtyCase, overrides: Record<string, unknown>) =>
  (
    await request(app)
      .put(`${base}/cases/${record.id}/data-sheet`)
      .set(bearer(world.manager))
      .send(sheetOf(record, overrides))
      .expect(200)
  ).body as SpecialtyCase;

beforeAll(async () => {
  world = await setUpWorld(app);
});

describe('specialty figures', () => {
  it('prices a Marine rate on the total sum insured, to the paisa', () => {
    expect(specialtyRatePremium('120000000', '0.035')).toBe('42000.00');
    expect(specialtyRatePremium('1234567', '0.0125')).toBe('154.32');
    expect(specialtyPremium('42000.00', '18', '1')).toEqual({
      netPremium: '42000.00',
      gst: '7560.00',
      stampDuty: '1.00',
      totalPremium: '49561.00',
    });
  });

  it('works out a cover’s sum insured from its basis where the format states it', () => {
    expect(specialtyBasisAmount('CPM', '10% of TSI', '5000000')).toBe('500000');
    expect(specialtyBasisAmount('CPM', 'Total Sum Insured', '5000000')).toBe('5000000');
    expect(specialtyBasisAmount('CUSTOM_DUTY', '25% of custom duty value', '800000')).toBe(
      '200000',
    );
    expect(specialtyBasisAmount('CPM', 'Based on requirement', '5000000')).toBeNull();
    expect(specialtyBasisAmount('HOUSE_HOLDER', 'Total sum insured', '5000000')).toBeNull();
  });
});

describe('Engineering, Marine and Miscellaneous cases', () => {
  it('serves each product’s client format', async () => {
    const car = (
      await request(app).get(`${base}/templates/CAR_EAR`).set(bearer(world.readOnly)).expect(200)
    ).body as SpecialtyTemplate;
    expect(car.covers).toHaveLength(35);
    expect(car.covers.every((row) => row.proposed === 'Required')).toBe(true);
    expect(car.excesses).toHaveLength(7);
    expect(car.options.map((option) => option.label)).toEqual([
      'Premium details (With Terrorism cover)',
      'Premium details (Without Terrorism cover)',
    ]);
    expect(car.questionnaire).toHaveLength(1);
    const stop = (
      await request(app)
        .get(`${base}/templates/MARINE_STOP`)
        .set(bearer(world.readOnly))
        .expect(200)
    ).body as SpecialtyTemplate;
    expect(stop.items.filter((item) => item.inTotal).map((item) => item.label)).toEqual([
      'Domestic Sales',
      'Export Sales',
      'Capital Goods Purchase (Domestic & Import)',
    ]);
    expect(stop.conditions.length).toBeGreaterThan(80);
    await request(app).get(`${base}/templates/MOTOR`).set(bearer(world.readOnly)).expect(400);
  });

  it('needs the dates, and keeps Event and Specific Voyage new business', async () => {
    await request(app)
      .post(`${base}/cases`)
      .set(bearer(world.readOnly))
      .send({ product: 'CPM', clientId: world.clientId, type: 'NEW', ...dates })
      .expect(403);
    await request(app)
      .post(`${base}/cases`)
      .set(bearer(world.manager))
      .send({ product: 'CPM', clientId: world.clientId, type: 'NEW' })
      .expect(400);
    await request(app)
      .post(`${base}/cases`)
      .set(bearer(world.manager))
      .send({ product: 'EVENT', clientId: world.clientId, type: 'RENEWAL', ...dates })
      .expect(400);
    const custom = await create('CUSTOM_DUTY');
    expect(custom.reference).toMatch(/^CDP-\d{4}-0001$/);
    expect(custom.fields.insuredName).toBe('THE PRESIDENT OF INDIA');
    expect(custom.missing).toEqual(['Enter the risk address', 'Enter a proposed sum insured']);
  });

  it('runs a Marine STOP case from Data Sheet to placement, the rate priced on the TSI', async () => {
    let record = await create('MARINE_STOP');
    expect(record.reference).toMatch(/^STOP-\d{4}-0001$/);
    expect(record.fields.natureOfBusiness).toBe('Manufacturing');
    expect(record.stage).toBe('DATA_SHEET');
    const sales = { i1: '80000000', i2: '30000000', i3: '10000000', i4: '77000000' };
    const items = record.items.map((item) => ({
      ...item,
      proposed: sales[item.id as keyof typeof sales] ?? item.proposed,
    }));
    // A field not on the format is refused.
    await request(app)
      .put(`${base}/cases/${record.id}/data-sheet`)
      .set(bearer(world.manager))
      .send(sheetOf(record, { items, fields: { ...record.fields, motor: 'x' } }))
      .expect(400);
    record = await save(record, {
      items,
      fields: { ...record.fields, perBottomLimit: '₹50,00,000' },
      hideRate: true,
      conditions: [
        ...record.conditions,
        { id: 'k900', group: null, label: 'Strikes Clause (Cargo)', detail: null },
      ],
    });
    // STOP's TSI is domestic + export sales + capital goods; purchases are not in it.
    expect(record.totalSumInsured).toBe('120000000');
    expect(record.missing).toEqual([]);
    expect(record.stage).toBe('RFQ');

    const [alpha, beta, gamma] = world.insurers as [string, string, string];
    record = (
      await request(app)
        .put(`${base}/cases/${record.id}/rfq`)
        .set(bearer(world.manager))
        .send({
          insurers: [
            { insurerId: alpha, sentOn: '2026-12-18' },
            { insurerId: beta, sentOn: '2026-12-18' },
          ],
        })
        .expect(200)
    ).body as SpecialtyCase;
    expect(record).toMatchObject({ locked: false, dataSheetVersion: 1 });
    const same = await request(app)
      .put(`${base}/cases/${record.id}/data-sheet`)
      .set(bearer(world.manager))
      .send(sheetOf(record))
      .expect(200);
    expect(same.body).toMatchObject({
      dataSheetVersion: 1,
      rfqInsurers: [{ sentOn: '2026-12-18' }, { sentOn: '2026-12-18' }],
    });
    const rfq = await texts(record.id, 'rfq');
    // The clauses print; the warranties and exclusions stay in the system until switched on.
    expect(rfq).not.toContain('Warranted cargo carried under clean Lorry Receipt');
    expect(rfq).not.toContain('Excluding Rejection and Quality losses.');
    expect(rfq).toContain('Insurer Response');
    expect(rfq).toContain('Strikes Clause (Cargo)');
    expect(rfq).toContain('Ref Policy No: New Proposal');
    expect(rfq).toContain('Marine - Cargo Insurance');

    const quote = (insurerId: string, rate: string, accepted: string[]) => ({
      insurerId,
      paymentInFavourOf: `${insurerId.slice(-4)} Insurance`,
      // The net premium sent is ignored: the rate prices it.
      premiums: [{ optionId: 'o1', rate, netPremium: '1.00', stampDuty: '1', installments: [] }],
      responses: { e1: '5% of claim, min ₹25,000' },
      accepted,
      extraConditions: ['Institute Cargo Clauses (A) 2009'],
    });
    await request(app)
      .put(`${base}/cases/${record.id}/quotes`)
      .set(bearer(world.manager))
      .send({ quotes: [quote(gamma, '0.03', [])], recommendedInsurerId: null, remarks: null })
      .expect(400);
    await request(app)
      .put(`${base}/cases/${record.id}/quotes`)
      .set(bearer(world.manager))
      .send({ quotes: [quote(alpha, '0.03', ['k999'])], recommendedInsurerId: null, remarks: null })
      .expect(400);
    record = (
      await request(app)
        .put(`${base}/cases/${record.id}/quotes`)
        .set(bearer(world.manager))
        .send({
          quotes: [quote(alpha, '0.04', ['k1', 'k900']), quote(beta, '0.035', ['k1'])],
          recommendedInsurerId: beta,
          remarks: 'Beta is lowest',
        })
        .expect(200)
    ).body as SpecialtyCase;
    expect(record.stage).toBe('QCR');
    expect(record.quotes[1]?.premiums[0]?.netPremium).toBe('42000.00');
    const qcr = await texts(record.id, 'qcr');
    expect(qcr).toContain('Recommendation:');
    expect(qcr).toContain('5% of claim, min ₹25,000');
    expect(qcr).toContain('Institute Cargo Clauses (A) 2009');
    // The rate is hidden on the QCR when the case says so.
    expect(qcr).not.toContain('Policy Rate');

    await request(app)
      .put(`${base}/cases/${record.id}/placement`)
      .set(bearer(world.manager))
      .send({
        insurerId: gamma,
        optionId: 'o1',
        policyNumber: null,
        policyStart: null,
        policyEnd: null,
      })
      .expect(400);
    record = (
      await request(app)
        .put(`${base}/cases/${record.id}/placement`)
        .set(bearer(world.manager))
        .send({
          insurerId: beta,
          optionId: 'o1',
          policyNumber: 'MAR/2027/77',
          policyStart: dates.policyStart,
          policyEnd: dates.policyEnd,
        })
        .expect(200)
    ).body as SpecialtyCase;
    expect(record.stage).toBe('PLACED');
    expect(record.placement?.premium).toEqual({
      netPremium: '42000.00',
      gst: '7560.00',
      stampDuty: '1.00',
      totalPremium: '49561.00',
    });
    const slip = await texts(record.id, 'placement-slip');
    expect(slip).toContain('MAR/2027/77');
    expect(slip).toContain('Institute Cargo Clauses (A) 2009');
    expect(slip).not.toContain('Strikes Clause (Cargo)');
    const actions = (await AuditLogModel.find({ entityId: record.id }).lean()).map(
      (entry) => entry.action,
    );
    expect(actions).toEqual(
      expect.arrayContaining([
        'SPECIALTY_CASE_CREATED',
        'SPECIALTY_CASE_UPDATED',
        'SPECIALTY_RFQ_SENT',
        'SPECIALTY_QUOTES_SAVED',
        'SPECIALTY_PLACEMENT_SAVED',
        'SPECIALTY_DOCUMENT_DOWNLOADED',
      ]),
    );
  });

  it('totals House Holder’s schedule tables into their sections', async () => {
    let record = await create('HOUSE_HOLDER', 'RENEWAL');
    expect(record.existing).not.toBeNull();
    const tables = record.tables.map((table) =>
      table.id === 't1'
        ? {
            ...table,
            rows: [
              ['Laptop', 'Dell XPS', '2024', 'SN1', '1,50,000'],
              ['Mobile', 'Pixel 9', '2025', 'SN2', '80000'],
              ['', '', '', '', ''],
            ],
          }
        : table,
    );
    record = await save(record, {
      tables,
      fields: { ...record.fields, propertyLocation: 'Coimbatore', occupancy: 'Apartment' },
      existing: { ...record.existing, insurer: 'Gamma General', policyNumber: 'HH/2026/1' },
    });
    expect(record.tables[0]?.rows).toHaveLength(2);
    expect(record.items.find((item) => item.id === 'i11')?.proposed).toBe('230000');
    expect(record.missing).toEqual([]);
    const sheet = await texts(record.id, 'data-sheet');
    expect(sheet).toContain('Items covered & sum insured limit');
    expect(sheet).toContain('Dell XPS');
    expect(sheet).toContain('Ref Policy No: HH/2026/1');
    expect(sheet).toContain('Expiring policy details');
  });

  it('lists cases by product and by line, and assigns them to staff who can edit', async () => {
    const marine = await request(app)
      .get(`${base}/cases?line=MARINE`)
      .set(bearer(world.readOnly))
      .expect(200);
    expect(marine.body.items.map((item: { product: string }) => item.product)).toEqual([
      'MARINE_STOP',
    ]);
    const custom = await request(app)
      .get(`${base}/cases?product=CUSTOM_DUTY`)
      .set(bearer(world.readOnly))
      .expect(200);
    expect(custom.body.items).toHaveLength(1);
    await request(app).get(`${base}/owners`).set(bearer(world.readOnly)).expect(403);
    const owners = await request(app).get(`${base}/owners`).set(bearer(world.manager)).expect(200);
    const owner = (owners.body.items as { id: string }[]).at(-1)!;
    await request(app)
      .post(`${base}/cases`)
      .set(bearer(world.manager))
      .send({
        product: 'GOLFER',
        clientId: world.clientId,
        type: 'NEW',
        ...dates,
        ownerId: '0'.repeat(24),
      })
      .expect(400);
    const created = await request(app)
      .post(`${base}/cases`)
      .set(bearer(world.manager))
      .send({
        product: 'GOLFER',
        clientId: world.clientId,
        type: 'NEW',
        ...dates,
        ownerId: owner.id,
      })
      .expect(201);
    expect(created.body.owner.id).toBe(owner.id);
  });

  it.each(SPECIALTY_PRODUCTS)('renders every %s document as PDF and Excel', async (product) => {
    const record = await create(
      product,
      product === 'EVENT' || product === 'MARINE_SPECIFIC' ? 'NEW' : 'ROLLOVER',
    );
    const sheet = await texts(record.id, 'data-sheet');
    expect(sheet).toContain('Data Sheet');
    for (const kind of ['data-sheet', 'rfq', 'qcr']) {
      const pdf = await binary(
        request(app)
          .get(`${base}/cases/${record.id}/documents/${kind}?format=pdf`)
          .set(bearer(world.manager)),
      ).expect(200);
      expect((pdf.body as Buffer).subarray(0, 4).toString()).toBe('%PDF');
      await texts(record.id, kind);
    }
    await binary(
      request(app)
        .get(`${base}/cases/${record.id}/documents/placement-slip?format=pdf`)
        .set(bearer(world.manager)),
    ).expect(409);
  });
});
