import { OTHER_SECTIONS, RISK_DETAIL_FIELDS, XLSX_CONTENT_TYPE } from '../src/shared/index.ts';
import ExcelJS from 'exceljs';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { AuditLogModel } from '../src/modules/audit/audit.model.ts';
import { MailLogModel } from '../src/modules/mail/mail-log.model.ts';
import { pdfLines } from '../src/modules/quotes/quote-extraction.ts';
import type {
  ExistingPolicyResult,
  ExistingPolicySource,
} from '../src/modules/proposals/existing-policy-source.ts';
import { bearer, createTestApp, tokenFor, useTestDatabase } from './helpers/app.ts';
import { FakeTransport } from './helpers/mail.ts';
import { seedMasters } from './helpers/masters.ts';
import { approveRfq } from './helpers/rfq.ts';

// The QCR (QC-1 to QC-6): the comparison from the quote entries, the lowest total, the broker's
// part, approval, the export in the client's layout and the mail to the insured.

useTestDatabase();

const LAST_YEAR: ExistingPolicyResult = {
  status: 'FOUND',
  policy: {
    source: 'PolicyDesk',
    insurer: 'Example General Insurance, Fort',
    policyNumber: 'EGI/FIRE/2025/0042',
    product: 'BLUS',
    periodStart: '2025-12-01',
    periodEnd: '2026-11-30',
    sections: [
      { code: 'FIRE', sumInsured: '50000000', premium: '96000' },
      { code: 'MONEY', sumInsured: '400000', premium: '800' },
    ],
    fireLines: [{ group: 'STOCKS', sumInsured: '50000000' }],
    totalSumInsured: '50400000',
    netPremium: '96800',
    gst: '17424',
    totalPremium: '114224',
  },
};
const source: ExistingPolicySource = { latest: () => Promise.resolve(LAST_YEAR) };
const transport = new FakeTransport();
const app = createTestApp({}, source, transport);

const CLIENT_QCR = readFileSync(
  fileURLToPath(new URL('../data/client-formats/Fiducial_QCR format.xlsx', import.meta.url)),
);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n');

let admin: string;
let manager: string;
let approver: string;
let caseId: string;
const insurers: string[] = [];
let locationId: string;
const A = () => insurers[0] ?? '';
const B = () => insurers[1] ?? '';
const C = () => insurers[2] ?? '';

const binary = (req: request.Test) =>
  req.buffer(true).parse((res, done) => {
    const chunks: Buffer[] = [];
    res.on('data', (chunk: Buffer) => chunks.push(chunk));
    res.on('end', () => done(null, Buffer.concat(chunks)));
  });

async function quote(
  insurerId: string,
  option: string,
  fire: [string, string | null],
  money: string,
  extra = {},
) {
  const pdf = await request(app)
    .post(`/api/v1/proposals/${caseId}/insurers/${insurerId}/quote-attachments?fileName=q.pdf`)
    .set(bearer(manager))
    .set('Content-Type', 'application/pdf')
    .send(PDF)
    .expect(201);
  await request(app)
    .post(`/api/v1/proposals/${caseId}/insurers/${insurerId}/quotes`)
    .set(bearer(manager))
    .send({
      option,
      sections: [
        { code: 'FIRE', sumInsured: null, premium: fire[0], premiumWithoutTerrorism: fire[1] },
        { code: 'MONEY', sumInsured: null, premium: money },
      ],
      attachmentIds: [pdf.body.id],
      ...extra,
    })
    .expect(201);
}

/** The case's Data Sheet; B5: Money required (as the case starts) or marked not required. */
function saveDataSheet(moneyIncluded: boolean) {
  return request(app)
    .put(`/api/v1/proposals/${caseId}/data-sheet`)
    .set(bearer(manager))
    .send({
      dueDate: '2026-11-20',
      policyStart: '2026-12-01',
      policyEnd: '2027-11-30',
      locations: [
        {
          locationId,
          fire: [{ key: 'STOCKS', sqFt: null, ratePerSqFt: null, amount: '60000000' }],
          hypothecation: null,
          openStock: null,
          risk: Object.fromEntries(RISK_DETAIL_FIELDS.map((field) => [field.key, 'Yes'])),
        },
      ],
      fireOption2: [{ group: 'STOCKS', amount: '70000000' }],
      sections: OTHER_SECTIONS.map((code) => ({
        code,
        included: code === 'MONEY' && moneyIncluded,
        proposed1: code === 'MONEY' ? '500000' : null,
        proposed2: null,
      })),
      claims: [],
      notes: null,
    });
}

