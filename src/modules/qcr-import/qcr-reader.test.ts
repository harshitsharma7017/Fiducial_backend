import { describe, expect, it } from 'vitest';
import { mapQcrAnswer, printedDate, type QcrAnswer } from './qcr-reader.ts';

const answer = (overrides: Partial<QcrAnswer> = {}): QcrAnswer => ({
  line: 'PROPERTY',
  qcrReference: ' QCR/2025/017 ',
  clientName: 'Acme  Textiles Pvt Ltd',
  clientGstin: '27aapfu0939f1zv',
  clientAddress: null,
  insurer: 'Bima General Insurance',
  policyNumber: null,
  product: 'Bharat Sookshma Udyam Suraksha',
  periodStart: '01/04/2025',
  periodEnd: '31-Mar-2026',
  sections: [
    { code: 'FIRE', sumInsured: '₹ 5,00,00,000', premium: '42,000.50' },
    { code: 'FIRE', sumInsured: '1', premium: null },
    { code: 'BURGLARY', sumInsured: 'as per Fire', premium: null },
  ],
  fireLines: [{ group: 'STOCKS', sumInsured: '3,00,00,000' }],
  lives: null,
  sumInsured: null,
  netPremium: '45,000',
  gst: '8,100',
  totalPremium: '53,100',
  issues: ['Two insurers were marked recommended.'],
  ...overrides,
});

describe('printedDate', () => {
  it('reads the date forms QCRs print, and refuses an impossible date', () => {
    expect(printedDate('01/04/2025')).toBe('2025-04-01');
    expect(printedDate('1.4.2025')).toBe('2025-04-01');
    expect(printedDate('31-Mar-2026')).toBe('2026-03-31');
    expect(printedDate('31 March 2026')).toBe('2026-03-31');
    expect(printedDate('2026-03-31')).toBe('2026-03-31');
    expect(printedDate('31/02/2026')).toBeNull();
    expect(printedDate('next year')).toBeNull();
  });
});

describe('mapQcrAnswer', () => {
  it('keeps clean values, removes Indian grouping and warns about what it could not read', () => {
    const reading = mapQcrAnswer(answer());
    expect(reading).toMatchObject({
      reader: 'GEMINI',
      manualEntryRequired: false,
      line: 'PROPERTY',
      qcrReference: 'QCR/2025/017',
      client: { name: 'Acme Textiles Pvt Ltd', gstin: '27AAPFU0939F1ZV', address: null },
      periodStart: '2025-04-01',
      periodEnd: '2026-03-31',
      sections: [{ code: 'FIRE', sumInsured: '50000000', premium: '42000.50' }],
      fireLines: [{ group: 'STOCKS', sumInsured: '30000000' }],
      netPremium: '45000',
      totalPremium: '53100',
    });
    expect(reading.warnings).toEqual([
      expect.stringContaining('Burglary sum insured: “as per Fire” could not be read'),
      'Noted: Two insurers were marked recommended.',
    ]);
  });

  it('asks for typing when nothing useful was read', () => {
    const reading = mapQcrAnswer(
      answer({
        line: null,
        clientName: null,
        insurer: null,
        sections: [],
        fireLines: [],
        issues: [],
      }),
    );
    expect(reading.manualEntryRequired).toBe(true);
    expect(reading.message).toMatch(/Enter the values by hand/);
  });

  it('leaves out a GSTIN that is not one, with a warning', () => {
    const reading = mapQcrAnswer(answer({ clientGstin: 'NOT A GSTIN' }));
    expect(reading.client.gstin).toBeNull();
    expect(reading.warnings).toContainEqual(expect.stringMatching(/is not a valid GSTIN/));
  });
});
