import {
  liabilityLimitWord,
  type LiabilityOption,
  type LiabilityProduct,
  type LiabilityTemplate,
  type LiabilityTerm,
  type LiabilityVariant,
} from '../../shared/index.ts';
import { LIABILITY_QUESTIONNAIRES } from './liability-questionnaires.ts';

// Where each liability case starts: the lines of the client's RFQ for its product (the RFQ
// tabs of new-implementation/*.xlsx), every one editable per case. Two slips of the workbooks
// are put right here: the third limit option is "Option-3" (the workbooks print "Option-2"
// twice), and CGL's second premium line reads "Without … Critical Components Cover". The
// Professional Indemnity RFQ in the client's workbook carries the D&O deductibles, coverages and
// exclusions; they are kept as given until the client sends PI's own.

/** Lines grouped under a sub-heading (null: no sub-heading). */
type Grouped = [string | null, string[]][];

interface ProductLists {
  deductibles: Grouped;
  coverages: Grouped;
  exclusions: Grouped;
  subjectivities: string[];
}

const PUBLIC_ADDONS = [
  'Damage to Owner’s Surrounding Property',
  'Sudden and Accidental Pollution',
  'Property in Care, Custody, and Control',
  'Acts of God Peril',
  'Food and Beverages Liability',
  'Lift or Escalator Liability',
  'Swimming Pool Liability',
  'Tenant’s Legal Liability',
  'Terrorism Legal Liability',
  'Cross-Liability Clause',
  'Personal Injury',
  'Waiver of Subrogation',
  'Advertising Signs and Decorations Liability',
];