const qcr = async () =>
  (await request(app).get(`/api/v1/proposals/${caseId}/qcr`).set(bearer(manager)).expect(200)).body;

beforeAll(async () => {
  await seedMasters();
  admin = (await tokenFor(app, ['ADMIN'])).token;
  manager = (await tokenFor(app, ['ACCOUNT_MANAGER'])).token;
  approver = (await tokenFor(app, ['MANAGER'])).token;
  const client = await request(app)
    .post('/api/v1/clients')
    .set(bearer(admin))
    .send({
      name: 'QCR Test Mills',
      gstin: '27AAPFU0939F1ZV',
      address: {
        line1: '1 Mill Road',
        line2: '',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
      },
      contacts: [
        { name: 'Ravi Mehta', designation: 'CFO', email: 'ravi@mills.example', phone: null },
      ],
      natureOfBusiness: 'Weaving',
      occupancyCode: '2001',
    })
    .expect(201);
  const location = await request(app)
    .post(`/api/v1/clients/${client.body.id as string}/locations`)
    .set(bearer(admin))
    .send({
      name: 'Plant 1',
      line1: 'Plot 1',
      line2: null,
      city: 'Mumbai',
      pincode: '400001',
      occupancyCode: null,
    })
    .expect(201);
  locationId = location.body.id as string;
  for (const branch of ['Fort', 'Andheri', 'Thane']) {
    const insurer = await request(app)
      .post('/api/v1/insurers')
      .set(bearer(admin))
      .send({
        company: 'Test General',
        branch,
        contacts: [],
        rfqEmails: [`${branch.toLowerCase()}@insurer.example`],
      })
      .expect(201);
    insurers.push(insurer.body.id as string);
  }
  const created = await request(app)
    .post('/api/v1/proposals')
    .set(bearer(manager))
    .send({
      type: 'EXISTING',
      clientId: client.body.id,
      locationIds: [location.body.id],
      dueDate: '2026-11-20',
      policyStart: '2026-12-01',
      policyEnd: '2027-11-30',
    })
    .expect(201);
  caseId = created.body.id as string;
  await saveDataSheet(true).expect(200);
  await request(app)
    .put(`/api/v1/proposals/${caseId}/insurers`)
    .set(bearer(manager))
    .send({ insurerIds: insurers })
    .expect(200);
  await approveRfq(app, caseId, manager, approver);
  await request(app)
    .post(`/api/v1/proposals/${caseId}/rfq/sent`)
    .set(bearer(manager))
    .send({ insurerIds: insurers })
    .expect(200);
  await quote(A(), 'P1', ['120000', '100000'], '1500');
  await quote(A(), 'EXISTING', ['98000', '90000'], '800');
  await quote(B(), 'P1', ['115000', '110000'], '1000', { capacityPercent: '80' });
  await quote(C(), 'P1', ['80000', null], '500');
  await request(app)
    .put(`/api/v1/proposals/${caseId}/insurers/${C()}/response`)
    .set(bearer(manager))
    .send({ status: 'DECLINED', note: 'Outside appetite' })
    .expect(200);
});

