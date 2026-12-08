import { describe, expect, it } from 'vitest';
import {
  familyDefinitionRows,
  familyOfDataSheet,
  familyOfPlan,
  familySizeOfDataSheet,
  familySizeOfPlan,
} from './ghi-documents.ts';

// The QCR's family definition: Self, Spouse, Dependent.

const values = (rows: ReturnType<typeof familyDefinitionRows>) =>
  rows.slice(1).map((row) => row.cells);

describe('family definition on the QCR', () => {
  it('reads a family plan: spouse, children and the parents its slots take', () => {
    const cover = familyOfPlan({
      slots: [
        { relationships: [{ relationship: 'SELF', max: 1 }] },
        { relationships: [{ relationship: 'SPOUSE', max: 1 }] },
        { relationships: [{ relationship: 'CHILD', max: 2 }] },
        {
          relationships: [
            { relationship: 'FATHER', max: 1 },
            { relationship: 'MOTHER', max: 1 },
          ],
        },
      ],
    });
    expect(values(familyDefinitionRows(cover))).toEqual([
      ['Self', 'Covered'],
      ['Spouse', 'Covered'],
      ['Dependent', 'Children (up to 2); Father, Mother'],
    ]);
  });

  it('reads the GMC Data Sheet without a plan, and an employee-only cover', () => {
    expect(
      values(
        familyDefinitionRows(familyOfDataSheet({ spouse: false, maxChildren: 0, parents: 'NONE' })),
      ),
    ).toEqual([
      ['Self', 'Covered'],
      ['Spouse', 'Not covered'],
      ['Dependent', 'Not covered'],
    ]);
  });

  it('says not stated when the case has no plan to tell', () => {
    expect(values(familyDefinitionRows(null))).toEqual([
      ['Self', 'Covered'],
      ['Spouse', 'Not stated'],
      ['Dependent', 'Not stated'],
    ]);
  });
});

describe('family size', () => {
  it('writes the family as 1 + dependants: 1+3 and 1+5', () => {
    expect(familySizeOfDataSheet({ spouse: true, maxChildren: 2, parents: 'NONE' })).toBe('1+3');
    expect(familySizeOfDataSheet({ spouse: true, maxChildren: 2, parents: 'EITHER' })).toBe('1+5');
    expect(familySizeOfDataSheet({ spouse: true, maxChildren: 2, parents: 'BOTH' })).toBe('1+7');
    expect(familySizeOfDataSheet({ spouse: false, maxChildren: 0, parents: 'NONE' })).toBe('1+0');
    expect(familySizeOfPlan({ slots: [{ max: 1 }, { max: 1 }, { max: 2 }, { max: 2 }] })).toBe(
      '1+5',
    );
  });
});