const LISTS: Record<Exclude<LiabilityProduct, 'PUBLIC'>, ProductLists> = {
  PRODUCT: {
    deductibles: [
      [
        null,
        [
          'Product Liability – India',
          'Product Liability – US / Canada',
          'Product Liability – Rest of the World',
          'Product Recall – India',
          'Product Recall – US / Canada',
          'Product Recall – Rest of the World',
          'Product Guarantee And Financial Loss – India',
          'Product Guarantee And Financial Loss – US / Canada',
          'Product Guarantee And Financial Loss – Rest of the World',
        ],
      ],
    ],
    coverages: [
      [
        null,
        [
          'Policy Base',
          'Territory',
          'Jurisdiction',
          'Retroactive Date',
          'Products Completed Operations Liability',
          'Product Guarantee And Financial Loss',
          'Product Recall',
          'Designated Premises',
          'Designated Products',
          'Investigation, defence and settlement',
          'Supplementary payments',
          'Medical Expenses Coverage',
          'Personal & Advertising Injury',
          'Additional insured extension clause whenever required',
          'Care Custody and Control',
          'Act of God Perils',
          'Hire or Non-Owned Motor Vehicle Liability Coverage',
          '72 hours Sudden and Accidental Pollution Clause',
          'Food & beverage extension',
          'Lift liability',
          'Transportation Liability Cover',
          'Terrorism Legal Liability',
          'Promotional events legal liability endorsement',
          'Cross Liability',
          'Tenant Legal Liability',
          'Vicarious Liability',
          'Extended Reporting Period',
          'Right to Defend',
          'Waiver of subrogation if required',
          'Carriage of Effluents',
          'Valet Parking',
          'Tools and Equipments including Cranes & Forklift extension',
          'Newly acquire Subsidiaries (Non USA / Canada)',
          'Contractors, Subcontractors Clause',
          'Vendor cover',
          'Pre - Recall Expense of testing analysis and consult cost both first and third party to determine the admissibility of claim are aslo covered in Policy',
          'First-recall expense of testing, analysis and consultant cost for both first & third party to be covered',
        ],
      ],
    ],
    exclusions: [
      [
        null,
        [
          'Prior and Pending Litigation',
          'Professional Indemnity Exclusion',
          'Directors and Officers Liability Exclusion',
          'Specialized Risks such as Asbestos, War, Nuclear',
          'Fungi or bacteria, lead, silica, etc',
          'It is a condition precedent to liability that all products should meet their respective mandatory or voluntary industry quality standards',
          'No cover for liability arising out of, Based upon or attributable to products findings its application in and as Defense, Military, Watercraft, Spacecrafts & Railways.',
          'Failure to supply exclusion',
        ],
      ],
    ],
    subjectivities: [
      'Require Completed, signed, stamped and dated Proposal Form signed by the Authorised Signatory.',
      'No known/reported, claims or circumstances as on inception date of the policy',
      'No higher limits to be purchased without consent from Existing Insurer',
      'No material change in the nature of risk between the quotation date and the proposed inception date or the end of the validity of this quotation.',
    ],
  },
  CGL: {
    deductibles: [[null, ['India', 'US / Canada', 'Rest of the World']]],
    coverages: [
      [
        null,
        [
          'Policy Base',
          'Territory',
          'Jurisdiction',
          'Retroactive Date',
          'General Aggregate Limit',
          'Products Completed Operations Liability',
          'Product Liability',
          'Product Recall',
          'Product Guarantee And Financial Loss Combined',
          'Retroactive Date for premises and operations liability',
          'Retroactive Date for product liability, product recall, PG and FL as per previous policy',
          'Defence cost',
          'Fire Damage',
          'All Manufacturing Units Including USA/Canada',
          'Liability arising out of US/Canada Manufacturing',
          'Crtitical Component Cover',
          'Designated Products',
          'For Subsidiaries outside India, where locally admitted coverage is required, the policy will cover in excess of USD 1 Mn or the local legal requirement as the case may be',
          'Personal & Advertising Injury',
          'Food & beverage extension',
          'Lift liability',
          'Transportation Liability Cover',
          'Terrorism Legal Liability',
          'Coverage for Travel of Employees',
          'Promotional events legal liability endorsement',
          'Carriage of Effluents - 10 Km',
          'Repairs and Renovation Cover',
          'Cross Liability',
          'Extended Reporting Period',
          'Employers Liability in excess of the WC policy',
          'Cover for Garage Inkeepers including Valet Parking',
          'Valet Parking',
          'Newly acquire Subsidiaries (Non USA / Canada) – 25% of declared revenue',
          'AOG Perils extension',
          'Waiver of subrogation if required',
          'Tenant Legal Liability',
          'Contractors, Subcontractors Clause',
          'Vicracious Liability',
          'Pre - Recall Expense of testing analysis and consult cost both first and third party to determine the admissibility of claim are aslo covered in Policy',
          'Tools and Equipments including Cranes & Forklift extension',
          'Vendor cover',
          'First-recall expense of testing, analysis and consultant cost for both first & third party to be covered',
          'Medical Payments',
          'Sudden & Accidental Pollution Liability -72 HOURS',
          'Care, Custody & Control Cover',
          'PR Infringement Excluding Patent and Trade Secret Infringement',
          'Technical Collaborators Extension',
          'Non-Owned and Hired Automobile Liability',
          'Loss Mitigation',
          'Incidental Medical Malpractice',
          'Surveyors Panel',
          'Liquor Liability',
          'Pre-Recall Travel Expenses',
          'Cover for Prejudgment interest under supplementary payments in addition of limit of liability as per policy',
          'Cover for Post judgment interest under supplementary payments in addition of limit of liability as per policy',
          'BI/PD arising out of Employee engagement, Marketing and promotional activities conducted by the insured during the policy period.',
          'Cover for minor Civil works',
          'Additional insured extension clause whenever required',
          'Right to Defend',
          'Claims Series Clause',
          'Control Group Clause',
        ],
      ],
    ],
    exclusions: [
      [
        null,
        [
          'Known Claims or circumstances',
          'Prior and Pending Litigation',
          'Professional Indemnity Exclusion',
          'Directors and Officers Liability Exclusion',
          'Specialized Risks such as Asbestos, War, Nuclear',
          'Fungi or bacteria, lead, silica, etc',
          'It is a condition precedent to liability that all products should meet their respective mandatory or voluntary industry quality standards',
          'No cover for liability arising out of, Based upon or attributable to products findings its application in and as Defense, Military, Watercraft, Spacecrafts & Railways.',
          'Failure to supply exclusion',
        ],
      ],
    ],
    subjectivities: [
      'Require Completed, signed, stamped and dated Proposal Form signed by the Authorised Signatory.',
      'No known/reported, claims or circumstances as on inception date of the policy',
      'No higher limits to be purchased without consent from Existing Insurer',
      'No material change in the nature of risk between the quotation date and the proposed inception date or the end of the validity of this quotation.',
    ],
  },
  DNO: {
    deductibles: [
      [
        null,
        [
          'D&O',
          'Company Reimbursement',
          'EPLI India',
          'EPLI ROW',
          'EPLI - US / Canada',
          'Entity Securities claim',
        ],
      ],
    ],
    coverages: [
      [
        null,
        [
          'Territory',
          'Jurisdiction',
          'Retroactive Date',
          'Management Limit - Insured Person',
          'Management Limit - Company Reimbursement',
          'Company Security Claim',
          'Company Crisis Management Costs',
          'Investigation cost/ Legal Representatives Cost',
          'Investigation Costs for Derivative Demands',
          'Non-executive Director Protection',
          'Extradition Cost',
          'Outside Entity Directors Coverage',
          'Asset & Liberty Cost',
          'Public Relations Expenses / Damage to Reputation cover',
          'Civil fines and penalities',
          'Specialist Counsel',
          'New Subsidaries',
          'Subsidiaries',
          'Bilateral Reporting Period',
          'Discovery period for retired and resigned insured persons',
          'Employed Lawyers Extension',
          'Entity Employment practices liability insurance',
          'Tax Liability Cover',
          'Bodily Injury / Property Damage Exclusion - With carve back for defense cost cover',
          'Environmental Violation',
          'Regulatory crisis response cost/Crisis Communication cost',
          'Kidnap Response Cost cover',
          'FCPA UK Bribery Act',
          'Psychological Support Expenses',
          'Occupational Health and safety defence costs (OSHA Cover)',
          'EPL US Panel counsel endorsement',
          'Counselling Fees / Interpretive Counsel Costs',
          'Wallersteiner clause',
          'Court Attendance',
          'Mitigation Cost Cover',
          'Self Reporting Expenses (Internal Investigation Cost)',
          'Corporate Manslaughter Proceedings',
          'Insured person definition amended to include members of POSH committee',
          'Emergency Cost Cover',
          'New subsidiary coverage – 60 days automatic coverage from date of acquisition',
          'Non-rescindable policy',
          'Severability',
          'Order of Payment clause',
          'Consent Clause',
          'Blanket DIC',
          'Elective Reinstatement Limit',
        ],
      ],
    ],
    exclusions: [
      [
        null,
        [
          'Endorsement - Prior Acts Exclusion – as per expiring policy subjected to submission of evidence.',
          'Endorsement - Prior & Pending Litigation – as per expiring policy subjected to submission of evidence.',
          'Endorsement - Amended Major Shareholder exclusion – 35%',
          'Professional liability exclusion with carve back of failure to supervise',
          'Endorsement - Prospectus exclusion',
          'Endorsement - OFAC Sanctions',
          'Endorsement- Product liability exclusion',
          'Endorsement- Territory Restriction clause',
          'Endorsement - BIPA Exclusion',
          'Claim reporting obligation linked to knowledge of Risk Manager or General Counsel (or equivalent position)',
          'Entity does not have any employee domiciled or employed in California',
        ],
      ],
    ],
    subjectivities: [
      'Require Completed, signed, stamped and dated Proposal Form signed by the Authorised Signatory.',
      'No known/reported, claims or circumstances as on inception date of the policy',
      'No higher limits to be purchased without consent from Existing Insurer',
      'No material change in the nature of risk between the quotation date and the proposed inception date or the end of the validity of this quotation.',
    ],
  },
  PI: {
    deductibles: [
      [
        null,
        [
          'D&O',
          'Company Reimbursement',
          'EPLI India',
          'EPLI ROW',
          'EPLI - US / Canada',
          'Entity Securities claim',
        ],
      ],
    ],
    coverages: [
      [
        null,
        [
          'Territory',
          'Jurisdiction',
          'Retroactive Date',
          'Management Limit - Insured Person',
          'Management Limit - Company Reimbursement',
          'Company Security Claim',
          'Company Crisis Management Costs',
          'Investigation cost/ Legal Representatives Cost',
          'Investigation Costs for Derivative Demands',
          'Non-executive Director Protection',
          'Extradition Cost',
          'Outside Entity Directors Coverage',
          'Asset & Liberty Cost',
          'Public Relations Expenses / Damage to Reputation cover',
          'Civil fines and penalities',
          'Specialist Counsel',
          'New Subsidaries',
          'Subsidiaries',
          'Bilateral Reporting Period',
          'Discovery period for retired and resigned insured persons',
          'Employed Lawyers Extension',
          'Entity Employment practices liability insurance',
          'Tax Liability Cover',
          'Bodily Injury / Property Damage Exclusion - With carve back for defense cost cover',
          'Environmental Violation',
          'Regulatory crisis response cost/Crisis Communication cost',
          'Kidnap Response Cost cover',
          'FCPA UK Bribery Act',
          'Psychological Support Expenses',
          'Occupational Health and safety defence costs (OSHA Cover)',
          'EPL US Panel counsel endorsement',
          'Counselling Fees / Interpretive Counsel Costs',
          'Wallersteiner clause',
          'Court Attendance',
          'Mitigation Cost Cover',
          'Self Reporting Expenses (Internal Investigation Cost)',
          'Corporate Manslaughter Proceedings',
          'Insured person definition amended to include members of POSH committee',
          'Emergency Cost Cover',
          'New subsidiary coverage – 60 days automatic coverage from date of acquisition',
          'Non-rescindable policy',
          'Severability',
          'Order of Payment clause',
          'Consent Clause',
          'Blanket DIC',
          'Elective Reinstatement Limit',
        ],
      ],
    ],
    exclusions: [
      [
        null,
        [
          'Endorsement - Prior Acts Exclusion – as per expiring policy subjected to submission of evidence.',
          'Endorsement - Prior & Pending Litigation – as per expiring policy subjected to submission of evidence.',
          'Endorsement - Amended Major Shareholder exclusion – 35%',
          'Professional liability exclusion with carve back of failure to supervise',
          'Endorsement - Prospectus exclusion',
          'Endorsement - OFAC Sanctions',
          'Endorsement- Product liability exclusion',
          'Endorsement- Territory Restriction clause',
          'Endorsement - BIPA Exclusion',
          'Claim reporting obligation linked to knowledge of Risk Manager or General Counsel (or equivalent position)',
          'Entity does not have any employee domiciled or employed in California',
        ],
      ],
    ],
    subjectivities: [
      'Require Completed, signed, stamped and dated Proposal Form signed by the Authorised Signatory.',
      'No known/reported, claims or circumstances as on inception date of the policy',
      'No higher limits to be purchased without consent from Existing Insurer',
      'No material change in the nature of risk between the quotation date and the proposed inception date or the end of the validity of this quotation.',
    ],
  },
  ENO: {
    deductibles: [[null, ['India', 'US & Canada', 'Rest of the World']]],
    coverages: [
      [
        null,
        [
          'Territory',
          'Jurisdiction',
          'Retroactive Date',
          'Professional Liability',
          'Liability incurred due to Negligent acts',
          'Technology product failure',
          'Fraud and Dishonesty of employees cover',
          'Defence cost',
          'Extended Reporting Period',
          'Libel and slander',
          'Network Security Unauthorised Access',
          'Additional Insured & waiver of subrogation, wherever mandated by Contract and requested by the insured',
          'Right and duty to defend clause',
          'Third party Computer Records incl Computer Software (Covers Error in third party software, which Seyyone use in their service)',
          'Estates, Heirs, executors, administrators, assigns and legal representatives cover',
          'Newly acquisition and merger companies',
          'Intellectual Property Clause',
          'Court Attendance cost',
          'Loss of Documents',
          'Automatic inclusion of Newly acquisition and merger companies',
          'Hold Harmless clause for clients available',
          'Currency clause',
          'Employees on contract, contractors, sub-contractors, trainees / secondees / interns / project assistant to be covered',
          'Coverage of liability for Bodily injury or Property Damage: Arising from an actual or alleged failure to achieve the legally required standard of care, diligence and expertise in performing Professional Services',
          'Emergency Cost Extension',
          'Unauthorised Access Extension',
          'Joint Venture Liability',
          'Official Investigation and Enquiries extension',
          'Public Relation Costs',
          'Outstanding Fees',
          'Supplementary Payments',
          'Notification Extension Clause',
          'Cross Liability',
          'Claim Series Clause',
          'Subsidiaries & Managed Organizations',
          'Defamation, Libel & Slander',
          'Infringement of Intellectual Property Law and Rights (IPR) Defense Cost',
          'Vicarious liability for agents or consultants or contractors & subcontractors (where acting on behalf of the Insured)',
          'Breach of confidential Information',
          'Outstanding Fees Extension',
        ],
      ],
    ],
    exclusions: [
      [
        null,
        [
          'Cyber Loss Exclusion',
          'Communicable Disease Exclusion',
          'Sanctions Limitations & Exclusions Clause',
          'Radioactive Exclusion Clause',
          'Political Risks Exclusion Clause',
          'Information Technology Clarification clause',
          'Specific Matter Exclusion - No cover for liability OR any losses arising from or attributable to any work done for OR arising out of',
          'Any losses arising from or attributable to Any work done for Development or maintenance of financial trading systems / Development or maintenance of online payment gateways / Aviation/Aerospace related software excluding internal admin software / Medical Diagnostic software / Tele Marketing Services',
          'Absolute Exclusion for work done for Development or maintenance of Any digital banking/ transaction/payment gateway or Any trading platform related Services/software',
        ],
      ],
    ],
    subjectivities: [
      'Require Completed, signed, stamped and dated Proposal Form signed by the Authorised Signatory.',
      'No known/reported, claims or circumstances as on inception date of the policy',
      'No higher limits to be purchased without consent from Existing Insurer',
      'No material change in the nature of risk between the quotation date and the proposed inception date or the end of the validity of this quotation.',
    ],
  },
  CYBER: {
    deductibles: [
      [
        null,
        [
          'Cyber Security Insurance – each and every claim',
          'Crime Insurance – each and every claim',
        ],
      ],
    ],
    coverages: [
      ['Cyber Security Insurance', ['Territory', 'Jurisdiction', 'Retroactive Date']],
      [
        'Cyber – First Party Cover',
        [
          'E-Theft',
          'E-communication loss',
          'E-threat Loss',
          'E-Vandalism Loss',
          'E-Business Interruption and Extra Expenses',
        ],
      ],
      [
        'Cyber – Expenses Extension',
        [
          'Privacy Notification Expense',
          'Crisis Management Expense',
          'Reward Expense',
          'PCI Penalties',
        ],
      ],
      [
        'Cyber – Liability',
        [
          'Disclosure Liability',
          'Reputation Liability',
          'Content Liability',
          'Conduit Liability',
          'Impaired Access Liability',
          'Regulatory Action Defence Costs / Sub Limits required with Each Loss & Each Policy Period',
        ],
      ],
      [
        'Cyber – Endorsements / Clauses',
        [
          'Endorsement - Emergency Defence Cost amended for Crisis Expenses - Covered -First 48 hours without the prior consent of the Insurer',
          'Endorsement - Loss Mitigation',
          'Endorsement - Amended Privacy Notification Cost',
          'Endorsement - Crisis Expenses - Within the Limit of Liability',
          'Court Attendance Fees',
          'Endorsement - Amended Definition of Loss To Include Civil Fines And Penalties, Wherever Insurable By Law',
          'Endorsement - Amended definition of Crisis expenses to include PR expense for reputation of an Individual with respect to claim emanating from third party Claim',
          'Endorsement - Amended definition of Disclosure to include Corporate information',
          'Endorsement - Control group clause',
          'Endorsement - Amended definition of crisis expenses to include counselling services',
          'Extended Reporting Period (ERP): Nil additional premium for 90 days and 100% of annual premium for an additional 365 days',
          'Forensic costs – Covered as per form under Crisis Expenses',
          'Credit Monitoring – Covered as per form under Privacy Notification Expenses',
          'Automatic cover for newly acquired subsidiaries – 25% (as per form)',
          'Computer System definition to include leased and licensed systems by the Insured, all service provider systems, cloud hosting services',
          'Coverage for Punitive and Exemplary Damages where insurable by law',
          'Broader definition of business interruption to include accidental, unintentional or negligent act, error or omission of an employee of the Company,',
          'Coverage for Outsourced Service Provider- where the vicarious liability is on the Insured',
          'Cover for Man in the middle/Cyber Hacking',
          'Cover for Phishing Attacks',
          'Proactive Forensic Cover',
          'Psychological Support Expense',
          'Cover for Credit Monitoring expenses including ID Thefts- mandated or involuntary',
          'Business Interupprtion to Include, System, Security failure cover and Voluntary or Regulatory shutdown cover',
          'Carve Back for Cyber Terrorism',
          'For the purpose of Insuring Clause 1.3 Multi Media Liability Cover; the Insurer’s prior written consent shall not be required for Defence Costs incurred by the Insured',
          'Operation Error under Network Interruption Coverage Section',
          'Digital Media Content Liability Cover',
          'Security & Privacy Liability Cover',
        ],
      ],
      ['Crime Insurance', ['Territory', 'Jurisdiction', 'Retroactive Date']],
      [
        'Crime – Coverages',
        [
          'Employee Theft Cover (as per form)',
          'Money/ Securities – Damage, Destruction or Disappearance Cover',
          'Premises Cover (as per form)',
          'Transit Cover (as per form)',
          'Depositors Forgery Cover (as per form)',
          'Computer Fraud',
          'Credit Card Fraud',
          'Counterfeit Currency Fraud',
          'Fund Transfer Fraud',
          'Telephone Usage Fraud',
          'Social Engineering cost',
          'Third Party Crime',
          'Court Attendance Fees',
          'Audit fees',
          'Automatic coverage for new entities (not more than 15% of total revenues excluding USA and Canada entities)',
          'Legal Expenses',
          'Investigative Cost',
          'Data restoration Cost',
          'Deletion of Identifiable employees clause',
          'Interest receivable & payable',
          'Extortion',
          'Care Custody and control cover vide section 3.1, Ownership.- As per form',
          'Control Group Clause',
          'Extended Reporting Period',
          'Arbitration Clause',
        ],
      ],
    ],
    exclusions: [
      [
        'Cyber Security Insurance',
        [
          'Endorsement - Sanctions',
          'Endorsement - War, Cyber War & Cyber Operations Exclusion Clause LMA 5566A',
          'Exclusion - Russia, Belarus and Ukraine',
          'Endorsement - Tie-in of limits between Commercial Crime and Cyber Security Policy',
          'Endorsement - Crypto-currency Exclusion',
          'Absolute Outage of external network or Critical Infrastructure Failure Exclusion',
          'Contingent Business Interruption',
          'E&O Exclusion',
          'CIF Exclusion',
          'BI & PD Exclusion',
          'Trading Losses Exclusion by First party and third party',
          'Non-Malicious System Failure Exclusion',
        ],
      ],
      [
        'Crime Insurance',
        [
          'Sanctions',
          'Russia, Ukarine & Belarus Exclusion',
          'Endorsement – Tie-in of limits between Commercial Crime and Cyber Security Policy',
          'War and Civil War Exclusion',
        ],
      ],
    ],
    subjectivities: [
      'Require Completed, signed, stamped and dated Proposal Form signed by the Authorised Signatory.',
      'No known/reported, claims or circumstances as on inception date of the policy',
      'No higher limits to be purchased without consent from Existing Insurer',
      'No material change in the nature of risk between the quotation date and the proposed inception date or the end of the validity of this quotation.',
    ],
  },
};