describe('QC-1, QC-2: the comparison', () => {
  it('compares the existing policy and the insurers that quoted, from the quote entries', async () => {
    const body = await qcr();
    expect(body.status).toBe('DRAFT');
    expect(body.insurers.map((i: { insurerId: string }) => i.insurerId)).toEqual([A(), B()]);
    expect(body.options.map((o: { option: string }) => o.option)).toEqual(['EXISTING', 'P1', 'P2']);
    const p1 = body.options[1];
    expect(
      p1.sections.map((s: { code: string; sumInsured: string }) => [s.code, s.sumInsured]),
    ).toEqual([
      ['FIRE', '60000000'],
      ['MONEY', '500000'],
    ]);
    expect(p1.existing).toEqual({ net: '96800.00', gst: '17424.00', total: '114224.00' });
    const [a, b] = p1.quotes;
    // Fire without terrorism, as the client's QCR compares.
    expect(a).toMatchObject({
      insurerId: A(),
      premiums: [
        { code: 'FIRE', premium: '100000' },
        { code: 'MONEY', premium: '1500' },
      ],
      totals: { net: '101500.00', gst: '18270.00', total: '119770.00' },
      terrorismExtra: '20000.00',
      lowest: true,
    });
    // B2: each insurer's own terrorism extra and total including terrorism, from its two Fire
    // figures — never copied between insurers, never a fabricated zero.
    expect(a.totalsWithTerrorism).toEqual({
      net: '121500.00',
      gst: '21870.00',
      total: '143370.00',
    });
    expect(b).toMatchObject({ totals: { net: '111000.00', total: '130980.00' }, lowest: false });
    expect(b.terrorismExtra).toBe('5000.00');
    expect(b.totalsWithTerrorism).toEqual({
      net: '116000.00',
      gst: '20880.00',
      total: '136880.00',
    });
    expect(p1.differences).toContainEqual({
      topic: 'Capacity',
      values: [
        { insurerId: A(), value: 'Not stated' },
        { insurerId: B(), value: '80%' },
      ],
    });
    // Option 2 has no quotes; the declined insurer is not compared.
    expect(body.options[2].quotes).toEqual([]);
  });
});

describe('QC-3, QC-6: the broker’s part, approval and the mail to the insured', () => {
  it('approves only a complete QCR, as seen, by an approver; sends only an approved one', async () => {
    const before = await qcr();
    expect(before.missing).toEqual([
      'Choose the insurer and the option recommended.',
      'Enter who the cheque / payment is in favour of.',
    ]);
    const approve = (token: string, fingerprint: string) =>
      request(app)
        .post(`/api/v1/proposals/${caseId}/qcr/approve`)
        .set(bearer(token))
        .send({ fingerprint });
    const incomplete = await approve(approver, before.fingerprint as string).expect(409);
    expect(incomplete.body.code).toBe('QCR_INCOMPLETE');

    const saved = await request(app)
      .put(`/api/v1/proposals/${caseId}/qcr`)
      .set(bearer(manager))
      .send({
        recommendedInsurerId: A(),
        recommendedOption: 'P1',
        recommendation: 'Lowest premium with full capacity',
        remarks: 'Terrorism cover available at extra premium',
        paymentInFavourOf: 'Test General Insurance Co Ltd',
      })
      .expect(200);
    expect(saved.body.missing).toEqual([]);

    const send = (sendId = randomUUID()) =>
      request(app)
        .post(`/api/v1/proposals/${caseId}/qcr/email`)
        .set(bearer(manager))
        .send({ sendId, to: ['ravi@mills.example'], format: 'pdf' });
    const unapproved = await send().expect(409);
    expect(unapproved.body.code).toBe('QCR_NOT_APPROVED');

    await approve(manager, saved.body.fingerprint as string).expect(403);
    const stale = await approve(approver, before.fingerprint as string).expect(409);
    expect(stale.body.code).toBe('QCR_CHANGED');
    const approved = await approve(approver, saved.body.fingerprint as string).expect(200);
    expect(approved.body).toMatchObject({ status: 'APPROVED', approval: { current: true } });

    const sendId = randomUUID();
    const sent = await send(sendId).expect(200);
    expect(sent.body).toMatchObject({ outcome: 'SENT', qcr: { status: 'SENT' } });
    expect(transport.sent).toHaveLength(1);
    expect(transport.sent[0]).toMatchObject({
      to: ['ravi@mills.example'],
      attachment: { fileName: expect.stringMatching(/^QCR-PRP-\d{4}-\d{4}\.pdf$/) as string },
    });
    expect(transport.sent[0]?.text).toContain('Dear Ravi Mehta');
    // The same send again does not mail twice.
    await send(sendId).expect(200);
    expect(transport.sent).toHaveLength(1);
    const logged = await MailLogModel.findOne({ proposalId: caseId, kind: 'QCR' }).lean();
    expect(logged).toMatchObject({ insurerId: null, result: 'DELIVERED' });
    const mails = await request(app)
      .get(`/api/v1/proposals/${caseId}/mails`)
      .set(bearer(manager))
      .expect(200);
    expect(mails.body.items[0]).toMatchObject({
      kind: 'QCR',
      insurerId: null,
      insurerName: 'The insured',
    });
    expect(await AuditLogModel.countDocuments({ action: 'QCR_APPROVED' })).toBe(1);

    // A change after approval voids it: the QCR must be approved again before it is sent.
    const edited = await request(app)
      .put(`/api/v1/proposals/${caseId}/qcr`)
      .set(bearer(manager))
      .send({
        recommendedInsurerId: A(),
        recommendedOption: 'P1',
        recommendation: 'Lowest premium with full capacity',
        remarks: 'Changed',
        paymentInFavourOf: 'Test General Insurance Co Ltd',
      })
      .expect(200);
    expect(edited.body).toMatchObject({ status: 'DRAFT', approval: { current: false } });
    await send().expect(409);
  });
});

describe('QC-4, QC-5: the export', () => {
  it('builds the built-in layout until the client’s QCR is uploaded', async () => {
    const file = await binary(
      request(app).get(`/api/v1/proposals/${caseId}/qcr/document?format=xlsx`).set(bearer(manager)),
    ).expect(200);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file.body as ArrayBuffer);
    expect(workbook.worksheets.map((sheet) => sheet.name).slice(0, 2)).toEqual([
      'premium details',
      'schedule',
    ]);
  });

  it('B2, B5: the built-in QCR shows terrorism rows and omits Not-required sections', async () => {
    const file = await binary(
      request(app).get(`/api/v1/proposals/${caseId}/qcr/document?format=xlsx`).set(bearer(manager)),
    ).expect(200);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file.body as ArrayBuffer);
    const premium = workbook.getWorksheet('premium details')!;
    const labels = premium
      .getSheetValues()
      .flatMap((row) => (Array.isArray(row) && typeof row[1] === 'string' ? [row[1]] : []));
    // B5: only Fire and the included Money appear; Burglary and the rest are omitted.
    expect(labels).toContain('Fire');
    expect(labels).toContain('Money');
    expect(labels).not.toContain('Burglary');
    // B2: Fire and the totals with and without terrorism, and the terrorism extra.
    // The premium without terrorism, then with, each its own band with the totals under it.
    const bands = labels.filter((text) => /^Premium (with|without) terrorism$/.test(text ?? ''));
    expect(bands.slice(0, 2)).toEqual(['Premium without terrorism', 'Premium with terrorism']);
    expect(labels).toContain('Terrorism, extra net premium');
    // Option 1, insurer A (column C, after the sum insured): Fire
    // 1,20,000 with terrorism and 1,00,000 without; totals as its quote entries give them.
    const rows = premium.getSheetValues();
    const start = rows.findIndex((row) => Array.isArray(row) && row[1] === 'Proposed – Option 1');
    expect(start).toBeGreaterThan(0);
    // One plain Fire row, with the with-terrorism premium (QCR-3, QCR-4).
    const fireAt = rows.findIndex(
      (row, index) => index > start && Array.isArray(row) && row[1] === 'Fire',
    );
    expect(premium.getRow(fireAt).getCell(3).value).toBe(120000);
    // QCR-4: no second Fire row; the next row is the next section.
    expect(premium.getRow(fireAt + 1).getCell(1).value).not.toBe(
      premium.getRow(fireAt).getCell(1).value,
    );
    // The totals sit under their own band: "Total Premium" appears once under each.
    const totalUnder = (band: string) => {
      const from = rows.findIndex(
        (row, index) => index > start && Array.isArray(row) && row[1] === band,
      );
      const at = rows.findIndex(
        (row, index) => index > from && Array.isArray(row) && row[1] === 'Total Premium',
      );
      return premium.getRow(at).getCell(3).value;
    };
    expect(totalUnder('Premium with terrorism')).toBe(143370);
    expect(totalUnder('Premium without terrorism')).toBe(119770);
    // The existing insurer and policy number above the blocks; the blocks have no existing sum
    // insured or premium columns, and the coverage differences are not printed.
    const pairs = premium
      .getSheetValues()
      .flatMap((row) => (Array.isArray(row) ? [[row[1], row[2]]] : []));
    expect(pairs).toContainEqual(['Existing Insurer:', 'Example General Insurance, Fort']);
    expect(pairs).toContainEqual(['Existing Policy No:', 'EGI/FIRE/2025/0042']);
    // First page (client, Dec 2026): the heading by the kind of policy, the policy period and
    // name, and the sums insured in a centred block at the right.
    const texts = premium
      .getSheetValues()
      .flatMap((row) => (Array.isArray(row) ? row.filter((cell) => typeof cell === 'string') : []));
    expect(texts).toContain('Premium Comparison – For Renewal Policy');
    expect(pairs.find((pair) => pair[0] === 'Policy Period:')?.[1]).toMatch(/ to /);
    expect(pairs.find((pair) => pair[0] === 'Policy Name:')?.[1]).toMatch(/^Property Insurance/);
    expect(texts).toEqual(
      expect.arrayContaining(['Sum Insured', 'Existing Sum Insured', expect.stringMatching(/^₹/)]),
    );
    expect(texts).toContain('Proposed Sum Insured (Option 1)');
    let block: ExcelJS.Cell | undefined;
    premium.eachRow((row) =>
      row.eachCell((cell) => {
        if (cell.value === 'Sum Insured') block = cell;
      }),
    );
    expect(block?.alignment.horizontal).toBe('center');
    expect(Number(block?.col)).toBeGreaterThan(2);
    expect(JSON.stringify(premium.getSheetValues())).not.toContain('lowest');
    expect(premium.getRow(start + 1).values).toEqual([
      undefined,
      'Coverage Section',
      'Proposed Sum Insured (Option 1)',
      'Test General, Fort',
      'Test General, Andheri',
    ]);
    expect(labels.some((text) => text.startsWith('Differs'))).toBe(false);
    // B5: no aggregate "Not required" line in the schedule.
    const schedule = workbook.getWorksheet('schedule')!;
    expect(JSON.stringify(schedule.getSheetValues())).not.toContain('Not required');
    // The schedule: its title first (no policy number above it), the existing insurer on its own
    // row, and no Option 2 column, as no insurer quoted on Option 2.
    expect(schedule.getCell(1, 1).value).toBe('QUOTE COMPARISON - SCHEDULE FOR PROPERTY INSURANCE');
    const scheduleText = JSON.stringify(schedule.getSheetValues());
    expect(scheduleText).not.toContain('Policy No:');
    expect(scheduleText).toContain('"Existing Insurer","Example General Insurance, Fort"');
    expect(scheduleText).toContain('Proposed Sum Insured - Option 1');
    expect(scheduleText).not.toContain('Proposed Sum Insured - Option 2');
    // The PDF: no "Premium Details" or "Schedule" band above their titles.
    const pdf = await binary(
      request(app).get(`/api/v1/proposals/${caseId}/qcr/document?format=pdf`).set(bearer(manager)),
    ).expect(200);
    const lines = (await pdfLines(pdf.body as Buffer)) ?? [];
    expect(lines.some((line) => /^(Premium Details|Schedule)$/.test(line.trim()))).toBe(false);
    expect(lines.some((line) => line.includes('Risk Details'))).toBe(true);
  });

  it('fills the client’s QCR template in its layout, with the figures as formulas', async () => {
    await request(app)
      .post('/api/v1/templates/QCR?fileName=Fiducial_QCR%20format.xlsx')
      .set(bearer(admin))
      .set('Content-Type', XLSX_CONTENT_TYPE)
      .send(CLIENT_QCR)
      .expect(200);
    const file = await binary(
      request(app).get(`/api/v1/proposals/${caseId}/qcr/document?format=xlsx`).set(bearer(manager)),
    ).expect(200);
    const original = new ExcelJS.Workbook();
    await original.xlsx.load(CLIENT_QCR as never);
    const filled = new ExcelJS.Workbook();
    await filled.xlsx.load(file.body as ArrayBuffer);
    expect(filled.worksheets.map((sheet) => sheet.name)).toEqual(
      // The expiring policy follows the template's own sheets.
      [...original.worksheets.map((sheet) => sheet.name), 'expiring policy'],
    );

    const premium = filled.getWorksheet('premium details')!;
    expect(premium.getCell('A1').value).toBe('Premium Comparison – For Renewal Policy');
    // Option 2 block (Proposed Option 1): no lowest marked; the sum insured column named.
    expect(premium.getCell('E31').value).toBe('Test General, Fort');
    expect(premium.getCell('D31').value).toBe('Proposed Sum Insured (Option 1)');
    expect(premium.getCell('F31').value).toBe('Test General, Andheri');
    expect(premium.getCell('D34').value).toBe(60000000);
    expect([premium.getCell('E34').value, premium.getCell('F34').value]).toEqual([100000, 110000]);
    expect(premium.getCell('E48').value).toMatchObject({ formula: 'SUM(E34:E47)', result: 101500 });
    expect(premium.getCell('E49').value).toMatchObject({
      formula: 'ROUND(E48*0.18,2)',
      result: 18270,
    });
    expect(premium.getCell('E50').value).toMatchObject({ result: 119770 });
    // The existing insurer and policy number under the dates; the existing policy's sum insured
    // and premium columns are left out, with no figures in them.
    expect(premium.getCell('A3').value).toMatch(/^Policy Period: /);
    expect(premium.getCell('A4').value).toBe('Policy Name: Property Insurance');
    expect(premium.getCell('A5').value).toBe('Existing Insurer: Example General Insurance, Fort');
    expect(premium.getCell('A6').value).toBe('Existing Policy No: EGI/FIRE/2025/0042');
    expect(['B', 'C'].map((column) => premium.getColumn(column).hidden)).toEqual([true, true]);
    expect(premium.getCell('C34').value).toBeNull();
    // No coverage differences under the recommendation.
    expect(JSON.stringify(premium.getSheetValues())).not.toContain('Coverage differences');
    // Option 3 has no quotes: its block is hidden.
    expect(premium.getRow(56).hidden).toBe(true);
    expect(premium.getCell('A74').value).toBe(
      'Cheque / payment in favour of: Test General Insurance Co Ltd',
    );
    expect(premium.getCell('A75').text).toMatch(
      /^Our recommendation: Test General, Fort, Proposed – Option 1\. Lowest premium/,
    );
    expect(premium.getCell('A76').text).toBe('Remarks: Changed');

    const schedule = filled.getWorksheet('schedule')!;
    // The policy number row above the title is left out, and the existing insurer is a row of
    // its own under the policy period (moving the table down one row).
    expect(schedule.getRow(1).hidden).toBe(true);
    expect(schedule.getCell('A8').value).toBe('Existing Insurer');
    expect(schedule.getCell('B8').value).toBe('Example General Insurance, Fort');
    expect(schedule.getCell('D18').value).toBe(60000000);
    expect(schedule.getCell('C18').value).toBe(50000000);
    // No insurer quoted on Option 2: its column is left out.
    expect(schedule.getCell('E11').text).toBe('Proposed Sum Insured - Option 2');
    expect(schedule.getColumn('E').hidden).toBe(true);

    const pdf = await binary(
      request(app).get(`/api/v1/proposals/${caseId}/qcr/document?format=pdf`).set(bearer(manager)),
    ).expect(200);
    const text = (pdf.body as Buffer).toString('latin1');
    expect(text.startsWith('%PDF')).toBe(true);
    expect(text.match(/\/MediaBox \[0 0 595\.28 841\.89\]/g)?.length).toBeGreaterThan(0);
  });
});