const optionLabels = (product: LiabilityProduct, count: number, basis: string) =>
  Array.from(
    { length: count },
    (_value, index) => `Option-${index + 1}: ${liabilityLimitWord(product)}${basis}`,
  );

const AOA_AOY = ' - Any one Accident (AOA) : Any one year (AOY)';

/** The limit options each product's RFQ asks the insurers to quote. */
const OPTIONS: Record<LiabilityProduct, string[]> = {
  PUBLIC: ['Limit of Liability – Any One Accident : Any One Year = 1:1'],
  PRODUCT: optionLabels('PRODUCT', 3, AOA_AOY),
  CGL: optionLabels('CGL', 3, AOA_AOY),
  DNO: optionLabels('DNO', 2, ''),
  PI: optionLabels('PI', 3, ''),
  ENO: optionLabels('ENO', 3, ''),
  CYBER: optionLabels('CYBER', 3, ''),
};

/** Premium lines within each option, where the product's RFQ splits the premium. */
const VARIANTS: Record<LiabilityProduct, string[]> = {
  PUBLIC: [],
  PRODUCT: [
    'With Product Recall, Product Guarantee And Financial Loss',
    'Without Product Recall, Product Guarantee And Financial Loss',
  ],
  CGL: [
    'With Product Recall, Product Guarantee And Financial Loss (or) With Critical Components Cover',
    'Without Product Recall, Product Guarantee And Financial Loss (or) Without Critical Components Cover',
  ],
  DNO: [],
  PI: [],
  ENO: [],
  CYBER: [],
};