describe('B2: terrorism premium per insurer', () => {
  it('shows no terrorism extra when the insurer quoted a single Fire figure (no fabricated zero)', async () => {
    // This runs last: it revises insurer B's P1 to a single Fire figure (no without-terrorism).
    await quote(B(), 'P1', ['118000', null], '1000', { reason: 'Single Fire figure' });
    const body = await qcr();
    const p1 = body.options.find((o: { option: string }) => o.option === 'P1');
    const b = p1.quotes.find((q: { insurerId: string }) => q.insurerId === B());
    // No separate without-terrorism figure: terrorism is unknown, shown as absent, not ₹0.
    expect(b.fireWithTerrorism).toBe(true);
    expect(b.terrorismExtra).toBeNull();
    expect(b.totalsWithTerrorism).toBeNull();
    expect(b.totals).toEqual({ net: '119000.00', gst: '21420.00', total: '140420.00' });
    // Insurer A keeps its own terrorism extra, independent of B.
    const a = p1.quotes.find((q: { insurerId: string }) => q.insurerId === A());
    expect(a.terrorismExtra).toBe('20000.00');
    expect(a.totalsWithTerrorism).toEqual({
      net: '121500.00',
      gst: '21870.00',
      total: '143370.00',
    });
  });
});

describe('B5: a section left out after quotes are saved', () => {
  it('makes the Data Sheet’s next version, and the QCR rows and totals stay consistent', async () => {
    const before = await qcr();
    // Money is taken out under the quotes saved: version 2, with Money in no row and no total.
    const revised = await saveDataSheet(false).expect(200);
    expect(revised.body).toMatchObject({ issued: true, locked: false, dataSheetVersion: 2 });
    const without = (await qcr()).options.find((o: { option: string }) => o.option === 'P1');
    expect(without.sections.map((section: { code: string }) => section.code)).toEqual(['FIRE']);
    for (const quote of without.quotes as Array<{
      premiums: { premium: string | null }[];
      totals: { net: string };
      terrorismExtra: string | null;
      totalsWithTerrorism: { net: string } | null;
      deviations: string[];
    }>) {
      const rows = quote.premiums.reduce((sum, row) => sum + Number(row.premium ?? 0), 0);
      expect(Number(quote.totals.net)).toBeCloseTo(rows, 2);
      if (quote.terrorismExtra !== null && quote.totalsWithTerrorism) {
        expect(rows + Number(quote.terrorismExtra)).toBeCloseTo(
          Number(quote.totalsWithTerrorism.net),
          2,
        );
      }
      expect(quote.deviations).toContain('Money: quoted, no longer asked for (not in the total)');
    }
    // Asked for again: the same figures as before.
    const again = await saveDataSheet(true).expect(200);
    expect(again.body.dataSheetVersion).toBe(3);
    const after = await qcr();
    expect(after.options).toEqual(before.options);
    const p1 = after.options.find((o: { option: string }) => o.option === 'P1');
    expect(p1.sections.map((section: { code: string }) => section.code)).toEqual(['FIRE', 'MONEY']);
    // Each insurer's totals agree with its rows: the comparison total plus the terrorism extra
    // is the total including terrorism (net).
    for (const quote of p1.quotes as Array<{
      premiums: { premium: string | null }[];
      totals: { net: string };
      terrorismExtra: string | null;
      totalsWithTerrorism: { net: string } | null;
    }>) {
      const rows = quote.premiums.reduce((sum, row) => sum + Number(row.premium ?? 0), 0);
      expect(Number(quote.totals.net)).toBeCloseTo(rows, 2);
      if (quote.terrorismExtra !== null && quote.totalsWithTerrorism) {
        expect(Number(quote.totals.net) + Number(quote.terrorismExtra)).toBeCloseTo(
          Number(quote.totalsWithTerrorism.net),
          2,
        );
      }
    }
    // Not quoted is not Not required: an insurer that leaves a required section blank keeps the
    // row (with no premium) and a deviation; a declined insurer stays declined, out of the QCR.
    await quote(B(), 'EXISTING', ['95000', '90000'], '');
    const existing = (await qcr()).options.find((o: { option: string }) => o.option === 'EXISTING');
    expect(existing.sections.map((section: { code: string }) => section.code)).toEqual([
      'FIRE',
      'MONEY',
    ]);
    const blank = existing.quotes.find((q: { insurerId: string }) => q.insurerId === B());
    expect(blank.premiums).toContainEqual({ code: 'MONEY', premium: null });
    expect(blank.deviations).toContain('Money: not quoted');
    const statuses = (
      await request(app).get(`/api/v1/proposals/${caseId}/quotes`).set(bearer(manager)).expect(200)
    ).body.insurers.map((i: { insurerId: string; status: string }) => [i.insurerId, i.status]);
    expect(statuses).toContainEqual([C(), 'DECLINED']);
    expect((await qcr()).insurers.map((i: { insurerId: string }) => i.insurerId)).not.toContain(
      C(),
    );
    // The section's figures are kept on the case.
    const record = (
      await request(app).get(`/api/v1/proposals/${caseId}`).set(bearer(manager)).expect(200)
    ).body;
    expect(
      record.sections.find((section: { code: string }) => section.code === 'MONEY'),
    ).toMatchObject({ included: true, proposed1: '500000' });
  });
});