const PUBLIC_LISTS: ProductLists = {
  deductibles: [[null, ['Excess']]],
  coverages: [
    [null, ['Retroactive Date']],
    ['Add-on coverages', PUBLIC_ADDONS],
  ],
  exclusions: [[null, ['Exclusions & Warranties']]],
  subjectivities: [],
};

const terms = (prefix: string, grouped: Grouped, proposed: Record<string, string> = {}) => {
  let index = 0;
  return grouped.flatMap(([group, labels]) =>
    labels.map((label): LiabilityTerm => ({
      id: `${prefix}${(index += 1)}`,
      group,
      label,
      existing: null,
      proposed: proposed[label] ?? null,
    })),
  );
};

/** The client's format for a product: what a new case starts from. */
export function liabilityTemplate(
  product: LiabilityProduct,
  masterAddons: string[] = [],
): LiabilityTemplate {
  const lists = product === 'PUBLIC' ? PUBLIC_LISTS : LISTS[product];
  return {
    product,
    questionnaire: LIABILITY_QUESTIONNAIRES[product],
    options: OPTIONS[product].map((label, index): LiabilityOption => ({
      id: `o${index + 1}`,
      label,
      limit: null,
    })),
    variants: VARIANTS[product].map((label, index): LiabilityVariant => ({
      id: `v${index + 1}`,
      label,
    })),
    deductibles: terms('d', lists.deductibles),
    coverages: terms(
      'c',
      lists.coverages,
      // Public Liability's RFQ prints the retroactive date it asks for.
      product === 'PUBLIC'
        ? { 'Retroactive Date': '1st policy inception date with continuous renewal' }
        : {},
    ),
    exclusions: terms('x', lists.exclusions),
    subjectivities: [...lists.subjectivities],
    masterAddons,
  };
}

/** The question ids and table cells a product's proposal form answers. */
export function answerKeysOf(product: LiabilityProduct): Set<string> {
  const keys = new Set<string>();
  for (const form of LIABILITY_QUESTIONNAIRES[product]) {
    for (const item of form.items) {
      if (item.kind === 'question') keys.add(item.id);
      if (item.kind === 'table') {
        item.rows.forEach((label, row) => {
          item.columns.forEach((_column, column) => {
            // A labelled row's first column is its label.
            if (column > 0 || label === null) keys.add(`${item.id}:${row}:${column}`);
          });
        });
      }
    }
  }
  return keys;
}
