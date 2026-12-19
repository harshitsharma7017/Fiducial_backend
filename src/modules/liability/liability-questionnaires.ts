import type { LiabilityProduct, LiabilityQuestionnaireForm } from '../../shared/index.ts';

// The proposal forms of the client's liability workbooks (the Data Sheet tabs of
// new-implementation/*.xlsx), item by item. Generated from the workbooks once and kept here:
// question ids are a hash of the form and the question's words, so answers stay with their
// question if a question is added or moved. Answers by a client found in one workbook (Cyber
// form 4) were left out. Public Liability has no proposal form: its Data Sheet is the case itself.

export const LIABILITY_QUESTIONNAIRES: Record<LiabilityProduct, LiabilityQuestionnaireForm[]> = {
  PUBLIC: [],
  PRODUCT: [
    {
      key: 'datasheet-1',
      title: 'Product Liability – Data Sheet',
      items: [
        {
          kind: 'heading',
          text: 'SECTION I: GENERAL INFORMATION',
        },
        {
          kind: 'question',
          id: 'q458a967',
          text: '1. Name & Registered Address of the Insured (including names of all subsidiaries or affiliated companies to be insured):',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'qe3d72e1',
          text: '2. Website Address:',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'q2e5a809',
          text: '3. Please describe your business operations and activities:',
          prefill: 'business',
        },
        {
          kind: 'question',
          id: 'qcc51405',
          text: '4. Length of time in business:',
        },
        {
          kind: 'question',
          id: 'qe71045e',
          text: '5. Does Insured have a subsidiary, affiliate or representative in the USA? If yes, please provide Name and Addresses of such affiliation:',
        },
        {
          kind: 'question',
          id: 'q80af4c5',
          text: '6. Is Insured currently covered or seeking coverage under any other policies? If so, please provide details:',
        },
        {
          kind: 'question',
          id: 'q5d681f4',
          text: '7. Name and Registered Address of Additional Insured, if any:',
        },
        {
          kind: 'heading',
          text: 'SECTION II: INSURANCE REQUIREMENT',
        },
        {
          kind: 'question',
          id: 'q918527f',
          text: '1. Form: Claims Made / Occurrence Based',
        },
        {
          kind: 'question',
          id: 'q99e449f',
          text: '2. Limits of Insurance (Amount in Indian Rupees):',
        },
        {
          kind: 'question',
          id: 'q3c42991',
          text: '3. Policy Period:',
          prefill: 'period',
        },
        {
          kind: 'question',
          id: 'qdfd35ce',
          text: '4. Retro date (only for Claims Made Form):',
        },
        {
          kind: 'question',
          id: 'qaab5944',
          text: '5. Territory: India / Worldwide excluding USA and Canada / Other (specify)',
        },
        {
          kind: 'question',
          id: 'q6b0ff07',
          text: '6. Jurisdiction: India / Worldwide excluding USA and Canada / Other (specify)',
        },
        {
          kind: 'table',
          id: 't6777654',
          columns: ['Limit of Liability', 'Any One Event', 'In the Aggregate'],
          rows: ['Products/Completed Operations Limit'],
        },
        {
          kind: 'heading',
          text: 'SECTION III: PRODUCT LIABILITY',
        },
        {
          kind: 'note',
          text: 'Please attach a product brochure or literature or labels or warnings etc. with this form',
        },
        {
          kind: 'heading',
          text: 'A. PRODUCTS / COMPLETED OPERATIONS',
        },
        {
          kind: 'question',
          id: 'q86b24d4',
          text: '1. Please provide a specific description of products manufactured or supplied:',
        },
        {
          kind: 'question',
          id: 'qc9f81d5',
          text: '2. Please furnish details of products to be considered for insurance:',
        },
        {
          kind: 'table',
          id: 'tc1fe1cc',
          columns: [
            'Products',
            'Principal Components',
            'Annual Units Produced',
            'End Usage / Intended Customer Use',
            'Expected Life of Product',
          ],
          rows: [null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qab1f25f',
          text: '3. Please quantify annual sales turnover of last three years (Amount in Indian Rupees):',
        },
        {
          kind: 'table',
          id: 't58627de',
          columns: ['Year', 'USA/Canada', 'UK/Europe', 'Rest of the World', 'India'],
          rows: ['Projected', 'Current', 'Last Year'],
        },
        {
          kind: 'question',
          id: 'qd6bbd65',
          text: '4. Do you provide any services or treatment other than sale of products? If yes, please describe the nature of services and estimated annual turnover:',
        },
        {
          kind: 'question',
          id: 'qd6674ed',
          text: '5. Please furnish particulars of new products to be marketed during the next 12 months:',
        },
        {
          kind: 'question',
          id: 'qb901054',
          text: '6. How long have you been exporting to these countries? (a) USA and Canada; (b) UK/Europe; (c) Rest of the World:',
        },
        {
          kind: 'question',
          id: 'qf0c89aa',
          text: '7. Do you manufacture the complete product? If not, what components/parts are purchased by you?',
        },
        {
          kind: 'question',
          id: 'q8422074',
          text: '8. Do you have Research & Development department or Technical Know-how/Collaboration?',
        },
        {
          kind: 'question',
          id: 'qd582679',
          text: '9. Do you retain rights of recovery against manufacturers?',
        },
        {
          kind: 'question',
          id: 'qd65b9ed',
          text: '10. Please specify any products which are inflammable/explosive, dangerous, radioactive, harmful to health or poisonous (alone or in combination). Give full details and precautions taken.',
        },
        {
          kind: 'question',
          id: 'qfe548d3',
          text: '11. Please furnish details and list of products discontinued, recalled or withdrawn during the last five years.',
        },
        {
          kind: 'question',
          id: 'qc4c8e7c',
          text: '12. Have your products ever been subject to any enquiry or investigation by any Government agency concerning efficiency/adequacy, labelling, hazardous contents or safety? If so, give full details.',
        },
        {
          kind: 'question',
          id: 'q789246a',
          text: '13. Are any products manufactured and sold under someone else’s label or trademark? If yes, give full details.',
        },
        {
          kind: 'question',
          id: 'q7c1af07',
          text: '14. Does the Insured’s contract of sale agree to hold distributors harmless?',
        },
        {
          kind: 'question',
          id: 'q70116ed',
          text: '15. Does the Insured require the name of vendor to be included as a Named Insured? If yes, provide name, address and list of products to be supplied to the vendor:',
        },
        {
          kind: 'question',
          id: 'qbae0303',
          text: '16. Does the vendor undertake final preparation of product?',
        },
        {
          kind: 'heading',
          text: 'B. QUALITY CONTROL',
        },
        {
          kind: 'question',
          id: 'q5dd47bd',
          text: '1. Give details of checks, examinations or controls including batch control and testing carried out to discover possible defects or errors in products.',
        },
        {
          kind: 'question',
          id: 'qf6e0a50',
          text: '2. Do your products comply with standards like ISI or any other Standards?',
        },
        {
          kind: 'heading',
          text: 'SECTION IV: LOSS INFORMATION',
        },
        {
          kind: 'question',
          id: 'q60c4c37',
          text: '1. Please enter all claims or losses (regardless of fault and whether or not insured), occurrences, incidents, conditions, defects, circumstances or suspected defects which may give rise to a claim over the last five years under Public Liability and/or Products Liability (Amount in Indian Rupees):',
        },
        {
          kind: 'table',
          id: 't2979422',
          columns: [
            'Date of Occurrence',
            'Description of Claim',
            'Date of Claim',
            'Amount Paid',
            'Amount Reserved',
          ],
          rows: [null, null, null, null, null, null],
        },
        {
          kind: 'heading',
          text: 'SECTION V: PRIOR INSURANCE',
        },
        {
          kind: 'question',
          id: 'q30ff3b7',
          text: '1. Please provide details of expiring policy:',
        },
        {
          kind: 'table',
          id: 't598b8c2',
          columns: ['Type', 'Insurer', 'Limit of Liability', 'Premium*', 'Deductible'],
          rows: [
            'Public Liability Act',
            'Public Liability',
            'Product Liability',
            'Commercial General Liability',
          ],
        },
        {
          kind: 'note',
          text: '*Premium excluding taxes and ERF contribution.',
        },
        {
          kind: 'heading',
          text: 'SECTION VI: OTHER INFORMATION (COMPULSORY)',
        },
        {
          kind: 'question',
          id: 'q39ec183',
          text: '1. PAN CARD Number (10 Digit Number)',
        },
        {
          kind: 'question',
          id: 'qf1cd7ae',
          text: '2. Sources of funds: Salary / Business / Other (Please Specify)',
        },
        {
          kind: 'heading',
          text: 'DECLARATION (IN RESPECT OF ALL SECTIONS)',
        },
        {
          kind: 'note',
          text: 'I / We do hereby solemnly declare and state that all information given above is true to my / our knowledge. In case such information is found at any time in future to be false or misleading or it is found by the insurer that I / We have not disclosed any fact which is material to the assessment of the risk, the insurance cover granted to me / us shall be deemed to be null and void and I / We shall not be entitled to any benefit hereunder.',
        },
        {
          kind: 'note',
          text: 'I/we hereby confirm that all premiums have been/will be paid from bona fide sources and no premiums have been/will be paid out of proceeds of crime related to any of the offences listed in Prevention of Money Laundering Act, 2002.',
        },
        {
          kind: 'question',
          id: 'q98761b4',
          text: 'I understand that the Company has the right to call for documents to establish sources of funds.',
        },
        {
          kind: 'note',
          text: 'The insurance company has the right to cancel the insurance contract in case I am/have been found guilty by any competent court of law under any of the statutes, directly or indirectly governing the prevention of money laundering in India.',
        },
        {
          kind: 'sign',
          text: 'Authorised Signatory:',
        },
        {
          kind: 'sign',
          text: 'Company Stamp:',
        },
        {
          kind: 'sign',
          text: 'Position in Your Company:',
        },
        {
          kind: 'sign',
          text: 'Date:',
        },
        {
          kind: 'sign',
          text: 'Place:',
        },
      ],
    },
    {
      key: 'datasheet-2',
      title: 'Product Guarantee and/or Product Recall',
      items: [
        {
          kind: 'heading',
          text: 'Proposal Form',
        },
        {
          kind: 'question',
          id: 'qd736eb3',
          text: '1. (a) Name(s) or Company(ies) proposed to be insured including any Subsidiary Company(ies):',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'q0908567',
          text: '(b) Principal Address:',
        },
        {
          kind: 'question',
          id: 'q98ed7fc',
          text: '(c) Website Address:',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'q45c654e',
          text: '(d) Date first established:',
        },
        {
          kind: 'question',
          id: 'qad92248',
          text: '2. (a) Profile of the Company (ies) including a full description of the Proposer’s activities:',
        },
        {
          kind: 'question',
          id: 'q0d6d78c',
          text: '(b) Please enclose the following:-',
        },
        {
          kind: 'question',
          id: 'q709b7d6',
          text: '(i) Brochures/Company profile giving details of Proposer, their Products and activities and where applicable their method of working',
        },
        {
          kind: 'question',
          id: 'q80ae316',
          text: '(ii) Financial Statement/Annual Report',
        },
        {
          kind: 'question',
          id: 'qee9ae5d',
          text: '3. (a) List of Products (in general terms) produced or supplied and to which this insurance is to apply:',
        },
        {
          kind: 'table',
          id: 't49506e2',
          columns: ['Nature of Product', 'Approximate Annual Turnover'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qc08a61c',
          text: '(b) If your business activities include installation, please state percentage of above Turnover which applies to installation costs. :- No.',
        },
        {
          kind: 'question',
          id: 'qdfa9f5e',
          text: '4. What is the anticipated failure rate of each Product after handover? (Please state in each case whether this is based on actual experience - please explain how this figure is reached)',
        },
        {
          kind: 'question',
          id: 'q9ce7c0f',
          text: '5a Details of Proposer’s i) average contract size:',
        },
        {
          kind: 'question',
          id: 'q84b3aa7',
          text: 'ii) normal Batch Run by monetary value',
        },
        {
          kind: 'question',
          id: 'q5269429',
          text: '5b Details of Proposer’s 3 largest contracts by Turnover in the last three years:',
        },
        {
          kind: 'table',
          id: 't9dd8b35',
          columns: ['Client', '2022-23', '2023-2024', '2024-2025'],
          rows: [null, null, null],
        },
        {
          kind: 'question',
          id: 'qdd33f6a',
          text: '6. Details of Overseas markets:-',
        },
        {
          kind: 'table',
          id: 't85cdef6',
          columns: ['Product', 'Estimated Annual Value of Exports', 'Country', 'Representation'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qb9b873c',
          text: '7a (i) Where Products are produced and supplied subject to your contract terms and conditions, what limitations as to your liability are imposed - please supply a specimen Contract Wording.',
        },
        {
          kind: 'question',
          id: 'qbf95f83',
          text: '(ii) If your standard Contract Conditions are not used what variations are normally agreed?',
        },
        {
          kind: 'question',
          id: 'qbcd2079',
          text: '7b Will any new type of Product be marketed during the next twelve months? If so, please give details:',
        },
        {
          kind: 'question',
          id: 'qcad5191',
          text: '7c. If Products are manufactured and/or supplied by a Third Party (ies), please give full details including Country of origin and procedure(s) for quality control. Please supply Purchase Conditions and confirm that rights of recovery are maintained against such Third Party(ies)',
        },
        {
          kind: 'question',
          id: 'q8993029',
          text: '8. (a) Details of the Proposer’s quality control procedures:',
        },
        {
          kind: 'question',
          id: 'q89bf642',
          text: '(b) Has the applicant obtained formal Quality Control Specification, such as:',
        },
        {
          kind: 'question',
          id: 'q8fa84c0',
          text: '(i) ISO 9000?',
        },
        {
          kind: 'question',
          id: 'q8d4442e',
          text: '(ii) BS 5750 ?',
        },
        {
          kind: 'question',
          id: 'q81aaf24',
          text: '(iii) The equivalent to any of the above (Please give details)?',
        },
        {
          kind: 'question',
          id: 'q606f5be',
          text: '8 (c) Please advise if you have the following:',
        },
        {
          kind: 'question',
          id: 'qf7979fb',
          text: '(i) Crisis Management Plan',
        },
        {
          kind: 'question',
          id: 'qb9674f9',
          text: '(ii) Recall Plan',
        },
        {
          kind: 'question',
          id: 'q73a527c',
          text: '(iii) Public Relations Plan',
        },
        {
          kind: 'question',
          id: 'q721216f',
          text: '(iv) Quality Recall Guide Plan',
        },
        {
          kind: 'question',
          id: 'q629ec5b',
          text: '(v) A Research and Development Department (if affirmative, please specify details and qualifications of personal including design team.',
        },
        {
          kind: 'note',
          text: 'NB. If “yes” to the above please send copies with this Application.',
        },
        {
          kind: 'question',
          id: 'qe181340',
          text: '9 (i) Details of records maintained to trace the location of Products:',
        },
        {
          kind: 'question',
          id: 'q4a10bd6',
          text: '(ii) Do the Products carry:-',
        },
        {
          kind: 'question',
          id: 'qc88676b',
          text: '(a) the Proposer’s Company name?',
        },
        {
          kind: 'question',
          id: 'qe24e887',
          text: '(b) the Proposer’s Trade Mark?',
        },
        {
          kind: 'question',
          id: 'q9e3ff55',
          text: '(c) a part number?',
        },
        {
          kind: 'question',
          id: 'qb304f78',
          text: '(d)a production batch number?',
        },
        {
          kind: 'question',
          id: 'q0fdfcd0',
          text: '(iii) How long are records kept?',
        },
        {
          kind: 'question',
          id: 'q62b59bb',
          text: '(iv) Can a product be traced so that both the source and the destination of individual batches be identified?',
        },
        {
          kind: 'question',
          id: 'qbad0909',
          text: '10. Name(s) and position(s) of the Proposer’s organisation empowered to authorise a recall:',
        },
        {
          kind: 'question',
          id: 'q0cd4d3b',
          text: '11. If any of the Proposer’s Products are incorporated into other Products, would the other manufacturer(s) initiate a recall?',
        },
        {
          kind: 'question',
          id: 'q72925db',
          text: '12. Your recall procedure',
        },
        {
          kind: 'question',
          id: 'q738ffb7',
          text: 'a) Do you have a recall coordinator and a recall committee?',
        },
        {
          kind: 'question',
          id: 'q6e7d08b',
          text: 'b) Do you have an effective complaint management?',
        },
        {
          kind: 'question',
          id: 'q3adae99',
          text: 'c) Are the customer complaints, warranty claims, tests and inspection records, repair and service records and product liability claims evaluated?',
        },
        {
          kind: 'question',
          id: 'qfdba7c0',
          text: 'd) In an event of a product recall, what form of communication would be undertaken by the Insured to notify',
        },
        {
          kind: 'question',
          id: 'q5f97153',
          text: 'Radio',
        },
        {
          kind: 'question',
          id: 'qf9a0787',
          text: 'Television',
        },
        {
          kind: 'question',
          id: 'qb2296da',
          text: 'Internet Announcement',
        },
        {
          kind: 'question',
          id: 'qf826985',
          text: 'Printer Advertisement',
        },
        {
          kind: 'question',
          id: 'q0d3530a',
          text: 'Others, please specify',
        },
        {
          kind: 'question',
          id: 'q2201a09',
          text: 'e) Summarise the expenses you would consider would be necessarily incurred in the event of a Recall under the following headings if a batch of products had to be recalled?',
        },
        {
          kind: 'question',
          id: 'q985e503',
          text: 'Newspaper/Magazines/Television/Radio Advertisements',
        },
        {
          kind: 'question',
          id: 'qc96a078',
          text: 'Replacement Costs',
        },
        {
          kind: 'question',
          id: 'qb0e3caa',
          text: 'Any Other Costs',
        },
        {
          kind: 'question',
          id: 'qbe3e2ff',
          text: 'f) Details of the warehouse or storage place in the countries where your goods are being exported',
        },
        {
          kind: 'question',
          id: 'q53f290d',
          text: 'g) Details of the transporter hired for transportation in an event of recall in the country where your goods are transported',
        },
        {
          kind: 'question',
          id: 'q13ac6a9',
          text: 'h) Are the recalled products tested',
        },
        {
          kind: 'question',
          id: 'q6cd8037',
          text: 'i) Once the product is recalled, whether it is destroyed, replaced or reconditioned',
        },
        {
          kind: 'question',
          id: 'qd07427f',
          text: '13. What is the amount of the aggregate indemnity required?',
        },
        {
          kind: 'question',
          id: 'qb91bde9',
          text: 'If above £1,000,000 please indicate limit required and why.',
        },
        {
          kind: 'question',
          id: 'q6aa6eef',
          text: '14. What self insured amount will you carry - please note that a minimum will apply;',
        },
        {
          kind: 'note',
          text: 'NB. (i) The required deductible may be varied by Insurers (ii) The each and every claim “deductible” may be combined with an aggregate deductible during the period.',
        },
        {
          kind: 'note',
          text: 'THE ANSWERS TO QUESTION 15 AND 16 ARE OF THE UTMOST IMPORTANCE AND GREAT CARE SHOULD BE TAKEN TO ANSWER THESE ACCURATELY ONLY AFTER STRINGENT ENQUIRIES: ANY INACCURACY COULD LEAD TO A CLAIM BEING REJECTED AND/OR REPUDIATION OF THE INSURANCE.',
        },
        {
          kind: 'question',
          id: 'q571a35b',
          text: '15 In relation to Products Liability, Products Guarantee, Financial Loss or Products Recall, have any claims been made against the Proposer or any predecessor in business in the past five years?',
        },
        {
          kind: 'question',
          id: 'qc531607',
          text: '(a) Products Liability',
        },
        {
          kind: 'question',
          id: 'q5858be0',
          text: '(b) Products Guarantee',
        },
        {
          kind: 'question',
          id: 'q1f1d205',
          text: '(c) Financial Loss',
        },
        {
          kind: 'question',
          id: 'qd0305be',
          text: '(d) Products Recall',
        },
        {
          kind: 'question',
          id: 'q6996045',
          text: 'If Yes, please give full details including potential amounts involved:',
        },
        {
          kind: 'question',
          id: 'q116e0ac',
          text: '16. Other than any details indicated above, is the Proposer or any predecessor in business, after enquiry, aware of any circumstances which could give rise to a claim? Problems (however minor) with a Product of which the Proposer is aware should be declared',
        },
        {
          kind: 'question',
          id: 'q6996045_2',
          text: 'If Yes, please give full details including potential amounts involved:',
        },
        {
          kind: 'note',
          text: 'NOTICE AND WARNING ABOUT MATERIAL FACTS ON PROPOSAL FORM.',
        },
        {
          kind: 'note',
          text: 'BEFORE COMPLETING THIS PROPOSAL, YOUR SPECIAL ATTENTION IS DRAWN TO THE FACT THAT FAILURE TO DISCLOSE ALL MATERIAL INFORMATION, I.E. INFORMATION WHICH IS LIKELY TO INFLUENCE THE ACCEPTANCE OF THE RISK AND THE TERMS APPLIED, COULD INVALIDATE THE INSURANCE. IF YOU ARE IN ANY DOUBT AS TO WHETHER ANY INFORMATION IS MATERIAL, IT SHOULD BE DISCLOSED.',
        },
        {
          kind: 'note',
          text: 'I/We declare that AFTER FULL ENQUIRY the statements and particulars in this proposal are true and I/we have not mis-stated or suppressed any material facts.',
        },
        {
          kind: 'note',
          text: 'I/We agree that this proposal and accompanying documents or papers shall form the basis of the Contract of Insurance effected hereon.',
        },
        {
          kind: 'note',
          text: 'I/We undertake to inform Insurers of any material alteration to these facts whether occurring before or after completion of the Contract of Insurance.',
        },
        {
          kind: 'question',
          id: 'qc4d3308',
          text: 'SIGNED: On behalf of the Proposer',
        },
        {
          kind: 'sign',
          text: 'POSITION:',
        },
        {
          kind: 'sign',
          text: 'DATE:',
        },
      ],
    },
  ],
  CGL: [
    {
      key: 'datasheet-1',
      title: 'Commercial General Liability – Data Sheet',
      items: [
        {
          kind: 'note',
          text: 'This proposal for insurance will be the basis of any subsequent insurance policy that we issue to you. It is essential that you answer fully and accurately all of the questions contained in this proposal, and that you provide us with any and all additional information relevant to the risk to be insured or our decision as to the acceptance of the risk or the terms upon which it should be accepted. Your failure to comply with this obligation now may result in the rejection of your claim and the avoidance of your policy when a claim is made. If you are in any doubt about the information to be given, please seek the advice and guidance of your insurance advisor or agent. Liability of the company does not commence until the proposal has been accepted and the premium has been received in accordance with the provisions of section 64VB of the insurance act, 1938.',
        },
        {
          kind: 'note',
          text: 'Proposers desiring only Public Liability coverage are not required to fill Section IV. Proposers desiring only Product Liability coverage are not required to fill Section III. Proposers not desiring extensions under Section V and VI are not required to fill those Sections. Some sections of the application will not apply to you. Please mark Not Applicable (N/A) where this is the case. Please attach a separate sheet if space indicated in the proposal from is insufficient.',
        },
        {
          kind: 'question',
          id: 'qb5a9517',
          text: 'Name of the Intermediary:',
        },
        {
          kind: 'heading',
          text: 'Section I: General Information',
        },
        {
          kind: 'question',
          id: 'q458a967',
          text: '1. Name & Registered Address of the Insured (including names of all subsidiaries or affiliated companies to be insured):',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'qe3d72e1',
          text: '2. Website Address:',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'q2e5a809',
          text: '3. Please describe your business operations and activities:',
          prefill: 'business',
        },
        {
          kind: 'question',
          id: 'qcc51405',
          text: '4. Length of time in business:',
        },
        {
          kind: 'question',
          id: 'qe71045e',
          text: '5. Does Insured have a subsidiary, affiliate or representative in the USA? If yes, please provide Name and Addresses of such affiliation:',
        },
        {
          kind: 'question',
          id: 'q4852c4f',
          text: '6. Is Insured currently covered or seeking coverage under any other policies? If so, pls provide details:',
        },
        {
          kind: 'question',
          id: 'q5d681f4',
          text: '7. Name and Registered Address of Additional Insured, if any:',
        },
        {
          kind: 'heading',
          text: 'Section II: Insurance Requirement',
        },
        {
          kind: 'question',
          id: 'q0126071',
          text: '1. Form: [ ] Claims Made [ ] Occurrence Based',
        },
        {
          kind: 'question',
          id: 'q99e449f',
          text: '2. Limits of Insurance (Amount in Indian Rupees):',
        },
        {
          kind: 'table',
          id: 't77c1cfe',
          columns: ['Limit of Liability', 'Any One Event', 'In the Aggregate'],
          rows: [
            'General Aggregate Limit – Premises and Operations',
            'General Aggregate Limit – Transportation Liability Extension',
            'Products/Completed Operations Limit',
            'Employers Liability',
            'Automobiles Liability (Non Owned/Hired) Extension',
          ],
        },
        {
          kind: 'question',
          id: 'q3c42991',
          text: '3. Policy Period:',
          prefill: 'period',
        },
        {
          kind: 'question',
          id: 'q80713a3',
          text: '4. Retrodate (only for Claims Made Form):',
        },
        {
          kind: 'question',
          id: 'qbdc9104',
          text: '5. Territory: [ ] India [ ] Worldwide excluding USA and Canada [ ] Worldwide including USA and Canada',
        },
        {
          kind: 'question',
          id: 'qd886824',
          text: '6. Jurisdiction: [ ] India [ ] Worldwide excluding USA and Canada [ ] Worldwide including USA and Canada',
        },
        {
          kind: 'heading',
          text: 'Section III: General Liability',
        },
        {
          kind: 'heading',
          text: 'A. Premises and Operations:',
        },
        {
          kind: 'question',
          id: 'qc231724',
          text: '1. Please give full description of activities for which cover is required:',
        },
        {
          kind: 'question',
          id: 'q8badb1b',
          text: '2. List all premises to be insured in India and overseas:',
        },
        {
          kind: 'table',
          id: 'tff96beb',
          columns: [
            'Location',
            'Manufacturing Units – No. of locations',
            'Manufacturing Units – Nature of Risk',
            'Warehouses/Godowns/Shops/Depots/Tank Farms/Offices – No. of locations',
            'Warehouses/Godowns/Shops/Depots/Tank Farms/Offices – Nature of Risk',
          ],
          rows: ['India', 'Overseas'],
        },
        {
          kind: 'question',
          id: 'qab1f25f',
          text: '3. Please quantify annual sales turnover of last three years (Amount in Indian Rupees):',
        },
        {
          kind: 'table',
          id: 'tdd470fc',
          columns: ['Year', 'Premises Operations', 'Transportation*'],
          rows: ['Projected', 'Current', 'Last Year'],
        },
        {
          kind: 'note',
          text: '*Pls provide the particulars and mode of transportation of such materials:',
        },
        {
          kind: 'question',
          id: 'qeff1a11',
          text: '4. Please describe in brief surrounding areas and third party property within an approximate radius of 2 kms from each manufacturing unit:',
        },
        {
          kind: 'table',
          id: 'tcaf162c',
          columns: [
            'Manufacturing Unit',
            'Industrial Area',
            'Agricultural Area',
            'Residential Area',
            'Others',
          ],
          rows: ['North', 'East', 'South', 'West'],
        },
        {
          kind: 'question',
          id: 'qc21a594',
          text: '5. Please attach Lay-Out Plans and Risk Inspection Report of the manufacturing units proposed for Insurance:',
        },
        {
          kind: 'question',
          id: 'q703a5f7',
          text: '6. Do you handle or use gases, pressure-storage, explosive, hazardous substances, asbestos, toxic, radioactive materials and hydrocarbons? If so, please give details of their quantity, storage, handling and precautions taken:',
        },
        {
          kind: 'question',
          id: 'qb440c89',
          text: '7. Is there a programme for the prevention of fire, explosion incidents? If so, pls indicate:',
        },
        {
          kind: 'question',
          id: 'q10e3bfd',
          text: '(a). Type of detection and alarm system:',
        },
        {
          kind: 'question',
          id: 'q1963f04',
          text: '(b). Availability of service organisation in case of such incidents (fire brigade, specialists in environmental protection and toxicology):',
        },
        {
          kind: 'question',
          id: 'q8b61c27',
          text: '(c). Provisions made for supply of energy, water etc. in an emergency:',
        },
        {
          kind: 'question',
          id: 'q078556e',
          text: '8. Will you, or your employees, handle or come into contact with any industrial dust of know harmful nature (e.g. asbestos, silica, cotton), radioactive materials, or any other substance harmful to health?',
        },
        {
          kind: 'question',
          id: 'qf1e06bc',
          text: '9. Extensions required:',
        },
        {
          kind: 'question',
          id: 'q9b7dbaa',
          text: '(a). Act of God Perils Extension (viz., Earthquake, Storm, Typhoon, Flood and Inundation etc.):',
        },
        {
          kind: 'question',
          id: 'qdd24d87',
          text: '(b). 72 Hrs Sudden and Accidental Pollution Extension:',
        },
        {
          kind: 'question',
          id: 'qa50c5dd',
          text: '(c). Effluent Discharge Extension:',
        },
        {
          kind: 'question',
          id: 'qfc2f747',
          text: '(i). If yes, what is the length of pipeline from the compound wall of your premises to the disposal point?',
        },
        {
          kind: 'heading',
          text: 'B. Travel of Executives:',
        },
        {
          kind: 'question',
          id: 'q768034b',
          text: '1. Number of Employees that Travel Overseas Annually:',
        },
        {
          kind: 'question',
          id: 'qd7f4558',
          text: '2. Number of travel days per year:',
        },
        {
          kind: 'question',
          id: 'qd1dc558',
          text: '3. Purpose of trips:',
        },
        {
          kind: 'question',
          id: 'qd46e056',
          text: '4. Overseas Travel Destinations:',
        },
        {
          kind: 'heading',
          text: 'C. Advertising Information:',
        },
        {
          kind: 'question',
          id: 'q47972b5',
          text: '1. What percentage of your annual sales is derived directly from your web site?',
        },
        {
          kind: 'question',
          id: 'q5d190ae',
          text: '2. Do you use comparative advertising in your advertisements? If "Yes", was an independent organization consulted on how such comparisons were made?',
        },
        {
          kind: 'question',
          id: 'qac84890',
          text: '3. Is music used in your advertisements? If "Yes", were all the rights secured prior to use?',
        },
        {
          kind: 'question',
          id: 'q33dab1c',
          text: '4. Is the likeness of famous people used in your advertisements?',
        },
        {
          kind: 'question',
          id: 'qfdad762',
          text: '5. Have you ever been sued, or have you sued another, for copyright or trademark infringement?',
        },
        {
          kind: 'question',
          id: 'q916027a',
          text: '6. Besides the information related to your goods, products or services, do you produce any other publications for external use?',
        },
        {
          kind: 'heading',
          text: 'Section IV: Product Liability',
        },
        {
          kind: 'note',
          text: 'Please attach a product brochure or literature or labels or warnings etc. with this form',
        },
        {
          kind: 'heading',
          text: 'A. Products / Completed Operations:',
        },
        {
          kind: 'question',
          id: 'q86b24d4',
          text: '1. Please provide a specific description of products manufactured or supplied:',
        },
        {
          kind: 'question',
          id: 'qc9f81d5',
          text: '2. Please furnish details of products to be considered for insurance:',
        },
        {
          kind: 'table',
          id: 't10f0c51',
          columns: [
            'Products',
            'Principal Components',
            'Annual Units Produced',
            'End Usage/ Intended Customer Use',
            'Expected Life of the Product',
          ],
          rows: [null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qab1f25f_2',
          text: '3. Please quantify annual sales turnover of last three years (Amount in Indian Rupees):',
        },
        {
          kind: 'table',
          id: 't58627de',
          columns: ['Year', 'USA/Canada', 'UK/Europe', 'Rest of the World', 'India'],
          rows: ['Projected', 'Current', 'Last Year'],
        },
        {
          kind: 'question',
          id: 'qcf1be0d',
          text: '4. Do you provide any services or treatment other than sale of products? If yes, pls describe the nature of services and estimated annual turnover:',
        },
        {
          kind: 'question',
          id: 'qd6674ed',
          text: '5. Please furnish particulars of new products to be marketed during the next 12 months:',
        },
        {
          kind: 'question',
          id: 'qf108aaa',
          text: '6. How long have you been exporting to these countries?',
        },
        {
          kind: 'question',
          id: 'q1a35f88',
          text: '(a). USA and Canada:',
        },
        {
          kind: 'question',
          id: 'qc893bc2',
          text: '(b). UK/Europe:',
        },
        {
          kind: 'question',
          id: 'q7f310f4',
          text: '(c). Rest of the World:',
        },
        {
          kind: 'question',
          id: 'qf0c89aa',
          text: '7. Do you manufacture the complete product? If not, what components/parts are purchased by you?',
        },
        {
          kind: 'question',
          id: 'q8422074',
          text: '8. Do you have Research & Development department or Technical Know-how/Collaboration?',
        },
        {
          kind: 'question',
          id: 'qd582679',
          text: '9. Do you retain rights of recovery against manufacturers?',
        },
        {
          kind: 'question',
          id: 'qb9e95cc',
          text: '10. Please specify any products, which are inflammable/explosive, dangerous, radioactive, and harmful to health, poisonous by themselves or any combination with others. If so, please give full details and state what precautions are taken.',
        },
        {
          kind: 'question',
          id: 'q9edff44',
          text: '11. Please furnish details and list of products discontinued or recalled or withdrawn during the last five years.',
        },
        {
          kind: 'question',
          id: 'q19d746c',
          text: '12. Have your products ever been subject to any enquiry or investigation by any Government agency, concerning the efficiency/adequacy or labelling, hazardous contents or safety? If so, please give full details.',
        },
        {
          kind: 'question',
          id: 'q61d1272',
          text: '13. Are any products manufactured and sold under someone else’s label or trademark? If yes, please give full details.',
        },
        {
          kind: 'question',
          id: 'q7c1af07',
          text: '14. Does the Insured’s contract of sale agree to hold distributors harmless?',
        },
        {
          kind: 'question',
          id: 'qa549bc5',
          text: '15. Does the Insured require the name of vendor to be included as a Named Insured? If yes, pls provide the name, address and list of products to be supplied to the vendor:',
        },
        {
          kind: 'question',
          id: 'qbae0303',
          text: '16. Does the vendor undertake final preparation of product?',
        },
        {
          kind: 'heading',
          text: 'B. Quality Control:',
        },
        {
          kind: 'question',
          id: 'qb64a62e',
          text: '1. Give details of checks or examinations or controls including batch control and testing carried out or effected to discover possible defects or errors in products.',
        },
        {
          kind: 'question',
          id: 'qf6e0a50',
          text: '2. Do your products comply with standards like ISI or any other Standards?',
        },
        {
          kind: 'heading',
          text: 'Section V: Employee details',
        },
        {
          kind: 'question',
          id: 'qeb5b058',
          text: '1. Please provide projected details for the next 12 months:',
        },
        {
          kind: 'table',
          id: 't85910ba',
          columns: [
            'Description of Employees*',
            'USA/Canada – No.',
            'USA/Canada – Wage roll',
            'UK/Europe – No.',
            'UK/Europe – Wage roll',
            'Rest of the World – No.',
            'Rest of the World – Wage roll',
            'India – No.',
            'India – Wage roll',
          ],
          rows: [
            'Clerical Staff',
            'Supervisory/Manual',
            'Hazardous Activity**',
            'All other employees',
          ],
        },
        {
          kind: 'note',
          text: '* Fees of working directors not to be included.',
        },
        {
          kind: 'note',
          text: '** Please specify any extra hazardous activities.',
        },
        {
          kind: 'heading',
          text: 'Section VI: Non-Owned and Hired Automobile Liability',
        },
        {
          kind: 'question',
          id: 'qeb5b058_2',
          text: '1. Please provide projected details for the next 12 months:',
        },
        {
          kind: 'table',
          id: 'tc579d6e',
          columns: [
            'Country',
            'Estimated No. of Automobiles Hired',
            'Type Of Vehicle',
            'Frequency of Hire',
            'Duration of a Single Hire',
          ],
          rows: ['USA/Canada/Australia', 'UK/Europe', 'Rest of the World'],
        },
        {
          kind: 'heading',
          text: 'Section VII: Loss Information',
        },
        {
          kind: 'question',
          id: 'q1129f51',
          text: '1. Please enter all claims or losses (regardless of fault and whether or not insured) or any occurrences or incidents, conditions, defects, circumstances or suspected defects, which may give rise to a claim; over the last five years under Public Liability and/or Products Liability (Amount in Indian Rupees):',
        },
        {
          kind: 'table',
          id: 't547136e',
          columns: [
            'Date of Occurrence',
            'Description of Claim',
            'Date of Claim',
            'Amount Paid',
            'Amount Reserved',
            'Claim Status',
          ],
          rows: [null, null, null, null],
        },
        {
          kind: 'heading',
          text: 'Section VII: Prior Insurance',
        },
        {
          kind: 'question',
          id: 'q30ff3b7',
          text: '1. Please provide details of expiring policy:',
        },
        {
          kind: 'table',
          id: 't598b8c2',
          columns: ['Type', 'Insurer', 'Limit of Liability', 'Premium*', 'Deductible'],
          rows: [
            'Public Liability Act',
            'Public Liability',
            'Product Liability',
            'Commercial General Liability',
          ],
        },
        {
          kind: 'note',
          text: '*Premium excluding taxes and ERF contribution.',
        },
        {
          kind: 'heading',
          text: 'Section VIII: Other Information (Compulsory)',
        },
        {
          kind: 'question',
          id: 'q39ec183',
          text: '1. PAN CARD Number (10 Digit Number)',
        },
        {
          kind: 'question',
          id: 'q7a51c77',
          text: '2. Sources of funds :',
        },
        {
          kind: 'question',
          id: 'q5a871bf',
          text: 'Salary',
        },
        {
          kind: 'question',
          id: 'q4ea82c2',
          text: 'Business',
        },
        {
          kind: 'question',
          id: 'qe5c1b06',
          text: 'Other',
        },
        {
          kind: 'question',
          id: 'q98d4dd3',
          text: 'Other (Please Specify)',
        },
        {
          kind: 'heading',
          text: 'Declaration (in respect of all sections)',
        },
        {
          kind: 'note',
          text: 'I / We do hereby solemnly declare and state that all information given above is true to my / our knowledge. In case such information is found at any time in future to be false or misleading or it is found by the insurer that I / We have not disclosed any fact which is material to the assessment of the risk, the insurance cover granted to me / us shall be deemed to be null and void and I / We shall not be entitled to any benefit hereunder.',
        },
        {
          kind: 'note',
          text: 'I/we herby confirm that all premiums have been/will be paid from bonafide sources and no premiums have been/will be paid out of proceeds of crime related to any of the offence listed in Prevention of Money Laundering Act, 2002.',
        },
        {
          kind: 'question',
          id: 'q98761b4',
          text: 'I understand that the Company has the right to call for documents to establish sources of funds.',
        },
        {
          kind: 'note',
          text: 'The insurance company has right to cancel the insurance contract in case I am/ have been found guilty by any competent court of law under any of the statutes, directly or indirectly governing the prevention of money laundering in India.',
        },
        {
          kind: 'sign',
          text: 'Authorised Signatory',
        },
        {
          kind: 'sign',
          text: 'Company Stamp',
        },
        {
          kind: 'sign',
          text: 'Position in Your Company:',
        },
        {
          kind: 'sign',
          text: 'Date:',
        },
        {
          kind: 'sign',
          text: 'Place:',
        },
      ],
    },
    {
      key: 'datasheet-2',
      title: 'Product Guarantee and/or Product Recall',
      items: [
        {
          kind: 'question',
          id: 'qf5e5113',
          text: '(a) Proposer details:-',
        },
        {
          kind: 'question',
          id: 'qd736eb3',
          text: '1. (a) Name(s) or Company(ies) proposed to be insured including any Subsidiary Company(ies):',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'q0908567',
          text: '(b) Principal Address:',
        },
        {
          kind: 'question',
          id: 'q98ed7fc',
          text: '(c) Website Address:',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'q45c654e',
          text: '(d) Date first established:',
        },
        {
          kind: 'question',
          id: 'qad92248',
          text: '2. (a) Profile of the Company (ies) including a full description of the Proposer’s activities:',
        },
        {
          kind: 'question',
          id: 'q0d6d78c',
          text: '(b) Please enclose the following:-',
        },
        {
          kind: 'question',
          id: 'q709b7d6',
          text: '(i) Brochures/Company profile giving details of Proposer, their Products and activities and where applicable their method of working',
        },
        {
          kind: 'question',
          id: 'q80ae316',
          text: '(ii) Financial Statement/Annual Report',
        },
        {
          kind: 'question',
          id: 'qee9ae5d',
          text: '3. (a) List of Products (in general terms) produced or supplied and to which this insurance is to apply:',
        },
        {
          kind: 'table',
          id: 't49506e2',
          columns: ['Nature of Product', 'Approximate Annual Turnover'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q942f96f',
          text: '(b) If your business activities include installation, please state percentage of above Turnover which applies to installation costs. :-',
        },
        {
          kind: 'question',
          id: 'qdfa9f5e',
          text: '4. What is the anticipated failure rate of each Product after handover? (Please state in each case whether this is based on actual experience - please explain how this figure is reached)',
        },
        {
          kind: 'question',
          id: 'q9ce7c0f',
          text: '5a Details of Proposer’s i) average contract size:',
        },
        {
          kind: 'question',
          id: 'qefe878a',
          text: 'i) average contract size:',
        },
        {
          kind: 'question',
          id: 'q84b3aa7',
          text: 'ii) normal Batch Run by monetary value',
        },
        {
          kind: 'question',
          id: 'q5269429',
          text: '5b Details of Proposer’s 3 largest contracts by Turnover in the last three years:',
        },
        {
          kind: 'table',
          id: 't65ded4a',
          columns: ['Client Name & Address', '2022-23', '2023-2024', '2024-2025'],
          rows: [null, null, null],
        },
        {
          kind: 'question',
          id: 'qdd33f6a',
          text: '6. Details of Overseas markets:-',
        },
        {
          kind: 'table',
          id: 't85cdef6',
          columns: ['Product', 'Estimated Annual Value of Exports', 'Country', 'Representation'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qb9b873c',
          text: '7a (i) Where Products are produced and supplied subject to your contract terms and conditions, what limitations as to your liability are imposed - please supply a specimen Contract Wording.',
        },
        {
          kind: 'question',
          id: 'qbf95f83',
          text: '(ii) If your standard Contract Conditions are not used what variations are normally agreed?',
        },
        {
          kind: 'question',
          id: 'qbcd2079',
          text: '7b Will any new type of Product be marketed during the next twelve months? If so, please give details:',
        },
        {
          kind: 'question',
          id: 'qcad5191',
          text: '7c. If Products are manufactured and/or supplied by a Third Party (ies), please give full details including Country of origin and procedure(s) for quality control. Please supply Purchase Conditions and confirm that rights of recovery are maintained against such Third Party(ies)',
        },
        {
          kind: 'question',
          id: 'q8993029',
          text: '8. (a) Details of the Proposer’s quality control procedures:',
        },
        {
          kind: 'question',
          id: 'qa147926',
          text: '8. (b) Has the applicant obtained formal Quality Control Specification, such as:',
        },
        {
          kind: 'question',
          id: 'q8fa84c0',
          text: '(i) ISO 9000?',
        },
        {
          kind: 'question',
          id: 'q8d4442e',
          text: '(ii) BS 5750 ?',
        },
        {
          kind: 'question',
          id: 'q81aaf24',
          text: '(iii) The equivalent to any of the above (Please give details)?',
        },
        {
          kind: 'question',
          id: 'q606f5be',
          text: '8 (c) Please advise if you have the following:',
        },
        {
          kind: 'question',
          id: 'qf7979fb',
          text: '(i) Crisis Management Plan',
        },
        {
          kind: 'question',
          id: 'qb9674f9',
          text: '(ii) Recall Plan',
        },
        {
          kind: 'question',
          id: 'q73a527c',
          text: '(iii) Public Relations Plan',
        },
        {
          kind: 'question',
          id: 'q721216f',
          text: '(iv) Quality Recall Guide Plan',
        },
        {
          kind: 'question',
          id: 'q629ec5b',
          text: '(v) A Research and Development Department (if affirmative, please specify details and qualifications of personal including design team.',
        },
        {
          kind: 'note',
          text: 'NB. If “yes” to the above please send copies with this Application.',
        },
        {
          kind: 'question',
          id: 'qe181340',
          text: '9 (i) Details of records maintained to trace the location of Products:',
        },
        {
          kind: 'question',
          id: 'q4a10bd6',
          text: '(ii) Do the Products carry:-',
        },
        {
          kind: 'question',
          id: 'qc88676b',
          text: '(a) the Proposer’s Company name?',
        },
        {
          kind: 'question',
          id: 'qe24e887',
          text: '(b) the Proposer’s Trade Mark?',
        },
        {
          kind: 'question',
          id: 'q9e3ff55',
          text: '(c) a part number?',
        },
        {
          kind: 'question',
          id: 'qb304f78',
          text: '(d)a production batch number?',
        },
        {
          kind: 'question',
          id: 'q0fdfcd0',
          text: '(iii) How long are records kept?',
        },
        {
          kind: 'question',
          id: 'q62b59bb',
          text: '(iv) Can a product be traced so that both the source and the destination of individual batches be identified?',
        },
        {
          kind: 'question',
          id: 'qbad0909',
          text: '10. Name(s) and position(s) of the Proposer’s organisation empowered to authorise a recall:',
        },
        {
          kind: 'question',
          id: 'q0cd4d3b',
          text: '11. If any of the Proposer’s Products are incorporated into other Products, would the other manufacturer(s) initiate a recall?',
        },
        {
          kind: 'question',
          id: 'q72925db',
          text: '12. Your recall procedure',
        },
        {
          kind: 'question',
          id: 'q738ffb7',
          text: 'a) Do you have a recall coordinator and a recall committee?',
        },
        {
          kind: 'question',
          id: 'q6e7d08b',
          text: 'b) Do you have an effective complaint management?',
        },
        {
          kind: 'question',
          id: 'q3adae99',
          text: 'c) Are the customer complaints, warranty claims, tests and inspection records, repair and service records and product liability claims evaluated?',
        },
        {
          kind: 'question',
          id: 'qfdba7c0',
          text: 'd) In an event of a product recall, what form of communication would be undertaken by the Insured to notify',
        },
        {
          kind: 'question',
          id: 'q5f97153',
          text: 'Radio',
        },
        {
          kind: 'question',
          id: 'qf9a0787',
          text: 'Television',
        },
        {
          kind: 'question',
          id: 'qb2296da',
          text: 'Internet Announcement',
        },
        {
          kind: 'question',
          id: 'qf826985',
          text: 'Printer Advertisement',
        },
        {
          kind: 'question',
          id: 'q0d3530a',
          text: 'Others, please specify',
        },
        {
          kind: 'question',
          id: 'q2201a09',
          text: 'e) Summarise the expenses you would consider would be necessarily incurred in the event of a Recall under the following headings if a batch of products had to be recalled?',
        },
        {
          kind: 'question',
          id: 'q985e503',
          text: 'Newspaper/Magazines/Television/Radio Advertisements',
        },
        {
          kind: 'question',
          id: 'qc96a078',
          text: 'Replacement Costs',
        },
        {
          kind: 'question',
          id: 'qb0e3caa',
          text: 'Any Other Costs',
        },
        {
          kind: 'question',
          id: 'qbe3e2ff',
          text: 'f) Details of the warehouse or storage place in the countries where your goods are being exported',
        },
        {
          kind: 'question',
          id: 'q53f290d',
          text: 'g) Details of the transporter hired for transportation in an event of recall in the country where your goods are transported',
        },
        {
          kind: 'question',
          id: 'q13ac6a9',
          text: 'h) Are the recalled products tested',
        },
        {
          kind: 'question',
          id: 'q6cd8037',
          text: 'i) Once the product is recalled, whether it is destroyed, replaced or reconditioned',
        },
        {
          kind: 'question',
          id: 'qd07427f',
          text: '13. What is the amount of the aggregate indemnity required?',
        },
        {
          kind: 'question',
          id: 'qb91bde9',
          text: 'If above £1,000,000 please indicate limit required and why.',
        },
        {
          kind: 'question',
          id: 'q6aa6eef',
          text: '14. What self insured amount will you carry - please note that a minimum will apply;',
        },
        {
          kind: 'note',
          text: 'NB. (i) The required deductible may be varied by Insurers (ii) The each and every claim “deductible” may be combined with an aggregate deductible during the period.',
        },
        {
          kind: 'note',
          text: 'THE ANSWERS TO QUESTION 15 AND 16 ARE OF THE UTMOST IMPORTANCE AND GREAT CARE SHOULD BE TAKEN TO ANSWER THESE ACCURATELY ONLY AFTER STRINGENT ENQUIRIES: ANY INACCURACY COULD LEAD TO A CLAIM BEING REJECTED AND/OR REPUDIATION OF THE INSURANCE.',
        },
        {
          kind: 'question',
          id: 'q571a35b',
          text: '15 In relation to Products Liability, Products Guarantee, Financial Loss or Products Recall, have any claims been made against the Proposer or any predecessor in business in the past five years?',
        },
        {
          kind: 'question',
          id: 'qc531607',
          text: '(a) Products Liability',
        },
        {
          kind: 'question',
          id: 'q5858be0',
          text: '(b) Products Guarantee',
        },
        {
          kind: 'question',
          id: 'q1f1d205',
          text: '(c) Financial Loss',
        },
        {
          kind: 'question',
          id: 'qd0305be',
          text: '(d) Products Recall',
        },
        {
          kind: 'question',
          id: 'q6996045',
          text: 'If Yes, please give full details including potential amounts involved:',
        },
        {
          kind: 'question',
          id: 'q116e0ac',
          text: '16. Other than any details indicated above, is the Proposer or any predecessor in business, after enquiry, aware of any circumstances which could give rise to a claim? Problems (however minor) with a Product of which the Proposer is aware should be declared',
        },
        {
          kind: 'question',
          id: 'q6996045_2',
          text: 'If Yes, please give full details including potential amounts involved:',
        },
        {
          kind: 'note',
          text: 'NOTICE AND WARNING ABOUT MATERIAL FACTS ON PROPOSAL FORM.',
        },
        {
          kind: 'note',
          text: 'BEFORE COMPLETING THIS PROPOSAL, YOUR SPECIAL ATTENTION IS DRAWN TO THE FACT THAT FAILURE TO DISCLOSE ALL MATERIAL INFORMATION, I.E. INFORMATION WHICH IS LIKELY TO INFLUENCE THE ACCEPTANCE OF THE RISK AND THE TERMS APPLIED, COULD INVALIDATE THE INSURANCE. IF YOU ARE IN ANY DOUBT AS TO WHETHER ANY INFORMATION IS MATERIAL, IT SHOULD BE DISCLOSED.',
        },
        {
          kind: 'note',
          text: 'I/We declare that AFTER FULL ENQUIRY the statements and particulars in this proposal are true and I/we have not mis-stated or suppressed any material facts.',
        },
        {
          kind: 'note',
          text: 'I/We agree that this proposal and accompanying documents or papers shall form the basis of the Contract of Insurance effected hereon.',
        },
        {
          kind: 'note',
          text: 'I/We undertake to inform Insurers of any material alteration to these facts whether occurring before or after completion of the Contract of Insurance.',
        },
        {
          kind: 'question',
          id: 'qc4d3308',
          text: 'SIGNED: On behalf of the Proposer',
        },
        {
          kind: 'sign',
          text: 'POSITION:',
        },
        {
          kind: 'sign',
          text: 'DATE:',
        },
      ],
    },
  ],
  DNO: [
    {
      key: 'datasheet',
      title: 'Directors & Officers Liability – Data Sheet',
      items: [
        {
          kind: 'heading',
          text: 'Proposer Details',
        },
        {
          kind: 'question',
          id: 'q56dbe27',
          text: '1. Name of Proposer',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'q03d4ef9',
          text: 'Company Website/URL:',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'q7a43783',
          text: '2. Address of Head Office',
        },
        {
          kind: 'question',
          id: 'q48b2d4a',
          text: '3. Country of Registration:',
        },
        {
          kind: 'question',
          id: 'qc864b37',
          text: '4. Date of incorporation/formation:',
        },
        {
          kind: 'question',
          id: 'qc6bd982',
          text: '5. State the principal business activities of the Proposer and its subsidiaries?',
          prefill: 'business',
        },
        {
          kind: 'question',
          id: 'qf3ff74e',
          text: '6. Limit(s) of Liability & Jurisdiction(s) being requested:',
        },
        {
          kind: 'question',
          id: 'qe391b63',
          text: '7. Give a complete list of all subsidiary companies not listed in the company’s last annual report, including country of registration and percentage owned by Proposer. Please use attachment.',
        },
        {
          kind: 'note',
          text: 'N.B. Hereinafter the Proposer and its subsidiaries shall be known as the “Company.”',
        },
        {
          kind: 'question',
          id: 'q7b6b15f',
          text: '8. During the last twelve months has:',
        },
        {
          kind: 'question',
          id: 'q0631adb',
          text: '(a) the name of the Proposer changed?',
        },
        {
          kind: 'question',
          id: 'q16c3bb7',
          text: '(b) any acquisition or merger occurred involving the Proposer or any subsidiary?',
        },
        {
          kind: 'question',
          id: 'qec24ca0',
          text: '(c) any subsidiary been sold or ceased activities?',
        },
        {
          kind: 'question',
          id: 'q4a4be0b',
          text: '(d) the Company undergone a Management buy out, Leveraged buy out or the Proposer undergone any other change in capital structure?',
        },
        {
          kind: 'question',
          id: 'q8923430',
          text: 'If “yes” to any of the above please give details.',
        },
        {
          kind: 'question',
          id: 'q6e405b1',
          text: '9. Does the Company or any director or officer have Directors & Officers Liability Insurance currently in force?',
        },
        {
          kind: 'question',
          id: 'q9a2efe3',
          text: 'If “yes” please state:',
        },
        {
          kind: 'question',
          id: 'q0e4299e',
          text: '(a) Insurer:',
        },
        {
          kind: 'question',
          id: 'q550646b',
          text: '(b) Indemnity Limit:',
        },
        {
          kind: 'question',
          id: 'q785bc1f',
          text: '(c) Expiry Date:',
        },
        {
          kind: 'question',
          id: 'qb3c5ede',
          text: '(d) Premium:',
        },
        {
          kind: 'question',
          id: 'qa322976',
          text: '(e) Retention(s):',
        },
        {
          kind: 'question',
          id: 'q6a30517',
          text: '10. Has the Company ever had any Insurer decline a proposal or cancel or refuse to renew a Directors & Officers Liability Insurance?',
        },
        {
          kind: 'question',
          id: 'q0d3a15c',
          text: 'If “yes” please give details.',
        },
        {
          kind: 'question',
          id: 'qa64fb6c',
          text: '11. Is the Proposer publicly traded (equity or debt)?',
        },
        {
          kind: 'question',
          id: 'qb08f465',
          text: '12. Is any subsidiary of the Proposer publicly traded (equity or debt)?',
        },
        {
          kind: 'question',
          id: 'qa71d8dc',
          text: '13 If “yes” to question 11 or 12 then please specify the following for the Proposer and/or any such subsidiary:',
        },
        {
          kind: 'table',
          id: 't39ca229',
          columns: [
            'Name of entity',
            'Country of formation or incorporation',
            'Each country listed',
            'Each securities exchange/ market per country',
            'Type of listing (direct, ADR and level, OTC) and registration number',
            'Percentage of all securities traded and type of security',
          ],
          rows: [null, null, null],
        },
        {
          kind: 'question',
          id: 'q0fdf155',
          text: '14 Please list for the Company:',
        },
        {
          kind: 'question',
          id: 'q71abab6',
          text: '(a) Total number of shareholders:',
        },
        {
          kind: 'question',
          id: 'q6b1f4d3',
          text: '(b) Total number of shares issued:',
        },
        {
          kind: 'question',
          id: 'qdc9cf57',
          text: '(c) Total number of shares (percentage) held by the directors and officers of the Company (both direct and beneficial), combined:',
        },
        {
          kind: 'question',
          id: 'q865054c',
          text: '(d) Total number of shares (percentage) held by institutional investors:',
        },
        {
          kind: 'question',
          id: 'qd4739a1',
          text: '(e) All security holders(including parent/holding company), holding a 5% or more ownership interest in the Proposer, or any subsidiary that is publicly traded, giving the shareholder’s name and the percentage held:',
        },
        {
          kind: 'table',
          id: 't5dbd666',
          columns: ['Name of Holder & Location', 'Entity', 'Percentage of Ownership'],
          rows: [null, null, null],
        },
        {
          kind: 'question',
          id: 'qee09112',
          text: '15. (a) Is the Company considering any acquisition, tender offer, merger, buy-out or other change in equity structure?',
        },
        {
          kind: 'question',
          id: 'qa22665f',
          text: '(b) Is the Company aware of whether any other company or entity is considering an acquisition, tender offer, merger, buy-out or other change in equity structure of which the Proposer or any subsidiary would be a target?',
        },
        {
          kind: 'question',
          id: 'qb7c60ae',
          text: '(c) Is the Company intending either a new public offering of securities (equity or debt), or a change in the listing status of its existing securities, within the next year?',
        },
        {
          kind: 'question',
          id: 'q7c842d8',
          text: 'If “yes” to any of the above, please provide specific details.',
        },
        {
          kind: 'question',
          id: 'q875f3a4',
          text: '16. (a) Have any Directors and / or Executive Officers of the Proposer or of any subsidiary of the Proposer incorporated or domiciled in the United States of America resigned or been replaced in the past 12 months?',
        },
        {
          kind: 'question',
          id: 'q06742d4',
          text: 'If “Yes,” who, title and why?',
        },
        {
          kind: 'question',
          id: 'qde60ca6',
          text: '(b) Is the Company considering a replacement or addition of any Directors and Officers of the Proposer or of any subsidiary of the Proposer incorporated or domiciled in the United States of America?',
        },
        {
          kind: 'question',
          id: 'q06742d4_2',
          text: 'If “Yes,” who, title and why?',
        },
        {
          kind: 'question',
          id: 'q9943320',
          text: '17. Does the Company have an internal Audit Committee?',
        },
        {
          kind: 'question',
          id: 'qfba2485',
          text: 'If yes:',
        },
        {
          kind: 'question',
          id: 'q665ec7e',
          text: '(a) are all members of the internal Audit Committee independent directors?',
        },
        {
          kind: 'question',
          id: 'q01e3097',
          text: '(b) does the audit committee meet more than four times per year?',
        },
        {
          kind: 'question',
          id: 'q85276a4',
          text: '(c) has any member of the internal audit committee resigned or been replaced within the past twelve months?',
        },
        {
          kind: 'question',
          id: 'q1e7dc66',
          text: 'If “yes” to question 17(c), who and why?',
        },
        {
          kind: 'note',
          text: 'Solely for the purposes of this question 17 the term “Independent director(s)” means a person other than an officer of employee of the company who: (1) has not been an employee or officer of the company for at least three years; and (2) is not a partner in, or controlling shareholders of, the Company.',
        },
        {
          kind: 'question',
          id: 'qfe169d6',
          text: '18. (i) Has the Company changed its external auditing firm in the past three years?',
        },
        {
          kind: 'question',
          id: 'q1a6b7fd',
          text: 'If “yes,” why and when?',
        },
        {
          kind: 'question',
          id: 'qf032e7b',
          text: '(ii) Does the Company have any plans to remove or replace its external auditor in the next 12 months?',
        },
        {
          kind: 'question',
          id: 'qeefb09f',
          text: 'If “Yes,” why and to whom?',
        },
        {
          kind: 'question',
          id: 'qfe6dbe1',
          text: '19. (a) Have the Company’s external auditors recommended changes to the revenue recognition or other significant accounting practices in the past 12 months?',
        },
        {
          kind: 'question',
          id: 'q0c563b5',
          text: '(b) Has the Company changed its revenue recognition or other significant accounting practices in the past 12 months?',
        },
        {
          kind: 'question',
          id: 'qf646ae6',
          text: '(c) Has the Company decided that it will change any of its revenue recognition or other significant accounting practices?',
        },
        {
          kind: 'question',
          id: 'q9af9b70',
          text: 'If “yes,” to (a), (b) or (c) please provide specific details.',
        },
        {
          kind: 'question',
          id: 'qb0b6ac2',
          text: '20. Has the Company ever restated its financial results?',
        },
        {
          kind: 'question',
          id: 'q6ed7800',
          text: 'If “yes,” please provide details.',
        },
        {
          kind: 'question',
          id: 'q73c0ded',
          text: '21. Does the Company plan to take a significant one time charge to earnings, or restate earnings, within the next 12 months?',
        },
        {
          kind: 'question',
          id: 'q6ed7800_2',
          text: 'If “yes,” please provide details.',
        },
        {
          kind: 'note',
          text: 'If “yes” to question 21, it is agreed that the proposed policy shall not provide any coverage for loss in connection with any claim, investigation, proceeding or action alleging or arising from such event, unless an endorsement is added to the proposed policy specifically extending coverage to such arising.',
        },
        {
          kind: 'question',
          id: 'qc0ef2b8',
          text: '22. Please provide the total number of employees for the Company, and a breakdown of employees as follows:',
        },
        {
          kind: 'table',
          id: 'tbea638b',
          columns: ['Location', 'Number of employees'],
          rows: [
            'India/Country where the head office of the Proposer is located',
            'Rest of Continental Europe',
            'United Kingdom',
            'USA',
            'Canada',
            'Rest of the World',
            'Total',
          ],
        },
        {
          kind: 'heading',
          text: 'Cover for the United States of America',
        },
        {
          kind: 'note',
          text: 'Please complete questions 23-26 if the Proposer is requesting any coverage for claims brought in the United States of America or claims made elsewhere arising out of the Company’s operations in the United States of America.',
        },
        {
          kind: 'note',
          text: 'If no securities of either the Proposer and any of its subsidiaries are publicly traded in the United States of America, and the Company does not plan to list any securities of the Proposer or any of its subsidiaries in the United States of America within the next 12 months, skip questions 23 and 24.',
        },
        {
          kind: 'question',
          id: 'qe8e85a8',
          text: '23. Does the Company’s internal audit committee structure and/or procedures comply with U.S. statutes, rules or regulations regarding internal audit committees? (i.e. composition, financial background, independence, required meetings, charter, etc.)',
        },
        {
          kind: 'question',
          id: 'qfb0fc8a',
          text: '24. Are the Company’s financial statements required to be consolidated, or reconciled, in accordance with U.S. Generally Accepted Accounting Principles (GAAP)?',
        },
        {
          kind: 'question',
          id: 'q1bbae5c',
          text: 'If “Yes,” to question 24, are the company’s financial statements, generally, in accordance with US GAAP?',
        },
        {
          kind: 'question',
          id: 'qf43f53a',
          text: '25. Is the U.S. SEC or U.S. IRS presently investigation or requesting information from the Company or any director or officer of the Company?',
        },
        {
          kind: 'question',
          id: 'q6ed7800_3',
          text: 'If “yes,” please provide details.',
        },
        {
          kind: 'question',
          id: 'qcfcdaab',
          text: '26. Please state total gross assets in the United States:',
        },
        {
          kind: 'question',
          id: 'qb4edccf',
          text: 'The following questions are to be completed by all applicants.',
        },
        {
          kind: 'heading',
          text: 'Claims Information',
        },
        {
          kind: 'question',
          id: 'q7d15c8d',
          text: '27. Has there been or is there now pending any claim(s) or actions against or investigation(s) of: (i) the Company thereof; and/or (ii) any person proposed for insurance in his or her capacity as a director or officer of any Company?',
        },
        {
          kind: 'question',
          id: 'q6ed7800_4',
          text: 'If “yes,” please provide details.',
        },
        {
          kind: 'question',
          id: 'q7f505a7',
          text: '28. Does any directors or officers of the company, the General Counsel (or equivalent person) of the company and the risk manager of the company have any knowledge or information of any act, error or omission which could reasonably give rise to a claim, investigation or action under the proposed policy, except as follows: (Attach complete details.)',
        },
        {
          kind: 'note',
          text: 'It is agreed that with respect to Questions 27 and 28 above, that if such claim, proceeding, action, knowledge, information or involvement exists, then such claim, proceeding or action and any claim or action arising from such claim, proceeding, action, knowledge, information or involvement is excluded from the proposed coverage.',
        },
        {
          kind: 'heading',
          text: 'Documentation',
        },
        {
          kind: 'question',
          id: 'qabc13cd',
          text: '29. Provide copies of the following for the Company.',
        },
        {
          kind: 'question',
          id: 'qdc07432',
          text: '(a) Latest annual report',
        },
        {
          kind: 'question',
          id: 'qf30bd83',
          text: '(b) Latest interim financial available',
        },
        {
          kind: 'question',
          id: 'q6432922',
          text: '(c) Latest audited financials',
        },
        {
          kind: 'question',
          id: 'q4a65692',
          text: '(d) Any securities registration statements filed with the local government agency during the last 2 years',
        },
        {
          kind: 'question',
          id: 'q76abe06',
          text: '(e) Any other periodic reports which are required to be filed with the local government agency that regulates securities during the last 12 months',
        },
        {
          kind: 'question',
          id: 'qb0cc301',
          text: 'If the Company has any securities (equity or debt) listed or traded in the United States of America, then:',
        },
        {
          kind: 'question',
          id: 'qb7c280e',
          text: '(f) Latest 20-Ffiled with the U.S. Securities and Exchange Commission (U.S. SEC) or similar U.S. state agency or non-U.S. agency',
        },
        {
          kind: 'question',
          id: 'q66379a3',
          text: '(g) All 6-K’s filed with the U.S. SEC (or similar U.S. state agency or non-U.S. agency) within the last year',
        },
        {
          kind: 'question',
          id: 'qb070954',
          text: '(h) All F-1’s or registration statements filed with the U.S. SEC (or similar U.S. state agency or non-US agency) within the last twelve months.',
        },
        {
          kind: 'question',
          id: 'q2b3656d',
          text: '(i) Copies of financial statements certified by the CEO and CFO.',
        },
        {
          kind: 'note',
          text: 'It is agreed that the Proposer will file with the Insurer, as soon as it becomes available, a copy of each registration statement and annual or interim report which the Proposer or any subsidiary may from time to time file with any local or foreign governmental, regulatory body or agency that regulates securities (including but not limited to the US Securities and Exchange Commission).',
        },
        {
          kind: 'heading',
          text: 'Additional Details:',
        },
        {
          kind: 'question',
          id: 'q2ba257e',
          text: 'Nationality:',
        },
        {
          kind: 'question',
          id: 'qacfd3c5',
          text: 'If Non-Indian, please specify Country:',
        },
        {
          kind: 'question',
          id: 'qf7ed04d',
          text: 'Type of Organization',
        },
        {
          kind: 'question',
          id: 'q7f7eafa',
          text: 'Corporations',
        },
        {
          kind: 'question',
          id: 'qd83b13f',
          text: 'Governments',
        },
        {
          kind: 'question',
          id: 'q9132b50',
          text: 'Non Governmental Organizations',
        },
        {
          kind: 'question',
          id: 'qd36c976',
          text: 'Society',
        },
        {
          kind: 'question',
          id: 'q21fcc41',
          text: 'International Organization',
        },
        {
          kind: 'question',
          id: 'q0fa754d',
          text: 'Trust',
        },
        {
          kind: 'question',
          id: 'qffe6867',
          text: 'Partnership',
        },
        {
          kind: 'question',
          id: 'q951e62a',
          text: 'Cooperatives',
        },
        {
          kind: 'question',
          id: 'qb41401b',
          text: 'Section 25 Company',
        },
        {
          kind: 'question',
          id: 'q52a1a34',
          text: 'PAN card number (10 character number):',
        },
        {
          kind: 'question',
          id: 'q31ea900',
          text: 'Sources of funds: Please tick appropriate box',
        },
        {
          kind: 'question',
          id: 'q83f80de',
          text: 'Salary',
        },
        {
          kind: 'question',
          id: 'qd932478',
          text: 'Business',
        },
        {
          kind: 'question',
          id: 'q246fdba',
          text: 'Others',
        },
        {
          kind: 'question',
          id: 'qc23fa69',
          text: 'Others (please specify)',
        },
        {
          kind: 'heading',
          text: 'Declaration:',
        },
        {
          kind: 'question',
          id: 'qe63da8e',
          text: '1. I/we herby confirm that all premiums have been/will be paid from bonafide sources and no premiums have been/will be paid out of proceeds of crime related to any of the offence listed in Prevention of Money Laundering Act, 2002.',
        },
        {
          kind: 'question',
          id: 'q1d7352c',
          text: '2. I understand that the Company has the right to call for documents to establish sources of funds.',
        },
        {
          kind: 'question',
          id: 'q96bb20f',
          text: '3. The insurance company has right to cancel the insurance contract in case I am/ have been found guilty by any competent court of law under any of the statutes, directly or indirectly governing the prevention of money laundering in India.',
        },
        {
          kind: 'note',
          text: 'SIgning this proposal does not bind the proposer to complete this insurance.',
        },
        {
          kind: 'heading',
          text: 'Declaration',
        },
        {
          kind: 'note',
          text: 'I declare on behalf of all insureds, after inquiry, that the statements and particulars in this supplemental proposal are true and no material facts have been misstated or suppressed. I agree that this proposal forms, any attachment, any information submitted therewith and any and all other information supplied or requested, shall form the basis of any Contract of Insurance effected thereon. I further undertake to inform Insurers of any material alteration to any information, statements, representations or facts presented in this proposal form occurring after the date this proposal form is signed and before the inception date of the proposed policy.',
        },
        {
          kind: 'note',
          text: 'A material fact is one which would influence the acceptance or assessment of the risk.',
        },
        {
          kind: 'note',
          text: 'All written statements and materials furnished to the insurer in conjunction with this application are hereby incorporated by reference into this application and made a part hereof.',
        },
        {
          kind: 'note',
          text: 'Signing this proposal does not bind the Proposer to complete this insurance.',
        },
        {
          kind: 'sign',
          text: 'Signed',
        },
        {
          kind: 'question',
          id: 'q6f31cf3',
          text: 'Title CEO or Chairman of the Board of Directors (authorised signatory of the insured)',
        },
        {
          kind: 'sign',
          text: 'Company',
        },
        {
          kind: 'sign',
          text: 'Date',
        },
      ],
    },
  ],
  PI: [
    {
      key: 'datasheet-1',
      title: 'Professional Indemnity – Accountants, Lawyers & Financial Consultants',
      items: [
        {
          kind: 'question',
          id: 'q7171333',
          text: 'Applicable to ACCOUNTANTS/SOLICITORS/LAWYERS/COUNSELS/FINANCIAL CONSULTANTS',
        },
        {
          kind: 'note',
          text: 'This proposal must be signed. All questions must be answered. The completion and signature of this proposal does not bind the proposer or Insurer to complete a contract of Insurance.',
        },
        {
          kind: 'question',
          id: 'q176cd9d',
          text: 'If there is insufficient space to answer questions, please use additional sheets and attach it to this form.',
        },
        {
          kind: 'question',
          id: 'qbdad2b7',
          text: 'The Company does not assume any liabilities until the Proposal has been accepted and premium paid.',
        },
        {
          kind: 'question',
          id: 'qc4cbfae',
          text: '1) Name & Address of Proposer',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'qe335b4e',
          text: '2) When established',
        },
        {
          kind: 'question',
          id: 'qf4951ce',
          text: '3) Full details of work carried on (Please attach brochure, information booklet, etc., if any & specimen copy of contracts entered into)',
        },
        {
          kind: 'question',
          id: 'qbbdf12a',
          text: '4) a) Names in full of all Partners/Directors/Principals',
        },
        {
          kind: 'table',
          id: 't5c5fedb',
          columns: [
            'Name in full',
            'Qualifications in full',
            'Date qualified',
            'How long principal in this practice',
          ],
          rows: [null, null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q9d05dd9',
          text: 'b) Is coverage required in respect of past work for any Partner/Principal who has left, retired or died?',
        },
        {
          kind: 'question',
          id: 'q820af4f',
          text: "If `YES' please give the following",
        },
        {
          kind: 'table',
          id: 't3ce16fe',
          columns: ['Full Name', 'Qualifications', 'How long Principal in this practice'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qd552ef6',
          text: '5) State :',
        },
        {
          kind: 'question',
          id: 'q02ed8d9',
          text: 'a) No. of qualified accountants/lawyers',
        },
        {
          kind: 'question',
          id: 'q4e62319',
          text: 'No. of professionals',
        },
        {
          kind: 'question',
          id: 'q8426ddf',
          text: 'No. of administrative personnel including clerks, typists, office boys, etc.,',
        },
        {
          kind: 'question',
          id: 'qc5341ff',
          text: 'No. of apprentice',
        },
        {
          kind: 'question',
          id: 'q83ec544',
          text: 'b) Total amount of annual wages payable',
        },
        {
          kind: 'question',
          id: 'qaf44b07',
          text: '6) Do you engage persons outside your organisation?',
        },
        {
          kind: 'question',
          id: 'qaba1275',
          text: 'If yes, specify the details of purpose and nature of control exercised by you over them (specimen contract be enclosed).',
        },
        {
          kind: 'question',
          id: 'q64ae040',
          text: '7) Loss record for 5 years :',
        },
        {
          kind: 'table',
          id: 't62ec76a',
          columns: ['Year', 'Cause', 'Kind of Loss', 'Amount of Loss'],
          rows: [null, null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q3e61940',
          text: '8) Have you during the past 12 months dismissed or do you contemplate dismissal of any member of staff on account of any omission, neglect, error or for like (please give full details)',
        },
        {
          kind: 'question',
          id: 'q0fa3e57',
          text: '9) Are you aware of any neglect, omission or error or existence of any circumstances likely to give rise to a claim?',
        },
        {
          kind: 'question',
          id: 'q83972d1',
          text: '10) (a) Annual fees earned during the last five years',
        },
        {
          kind: 'table',
          id: 't78ca3b0',
          columns: ['Year', 'Fee'],
          rows: [null, null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qfc12fcf',
          text: '(b) Estimated fees for the current year',
        },
        {
          kind: 'table',
          id: 't78ca3b0_2',
          columns: ['Year', 'Fee'],
          rows: [null, null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q67a150b',
          text: '11) Previous Insurance history',
        },
        {
          kind: 'question',
          id: 'qb2d24ea',
          text: '12) Limits of Indemnity required : Any One year',
        },
        {
          kind: 'question',
          id: 'qb7d6afa',
          text: '13) Voluntary Excess',
        },
        {
          kind: 'question',
          id: 'q064d8a3',
          text: '14) Period of Insurance Required',
        },
        {
          kind: 'note',
          text: 'I/We hereby declare that the above statement and particulars are true and I/We have not suppressed or misstated any material facts and that at the present time I/We have no reason to anticipate any claim being brought against me/our for any negligent act, error or omission on my/our part and against the company and agree that this declaration shall be the basis of the contract between me/us and the Insurer. I/We hereby declare that all statutory provisions relating to my/our business proposed for insurance are complied with. I/We also agree that the indemnity under the insurance shall not be availed for claims arising out of acts of negligence, error or omission or misconduct committed PRIOR to commencement of this insurance.',
        },
        {
          kind: 'sign',
          text: 'SIGNATURE OF PROPOSER',
        },
        {
          kind: 'sign',
          text: 'Date :',
        },
        {
          kind: 'sign',
          text: 'Place :',
        },
        {
          kind: 'heading',
          text: 'SECTION 41 OF THE INSURANCE ACT 1938',
        },
        {
          kind: 'heading',
          text: 'PROHIBITION OF REBATES',
        },
        {
          kind: 'question',
          id: 'qbf5a313',
          text: '1. No person shall allow or offer to allow either directly or indirectly as an inducement to any person to take out or renew or continue an insurance in respect of any kind or risk relating to lives or property in India any rebate of the whole or part of the commission payable or any rebate of the premium shown on the policy nor shall any person taking out or continuing a policy accept any rebate except such rebate as may be allowed in accordance with the prospectus or tables of the Insurer.',
        },
        {
          kind: 'question',
          id: 'qdbb7545',
          text: '2. Any person making default in complying with the provisions of this Section shall be punishable with fine which may extend to Rs. 500/-.',
        },
      ],
    },
    {
      key: 'datasheet-2',
      title: 'Professional Liability – Other Professions',
      items: [
        {
          kind: 'question',
          id: 'q51712e1',
          text: 'Other than ACCOUNTANTS/SOLICITORS/LAWYERS/COUNSELS/FINANCIAL CONSULTANTS',
        },
        {
          kind: 'note',
          text: 'MISCELLANEOUS PROFESSIONAL LIABILITY INSURANCE IS A “CLAIMS” -MADE AND REPORTED POLICY WHICH APPLIES ONLY TO “CLAIMS” FIRST MADE AND REPORTED DURING THE “POLICY PERIOD”. THE LIMIT OF LIABILITY TO PAY DAMAGES OR SETTLEMENTS WILL BE REDUCED AND MAY BE EXHAUSTED BY “DEFENCE COSTS”, AND “DEFENCE COSTS” WILL BE APPLIED AGAINST THE DEDUCTIBLE AMOUNT. PLEASE READ THE ENTIRE POLICY CAREFULLY.',
        },
        {
          kind: 'note',
          text: 'Please answer all of the following enquiries. If The insurance company (hereinafter referred to as the “Company”) agrees to issue a policy, all of the information which the Applicant provides will become a part of and shall form the basis of any policy issued to the Applicant by the Company and shall be incorporated therein. Any misrepresentation, omission, concealment or incorrect statement of a material fact in this Proposal will be grounds for rescission.',
        },
        {
          kind: 'question',
          id: 'qd773a6e',
          text: 'Please note: The term "Applicant" as used in this Proposal refers to the organization for which coverage is required, its subsidiaries and its directors, officers and employees.',
        },
        {
          kind: 'heading',
          text: 'APPLICANT INFORMATION',
        },
        {
          kind: 'question',
          id: 'q98d11a7',
          text: '1. Name of Applicant:',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'qaf975ea',
          text: '2. Address of Applicant’s principal or registered office:',
        },
        {
          kind: 'question',
          id: 'q135df00',
          text: 'City',
        },
        {
          kind: 'question',
          id: 'q8dd568f',
          text: 'Pin Code',
        },
        {
          kind: 'question',
          id: 'q68582ba',
          text: 'State',
        },
        {
          kind: 'question',
          id: 'q93927b4',
          text: '3. Web site address of Applicant (if applicable):',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'qfd536db',
          text: 'Is the Applicant a:',
        },
        {
          kind: 'question',
          id: 'qba04593',
          text: 'Other (Explain):',
        },
        {
          kind: 'question',
          id: 'qb41d393',
          text: '4. Year Established:',
        },
        {
          kind: 'question',
          id: 'qadfb14e',
          text: 'If less than three (3) years please attach resumes or biographies of all principals.',
        },
        {
          kind: 'heading',
          text: 'PROFESSIONAL SERVICES',
        },
        {
          kind: 'question',
          id: 'qe2678b7',
          text: '5. Please describe in detail the professional services that the Applicant provides for which coverage is required, including services offered by subsidiaries:',
        },
        {
          kind: 'note',
          text: 'Note: Only those services which are listed on the policy as Professional Services shall be made a part of the coverage offered.',
        },
        {
          kind: 'question',
          id: 'q56042bd',
          text: '6. Annual Gross Revenue derived from the professional services described in response to question 5:',
        },
        {
          kind: 'question',
          id: 'q6ff1f92',
          text: '2 Years Ago',
        },
        {
          kind: 'question',
          id: 'q2a0eb25',
          text: 'Last Year',
        },
        {
          kind: 'question',
          id: 'q6de0830',
          text: 'Projected this Year',
        },
        {
          kind: 'question',
          id: 'qa74a8f6',
          text: '7. Does the Applicant wholly or partially own, operate, manage or control any other business and for which coverage is requested?',
        },
        {
          kind: 'question',
          id: 'qa7dd8fc',
          text: 'If yes, provide details below:',
        },
        {
          kind: 'table',
          id: 't0e63876',
          columns: ['NAME', 'LOCATION', 'OWNERSHIP', 'BUSINESS'],
          rows: [null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q91461d1',
          text: '8. Does any regulatory authority license the Applicant?',
        },
        {
          kind: 'question',
          id: 'q2ed526d',
          text: 'If yes, please list the regulatory authority(ies):',
        },
        {
          kind: 'question',
          id: 'qe11a4a4',
          text: '9. Has the Applicant been involved in any mergers, acquisitions or consolidations in the past five (5) years?',
        },
        {
          kind: 'question',
          id: 'q405299f',
          text: 'If yes, please provide full details.',
        },
        {
          kind: 'question',
          id: 'q1ddbf49',
          text: '10. Is the Applicant presently involved in or considering any merger, acquisition or change in control?',
        },
        {
          kind: 'question',
          id: 'q405299f_2',
          text: 'If yes, please provide full details.',
        },
        {
          kind: 'question',
          id: 'q8dcbdad',
          text: '11. Has the Applicant changed its name in the past five (5) years?',
        },
        {
          kind: 'question',
          id: 'q405299f_3',
          text: 'If yes, please provide full details.',
        },
        {
          kind: 'question',
          id: 'qd13fc65',
          text: '12. In the next eighteen (18) months, does the Applicant anticipate any changes in the nature of the professional services described in response to question 5?',
        },
        {
          kind: 'question',
          id: 'q405299f_4',
          text: 'If yes, please provide full details.',
        },
        {
          kind: 'question',
          id: 'q98d60f7',
          text: '13. For each of the following, please check YES or NO. Please attach descriptive documents or brochures.',
        },
        {
          kind: 'heading',
          text: 'SERVICE AGREEMENTS:',
        },
        {
          kind: 'question',
          id: 'q8543995',
          text: 'a. Are contract fees negotiated and agreed to in advance?',
        },
        {
          kind: 'question',
          id: 'q4860060',
          text: 'b. Are written service agreements required for all clients?',
        },
        {
          kind: 'question',
          id: 'q873a8f6',
          text: '(If Yes, attach a sample).',
        },
        {
          kind: 'question',
          id: 'qa9fb5a3',
          text: "c. Have the written service agreements been reviewed by a law firm experienced in the Applicant's field ?",
        },
        {
          kind: 'question',
          id: 'qd93b29f',
          text: 'd. Are all changes to service agreements confirmed in writing?',
        },
        {
          kind: 'question',
          id: 'q294075d',
          text: 'e. Does the Applicant provide warranties or guarantees?',
        },
        {
          kind: 'question',
          id: 'q22d0f01',
          text: 'f. Does the Applicant describe services in a brochure ?',
        },
        {
          kind: 'question',
          id: 'q873a8f6_2',
          text: '(If Yes, attach a sample).',
        },
        {
          kind: 'heading',
          text: 'QUALITY CONTROL:',
        },
        {
          kind: 'question',
          id: 'qe3c4bba',
          text: 'g. Is there a formal procedure for handling client complaints?',
        },
        {
          kind: 'question',
          id: 'q35e1149',
          text: 'h. Is ADR or mediation to resolve complaints part of the service agreement?',
        },
        {
          kind: 'question',
          id: 'q1d2770d',
          text: 'i. Are audits or reviews of service performed by employees conducted?',
        },
        {
          kind: 'question',
          id: 'q7db310b',
          text: 'j. How often?',
        },
        {
          kind: 'question',
          id: 'qcc55561',
          text: 'Other frequency',
        },
        {
          kind: 'question',
          id: 'q10c93cb',
          text: 'k. Does the Applicant ever assume liability for others by contract?',
        },
        {
          kind: 'question',
          id: 'qf720160',
          text: '(If yes, please attach a sample contract)',
        },
        {
          kind: 'heading',
          text: 'PROFESSIONAL CREDENTIALS:',
        },
        {
          kind: 'question',
          id: 'qaedb4bc',
          text: 'l. Do employees hold professional licenses or certification?',
        },
        {
          kind: 'question',
          id: 'q3601070',
          text: 'If Yes, please identify.',
        },
        {
          kind: 'question',
          id: 'q77a5790',
          text: 'm. Does the Applicant pay for continuing education to maintain such professional licenses or certification?',
        },
        {
          kind: 'heading',
          text: 'CLIENT MANAGEMENT',
        },
        {
          kind: 'question',
          id: 'qa6a6fce',
          text: 'n. Are there formal criteria for accepting new clients?',
        },
        {
          kind: 'question',
          id: 'q0e0738f',
          text: 'o. Is there a formal policy for conflict of interest?',
        },
        {
          kind: 'question',
          id: 'q6e050dc',
          text: 'p. Is there a formal policy for client confidentiality?',
        },
        {
          kind: 'question',
          id: 'qdad8298',
          text: 'q. Does the Applicant engage in any other professional activities not listed in question 5 above? (If Yes, attach description or explanation.)',
        },
        {
          kind: 'question',
          id: 'q1a74975',
          text: '14. Where applicable, please attach the following documentation:',
        },
        {
          kind: 'question',
          id: 'q9aa9116',
          text: 'a. Latest audited annual report & accounts',
        },
        {
          kind: 'question',
          id: 'qf74fec5',
          text: 'b. Latest interim report & accounts',
        },
        {
          kind: 'question',
          id: 'q03f83f5',
          text: 'c. Brochures describing services or Products offered',
        },
        {
          kind: 'question',
          id: 'q557a79a',
          text: 'd. Sample service agreements',
        },
        {
          kind: 'heading',
          text: 'PRIOR KNOWLEDGE/WARRANTY',
        },
        {
          kind: 'question',
          id: 'q3f00393',
          text: '15. (a) Has the Applicant, any partner, officer, director, or employee for whom coverage is being requested, ever been censored, fined, or had a professional license suspended or revoked?',
        },
        {
          kind: 'question',
          id: 'q62b5fa9',
          text: '(If yes, provide details.)',
        },
        {
          kind: 'question',
          id: 'q4bb156f',
          text: '(b) Does the Applicant, any partner, officer, director, or employee for whom coverage is being requested, know of any circumstances, acts, errors or omissions that could result in a professional liability claim against the Applicant, or any past or present partner, officer, director, or employee ?',
        },
        {
          kind: 'question',
          id: 'q62b5fa9_2',
          text: '(If yes, provide details.)',
        },
        {
          kind: 'question',
          id: 'qce87a27',
          text: '(c) Has any professional liability claim ever been made against the Applicant or any past or present partner, officer, director, or employee?',
        },
        {
          kind: 'question',
          id: 'q62b5fa9_3',
          text: '(If yes, provide details.)',
        },
        {
          kind: 'question',
          id: 'qa5ae35c',
          text: '(d) Has the Applicant or any of its predecessor organizations in business or any partner, officer, director, or employee for whom coverage is being requested ever had any insurer cancel, refuse to renew or accept only on special terms any professional liability insurance?',
        },
        {
          kind: 'question',
          id: 'q62b5fa9_4',
          text: '(If yes, provide details.)',
        },
        {
          kind: 'question',
          id: 'qd18fdbf',
          text: 'NO COVERAGE SHALL APPLY TO ANY CLAIMS BASED UPON, ARISING FROM OR RELATED TO THE FACTS OR CIRCUMSTANCES DESCRIBED IN THE ANSWERS GIVEN TO QUESTION 15 (a), (b) or (c).',
        },
        {
          kind: 'heading',
          text: 'PRIOR INSURANCE',
        },
        {
          kind: 'question',
          id: 'q5d46461',
          text: '16. List the professional liability insurance purchased by the Applicant for each of the past 3 years.',
        },
        {
          kind: 'table',
          id: 'td9219ef',
          columns: ['INSURER', 'LIMIT OF LIABILITY', 'DEDUCTIBLE', 'PREMIUM', 'POLICY PERIOD'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'heading',
          text: 'SOURCE OF FUND',
        },
        {
          kind: 'question',
          id: 'q329a88c',
          text: 'Salary / Business',
        },
        {
          kind: 'question',
          id: 'qa6ad366',
          text: 'Others (Please specify)',
        },
        {
          kind: 'heading',
          text: 'FRAUD WARNING',
        },
        {
          kind: 'note',
          text: 'This policy shall be voidable at the option of the THE INSURANCE COMPANY in the event of mis-representation, mis-description or non-disclosure of any material particulars by the Applicant. Any person who, knowingly and with intent to defraud the insurance company or any other person, files a proposal for insurance containing any false information, or conceals for the purpose of misleading, Information concerning any fact material thereto, commits a fraudulent insurance act, which will render the policy voidable at the sole discretion of the insurance company and result in a denial of insurance benefits.',
        },
        {
          kind: 'heading',
          text: 'ANTI REBATING WARNING',
        },
        {
          kind: 'note',
          text: 'As per Section 41 of the Insurance Act 1938, as amended, the practice of rebating is prohibited, as follows: No person shall allow or offer to allow, either directly or indirectly, as an inducement to any person to take out or renew or continue an insurance policy in respect of any kind of risk relating to lives or property in India, any rebate of the whole or part of the commission payable or any rebate of the premium shown on the policy, nor shall any person taking out or renewing or continuing a policy accept any rebate, except such rebate as may be allowed in accordance with the published prospectus or tables of the insurer. Any person making default in complying with the provisions of this Section shall be punishable with fine which may extend to Ten Lakhs rupees.',
        },
        {
          kind: 'note',
          text: 'DATA PROTECTION REQUIREMENT (BELOW DECLARATION SHOUBLT BE MENTIONED IN INSURED DECLARATION):',
        },
        {
          kind: 'note',
          text: '“I/We hereby understand, declare, consent and authorize the Company that all details of the policy and financial information, as provided to the Company may be utilized for processing the claim made under the Policy. I/We hereby also understand, declare and consent that the Company shall have right to retain and disseminate the same to any service provider for providing services related to insurance”',
        },
        {
          kind: 'heading',
          text: 'ANTI – MONEY LAUNDERING:',
        },
        {
          kind: 'note',
          text: 'The Company believes in adherence to Anti Money Laundering (AML) guidelines/rules as it aids in ensuring that financial institution like ours are not used as vehicle for money laundering. The policyholder/ nominee are thus bound to provide such information as may be required by the Company for ensuring the adherence of AML guidelines/rules.',
        },
        {
          kind: 'heading',
          text: 'SHARING OF INFORMATION CLAUSE:',
        },
        {
          kind: 'note',
          text: 'The information sought from the insured is strictly for the purpose of policy issuance and policy servicing. This information sought and the details of policy are kept confidential and will not be shared with any external party in any circumstances whatsoever. However, in instances when such information/ details is sought by any governmental bodies / regulatory authorities or when the Company is directed to share such information in accordance with any law/ regulations or direction from any such governmental bodies / regulatory authorities, the Company will be bound to abide to such directions.',
        },
        {
          kind: 'heading',
          text: 'DECLARATION',
        },
        {
          kind: 'question',
          id: 'q4200fb7',
          text: '(To be signed by a partner or director of the Main Applicant)',
        },
        {
          kind: 'note',
          text: 'I/We, the undersigned, declare and acknowledge:',
        },
        {
          kind: 'note',
          text: 'I/We hereby declare that the information given is, to the best of our knowledge and belief, correct and that we are not aware of any circumstances that we have not disclosed to you which might influence your assessment of and willingness to accept the risk.',
        },
        {
          kind: 'note',
          text: 'I/We hereby agree that, if you issue a policy to us, this proposal shall form the basis of, and be incorporated in, such policy.',
        },
        {
          kind: 'note',
          text: 'I/We agree that this declaration and the answers given above shall be the basis of the contract between me/us and the Company and shall be deemed to be incorporated in such contract. And that if any untrue statement be contained therein the said contract shall be absolutely null and void.',
        },
        {
          kind: 'note',
          text: 'I/We undertake to exercise all reasonable and ordinary precaution for the safety as desired and I/We agree to accept the policy in the form issued by the Company subject to the terms exceptions and conditions prescribed therein or endorsed on the policy.',
        },
        {
          kind: 'note',
          text: '“I/We hereby understand, declare, consent and authorize THE INSURANCE COMPANY General Insurance Company Ltd. that financial information, as provided to the Company may be utilized for processing the claim made under the Policy. I/We hereby also understand, declare and consent that the Company shall have right to retain and disseminate the same to any service provider for providing services related to insurance”',
        },
        {
          kind: 'sign',
          text: 'Signed:',
        },
        {
          kind: 'sign',
          text: 'Print Name',
        },
        {
          kind: 'sign',
          text: 'Title:',
        },
        {
          kind: 'sign',
          text: 'Dated:',
        },
        {
          kind: 'heading',
          text: 'Terms and Conditions',
        },
        {
          kind: 'note',
          text: 'Note: The liability of the Company does not commence until the acceptance of the proposal has been formally intimated by the insured and full premium has been realized by the company.',
        },
        {
          kind: 'note',
          text: "We are under no obligation to accept any proposal for insurance. The Applicant agrees that the receipt of the Proposal Form by The insurance company along with the premium payment does not tantamount to the acceptance of the Proposal for insurance by The insurance company and does not result in a concluded contract of insurance. The acceptance of the Proposal for insurance shall be at the Company's sole and absolute discretion and upon full realization of the premium payment. In the event of acceptance of the Proposal for insurance by The insurance company, such acceptance shall be specifically intimated to the Applicant by The insurance company along with the date from which the insurance Cover shall become effective. The insurance company shall not be liable for any claim in respect of an event giving rise to a claim covered under the Policy of Insurance that has occurred prior to policy issuance is not covered under this Policy (Your proposal form will be considered after the insurance company receives premium payment.)",
        },
      ],
    },
  ],
  ENO: [
    {
      key: 'datasheet',
      title: 'Errors & Omissions – Data Sheet',
      items: [
        {
          kind: 'heading',
          text: 'IF A POLICY IS ISSUED, IT WILL BE ON A CLAIMS-MADE BASIS',
        },
        {
          kind: 'note',
          text: 'NOTICE: THE POLICY PROVIDES THAT THE LIMITS OF LIABILITY AVAILABLE TO PAY JUDGEMENTS OR SETTLEMENTS SHALL BE REDUCED BY AMOUNTS INCURRED FOR LEGAL DEFENSE. FURTHER NOTE THAT AMOUNTS INCURRED FOR LEGAL DEFENSE SHALL BE APPLIED AGAINST THE DEDUCTIBLE AMOUNT.',
        },
        {
          kind: 'question',
          id: 'q3cda1b2',
          text: '1. Name of Proposer:',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'q4e0a0e9',
          text: 'Street Address:',
        },
        {
          kind: 'question',
          id: 'q4fe2058',
          text: 'City:',
        },
        {
          kind: 'question',
          id: 'q67a7ba8',
          text: 'Website:',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'qa567c30',
          text: '2. Name of each entity to be included as an insured',
        },
        {
          kind: 'question',
          id: 'qf149e96',
          text: 'How are these entities related to your business ?',
        },
        {
          kind: 'question',
          id: 'q8beecc4',
          text: 'Proposer is:',
        },
        {
          kind: 'question',
          id: 'q2f396dc',
          text: '3. a. Is the proposer firm owned by, controlled by or associated with, or does the proposer firm own or control, any other partnership, corporation or firm?',
        },
        {
          kind: 'question',
          id: 'q5f5bba4',
          text: 'If “yes” please provide the details',
        },
        {
          kind: 'question',
          id: 'qa778b53',
          text: 'b. Are professional services provided to this entity?',
        },
        {
          kind: 'question',
          id: 'q801dc97',
          text: '4. Year full time operation began :',
        },
        {
          kind: 'question',
          id: 'qde09a9f',
          text: '5. Limits of liability desired :',
        },
        {
          kind: 'question',
          id: 'q5f4677b',
          text: 'Rs. each Wrongful Act or series of continuous, repeated or interrelated Wrongful Acts.',
        },
        {
          kind: 'question',
          id: 'qc4ad691',
          text: 'Rs. aggregate.',
        },
        {
          kind: 'question',
          id: 'q3c899eb',
          text: '6. Deductible (each Wrongful Act) :',
        },
        {
          kind: 'question',
          id: 'qfc17868',
          text: '7. Describe in detail the nature of services and/or products provided :',
        },
        {
          kind: 'question',
          id: 'qa5c40c4',
          text: '8. Does proposer engage in any other business or profession other than stated above?',
        },
        {
          kind: 'question',
          id: 'qb2639a9',
          text: 'If yes, please explain',
        },
        {
          kind: 'question',
          id: 'q6006f64',
          text: '9. Indicate the exposure for which you require coverage. (What type of claims may be possible?)',
        },
        {
          kind: 'question',
          id: 'qbaf197c',
          text: '10. Describe the procedures the proposer uses to avoid such losses',
        },
        {
          kind: 'question',
          id: 'q3d4f4e7',
          text: '11. a. Has there been acquisition or merger activity in the past 5 years?',
        },
        {
          kind: 'question',
          id: 'qb2639a9_2',
          text: 'If yes, please explain',
        },
        {
          kind: 'question',
          id: 'qd21717a',
          text: 'If yes, does this company assume all liability past and present of the acquired company?',
        },
        {
          kind: 'question',
          id: 'qcfd62de',
          text: 'b. Are there future acquisitions or mergers planned ?',
        },
        {
          kind: 'question',
          id: 'qb2639a9_3',
          text: 'If yes, please explain',
        },
        {
          kind: 'question',
          id: 'q829f14e',
          text: '12. a. Estimate revenue for the next 12 months.',
        },
        {
          kind: 'question',
          id: 'qdc54aa8',
          text: 'U.S. and Canada (Rs.)',
        },
        {
          kind: 'question',
          id: 'q6ef6fb6',
          text: 'India (Rs.)',
        },
        {
          kind: 'question',
          id: 'q63d5a5b',
          text: 'Foreign (Rs.)',
        },
        {
          kind: 'question',
          id: 'q6772361',
          text: 'b. Show actual revenue and number of clients for the past 3 years.',
        },
        {
          kind: 'table',
          id: 't684ce9a',
          columns: ['Year', 'USA/Canada', 'UK/Europe', 'Rest of the World', 'India'],
          rows: ['Projected', 'Current', 'Last Year'],
        },
        {
          kind: 'question',
          id: 'qd38e1fa',
          text: 'Number of clients for the past 3 years',
        },
        {
          kind: 'table',
          id: 'td16e29c',
          columns: ['Year', 'Number of clients'],
          rows: [null, null, null],
        },
        {
          kind: 'question',
          id: 'qafa7b41',
          text: '13. List your five largest projects during the past three years.',
        },
        {
          kind: 'table',
          id: 't41fb19b',
          columns: ['Client', 'Services Provided for the Client', 'Revenue'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q19e36b7',
          text: '14. What percentage of your business comes from repeat customers ? %',
        },
        {
          kind: 'question',
          id: 'q3ac4572',
          text: '15. What is the average length of time of a contract ?',
        },
        {
          kind: 'question',
          id: 'q7b706fc',
          text: '16. Indicate the percentage of receipts attributed to the following services :',
        },
        {
          kind: 'table',
          id: 't42c6444',
          columns: ['Category', 'Receipts %'],
          rows: [
            'Turnkey Systems',
            'Packaged Software Sales',
            'Custom Software Development',
            'Hardware Sales',
            'Systems Analysis',
            'Software Design',
            'Programming / Maintenance',
            'Data Entry/ Processing',
            'Time Sharing',
            'Other (please specify)',
            'Other receipts %',
            'TOTAL',
          ],
        },
        {
          kind: 'question',
          id: 'q9f2f932',
          text: '17. Identify major software applications and receipts attributable',
        },
        {
          kind: 'table',
          id: 't96f25f8',
          columns: ['Category', 'Receipts %'],
          rows: [
            'Administrative',
            'Accounting/Financial (Non fund Transfer)',
            'Architectural (Model building/projection)',
            'CAD/CAM: Manufacturing/Engineering tools',
            'CASE: Application development tools',
            'Communications: Utilities/Info Services',
            'Data Base Management Systems/4GL',
            'Educational',
            'Fund Transfer',
            'Imaging',
            'LAN/Network Management',
            'Medical Management',
            'Office Automation (Word processing/E-Mail)',
            'Scientific/ Mathematical',
            'Other (please specify)',
            'Other receipts %',
            'TOTAL',
          ],
        },
        {
          kind: 'question',
          id: 'qf07b2e0',
          text: '18. Indicate the market (s) for your products/services',
        },
        {
          kind: 'table',
          id: 't02966ea',
          columns: ['Category', 'Receipts %'],
          rows: [
            'Aerospace',
            'Communications/Transportation',
            'Construction/Mining/Agriculture',
            'Education',
            'Financial Institutions',
            'Government (non military)',
            'Health Care/Medical Services',
            'Home use',
            'Manufacturing/Industrial',
            'Trade: Retail/Wholesale',
            'Other (please specify)',
            'Other receipts %',
            'TOTAL',
          ],
        },
        {
          kind: 'question',
          id: 'q2e1002c',
          text: '19. What percentage of the Proposer Firm’s business involves subcontracting of work to others? %',
        },
        {
          kind: 'question',
          id: 'q6757e1e',
          text: 'If subcontracting exists, please note the purpose',
        },
        {
          kind: 'question',
          id: 'q63aba06',
          text: 'If subcontracting exists do you have a subcontract agreement in writing ?',
        },
        {
          kind: 'question',
          id: 'qff626c5',
          text: '20. Does proposer have a written contract with clients ?',
        },
        {
          kind: 'question',
          id: 'q784485f',
          text: '21. Do the proposer’s contracts contain :',
        },
        {
          kind: 'question',
          id: 'q17d3855',
          text: 'a. Hold harmless or indemnity agreements inuring to the proposer’s benefit ?',
        },
        {
          kind: 'question',
          id: 'qfc95abb',
          text: 'b. Hold harmless or indemnity agreements inuring to the proposer’s client’s benefits?',
        },
        {
          kind: 'question',
          id: 'q16a1a23',
          text: 'c. A specific description of the services proposer will provide to the client',
        },
        {
          kind: 'question',
          id: 'q89e1ab8',
          text: 'd. Guarantees or warranties ?',
        },
        {
          kind: 'question',
          id: 'q210d298',
          text: 'e. Limitation of liabilities ?',
        },
        {
          kind: 'question',
          id: 'qb071f96',
          text: 'f. Exclusion of indirect or consequential losses',
        },
        {
          kind: 'question',
          id: 'q30447d3',
          text: '22. In what professional organizations or trade associations does the proposer hold membership?',
        },
        {
          kind: 'question',
          id: 'q1e28e73',
          text: '23. Briefly explain your product/service development methodology',
        },
        {
          kind: 'question',
          id: 'q7f1971d',
          text: '24. a. Is system design work documented and tested ?',
        },
        {
          kind: 'question',
          id: 'q2d50f50',
          text: 'b. Is documentation retained for the life of the system ?',
        },
        {
          kind: 'question',
          id: 'q58cad53',
          text: 'c. Is a test plan followed for all program modifications ?',
        },
        {
          kind: 'question',
          id: 'qd1ec5a7',
          text: 'd. Are clients required to sign off on pilot tests run prior to regular production?',
        },
        {
          kind: 'question',
          id: 'q5ba95b8',
          text: '25. Do clients have responsibility for determining the accuracy of results ?',
        },
        {
          kind: 'question',
          id: 'q1f3e221',
          text: 'If yes, is this in writing ?',
        },
        {
          kind: 'question',
          id: 'q807e895',
          text: '26. Does the proposer have a contingency plan in writing in the event of computer Failure ?',
        },
        {
          kind: 'question',
          id: 'q64311a9',
          text: '27. Experience of personnel :',
        },
        {
          kind: 'table',
          id: 't5566fef',
          columns: [
            'Personnel',
            'Number of Employees',
            'Average years experience with proposer',
            'Average overall years experience',
          ],
          rows: [
            'Management',
            'Systems Designers',
            'Systems Analysts',
            'Programmers',
            'Operators/Clerical',
            'Other',
            'TOTAL number of employees',
          ],
        },
        {
          kind: 'question',
          id: 'q7f02235',
          text: 'Are training programs provided for the above categories ?',
        },
        {
          kind: 'question',
          id: 'q5f68ac9',
          text: '28. Is similar insurance currently in force ?',
        },
        {
          kind: 'question',
          id: 'q4e6d4f0',
          text: 'If yes, indicate Carrier',
        },
        {
          kind: 'question',
          id: 'q2cf60d9',
          text: 'Expiration date',
        },
        {
          kind: 'question',
          id: 'qf971f2e',
          text: 'How long in force',
        },
        {
          kind: 'question',
          id: 'q55d048c',
          text: 'Limit',
        },
        {
          kind: 'question',
          id: 'q18abbfb',
          text: 'Deductible',
        },
        {
          kind: 'question',
          id: 'q73490d0',
          text: 'Premium',
        },
        {
          kind: 'question',
          id: 'qbe0f2a8',
          text: '29. Have any claims been submitted to the current carrier ?',
        },
        {
          kind: 'question',
          id: 'qd578218',
          text: '30. Has any similar insurance been declined or cancelled ?',
        },
        {
          kind: 'question',
          id: 'qf5f06da',
          text: 'If yes, please attach details',
        },
        {
          kind: 'question',
          id: 'qf60245e',
          text: '31. Does any proposed insured have knowledge or information of any act, error or omission which might reasonably be expected to give rise to a claim ?',
        },
        {
          kind: 'question',
          id: 'q6baba7f',
          text: '32. Attach a list and status of all errors and omissions claims made against any proposed insured during the past five years.',
        },
        {
          kind: 'question',
          id: 'q2c957c2',
          text: 'Errors and omissions claims in the past five years',
        },
        {
          kind: 'question',
          id: 'q43a3d23',
          text: '33. Is commercial general liability insurance currently in force ?',
        },
        {
          kind: 'question',
          id: 'q8512148',
          text: 'If yes, Carrier',
        },
        {
          kind: 'question',
          id: 'q55d048c_2',
          text: 'Limit',
        },
        {
          kind: 'question',
          id: 'q18abbfb_2',
          text: 'Deductible',
        },
        {
          kind: 'heading',
          text: 'Additional Details:',
        },
        {
          kind: 'question',
          id: 'q2ba257e',
          text: 'Nationality:',
        },
        {
          kind: 'question',
          id: 'qacfd3c5',
          text: 'If Non-Indian, please specify Country:',
        },
        {
          kind: 'question',
          id: 'qf7ed04d',
          text: 'Type of Organization',
        },
        {
          kind: 'question',
          id: 'q7f7eafa',
          text: 'Corporations',
        },
        {
          kind: 'question',
          id: 'qd83b13f',
          text: 'Governments',
        },
        {
          kind: 'question',
          id: 'q9132b50',
          text: 'Non Governmental Organizations',
        },
        {
          kind: 'question',
          id: 'qd36c976',
          text: 'Society',
        },
        {
          kind: 'question',
          id: 'q21fcc41',
          text: 'International Organization',
        },
        {
          kind: 'question',
          id: 'q0fa754d',
          text: 'Trust',
        },
        {
          kind: 'question',
          id: 'qffe6867',
          text: 'Partnership',
        },
        {
          kind: 'question',
          id: 'q951e62a',
          text: 'Cooperatives',
        },
        {
          kind: 'question',
          id: 'qb41401b',
          text: 'Section 25 Company',
        },
        {
          kind: 'question',
          id: 'q52a1a34',
          text: 'PAN card number (10 character number):',
        },
        {
          kind: 'question',
          id: 'q31ea900',
          text: 'Sources of funds: Please tick appropriate box',
        },
        {
          kind: 'question',
          id: 'q83f80de',
          text: 'Salary',
        },
        {
          kind: 'question',
          id: 'qd932478',
          text: 'Business',
        },
        {
          kind: 'question',
          id: 'qc23fa69',
          text: 'Others (please specify)',
        },
        {
          kind: 'heading',
          text: 'Declaration:',
        },
        {
          kind: 'question',
          id: 'qe63da8e',
          text: '1. I/we herby confirm that all premiums have been/will be paid from bonafide sources and no premiums have been/will be paid out of proceeds of crime related to any of the offence listed in Prevention of Money Laundering Act, 2002.',
        },
        {
          kind: 'question',
          id: 'q1d7352c',
          text: '2. I understand that the Company has the right to call for documents to establish sources of funds.',
        },
        {
          kind: 'question',
          id: 'q96bb20f',
          text: '3. The insurance company has right to cancel the insurance contract in case I am/ have been found guilty by any competent court of law under any of the statutes, directly or indirectly governing the prevention of money laundering in India.',
        },
        {
          kind: 'question',
          id: 'qcd5959d',
          text: 'In order for us to efficiently process your proposal, please attach the following to your signed proposal:',
        },
        {
          kind: 'question',
          id: 'q9285631',
          text: 'Most recent audited financial statement (i.e. Annual Report)',
        },
        {
          kind: 'question',
          id: 'qe7264db',
          text: 'Descriptive promotional materials (i.e. Advertising brochure)',
        },
        {
          kind: 'question',
          id: 'q24ee303',
          text: 'A copy of a standard service contract or a recent contract issued.',
        },
        {
          kind: 'question',
          id: 'qb409e1f',
          text: 'If the company has been established for three years or less please provide resumes of senior professional staff.',
        },
        {
          kind: 'note',
          text: 'All written statements and materials furnished to the company accepting this proposal (Herein called the Company) in conjunction with this proposal are hereby incorporated by reference into this proposal and made a part hereof.',
        },
        {
          kind: 'note',
          text: 'This proposal does not bind the proposer to buy, or the company to issue the insurance, but it is agreed that this form shall be the basis of the contract should a policy be issued, and it will be attached to and made a part of the policy. The undersigned proposer declares that the statements set forth in this proposal are true. The proposer further declares that if the information supplied on this proposal changes between the date of this proposal and the date the policy is issued, the proposer will immediately notify the company of such changes, and the company may withdraw or modify any outstanding quotations and/or authorisation or agreement to bind the insurance.',
        },
        {
          kind: 'question',
          id: 'qed3216b',
          text: 'Proposer’s Signature',
        },
        {
          kind: 'question',
          id: 'qf9f5b06',
          text: 'Title',
        },
        {
          kind: 'question',
          id: 'q7467bac',
          text: 'Date',
        },
        {
          kind: 'heading',
          text: 'Software Copyright Infringement Supplemental Proposal',
        },
        {
          kind: 'question',
          id: 'q37753d9',
          text: 'Name of Insurance Company to which Proposal is made (herein called the Insurer)',
        },
        {
          kind: 'note',
          text: 'NOTICE: THE ENDORSEMENT PROVIDES THAT THE LIMIT OF LIABILITY AVAILABLE TO PAY JUDGEMENTS OR SETTLEMENTS SHALL BE REDUCED BY AMOUNTS INCURRED FOR LEGAL DEFENSE. FURTHER NOTE THAT AMOUNTS INCURRED FOR LEGAL DEFENSE SHALL BE APPLIED AGAINST THE RETENTION AMOUNT. IF ANY ENDORSEMENT IS ISSUED, THE PROPOSAL WILL BE ATTACHED TO AND BECOME A PART OF POLICY. THEREFORE IT IS NECESSARY THAT ALL QUESTIONS BE ANSWERED ACCURATELY AND COMPLETELY.',
        },
        {
          kind: 'note',
          text: 'IF AN ENDORSEMENT IS ISSUED, IT WILL BE ON A CLAIMS-MADE BASIS',
        },
        {
          kind: 'question',
          id: 'q161fa95',
          text: '1. Do you have written policies and procedures concerning the use of copyrighted software?',
        },
        {
          kind: 'question',
          id: 'q41dc94d',
          text: '(If yes, please attach a copy)',
        },
        {
          kind: 'question',
          id: 'q790be7b',
          text: '2. Do you conduct regular educational seminars, which all employees are required to attend, outlining appropriate software copyright procedures and the risks of infringement?',
        },
        {
          kind: 'question',
          id: 'q0a7e999',
          text: 'If so, how often are these held?',
        },
        {
          kind: 'question',
          id: 'q204900e',
          text: '3. Do you have a person within your organization who is responsible for ensuring that copyright violations do not occur?',
        },
        {
          kind: 'question',
          id: 'qa0f9f01',
          text: '4. Are licenses obtained for all software programs used?',
        },
        {
          kind: 'question',
          id: 'q2683c4a',
          text: '5. On average, how many new software programs do you launch in a year ?',
        },
        {
          kind: 'question',
          id: 'qeb1762d',
          text: 'Of these, how many are custom?',
        },
        {
          kind: 'question',
          id: 'qac05ddf',
          text: 'Prepackaged?',
        },
        {
          kind: 'question',
          id: 'q00bafab',
          text: '6. What percentage of your annual revenue is derived from software or software related products and services?',
        },
        {
          kind: 'question',
          id: 'qa2679d3',
          text: '7. Do you take steps to ensure that new employees do not infringe on former employers software copyrights?',
        },
        {
          kind: 'question',
          id: 'qf46dc95',
          text: '8. Do you take steps to ensure that former employees do not assert copyright claims against the proposer ?',
        },
        {
          kind: 'question',
          id: 'qb79ceff',
          text: '9. During the past 5 years, with respect to any possible or actual copyright claim, have you received any notice or warning, whether written or oral or been involved in any legal action or proceeding?',
        },
        {
          kind: 'question',
          id: 'q05972b0',
          text: '(If yes, attach details)',
        },
        {
          kind: 'question',
          id: 'q15d71de',
          text: '10. Are you aware of any circumstance that could give rise to a copyright claim?',
        },
        {
          kind: 'question',
          id: 'qab04b7a',
          text: 'If yes, provide a detailed description of those circumstances.',
        },
        {
          kind: 'note',
          text: 'It is agreed that if such knowledge or information exists, any claim or action arising therefrom is excluded from this proposed coverage.',
        },
        {
          kind: 'note',
          text: 'THE UNDERSIGNED AUTHORISED REPRESENTATIVE OF THE PROPOSER DECLARES THAT THE STATEMENTS SET FORTH HEREIN ARE TRUE. THE UNDERSIGNED AUTHORISED REPRESENTATIVE AGREES THAT IF THE INFORMATION SUPPLIED ON THIS PROPOSAL CHANGES BETWEEN THE DATE OF THIS PROPOSAL AND THE EFFECTIVE DATE OF THE INSURANCE, HE/SHE (UNDERSIGNED) WILL , IN ORDER FOR THE INFORMATION TO BE ACCURATE ON THE EFFECTIVE DATE OF THE INSURANCE, IMMEDIATELY NOTIFY THE INSURER OF SUCH CHANGES, AND THE INSURER MAY WITHDRAW OR MODIFY ANY OUTSTANDING QUOTATIONS AND/OR AUTHORISATIONS OR AGREEMENTS TO BIND THE INSURANCE. SIGNING OF THIS PROPOSAL DOES NOT BIND THE PROPOSER OR THE INSURER TO COMPLETE THE INSURANCE, BUT IT IS AGREED THAT THIS PROPOSAL SHALL BE THE BASIS OF COVERAGE SHOULD COVERAGE BE GRANTED. COVERAGE, IF GRANTED, WILL BE GRANTED BY MEANS OF AN ENDORSEMENT TO THE INSURANCE POLICY. THIS ENDORSEMENT DOES NOT GRANT AN ADDITIONAL LIMIT OF LIABILITY. THE LIMIT OF LIABILITY FOR THE ENDORSEMENT IS PART OF THE LIMIT OF LIABILITY FOR THE ENTIRE INSURANCE POLICY. DEFENSE COSTS FOR CLAIMS COVERED UNDER THE ENDORSEMENT AND UNDER THE POLICY ARE WITHIN THE LIMIT OF LIABILITY AND ARE APPLICABLE TO THE POLICY RETENTION AMOUNTS. ALL WRITTEN STATEMENTS AND MATERIALS FURNISHED TO THE INSURER IN CONJUCTION WITH THIS PROPOSAL ARE HEREBY INCORPORATED BY REFERENCE INTO THIS PROPOSAL AND MADE A PART HEREOF.',
        },
        {
          kind: 'sign',
          text: 'Authirised Signatory',
        },
        {
          kind: 'sign',
          text: 'Date',
        },
        {
          kind: 'sign',
          text: 'Title',
        },
        {
          kind: 'sign',
          text: 'Date',
        },
      ],
    },
  ],
  CYBER: [
    {
      key: 'requirements',
      title: 'Requirements',
      items: [
        {
          kind: 'question',
          id: 'q48c418f',
          text: 'Following are forms to be filled by the insured:',
        },
        {
          kind: 'heading',
          text: 'Form 1: Cyber - Datasheet',
        },
        {
          kind: 'heading',
          text: 'Form 2: Crime - Datasheet',
        },
        {
          kind: 'heading',
          text: 'Form 3: Cyber - Basic Questionnaire',
        },
        {
          kind: 'heading',
          text: 'Form 4: Cyber - Ransomware Questionnaire',
        },
        {
          kind: 'heading',
          text: 'Form 5: Cyber - Additional Questionnaire',
        },
        {
          kind: 'question',
          id: 'q63336ee',
          text: 'Further queries may receive from insurer',
        },
        {
          kind: 'question',
          id: 'q5f61e53',
          text: 'Following are documents to be provided by the insured:',
        },
        {
          kind: 'question',
          id: 'q8b29317',
          text: 'Business Continuity Management (BCM) Plan',
        },
        {
          kind: 'question',
          id: 'qdf106df',
          text: 'Disaster Recovery (DR) Plan',
        },
        {
          kind: 'question',
          id: 'qd08ec37',
          text: 'IT Policy for Admins & Users',
        },
        {
          kind: 'question',
          id: 'q771f992',
          text: 'Network Security Policy',
        },
        {
          kind: 'question',
          id: 'q6787397',
          text: 'Backup Policy',
        },
        {
          kind: 'note',
          text: 'Audit Completed Certificate if any: For example - ISO/IEC 27001:2022 Information security management systems, ISO 22301:2012 Business Continuity Management systems, NIST (US National Institute of Standards and Technology) Cybersecurity Framework, GDPR, PCI DSS, ISO 9001:2015, HIPPA',
        },
      ],
    },
    {
      key: 'form1',
      title: 'Form 1: Cyber – Data Sheet',
      items: [
        {
          kind: 'note',
          text: 'Note to the Proposer',
        },
        {
          kind: 'note',
          text: 'Signing or completing this proposal does not bind the Proposer, or any individual or entity he or she is representing to complete this insurance.',
        },
        {
          kind: 'note',
          text: 'Please provide by addendum any supplementary information which is material to the response of the questions herein, and/or complete answers to the listed questions if they do not fit in the space provided on the application.',
        },
        {
          kind: 'note',
          text: 'For the purpose of this proposal form, “Proposer” means the entity stated in 1. below and all its subsidiaries to be covered.',
        },
        {
          kind: 'note',
          text: 'All answers should be given as a group response i.e. if any subsidiary company has different responses these should be provide separately on your headed paper.',
        },
        {
          kind: 'heading',
          text: 'Company Information',
        },
        {
          kind: 'question',
          id: 'q962ab66',
          text: '1. Name of Proposer',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'q2663581',
          text: '2. Web site',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'q3308381',
          text: '3. Principal address of Proposer',
        },
        {
          kind: 'question',
          id: 'qbc4103f',
          text: '4. Business Description',
          prefill: 'business',
        },
        {
          kind: 'question',
          id: 'q52d01f0',
          text: '5. Geographical Exposure:',
        },
        {
          kind: 'table',
          id: 't990de7f',
          columns: ['Total Gross Revenue (Local Currency)', 'Prior', 'Current'],
          rows: [
            'Amount',
            'Geographical Split of the Company’s Total Gross Revenue (%)',
            'European Union',
            'United States',
            'Rest of World',
          ],
        },
        {
          kind: 'question',
          id: 'q495cc8e',
          text: '6. Desired Coverage:',
        },
        {
          kind: 'question',
          id: 'q88f1061',
          text: 'Cyber/Privacy Extortion',
        },
        {
          kind: 'question',
          id: 'q93070c8',
          text: 'MultiMedia Liability',
        },
        {
          kind: 'question',
          id: 'q2d185d2',
          text: 'Network Interruption',
        },
        {
          kind: 'question',
          id: 'q7582690',
          text: 'Data Protection Procedures',
        },
        {
          kind: 'question',
          id: 'qd547a61',
          text: 'a) Is there a written data protection policy and privacy policy that applies to the Company?',
        },
        {
          kind: 'question',
          id: 'q67c713e',
          text: 'If “No”, please provide details regarding data protection procedures for the Company',
        },
        {
          kind: 'question',
          id: 'q57e48e2',
          text: 'b) Are all employees provided with a copy and any update of the Company’s data protection policy which they are required to confirm compliance with?',
        },
        {
          kind: 'question',
          id: 'q5b9e48f',
          text: 'If “No” please explain why not:',
        },
        {
          kind: 'question',
          id: 'q61635be',
          text: 'c) When was the Company’s data protection policy last reviewed and by whom?',
        },
        {
          kind: 'question',
          id: 'q2a06626',
          text: 'd) Does the Company’s data protection policy comply with the data protection and privacy legislation applicable to all jurisdiction and Industry standards/requirements, in which the Company operates?',
        },
        {
          kind: 'question',
          id: 'q2117d88',
          text: 'If “No” please provide an explanation regarding non-compliance in all applicable jurisdictions:',
        },
        {
          kind: 'question',
          id: 'qa0b91d1',
          text: 'e) Have the Company’s U.S. Subsidiary(ies) signed-up for, and are they compliant with, the Safe Harbor Program between the United States of America and the European Union?',
        },
        {
          kind: 'question',
          id: 'q9db2c66',
          text: 'If “No” please provide an explanation regarding non-compliance with the Safe Harbor Program:',
        },
        {
          kind: 'question',
          id: 'q5426e25',
          text: 'f) Does the Company employ a Chief Compliance Officer, Data Protection Officer and/or In-house Counsel responsible for data protection related matters?',
        },
        {
          kind: 'question',
          id: 'qb987bc3',
          text: 'If “No” who is responsible for data protection related matters?',
        },
        {
          kind: 'question',
          id: 'qd8ed9ad',
          text: 'Data Access & Recovery',
        },
        {
          kind: 'question',
          id: 'qc6e158f',
          text: 'a) Does the Company use firewalls to prevent unauthorized access connections from external networks and computer systems to internal networks?',
        },
        {
          kind: 'question',
          id: 'q2a88554',
          text: 'If “Yes” are all computer systems, mobile devices and websites Firewalled or have intrusion prevention systems on them?',
        },
        {
          kind: 'question',
          id: 'q9531c89',
          text: 'b) Does the Company use anti-virus protections and procedures on all desktops, e-mail systems and mission critical servers to protect against viruses, worms, spyware and other malware?',
        },
        {
          kind: 'question',
          id: 'qe37d64c',
          text: 'If “Yes,” how often are such protections and procedures updated:',
        },
        {
          kind: 'question',
          id: 'qdb40eae',
          text: 'Other (Please Specify)',
        },
        {
          kind: 'question',
          id: 'q6ebabf2',
          text: 'c) Does the Company have in place procedures to identify and detect network security weaknesses?',
        },
        {
          kind: 'question',
          id: 'qf5af88a',
          text: 'd) Does the Company monitor its network and computer systems for Breaches of Data Security?',
        },
        {
          kind: 'question',
          id: 'q2799703',
          text: 'e) Does the company have physical security controls in place to prohibit and detect unauthorized access to their computer system and data centre?',
        },
        {
          kind: 'question',
          id: 'qdedaba1',
          text: 'f) Does the Company collect, store, maintain or distribute credit card or other sensitive personally identifiable data?',
        },
        {
          kind: 'question',
          id: 'q462194e',
          text: 'Credit Card',
        },
        {
          kind: 'question',
          id: 'q91c9b14',
          text: 'Personally identifiable data',
        },
        {
          kind: 'question',
          id: 'q63835dc',
          text: 'If “Credit Card” is selected above, does the company comply with Payment Card Industry Data Security Standards?',
        },
        {
          kind: 'question',
          id: 'qc060965',
          text: 'If either is selected, is the access to such sensitive data restricted?',
        },
        {
          kind: 'question',
          id: 'qcaf9889',
          text: 'Who has access?',
        },
        {
          kind: 'question',
          id: 'q1e3b5ca',
          text: 'g) Does the Company process payments on behalf of others, including eCommerce transactions?',
        },
        {
          kind: 'question',
          id: 'qeee89fa',
          text: 'If “Yes” please provide the number of clients you process such payments for and an estimated number of transactions per client:',
        },
        {
          kind: 'question',
          id: 'q52b9708',
          text: 'h) Does the Company have encryption requirements for data-in-transit data-at-rest to protect the integrity of Sensitive Data including data on portable media (e.g., laptops, DVD backup tapes, disk drives, USB devices, etc.)?',
        },
        {
          kind: 'question',
          id: 'qc13cf67',
          text: 'If “Yes”, please describe where such encryption is used:',
        },
        {
          kind: 'question',
          id: 'q40b40b4',
          text: 'i) Does the Company have and maintain backup and recovery procedures for all:',
        },
        {
          kind: 'question',
          id: 'qb9089ad',
          text: 'i) mission critical systems?',
        },
        {
          kind: 'question',
          id: 'q71b66f2',
          text: 'ii) data and information assets?',
        },
        {
          kind: 'question',
          id: 'qaf0845e',
          text: 'If “Yes” is it encrypted?',
        },
        {
          kind: 'question',
          id: 'q5b188f5',
          text: 'j) Does the Company perform background checks on all employees and independent consultants?',
        },
        {
          kind: 'question',
          id: 'q9fbf876',
          text: 'k) Does the Company require remote users to be authenticated before being allowed to connect to internal networks and computer systems?',
        },
        {
          kind: 'question',
          id: 'qe97d2f6',
          text: 'Outsourcing Activities',
        },
        {
          kind: 'question',
          id: 'q6bfce83',
          text: 'a) Does the Company outsource any part of its network, computer system or information security functions?',
        },
        {
          kind: 'question',
          id: 'q9a457fe',
          text: 'If “Yes” who is the security outsourced to? And does the Applicant periodically audit the functions of the outsourcer to insure that they follow the Applicant’s security policies?',
        },
        {
          kind: 'question',
          id: 'q5dab0ed',
          text: 'b) Does the Company outsource any data collection and/or data processing?',
        },
        {
          kind: 'question',
          id: 'qf81208c',
          text: 'If Yes”, please provide details of the data collection or data processing functions which are outsourced:',
        },
        {
          kind: 'question',
          id: 'q2757555',
          text: 'c) Does the Company require the entities providing data collection or data processing functions (Outsourcers) to maintain their own data protection liability insurance?',
        },
        {
          kind: 'question',
          id: 'q6305d36',
          text: 'd) Does the Company require indemnification from Outsourcers for any liability attributable to them?',
        },
        {
          kind: 'question',
          id: 'q14c0fb8',
          text: 'e) How does the Company select and manage Outsourcers?',
        },
        {
          kind: 'question',
          id: 'q5b27e61',
          text: 'f) Does the Company require all Outsourcers to comply with the terms of the Company’s data protection policy?',
        },
        {
          kind: 'heading',
          text: 'Claims Information',
        },
        {
          kind: 'question',
          id: 'q9bc6115',
          text: 'a) Has the Company been the subject of any investigation or audit in relation to data protection by a Data Protection Authority or other regulator?',
        },
        {
          kind: 'question',
          id: 'q02872b0',
          text: 'If “Yes”, please provide full details:',
        },
        {
          kind: 'question',
          id: 'qb12507d',
          text: 'b) Has the Company ever been subject to a Data Subject Access Request?',
        },
        {
          kind: 'question',
          id: 'q02872b0_2',
          text: 'If “Yes”, please provide full details:',
        },
        {
          kind: 'question',
          id: 'q7b5d0ed',
          text: 'c) Has the Company ever been subject to an Enforcement Notice by a Data Protection Authority or any other regulator?',
        },
        {
          kind: 'question',
          id: 'q02872b0_3',
          text: 'If “Yes”, please provide full details:',
        },
        {
          kind: 'question',
          id: 'q5c30f39',
          text: 'd) Is the Company after due inquiry aware of any actual or alleged fact or circumstance which may give rise to a claim under this policy?',
        },
        {
          kind: 'heading',
          text: 'Additional Details:',
        },
        {
          kind: 'question',
          id: 'qd38ea98',
          text: 'Nationality:',
        },
        {
          kind: 'question',
          id: 'qc30d0d7',
          text: 'If Non-Indian, please specify Country:',
        },
        {
          kind: 'question',
          id: 'qad57f5f',
          text: 'Type of Organization',
        },
        {
          kind: 'question',
          id: 'qdecddbd',
          text: 'Corporations',
        },
        {
          kind: 'question',
          id: 'qca1d2c0',
          text: 'Governments',
        },
        {
          kind: 'question',
          id: 'qbf0d8cb',
          text: 'Non Governmental Organizations',
        },
        {
          kind: 'question',
          id: 'q7bf7c51',
          text: 'Society',
        },
        {
          kind: 'question',
          id: 'q7f53c05',
          text: 'International Organization',
        },
        {
          kind: 'question',
          id: 'qfe13d1e',
          text: 'Trust',
        },
        {
          kind: 'question',
          id: 'qed4c1f5',
          text: 'Partnership',
        },
        {
          kind: 'question',
          id: 'q9c13e18',
          text: 'Cooperatives',
        },
        {
          kind: 'question',
          id: 'q62e2e07',
          text: 'Section 25 Company',
        },
        {
          kind: 'question',
          id: 'q5b9b2eb',
          text: 'PAN card number (10 character number):',
        },
        {
          kind: 'question',
          id: 'qddf63ac',
          text: 'Sources of funds: Please tick appropriate box',
        },
        {
          kind: 'question',
          id: 'q3c180f4',
          text: 'Salary',
        },
        {
          kind: 'question',
          id: 'qa7a216a',
          text: 'Business',
        },
        {
          kind: 'question',
          id: 'qbb1a8d8',
          text: 'Others (please specify)',
        },
        {
          kind: 'heading',
          text: 'Declaration:',
        },
        {
          kind: 'question',
          id: 'q400ed01',
          text: '1. I/we herby confirm that all premiums have been/will be paid from bonafide sources and no premiums have been/will be paid out of proceeds of crime related to any of the offence listed in Prevention of Money Laundering Act, 2002.',
        },
        {
          kind: 'question',
          id: 'q57b8a14',
          text: '2. I understand that the Company has the right to call for documents to establish sources of funds.',
        },
        {
          kind: 'question',
          id: 'q483f64e',
          text: '3. The insurance company has right to cancel the insurance contract in case I am/ have been found guilty by any competent court of law under any of the statutes, directly or indirectly governing the prevention of money laundering in India.',
        },
        {
          kind: 'note',
          text: 'Signing this proposal does not bind the proposer to complete this insurance.',
        },
        {
          kind: 'heading',
          text: 'Declaration',
        },
        {
          kind: 'note',
          text: 'The undersigned, authorized to sign and bind alone on behalf of the company, hereby declares that the statements and particulars in this Proposal Form are true and no material facts have been misstated or suppressed. A material fact is one that would influence the acceptance or assessment of the risk.',
        },
        {
          kind: 'note',
          text: 'The undersigned agrees that this Proposal Form, and any attachment or any information submitted therewith and any and all other information supplied or requested, shall form the basis of any insurance agreement effected thereon. The undersigned further undertakes to inform the insurer of any material alteration to any information, statements, representations or facts presented in this proposal form, occurring before or after the inception date of the insurance agreement.',
        },
        {
          kind: 'question',
          id: 'q4a6c3fd',
          text: 'This Proposal Form is binding for the company and will form the basis of the data protection insurance policy concluded with the Insurance company.',
        },
        {
          kind: 'question',
          id: 'qbd42de6',
          text: 'This Proposal Form is subject to final approval by the Insurance company',
        },
        {
          kind: 'note',
          text: 'The undersigned confirms to have been fully informed about all coverage details including all applicable sublimits. He/she further confirms to have received, carefully read and understood the standard data protection insurance policy wording.',
        },
        {
          kind: 'question',
          id: 'qce44ecb',
          text: 'Signature:',
        },
        {
          kind: 'sign',
          text: 'Date:',
        },
        {
          kind: 'question',
          id: 'q87e8099',
          text: 'Name:',
        },
        {
          kind: 'question',
          id: 'q2aa0cc4',
          text: 'Title/Function:',
        },
      ],
    },
    {
      key: 'form2',
      title: 'Form 2: Crime – Data Sheet',
      items: [
        {
          kind: 'heading',
          text: 'Proposer Details',
        },
        {
          kind: 'question',
          id: 'q066a8ca',
          text: '1. Name of Proposer:',
          prefill: 'insured',
        },
        {
          kind: 'note',
          text: 'Note: The cover proposed for automatically includes all subsidiaries (and associated companies in which you have retained management control), worldwide, and the answers given in this proposal form should reflect this.',
        },
        {
          kind: 'question',
          id: 'q9f6b1e2',
          text: '2. Address:',
        },
        {
          kind: 'question',
          id: 'q4d3d9f4',
          text: '3. Date of Incorporation:',
        },
        {
          kind: 'question',
          id: 'q82c2d94',
          text: '4. Nature of Operations:',
          prefill: 'business',
        },
        {
          kind: 'question',
          id: 'qc1e498f',
          text: '5. Please list each region you operate in and show in the appropriate column:',
        },
        {
          kind: 'table',
          id: 'tda5b1d8',
          columns: [
            'Region',
            '(i) Annual Turnover',
            '(ii) Number of Locations',
            '(iii) Total Number of Employees',
          ],
          rows: ['India', 'Europe', 'US & Canada', 'Other'],
        },
        {
          kind: 'question',
          id: 'qd0ca90b',
          text: '6. Current Market Value of all Pension and Employee Benefit Plans $',
        },
        {
          kind: 'question',
          id: 'qeb4d040',
          text: '7. (i) Please list all acquisitions and mergers you have made in the past 5 years and indicate the turnover for each acquisition:',
        },
        {
          kind: 'question',
          id: 'q51bab01',
          text: '(ii) Are all recommendations arising from the pre-acquisition due diligence process immediately implemented?',
        },
        {
          kind: 'question',
          id: 'qe827f90',
          text: 'If “no”, please provide details',
        },
        {
          kind: 'question',
          id: 'q52bb6aa',
          text: 'Audit and Corporate Governance',
        },
        {
          kind: 'question',
          id: 'qba1cfb7',
          text: '8. Do External Auditors audit all operations at least annually?',
        },
        {
          kind: 'question',
          id: 'q424148a',
          text: '9. (a) Have all recommendations by External Auditors regarding internal controls been complied with following your last audit?',
        },
        {
          kind: 'question',
          id: 'q81b9ecc',
          text: '(b) If “no”, please provide details',
        },
        {
          kind: 'question',
          id: 'q1bbf5c4',
          text: '10. Is there an Audit Committee which monitors the effectiveness of internal controls and reports directly to the Board?',
        },
        {
          kind: 'question',
          id: 'q26d0fd5',
          text: '11. (a) Do you comply with all provisions of the Combined Code of Corporate Governance relating to Financial Aspects of your business?',
        },
        {
          kind: 'question',
          id: 'q1db4ac1',
          text: '(b) If “no”, please briefly explain reasons for areas of non-compliance.',
        },
        {
          kind: 'question',
          id: 'q92af646',
          text: '12. (a) Do you have an Internal Audit Department?',
        },
        {
          kind: 'question',
          id: 'qab04a41',
          text: '(b) Do they have an established audit cycle for all operations?',
        },
        {
          kind: 'question',
          id: 'q97ba940',
          text: '13. (a) Do you have a Treasury Department?',
        },
        {
          kind: 'question',
          id: 'qb3be350',
          text: '(b) Do they have a procedures manual specifying authority levels for each member of staff?',
        },
        {
          kind: 'question',
          id: 'qf035d82',
          text: '14. Are monthly management reports examined for variances against budget forecasts and such variances investigated?',
        },
        {
          kind: 'question',
          id: 'q0f627fd',
          text: 'Internal Financial Controls',
        },
        {
          kind: 'question',
          id: 'qe468a75',
          text: '15. Are wages/salaries independently checked against personnel records for unusual or excessive payments?',
        },
        {
          kind: 'question',
          id: 'q2ccfa7c',
          text: '16. Are duties segregated so that no individual can control any of the following activities from commencement to completion without referral to others;',
        },
        {
          kind: 'question',
          id: 'qb53e5bd',
          text: '(a) signing cheques or authorising payments (including capital expenditure) above $5,000?',
        },
        {
          kind: 'question',
          id: 'q9df4f9c',
          text: '(b) issuing funds transfer instructions?',
        },
        {
          kind: 'question',
          id: 'q1dddb11',
          text: '(c) amending funds transfer procedures?',
        },
        {
          kind: 'question',
          id: 'q9852ed5',
          text: '(d) opening new bank accounts or amending approved signatory details?',
        },
        {
          kind: 'question',
          id: 'qc11b0ae',
          text: '(e) investment in and custody of securities and valuables (including blank cheques, travellers cheques, bills of exchange etc.)?',
        },
        {
          kind: 'question',
          id: 'q7266cc9',
          text: '(f) refund of monies or return of goods above $5,000?',
        },
        {
          kind: 'question',
          id: 'qdf12b35',
          text: '(g) disbursement of assets or funds of any Pension Plan?',
        },
        {
          kind: 'question',
          id: 'qf86c3df',
          text: '(h) appointing new suppliers or awarding contracts?',
        },
        {
          kind: 'question',
          id: 'q635347b',
          text: '(i) disbursement of loans (including loans to employees) or approving borrowings?',
        },
        {
          kind: 'question',
          id: 'q6643da3',
          text: '17. Is all supporting documentation validated before signing cheques or authorising payments above $5,000?',
        },
        {
          kind: 'question',
          id: 'q72c8912',
          text: '18. Are statements of accounts sent to customers independently of employees receiving payment?',
        },
        {
          kind: 'question',
          id: 'q6fcfef3',
          text: '19. Are bank statements independently reconciled by persons not authorised to deposit/withdraw funds, issue funds transfer instructions or dispatch accounts to customers, at least every 30 days?',
        },
        {
          kind: 'question',
          id: 'q971ec0d',
          text: 'Recruitment Procedures',
        },
        {
          kind: 'question',
          id: 'q2ca7ebb',
          text: '20. When recruiting or promoting employees to positions of trust involving handling of stock, money, financial or treasury functions, do you:',
        },
        {
          kind: 'question',
          id: 'q5f79ebe',
          text: '(a) obtain written references covering, at least, their previous 3 years employment history?',
        },
        {
          kind: 'question',
          id: 'q01afc11',
          text: '(b) undergo a process to ensure their suitability for the position?',
        },
        {
          kind: 'question',
          id: 'q3e26e61',
          text: 'Stock and Physical Security',
        },
        {
          kind: 'question',
          id: 'q21497fb',
          text: '21. Is there controlled access to all locations?',
        },
        {
          kind: 'question',
          id: 'q509a8b0',
          text: '22. Are all premises containing stock, money, securities, precious metals etc. connected to an intruder alarm which is connected to a central station or a police station and are such intruder alarms maintained in proper working order?',
        },
        {
          kind: 'question',
          id: 'q46a7ca4',
          text: '23. Is an independent physical count of stock, raw materials, work in progress and finished goods undertaken at least quarterly and is this count reconciled against stock records?',
        },
        {
          kind: 'question',
          id: 'q4e0c19b',
          text: '24. Is the transfer of money and securities valued above $10,000 made by a security or professional cash carrying company?',
        },
        {
          kind: 'question',
          id: 'qa6951d5',
          text: '25. What is the maximum value of money, securities, precious metals and/or jewellery at any one location:',
        },
        {
          kind: 'question',
          id: 'qfa9d490',
          text: '(a) during business hours? $',
        },
        {
          kind: 'question',
          id: 'qedec1cb',
          text: '(b) outside business hours? $',
        },
        {
          kind: 'question',
          id: 'q0719c46',
          text: '26. What is the maximum value of stock, work-in-progress and raw materials at any one location? $',
        },
        {
          kind: 'question',
          id: 'qf7e698c',
          text: 'Third Parties',
        },
        {
          kind: 'question',
          id: 'qe73cefe',
          text: '27. Do you maintain an approved suppliers list?',
        },
        {
          kind: 'question',
          id: 'qa060003',
          text: '28. Are suppliers and service providers:',
        },
        {
          kind: 'question',
          id: 'q7e03030',
          text: '(a) vetted for competency, financial stability and honesty before being approved?',
        },
        {
          kind: 'question',
          id: 'q377ec8d',
          text: '(b) appointed under written contract?',
        },
        {
          kind: 'question',
          id: 'q3b64d15',
          text: '29. Are procedures in place to assess the suitability of trustees, fiduciaries, administrators or officers of all of your Pension Plans?',
        },
        {
          kind: 'question',
          id: 'q19bc28f',
          text: '30. (a) Do you outsource any normal administrative function to third party service providers?',
        },
        {
          kind: 'question',
          id: 'q882adbd',
          text: 'If “yes”, please detail the services and estimated annual contract values.',
        },
        {
          kind: 'question',
          id: 'q833e69c',
          text: '31. Do you audit outsourcing companies during the term of their contract?',
        },
        {
          kind: 'question',
          id: 'q840e122',
          text: '32. If the outsourcing company operates on your premises are their employees under your daily management control?',
        },
        {
          kind: 'note',
          text: 'Note: Losses caused by employees of organisations to whom normal administrative functions have been outsourced will only be covered if you have: vetted them for competency, financial stability and honesty; appointed them under written contract; and you retain the right to audit them. This applies to our CrimeManager Complete Coverage only.',
        },
        {
          kind: 'question',
          id: 'q8db62d9',
          text: 'Computer Systems / Internet E-Commerce',
        },
        {
          kind: 'question',
          id: 'q30583c5',
          text: '33. Are unique passwords used to give various levels of entry to the computer depending on the users job functions?',
        },
        {
          kind: 'question',
          id: 'q68ec3bc',
          text: '34. Are passwords automatically withdrawn when people leave?',
        },
        {
          kind: 'question',
          id: 'q03848aa',
          text: '35. Are all amendments to programmes approved independently of the persons making the amendments?',
        },
        {
          kind: 'question',
          id: 'q33b85a6',
          text: '36. Are programmes protected to detect unauthorised changes?',
        },
        {
          kind: 'question',
          id: 'qa659477',
          text: '37. Is your computer system protected by virus detection and repair software?',
        },
        {
          kind: 'question',
          id: 'q40522f0',
          text: '38. Which business activities do you utilise the Internet for?',
        },
        {
          kind: 'question',
          id: 'q5116c8f',
          text: 'E-Mail',
        },
        {
          kind: 'question',
          id: 'q64b46c5',
          text: 'Advertising',
        },
        {
          kind: 'question',
          id: 'q3ad7b99',
          text: 'Selling Products',
        },
        {
          kind: 'question',
          id: 'q467ebd5',
          text: 'Hosting Services for Third Parties',
        },
        {
          kind: 'question',
          id: 'q4cbb933',
          text: 'Other',
        },
        {
          kind: 'question',
          id: 'qe634d9c',
          text: 'Other (please specify)',
        },
        {
          kind: 'question',
          id: 'q86b198f',
          text: '39. What is the estimated value of e-business revenue in your business? $',
        },
        {
          kind: 'question',
          id: 'q863a3a3',
          text: '40. Please list your Website addresses',
        },
        {
          kind: 'question',
          id: 'qe83ab7e',
          text: 'Fund Transfers',
        },
        {
          kind: 'question',
          id: 'qe215be9',
          text: '“Fund Transfers” means any instructions (other than cheques) given to a Financial Institution to pay or deliver funds.',
        },
        {
          kind: 'question',
          id: 'q7eaed7e',
          text: '41. What is the approximate total annual value of fund transfers?',
        },
        {
          kind: 'question',
          id: 'q8f2ee0a',
          text: 'InterGroup Payments $',
        },
        {
          kind: 'question',
          id: 'q3c42703',
          text: 'External Payments $',
        },
        {
          kind: 'question',
          id: 'q8e96f70',
          text: '42. Please specify which methods are utilised to send fund transfer instructions:',
        },
        {
          kind: 'question',
          id: 'q5bd685c',
          text: 'Type',
        },
        {
          kind: 'question',
          id: 'q536568e',
          text: 'Written',
        },
        {
          kind: 'question',
          id: 'q440b5d5',
          text: 'Electronic',
        },
        {
          kind: 'question',
          id: 'q0e1e798',
          text: 'Telephone',
        },
        {
          kind: 'question',
          id: 'qb326691',
          text: 'Facsimile',
        },
        {
          kind: 'question',
          id: 'q4cbb933_2',
          text: 'Other',
        },
        {
          kind: 'question',
          id: 'q915eaf5',
          text: 'Other type (please specify)',
        },
        {
          kind: 'question',
          id: 'q3517f28',
          text: 'Secured By',
        },
        {
          kind: 'question',
          id: 'q08bd334',
          text: 'Password',
        },
        {
          kind: 'question',
          id: 'qeea9270',
          text: 'Encryption',
        },
        {
          kind: 'question',
          id: 'q828669d',
          text: 'Codeword',
        },
        {
          kind: 'question',
          id: 'qc989a78',
          text: 'Callback',
        },
        {
          kind: 'question',
          id: 'q4cbb933_3',
          text: 'Other',
        },
        {
          kind: 'question',
          id: 'q07fc854',
          text: 'Other security method (please specify)',
        },
        {
          kind: 'question',
          id: 'q81cd2fe',
          text: '43. Are all fund transfer instructions subject to a verification and authentication process?',
        },
        {
          kind: 'question',
          id: 'q9e500d8',
          text: '44. Can payment instructions only be made to accounts which are pre-determined as an approved beneficiary?',
        },
        {
          kind: 'question',
          id: 'qcb80795',
          text: '45. Is the financial institution required to authenticate the instruction in accordance with a specified mandate before payment is released?',
        },
        {
          kind: 'question',
          id: 'q450a695',
          text: 'Plans and Policies',
        },
        {
          kind: 'question',
          id: 'q412f839',
          text: '46. Do you maintain a written crisis management or contingency plan covering procedures following kidnapping or extortion?',
        },
        {
          kind: 'question',
          id: 'q182646f',
          text: '47. Do you maintain a written anti-fraud policy which is distributed throughout your organisation?',
        },
        {
          kind: 'question',
          id: 'qcd13b20',
          text: '48. Do you have a whistleblowing service accessible to all staff?',
        },
        {
          kind: 'question',
          id: 'q0773fe2',
          text: '49. Are special security precautions taken to protect against kidnapping of directors or employees who live in or travel to volatile countries?',
        },
        {
          kind: 'question',
          id: 'q478ad74',
          text: 'Optional Extensions to Cover',
        },
        {
          kind: 'question',
          id: 'q30cca24',
          text: '50. In addition to providing cover for losses arising from Employee Fraud or Dishonesty, CrimeManager Complete also covers damage, destruction or disappearance of money or securities and losses caused by third parties arising from: computer fraud, funds transfer fraud, extortion and kidnap, forgery, fraudulent alteration of a financial instrument, incoming cheque forgery, forged money orders, counterfeit negotiable instruments, and credit card fraud. Do you wish cover to be extended to also include:',
        },
        {
          kind: 'question',
          id: 'q3e69a49',
          text: '(a) Theft (violent and forcible) of property from your premises by third parties?',
        },
        {
          kind: 'question',
          id: 'q8d93036',
          text: '(b) Criminal damage (excluding fire) caused by any person?',
        },
        {
          kind: 'question',
          id: 'qdcb76ec',
          text: 'CrimeManager Complete provides cover for your direct financial loss but please indicate whether you wish this to be extended to include',
        },
        {
          kind: 'question',
          id: 'qd9d6844',
          text: '(c) Contractual penalties incurred as a direct result of insured loss',
        },
        {
          kind: 'question',
          id: 'q2661d8a',
          text: '(d) Interest (prior to date of discovery) which would have been receivable or becomes payable as the direct result of insured loss?',
        },
        {
          kind: 'question',
          id: 'q9e0d9d7',
          text: 'Loss History',
        },
        {
          kind: 'question',
          id: 'q9cc77de',
          text: '51. (a) Please provide brief details of any losses (of a type covered by CrimeManager Complete) sustained during the past five (5) years and before application of any deductible, retention or excess whether insured or not. (Please include date discovered, location, nature of loss and amount).',
        },
        {
          kind: 'question',
          id: 'q9b043a0',
          text: '(b) Please describe what corrective measures were taken to prevent similar losses.',
        },
        {
          kind: 'question',
          id: 'qd6f49ca',
          text: '(c) Have such corrective measures been implemented across all operations?',
        },
        {
          kind: 'question',
          id: 'qc3f479b',
          text: 'If “no” please provide details',
        },
        {
          kind: 'heading',
          text: 'Additional Details:',
        },
        {
          kind: 'question',
          id: 'q1122cf0',
          text: 'Nationality:',
        },
        {
          kind: 'question',
          id: 'q4292944',
          text: 'If Non-Indian, please specify Country:',
        },
        {
          kind: 'question',
          id: 'qa43615b',
          text: 'Type of Organization',
        },
        {
          kind: 'question',
          id: 'q35ad34e',
          text: 'Corporations',
        },
        {
          kind: 'question',
          id: 'q216c92d',
          text: 'Governments',
        },
        {
          kind: 'question',
          id: 'q66aa5b4',
          text: 'Non Governmental Organizations',
        },
        {
          kind: 'question',
          id: 'q41c2dc1',
          text: 'Society',
        },
        {
          kind: 'question',
          id: 'q0760733',
          text: 'International Organization',
        },
        {
          kind: 'question',
          id: 'q49eb4ea',
          text: 'Trust',
        },
        {
          kind: 'question',
          id: 'q1ffb880',
          text: 'Partnership',
        },
        {
          kind: 'question',
          id: 'q31e03f1',
          text: 'Cooperatives',
        },
        {
          kind: 'question',
          id: 'qeada248',
          text: 'Section 25 Company',
        },
        {
          kind: 'question',
          id: 'qa89e14e',
          text: 'PAN card number (10 character number):',
        },
        {
          kind: 'question',
          id: 'qccf73ef',
          text: 'Sources of funds: Please tick appropriate box',
        },
        {
          kind: 'question',
          id: 'q8ce1fc1',
          text: 'Salary',
        },
        {
          kind: 'question',
          id: 'q468bd68',
          text: 'Business',
        },
        {
          kind: 'question',
          id: 'q6d52645',
          text: 'Others (please specify)',
        },
        {
          kind: 'heading',
          text: 'Declaration:',
        },
        {
          kind: 'question',
          id: 'q839acd8',
          text: '1. I/we herby confirm that all premiums have been/will be paid from bonafide sources and no premiums have been/will be paid out of proceeds of crime related to any of the offence listed in Prevention of Money Laundering Act, 2002.',
        },
        {
          kind: 'question',
          id: 'q264020c',
          text: '2. I understand that the Company has the right to call for documents to establish sources of funds.',
        },
        {
          kind: 'question',
          id: 'q5dfbed5',
          text: '3. The insurance company has right to cancel the insurance contract in case I am/ have been found guilty by any competent court of law under any of the statutes, directly or indirectly governing the prevention of money laundering in India.',
        },
        {
          kind: 'note',
          text: 'SIGNING THIS PROPOSAL DOES NOT BIND THE PROPOSER TO COMPLETE THIS INSURANCE',
        },
        {
          kind: 'heading',
          text: 'Declaration',
        },
        {
          kind: 'note',
          text: 'I/We declare that the statements and particulars in this proposal are true and that no material facts have mis-stated or suppressed after enquiry. I agree that this proposal, together with any other information supplied shall form the basis of any contract of insurance effected thereon. I undertake to inform the Insurers of any material alteration to those facts occurring before the completion of the contract of insurance.',
        },
        {
          kind: 'sign',
          text: 'Signed',
        },
        {
          kind: 'question',
          id: 'q8d86b04',
          text: 'Title (to be signed by Partner/Director or Principal or equivalent)',
        },
        {
          kind: 'sign',
          text: 'Company',
        },
        {
          kind: 'sign',
          text: 'Date',
        },
        {
          kind: 'question',
          id: 'q07e47bf',
          text: 'Please enclose with this Proposal Form your current Annual Report & Accounts (or equivalent) for the Proposer.',
        },
        {
          kind: 'heading',
          text: 'Declaration:',
        },
        {
          kind: 'question',
          id: 'q34c8bd6',
          text: 'The content of this form along with product benefits, terms/conditions and exclusions have been clearly explained to me. I/we have understood these and confirm to abide by the policy terms & conditions.',
        },
        {
          kind: 'question',
          id: 'q2c4bced',
          text: 'Signature of the Proposer:',
        },
        {
          kind: 'question',
          id: 'qb8e527d',
          text: 'Name & Signature of agent/intermediary:',
        },
        {
          kind: 'question',
          id: 'q64e763a',
          text: 'Code:',
        },
        {
          kind: 'question',
          id: 'q2d5abde',
          text: 'Vernacular Declaration (Certification in case the proposer has signed in vernacular/thumb print):',
        },
        {
          kind: 'question',
          id: 'q55aafce',
          text: 'The content of this form along with product benefits, terms/conditions and exclusions have been clearly explained by me in vernacular to the proposer who has understood and confirmed the same.',
        },
        {
          kind: 'question',
          id: 'q8640dca',
          text: 'Signature/Thumb impression of the Proposer:',
        },
        {
          kind: 'question',
          id: 'qb8e527d_2',
          text: 'Name & Signature of agent/intermediary:',
        },
      ],
    },
    {
      key: 'form3',
      title: 'Form 3: Cyber – Basic Questionnaire',
      items: [
        {
          kind: 'question',
          id: 'q76b590e',
          text: 'Insured Name:',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'q088de31',
          text: 'Subsidiary Company Details:',
        },
        {
          kind: 'question',
          id: 'qff4273c',
          text: 'Nature of Business Operation:',
          prefill: 'business',
        },
        {
          kind: 'question',
          id: 'q34bf6ad',
          text: 'Website Address:',
          prefill: 'website',
        },
        {
          kind: 'question',
          id: 'q8d86001',
          text: 'Tunrover',
        },
        {
          kind: 'table',
          id: 'tf24bc0a',
          columns: ['Turnover', 'USA & Canada', 'Europe', 'Rest of World'],
          rows: ['Previous Year', 'Current Year', 'Proposed Year'],
        },
        {
          kind: 'table',
          id: 'ta6c721a',
          columns: [
            'PII Data',
            'Number of Unique Record',
            'Number of unique records of US citizens',
            'Number of unique records stored in US data centres',
          ],
          rows: [null, null, null],
        },
        {
          kind: 'table',
          id: 'tc089a91',
          columns: [
            'PCI Data',
            'Number of Unique Record',
            'Number of unique records of US citizens',
            'Number of unique records stored in US data centres',
          ],
          rows: [null, null, null],
        },
        {
          kind: 'table',
          id: 'tb66f01a',
          columns: [
            'PHI Data',
            'Number of Unique Record',
            'Number of unique records of US citizens',
            'Number of unique records stored in US data centres',
          ],
          rows: [null, null, null],
        },
        {
          kind: 'table',
          id: 'te43484d',
          columns: [
            'IP Data',
            'Number of Unique Record',
            'Number of unique records of US citizens',
            'Number of unique records stored in US data centres',
          ],
          rows: ['Public and Private'],
        },
        {
          kind: 'question',
          id: 'q7eebd15',
          text: 'Number of Employee',
        },
        {
          kind: 'question',
          id: 'qd5efb25',
          text: 'Gross Profit',
        },
        {
          kind: 'question',
          id: 'q6b87368',
          text: 'Policy Period – Start Date',
          prefill: 'period',
        },
        {
          kind: 'question',
          id: 'q6976098',
          text: 'Policy Period – End Date',
          prefill: 'period',
        },
        {
          kind: 'question',
          id: 'q01d68e1',
          text: 'Retroactive Date',
        },
        {
          kind: 'question',
          id: 'q1d777ed',
          text: 'Certification Please list all the IT security standards/certification that you have successfully certified along with the scope and share the certificates as well',
        },
        {
          kind: 'question',
          id: 'qa13cbbb',
          text: 'Assessment',
        },
        {
          kind: 'question',
          id: 'q62c552a',
          text: '3. Please arrange for following (in case applicable) o PCI DSS certificate.',
        },
        {
          kind: 'question',
          id: 'qa209fc2',
          text: '4. Do you have Segregation of Network based on Business Function to avoid lateral spread?',
        },
        {
          kind: 'question',
          id: 'qcf873c6',
          text: '5. Please let us know how a typical BCP testing looks like in terms of Role played by different team and the process',
        },
        {
          kind: 'question',
          id: 'qcdb36ab',
          text: '6. List of entities and their description that would get covered. We would need to understand the current structure of the IT-Information security team in terms of Roles, function and reporting and Strength (no of people)',
        },
        {
          kind: 'question',
          id: 'q6023a09',
          text: '7 Please let us know if the IT security principles/policies/infrastructure and the team managing the function is centralized or decentralized. This needs to be in context all the entities (subsidiaries and manufacturing locations and offices including global entities if any) proposed to be covered under the policy',
        },
        {
          kind: 'heading',
          text: 'Compliance',
        },
        {
          kind: 'question',
          id: 'q9d15c7c',
          text: 'a) Have you implemented a procedure to permanently comply with all privacy relevant legislative statutory, regulatory and contractual requirements?',
        },
        {
          kind: 'question',
          id: 'q5a3bbe4',
          text: 'b) Do you have guidelines issued on the retention, storage, handling and disposal of records and information?',
        },
        {
          kind: 'question',
          id: 'q0651b14',
          text: 'c) Have you assigned a responsible person for providing guidance and ensuring awareness of privacy principles (e.g. Data Privacy Officer DPO)?',
        },
        {
          kind: 'question',
          id: 'q0532b09',
          text: 'd) What is the coverage of VAPT? When was the same last conducted? Was Log4shell and such, also included in the vapt scan conducted if not when would the same be conducted?',
        },
        {
          kind: 'heading',
          text: 'Information security aspects of business continuity management',
        },
        {
          kind: 'question',
          id: 'qb1cc94d',
          text: 'a) Have you conducted a Business Impact Analysis (BIA)? When was it last conducted?',
        },
        {
          kind: 'question',
          id: 'q2945f2f',
          text: 'b) Do you have a board approved Business Continuity Management (BCM) plan in place that specifically addresses cyber incidents?',
        },
        {
          kind: 'question',
          id: 'qcf16276',
          text: 'c) Do you test your information security continuity plans (e.g. Business Continuity Management, Disaster Recovery) at least annually?',
        },
        {
          kind: 'question',
          id: 'q24b3817',
          text: 'd) Are your information processing facilities (i.e. cyber systems, services or cyber infrastructure, or physical location housing it) implemented with redundancy?',
        },
        {
          kind: 'question',
          id: 'q1fb9068',
          text: 'e) Please let us know how a typical BCP testing looks like in terms of Role played by different team and the process',
        },
        {
          kind: 'question',
          id: 'qe6d78b9',
          text: 'f) Please explain in details. Please let us know how do you arrive at your RTO and RPO?',
        },
        {
          kind: 'question',
          id: 'q96541a1',
          text: 'g) What is the maximum acceptable outage or also known as RTO (Recovery Time Objective) for cyber systems? Please provide details on the same for critical and non critical systems.',
        },
        {
          kind: 'heading',
          text: 'Information security incident management',
        },
        {
          kind: 'question',
          id: 'qd06a11d',
          text: 'a) Do you have board approved information security incident response plan in place?',
        },
        {
          kind: 'question',
          id: 'qade5a3a',
          text: 'b) Do all your employees and third party providers know the reporting line / escalation procedure for information security events / incidents?',
        },
        {
          kind: 'question',
          id: 'qbecdfce',
          text: 'c) Are employees and contractors required to report any identified information security weakness (not yet an incident or event) in systems or services?',
        },
        {
          kind: 'question',
          id: 'q54d76e1',
          text: 'd) Do you use knowledge gained from analysing and resolving information security incidents to reduce the likelihood or impact of future information security incidents?',
        },
        {
          kind: 'question',
          id: 'q2dd85c8',
          text: 'e) Do you have segregation of network based on Business Function to avoid lateral spread?',
        },
        {
          kind: 'question',
          id: 'q44d099d',
          text: 'f) Are any data centers / networks / services being shared between the entities / subsidiaries to be covered / or even not covered under the policy please explain in detail?',
        },
        {
          kind: 'heading',
          text: 'Supplier relationships',
        },
        {
          kind: 'question',
          id: 'qd4d7558',
          text: 'a) Have you identified and documented all your important suppliers / vendors (including third party service providers)?',
        },
        {
          kind: 'question',
          id: 'q401b97b',
          text: 'b) Do agreements with third party service providers require levels of security commensurate with your own information security standard?',
        },
        {
          kind: 'question',
          id: 'q607b2d3',
          text: 'c) Do you monitor third party service provider / supplier activities for cyber security events to maintain an agreed level of information security?',
        },
        {
          kind: 'heading',
          text: 'System acquisition, development and maintenance',
        },
        {
          kind: 'question',
          id: 'q8a1e7f1',
          text: 'a) Does your web-server encrypt confidential data (e.g. HTTPS)?',
        },
        {
          kind: 'question',
          id: 'qa1ed090',
          text: 'b) Do you test security functionality during the development lifecycle of information systems incl. IT security updates? If the response is no. request you to kindly share some more details on this aspect?',
        },
        {
          kind: 'question',
          id: 'q52709e7',
          text: 'c) Do you consider confidentiality when using operational data for testing to ensure that all sensitive details are protected by removal or modification?',
        },
        {
          kind: 'heading',
          text: 'Communications security',
        },
        {
          kind: 'question',
          id: 'q3499b05',
          text: 'a) Are all internet access points secured by appropriately configured firewalls?',
        },
        {
          kind: 'question',
          id: 'qac87f1e',
          text: 'b) Do you monitor your network and identify information security events?',
        },
        {
          kind: 'question',
          id: 'qe2c0f78',
          text: 'c) Are all internet-accessible systems (e.g. web-, email-servers) segregated from your trusted network (e.g. within a demilitarized zone (DMZ) or at a 3rd party provider)?',
        },
        {
          kind: 'question',
          id: 'qc354fb6',
          text: 'd) Do you encrypt confidential communication (e.g. secure emails with SMIME (Secure Multipurpose Internet Mail Extensions) or SMTP-over-TLS (Simple Mail Transfer Protocol Secure))?',
        },
        {
          kind: 'question',
          id: 'q7faf276',
          text: 'e) Does the organization have network segregation implemented by isolating the demilitarized zone, InterVLAN communications, and Guest VLAN to prevent the movement of an attacker internally in case of a breach? Please explain intervlan security in detail?',
        },
        {
          kind: 'heading',
          text: 'Operations security',
        },
        {
          kind: 'question',
          id: 'q1a99e8b',
          text: 'a) Have you implemented change management procedures for critical systems?',
        },
        {
          kind: 'question',
          id: 'qa8afe05',
          text: 'b) Is the IT-environment for development and testing separated from production IT-environment?',
        },
        {
          kind: 'question',
          id: 'q3345272',
          text: 'c) Do you use malware protection for all web-proxies, email-gateways, workstations and laptops?',
        },
        {
          kind: 'question',
          id: 'q9c65203',
          text: 'd) Besides traditional signature-based detection, does your malware protection use advanced heuristic- and behavioural-based detection mechanisms to protect against new malwares?',
        },
        {
          kind: 'question',
          id: 'q1d6be78',
          text: 'e) Do you produce and regularly review event logs recording user activities, exceptions, faults and information security events (at least from your firewalls and domain controller) ?',
        },
        {
          kind: 'question',
          id: 'qe181aa4',
          text: 'f) Have you implemented a centralized software installation process?',
        },
        {
          kind: 'question',
          id: 'qe2f600e',
          text: 'g) Do you technically or organisationally ensure that employees must not install and, or run unauthorised portable softwares on their workstations? (Please share controls present excluding admin right restrictions being implemented)',
        },
        {
          kind: 'heading',
          text: 'Physical and environmental security',
        },
        {
          kind: 'question',
          id: 'q4f118e4',
          text: 'a) Do you maintain a list of personnel (employees, vendors and visitors) with authorized access to your premises and sensitive security areas?',
        },
        {
          kind: 'heading',
          text: 'Cryptography',
        },
        {
          kind: 'question',
          id: 'q43e5a3a',
          text: 'a) Is all confidential information stored on mobile devices (e.g. smart phones, laptops) fully encrypted? If No, please elaborate.',
        },
        {
          kind: 'question',
          id: 'q7c7c8ef',
          text: 'b) Have you developed and implemented a policy on the use, protection and lifetime of cryptographic keys?',
        },
        {
          kind: 'heading',
          text: 'Access control',
        },
        {
          kind: 'question',
          id: 'q794805a',
          text: 'a) Do you restrict employees and external users privileges on a business-need to know basis (particularly administrative permissions, access to sensitive data e.g. personal data, etc.)?',
        },
        {
          kind: 'question',
          id: 'qfeee8c0',
          text: 'b) Do you have a formal access provisioning process in place for assigning and revoking access rights?',
        },
        {
          kind: 'question',
          id: 'q9f93943',
          text: 'c) Do you prohibit local admin rights on workstations for employees?',
        },
        {
          kind: 'question',
          id: 'q21e77c6',
          text: 'd) Do you review user access rights at least annually?',
        },
        {
          kind: 'question',
          id: 'q03789eb',
          text: 'e) Do you revoke all system access, accounts and associated rights after termination of users (incl. employees, temporary employees, contractors, vendors, etc.)?',
        },
        {
          kind: 'question',
          id: 'qfa28254',
          text: 'f) Have you implemented a password policy enforcing the use of long and complex passwords across your organisation? Long and complex passwords are defined as: eight characters or more; not consisting of words included in dictionaries; free of consecutive identical, all-numeric or all-alphabetic characters.',
        },
        {
          kind: 'question',
          id: 'q63c2096',
          text: 'g) Do you have PIM, PAM solution in place? If yes, please specify details including coverage of the solution being used?',
        },
        {
          kind: 'question',
          id: 'qfef8ff0',
          text: 'h) Is multi factor authentication being used for all the cyber systems & services? If no what is coverage of the same in the organisation?',
        },
        {
          kind: 'question',
          id: 'qf2c21a1',
          text: 'i) Are any of the manufacturing / logistic / generation systems / medical equipments. Either connected or dependant on IT systems which if not working might result in any loss?',
        },
        {
          kind: 'heading',
          text: 'Asset management',
        },
        {
          kind: 'question',
          id: 'q4e7ec07',
          text: 'a) Do you keep an up-to-date inventory of software (incl. operating systems) and hardware assets being used in the organisation?',
        },
        {
          kind: 'question',
          id: 'q0f90a4c',
          text: 'b) Do you classify information, data with regards to confidentiality?',
        },
        {
          kind: 'question',
          id: 'q545562a',
          text: 'c) Are information labelling procedures implemented in accordance with the above information classification scheme?',
        },
        {
          kind: 'question',
          id: 'q7315e56',
          text: 'd) Do you provide guidance on how to handle classified information?',
        },
        {
          kind: 'question',
          id: 'qb169202',
          text: 'e) Do you either restrict access to, or encrypt confidential information stored on removable media like external storage devices (e.g. USB sticks or hard disks)?',
        },
        {
          kind: 'question',
          id: 'q198447e',
          text: 'f) Do you securely dispose media containing sensitive information if it is not used any longer or if it needs to be disposed?',
        },
        {
          kind: 'question',
          id: 'qe214214',
          text: 'g) Do you have a comprehensive Configuration Management Database (CMDB) including: all IT assets, public cloud assets, dependencies, criticality, ownership, software and patch versions? If yes, is it in house or vendor solution - please provide details on the same?',
        },
        {
          kind: 'heading',
          text: 'Human resource security',
        },
        {
          kind: 'question',
          id: 'q177351b',
          text: 'a) Do you provide at least annual education to increase your users (employees and contractors) security awareness and prepare users to be more resilient and vigilant against phishing or cyber attacks?',
        },
        {
          kind: 'question',
          id: 'q9c2f23e',
          text: 'b) Do you have any User Behavioural Analytics tool (i.e. UEBA, etc.) to monitor patterns of human behaviour to detect anomalies from those patterns? Please explain in detail?',
        },
        {
          kind: 'heading',
          text: 'Organization of information security',
        },
        {
          kind: 'question',
          id: 'qfb8f1a7',
          text: 'a) Have you assigned a responsible person for information security (e.g. Chief Information Security Officer "CISO")?',
        },
        {
          kind: 'question',
          id: 'qc5b35a7',
          text: 'b) Do you have an up to date list of authorities and external contacts, which must be informed in case of an information security incident?',
        },
        {
          kind: 'question',
          id: 'q563ef1b',
          text: 'c) Please list all the information security functions that exists (within the organization, via external vendor, MSP) to manage/perform day-to-day security tasks, functions (example: SOC, TI, IR, etc.)',
        },
        {
          kind: 'question',
          id: 'q639ef2f',
          text: 'd) Are any SaaS services being used, or provided? If yes who is responsible for the protection of data stored on the SaaS service? Please name the service provider being used?',
        },
        {
          kind: 'question',
          id: 'q1f5723b',
          text: 'e) Please share future plans / roadmap for improving cyber security architecture including time frames to implement if any?',
        },
        {
          kind: 'heading',
          text: 'Information security policies',
        },
        {
          kind: 'question',
          id: 'qb9c4c5e',
          text: 'a) Have you documented and implemented a board approved information security policy which is corporate-wide and permanently available for all employees and relevant external parties?',
        },
        {
          kind: 'question',
          id: 'qaf7de25',
          text: 'b) Has the organization documented and implemented a board approved cloud security policy to ensure cyber security requirements are catered to when utilizing cloud services for business?',
        },
        {
          kind: 'heading',
          text: 'Technology implementation',
        },
        {
          kind: 'question',
          id: 'q1276be3',
          text: 'a) Please share the update strategy followed in the organisation? Does the organization have a patch management solution to ensure that all critical and high-risk vulnerabilities reported are patched or mitigated within stipulated timeline? For all IT systems and applications to prevent any known vulnerabilities being exploited?',
        },
        {
          kind: 'question',
          id: 'q6c11ac8',
          text: 'b) Does the organization ensure that the default passwords on all computer systems (e.g. routers, etc) are changed to prevent entry in the organizations systems, networks through a brute force attack?',
        },
        {
          kind: 'question',
          id: 'q773e438',
          text: 'c) Does the organisation ensure high availability of business critical cyber infrastructure to ensure business continuity in case of an cyber incident?',
        },
        {
          kind: 'question',
          id: 'qc1a6a0a',
          text: 'd) Please elaborate in details. Does the organization have a Disaster Recovery (DR) site to allow it to continue business-sensitive operations in the event of any disaster? How many data centers does the organisation have? When was the last DR drill conducted?',
        },
        {
          kind: 'question',
          id: 'q41c1b14',
          text: 'e) Does the organization have a dedicated or shared, Security Operations Center (SOC) either inhouse or outsourced that is capable of monitoring, reporting, investigating and recovering from any cyber security incident observed within the organization’s cyber infrastructure?',
        },
        {
          kind: 'question',
          id: 'q9042dc7',
          text: 'f) Does the organization have a Network Access Control (NAC) solution in place to allow the organization to restrict access to resources on their network and to prevent risk to the organization from internet of things (IoT), or weak access permissions, or advanced persistent threats (APT), etc?',
        },
        {
          kind: 'question',
          id: 'q583bdb8',
          text: 'g) Has the organization implemented Deception Tool, or Honeypot solution to divert and detect attackers with no risk to real data, operations, or users?',
        },
        {
          kind: 'question',
          id: 'qb049b2b',
          text: 'h) Has the organization implemented host-based firewall solution on end-user systems and servers to actively identify and mitigate malicious traffic incoming and outgoing from assets?',
        },
        {
          kind: 'question',
          id: 'qfae5203',
          text: 'i) Has the organization implemented an Endpoint threat Detection and Response (EDR) solution on all end point systems and servers to actively monitor and detect security threats based on system behaviour? Such as crowdstrike falcon EDR, etc.',
        },
        {
          kind: 'question',
          id: 'qcff8346',
          text: 'j) Has the organization implemented applications / softwares whitelisting solution on all end point systems and servers to restrict the use of only authorized applications / softwares on the assets? Please share controls present excluding admin right restrictions being implemented',
        },
        {
          kind: 'question',
          id: 'q7d38b2e',
          text: 'k) Has the organization implemented a Intrusion Detection and Prevention (IDS/IPS) solution for network, and host based on all end point systems to detect or prevent any malicious activity on IT assets by monitoring the network traffic?',
        },
        {
          kind: 'question',
          id: 'q44bcb60',
          text: 'l) Has the organization implemented a Data Leakage Prevention (DLP) tool on all end point systems and servers in blocking mode for making sure that end users do not send sensitive or critical information outside the corporate network?',
        },
        {
          kind: 'question',
          id: 'q7951243',
          text: 'm) Does the organization have a Next-Generation Firewall (NGFW) or Unified Threat Management (UTM) solution capable of in-line Deep Packet Inspection (DPI) and an Intrusion Prevention System (IPS) in place to reduce risks arising from network vulnerabilities?',
        },
        {
          kind: 'question',
          id: 'qea60529',
          text: 'n) Does the organization ensure only secured connections like VPN are utilized by remote users to ensure the confidentiality of sensitive information in transit?',
        },
        {
          kind: 'question',
          id: 'q4b5c458',
          text: 'o) Has the organization implemented a Security Incident and Event Management (SIEM) solution for proactively preventing, detecting, analyzing, and responding to security threats that the organization may face in a timely manner? Please provide coverage of the solution being used? Does it cover IT and OT assets?',
        },
        {
          kind: 'question',
          id: 'q9a0d646',
          text: 'p) Has the organization implemented a Database Activity Monitoring (DAM) Solution to detect and prevent malicious behaviour in the database?',
        },
        {
          kind: 'question',
          id: 'q46f2309',
          text: 'q) Has the organization implemented anti-Distributed Denial-of-Service (DDoS) solution to prevent DDoS attacks?',
        },
        {
          kind: 'question',
          id: 'q0b723aa',
          text: 'r) Please elaborate in details. What is the frequency of backup? How are backups taken? Please explain in detail the backup strategy & backup coverage being used in the organisation?',
        },
        {
          kind: 'question',
          id: 'qf02bbba',
          text: 's) Has the organization implemented anti-malware or equivalent protection on end-user devices and servers that are updated / patched as per the vendor’s recommendations to prevent malicious software attacks (e.g. virus, ransomware, spyware, etc.)? When were they last updated to the latest software version available?',
        },
        {
          kind: 'question',
          id: 'q8416a14',
          text: 't) Please describe your current status with regards to Zero trust architecture for your network? What are the ongoing projects towards ZTA?',
        },
        {
          kind: 'question',
          id: 'q3f317cf',
          text: 'u) Do you have a process of real time monitoring for Domain admin accounts? Kindly elaborate?',
        },
        {
          kind: 'question',
          id: 'q02001f3',
          text: 'v) Please describe your API security Framework?',
        },
        {
          kind: 'question',
          id: 'q49ea51c',
          text: 'Information Security Events and Loss History',
        },
        {
          kind: 'question',
          id: 'q657ea6e',
          text: 'a Have you had any incidents, claims or suits involving unauthorized access or misuse of your network, including embezzlement, fraud, theft of proprietary information, breach of personal information, theft or loss of laptops, denial of service, electronic vandalism or sabotage, computer virus or other incident?',
        },
        {
          kind: 'question',
          id: 'qe6096a0',
          text: 'b Have you experienced an unplanned business interruption of longer than four hours caused by a cyber incident?',
        },
        {
          kind: 'question',
          id: 'q476fe59',
          text: 'c Have you experienced an extortion attempt or demand with respect to your computer systems?',
        },
        {
          kind: 'question',
          id: 'qcfc0f12',
          text: 'd Have you received any claims or complaints with respect to allegations of defamation, invasion or injury of privacy, theft of information, breach of information security, transmission of malware, participation in a denial of service attack, request to notify individuals due to an actual or suspected disclosure of personal information?',
        },
        {
          kind: 'question',
          id: 'q312aea1',
          text: 'e Have you been subject to any government action, investigation or subpoena regarding any (alleged) violation of any (privacy) law or regulation?',
        },
        {
          kind: 'question',
          id: 'q467d315',
          text: 'f Are you aware of any release, loss or disclosure of personally identifiable information in your care, custody or control, or in the control of anyone holding such information on behalf of you?',
        },
        {
          kind: 'question',
          id: 'q85cacb3',
          text: 'g Are you aware of any actual or alleged fact, circumstance, situation, error or omission, or potential issue which might give rise to a loss or claim against you under the cyber insurance policy for which you are applying for or any similar insurance presently or previously in effect or currently proposed?',
        },
      ],
    },
    {
      key: 'form4',
      title: 'Form 4: Cyber – Ransomware Questionnaire',
      items: [
        {
          kind: 'question',
          id: 'q34161f5',
          text: 'This Supplemental Questionnaire is applicable to Cyber Risk Protector coverage. As used herein, “Applicant” includes the Company applying for Cyber Risk Protector coverage and its subsidiaries.',
        },
        {
          kind: 'note',
          text: 'Note: Response boxes shaded this color require an individual selection, effectively, which response option best describes the Applicant.',
        },
        {
          kind: 'question',
          id: 'qae63509',
          text: 'Response boxes shaded this color represent questions where multiple responses may be selected. Note, these questions will also specify "select all that apply".',
        },
        {
          kind: 'question',
          id: 'qa24eb26',
          text: 'Full Name of Applicant:',
          prefill: 'insured',
        },
        {
          kind: 'question',
          id: 'qd5e3aa2',
          text: '1 With respect to the Applicant’s efforts to mitigate phishing, select all that apply',
        },
        {
          kind: 'question',
          id: 'q64e152d',
          text: 'Applicant provides security awareness training to employees at least annually.',
        },
        {
          kind: 'question',
          id: 'q0a7a791',
          text: 'Applicant uses simulated phishing attacks to test employees’ cybersecurity awareness at least annually.',
        },
        {
          kind: 'question',
          id: 'q0cdb7f3',
          text: 'Where the Applicant is conducting simulated phishing attacks, the success ratio was less than 15% on the last test (less than 15% of employees were successfully phished).',
        },
        {
          kind: 'question',
          id: 'qeffa9f2',
          text: "Applicant 'tags' or otherwise marks e-mails from outside the organization.",
        },
        {
          kind: 'question',
          id: 'qd822535',
          text: 'Applicant has a process to report suspicious e-mails to an internal security team to investigate.',
        },
        {
          kind: 'question',
          id: 'qdb6452d',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'q7f9d4f2',
          text: 'Additional Commentary on efforts to mitigate phishing:',
        },
        {
          kind: 'question',
          id: 'q130052c',
          text: '2 Does the Applicant have a documented process to respond to phishing campaigns (whether targeted specifically at the Applicant or not)?',
        },
        {
          kind: 'question',
          id: 'qec6a98a',
          text: 'Yes',
        },
        {
          kind: 'question',
          id: 'q83e6a62',
          text: 'No',
        },
        {
          kind: 'question',
          id: 'qa21dea3',
          text: 'If "Yes", please describe the principal steps to respond:',
        },
        {
          kind: 'question',
          id: 'q26ef764',
          text: '3 With respect to the Applicant’s efforts to block potentially harmful websites and/or email, select all that apply:',
        },
        {
          kind: 'question',
          id: 'q8719831',
          text: 'Applicant uses an e-mail filtering solution which blocks known malicious attachments and suspicious file types, including executables.',
        },
        {
          kind: 'question',
          id: 'q396f942',
          text: 'Applicant uses an e-mail filtering solution which blocks suspicious messages based on their content or attributes of the sender.',
        },
        {
          kind: 'question',
          id: 'qee22ce7',
          text: 'Applicant uses a web-filtering solution which stops employees from visiting known malicious or suspicious web pages.',
        },
        {
          kind: 'question',
          id: 'q5a04475',
          text: 'Applicant uses block uncategorized and newly registered domains using web proxies or DNS filters.',
        },
        {
          kind: 'question',
          id: 'q5c70b48',
          text: 'Applicant uses a web-filtering solution which blocks known malicious or suspicious downloads, including executables.',
        },
        {
          kind: 'question',
          id: 'q4c3ce74',
          text: 'Applicant’s e-mail filtering solution has the capability to run suspicious attachments in a sandbox.',
        },
        {
          kind: 'note',
          text: 'Applicant’s web filtering capabilities are effective on all corporate assets, even if the corporate asset is not on a corporate network (e.g. assets are configured to utilize cloud-based web filters or require a VPN connection to browse the internet).',
        },
        {
          kind: 'question',
          id: 'qdb6452d_2',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'q4af5545',
          text: 'Additional commentary on efforts to block malicious websites and/or email:',
        },
        {
          kind: 'question',
          id: 'q24faf61',
          text: '4 With respect to authentication for employees who are remotely accessing the corporate network and any cloud-based services where sensitive data may reside (including VPN access, and cloud-based email and CRM; together ‘remote access to corporate resources’), select the description which best reflects the Applicant’s posture: (As used herein, “multi-factor authentication” means authentication which uses at least two different types of the possible authentication factors (something you know, something you have, and something you are); the Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'q469d585',
          text: 'Remote access to corporate resources requires a valid username and password (single factor authentication).',
        },
        {
          kind: 'question',
          id: 'q03b0963',
          text: 'Multi-factor authentication is in place for some types of remote access to corporate resources, but not all.',
        },
        {
          kind: 'question',
          id: 'q46df645',
          text: 'Multi-factor authentication is required by policy for all remote access to corporate resources; all exceptions to the policy are documented.',
        },
        {
          kind: 'question',
          id: 'q48da8e3',
          text: 'Applicant does not provide remote access to employees.',
        },
        {
          kind: 'question',
          id: 'q2b1100d',
          text: 'Additional commentary on authentication for employees:',
        },
        {
          kind: 'question',
          id: 'qe1c6c4b',
          text: '5 With respect to authentication for independent contractors and vendors who are remotely accessing the corporate network and any cloud-based services where sensitive data may reside (including VPN access, and cloud-based email and CRM; together ‘remote access to corporate resources’), select the description which best reflects the Applicant’s posture: (The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'q469d585_2',
          text: 'Remote access to corporate resources requires a valid username and password (single factor authentication).',
        },
        {
          kind: 'question',
          id: 'q03b0963_2',
          text: 'Multi-factor authentication is in place for some types of remote access to corporate resources, but not all.',
        },
        {
          kind: 'question',
          id: 'q46df645_2',
          text: 'Multi-factor authentication is required by policy for all remote access to corporate resources; all exceptions to the policy are documented.',
        },
        {
          kind: 'question',
          id: 'q60a7b1b',
          text: 'Applicant does not provide remote access to independent contractors/vendors.',
        },
        {
          kind: 'question',
          id: 'qe7a0510',
          text: 'Additional commentary on authentication for independent contractors/vendors:',
        },
        {
          kind: 'question',
          id: 'q94293ac',
          text: '6 Does the Applicant’s multifactor authentication implementation also meet the criteria that the compromise of any single device will only compromise a single authenticator? (For illustration: where authentication requires a password (knowledge) and a token (possession), this would not meet the criteria above if the token to prove possession is kept on a device the password is also entered into, exposing both if the device is compromised)',
        },
        {
          kind: 'question',
          id: 'q18f652d',
          text: 'Not Applicable (Applicant does not use multi-factor authentication)',
        },
        {
          kind: 'question',
          id: 'q243b125',
          text: 'No; Applicant’s multi-factor implementation does not meet the above criteria.',
        },
        {
          kind: 'question',
          id: 'q0df3cf7',
          text: 'Yes; the Applicant’s multi-factor implementation meets the above criteria.',
        },
        {
          kind: 'question',
          id: 'q3df913e',
          text: 'Additional commentary on Multi-factor authentication implementation:',
        },
        {
          kind: 'question',
          id: 'qb0cac8d',
          text: '7 With respect to the Applicant’s endpoint security of workstations (desktops and laptops), select all that apply:',
        },
        {
          kind: 'question',
          id: 'q1704200',
          text: 'Applicant’s policy is that all workstations have antivirus with heuristic capabilities.',
        },
        {
          kind: 'question',
          id: 'q24c4f3f',
          text: 'Applicant uses endpoint security tools with behavioral-detection and exploit mitigation capabilities.',
        },
        {
          kind: 'question',
          id: 'q74ef076',
          text: 'Applicant has an internal group which monitors the output of endpoint security tools and investigates any anomalies.',
        },
        {
          kind: 'question',
          id: 'qdb6452d_3',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'q452d43c',
          text: 'Additional commentary on endpoint security capabilities:',
        },
        {
          kind: 'question',
          id: 'qa7f9140',
          text: '8 With respect to monitoring the output of security tools, select the description which best reflects the Applicant’s capabilities: (The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'q355f94f',
          text: 'Applicant does not have staff dedicated to monitoring security operations (a "Security Operations Center").',
        },
        {
          kind: 'question',
          id: 'qb752370',
          text: "Applicant has a Security Operations Center, but it's not 24/7 (can be internal or external).",
        },
        {
          kind: 'question',
          id: 'qab78ad3',
          text: 'Applicant has a 24/7 monitoring of security operations by a 3rd party (such as a Managed Security Services Provider).',
        },
        {
          kind: 'question',
          id: 'q89ab142',
          text: 'Applicant has 24/7 monitoring of security operations internally.',
        },
        {
          kind: 'question',
          id: 'qfd5e4b0',
          text: 'Additional commentary on security monitoring:',
        },
        {
          kind: 'question',
          id: 'q95f8bf6',
          text: '9 What is the Applicant’s average time to triage and contain security incidents of workstations year to date? (The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'qbcd9531',
          text: 'Applicant does not track this metric/Do not know',
        },
        {
          kind: 'question',
          id: 'q995ed71',
          text: '<30 minutes',
        },
        {
          kind: 'question',
          id: 'q6305e5d',
          text: '30 minutes-2 hours',
        },
        {
          kind: 'question',
          id: 'q0463fcd',
          text: '2-8 hours',
        },
        {
          kind: 'question',
          id: 'qf24f03a',
          text: '>8 hours',
        },
        {
          kind: 'question',
          id: 'q3d2f900',
          text: 'Additional commentary on average time to remediate:',
        },
        {
          kind: 'question',
          id: 'q382e113',
          text: '10 With respect to access controls for each user’s workstation, select the description which best reflects the Applicant’s posture: (The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'q197a431',
          text: 'No employees are in the Administrators’ group or have local admin access to their workstations.',
        },
        {
          kind: 'question',
          id: 'q581b9ed',
          text: 'Applicant’s policy is that employees by default are not in the Administrators’ group and do not have local admin access; all exceptions to the policy are documented.',
        },
        {
          kind: 'question',
          id: 'q213d2e8',
          text: 'Some of Applicant’s employees are in the Administrators’ group or are local admins.',
        },
        {
          kind: 'question',
          id: 'qe776486',
          text: 'Do not know.',
        },
        {
          kind: 'question',
          id: 'q2e048df',
          text: 'Additional commentary on access controls for workstations:',
        },
        {
          kind: 'question',
          id: 'q54341f4',
          text: '11 With respect to protecting privileged credentials, select all that apply with respect to the Applicant’s posture:',
        },
        {
          kind: 'question',
          id: 'q147184a',
          text: 'System administrators at the Applicant have a unique, privileged credential for administrative tasks (separate from their user credentials for everyday access, email, etc.).',
        },
        {
          kind: 'question',
          id: 'q7c6837d',
          text: 'Privileged accounts (including Domain Administrators) require multifactor authentication.',
        },
        {
          kind: 'question',
          id: 'qe25ea67',
          text: 'Privileged accounts are kept in a password safe that require the user to “check out” the credential (which is rotated afterwards).',
        },
        {
          kind: 'question',
          id: 'q71501d1',
          text: 'There is a log of all privileged account use for at least the last thirty days.',
        },
        {
          kind: 'question',
          id: 'qeff4199',
          text: 'Privileged Access Workstations (workstations that do not have access to internet or e-mail) are used for the administration of critical systems (including authentication servers/ Domain Controllers).',
        },
        {
          kind: 'question',
          id: 'qdb6452d_4',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'q70c6c23',
          text: 'Additional commentary on protecting privileged credentials:',
        },
        {
          kind: 'question',
          id: 'q362a320',
          text: "12 Indicate the Applicant's use of Microsoft Active Directory (across all domains/forests):",
        },
        {
          kind: 'question',
          id: 'q38fb157',
          text: 'Applicant does not use Microsoft Active Directory (indicate to the right)',
        },
        {
          kind: 'question',
          id: 'qa119f02',
          text: 'Number of user accounts in the Domain Administrators group (include service accounts - if any - in this total):',
        },
        {
          kind: 'question',
          id: 'q1f31049',
          text: 'Number of service accounts in the Domain Administrators group: ("service account" means a user account created specifically for an application or service to interact with other domain-joined computers):',
        },
        {
          kind: 'question',
          id: 'q3149446',
          text: 'Additional commentary on the number of Domain Administrators:',
        },
        {
          kind: 'question',
          id: 'qaebd6ba',
          text: '13 How many users have persistent privileged accounts for endpoints (servers and workstations)? (For the purposes of this question, “privileged accounts” means entitlements to configure, manage and otherwise support these endpoints; users who must ‘check out’ credentials should not be included. The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'q159f40b',
          text: 'Please enter an integer:',
        },
        {
          kind: 'question',
          id: 'q869eefe',
          text: 'Additional commentary on the number of privileged accounts:',
        },
        {
          kind: 'question',
          id: 'qc84c895',
          text: '14 With respect to the security of externally facing systems, select all that apply to the Applicant’s posture:',
        },
        {
          kind: 'question',
          id: 'q01f3727',
          text: 'Applicant conducts a penetration test at least annually to assess the security of its externally facing systems.',
        },
        {
          kind: 'question',
          id: 'qcb5a709',
          text: 'Applicant has a Web Application Firewall (WAF) in front of all externally facing applications, and it is in blocking mode.',
        },
        {
          kind: 'question',
          id: 'q728f353',
          text: 'Applicant uses an external service to monitor its attack surface (external/internet facing systems).',
        },
        {
          kind: 'question',
          id: 'qdb6452d_5',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'qfdaf479',
          text: '15 What is the Applicant’s target time to deploy ‘critical’ – the highest priority – patches (as determined by the Applicant’s standards for when patches must be deployed)?',
        },
        {
          kind: 'question',
          id: 'qe5420df',
          text: 'There is no defined policy for when patches must be deployed.',
        },
        {
          kind: 'question',
          id: 'qa39f087',
          text: 'Within 24 hours.',
        },
        {
          kind: 'question',
          id: 'qd0cbfb5',
          text: '24-72 hours.',
        },
        {
          kind: 'question',
          id: 'qc6f2c65',
          text: '3-7 days.',
        },
        {
          kind: 'question',
          id: 'q9de35ba',
          text: '> 7 days.',
        },
        {
          kind: 'question',
          id: 'q835a9fd',
          text: 'Additional commentary on target times for patching:',
        },
        {
          kind: 'question',
          id: 'q60342b1',
          text: '16 What is the Applicant’s year to date compliance with its own standards for deploying critical patches? (The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'qbcd9531_2',
          text: 'Applicant does not track this metric/Do not know',
        },
        {
          kind: 'question',
          id: 'q41667ab',
          text: '>95%',
        },
        {
          kind: 'question',
          id: 'q149d0b1',
          text: '90-95%',
        },
        {
          kind: 'question',
          id: 'q4129ed9',
          text: '80-90%',
        },
        {
          kind: 'question',
          id: 'qccfa43f',
          text: '<80%',
        },
        {
          kind: 'question',
          id: 'qd2277bf',
          text: 'Additional commentary on patching compliance:',
        },
        {
          kind: 'question',
          id: 'q92d91f3',
          text: '17 With respect to the Applicant’s network monitoring capabilities, select all that apply:',
        },
        {
          kind: 'question',
          id: 'q57754a7',
          text: 'Applicant uses a security information and event monitoring (SIEM) tool to correlate the output of multiple security tools.',
        },
        {
          kind: 'question',
          id: 'q96fed9f',
          text: 'Applicant monitors network traffic for anomalous and potentially suspicious data transfers.',
        },
        {
          kind: 'question',
          id: 'q9289c68',
          text: 'Applicant monitors for performance and storage capacity issues (such as high memory or processor usage, or no free disk space).',
        },
        {
          kind: 'question',
          id: 'q264196f',
          text: 'Applicant has tools to monitor for data loss (DLP) and they are in blocking mode.',
        },
        {
          kind: 'question',
          id: 'qdb6452d_6',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'q6d4282c',
          text: 'Additional commentary on network monitoring:',
        },
        {
          kind: 'question',
          id: 'qd108e84',
          text: '18 With respecting to limiting lateral movement, select all that apply to the Applicant’s posture: (The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'q09956ce',
          text: 'Applicant has segmented the network by geography (e.g. traffic between offices in different locations is denied unless required to support a specific business requirement).',
        },
        {
          kind: 'question',
          id: 'q7de74dd',
          text: 'Applicant has segmented the network by business function (e.g. traffic between asset supporting different functions – HR and Finance for example – is denied unless required to support a specific business requirement).',
        },
        {
          kind: 'question',
          id: 'qeeb8f66',
          text: 'Applicant has implemented host firewall rules that prevent the use of RDP to log into workstations.',
        },
        {
          kind: 'question',
          id: 'q27c61a9',
          text: 'Applicant has configured all service accounts to deny interactive logons.',
        },
        {
          kind: 'question',
          id: 'qdb6452d_7',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'q36db509',
          text: 'Additional commentary on segmentation:',
        },
        {
          kind: 'question',
          id: 'q5334080',
          text: '19 Enter the date of the Applicant’s last ransomware exercise; check the box if none has been conducted.',
        },
        {
          kind: 'question',
          id: 'qcc993aa',
          text: 'Date:',
        },
        {
          kind: 'question',
          id: 'q7fb626d',
          text: 'No ransomware exercise has been conducted.',
        },
        {
          kind: 'question',
          id: 'q1da2582',
          text: '20 Does the Applicant have a documented plan to respond to ransomware of a 3rd party provider/vendor or customer? If yes, please indicate principle steps.',
        },
        {
          kind: 'question',
          id: 'q83e6a62_2',
          text: 'No',
        },
        {
          kind: 'question',
          id: 'qec6a98a_2',
          text: 'Yes',
        },
        {
          kind: 'question',
          id: 'q4a8908c',
          text: '3rd party ransomware response principle steps:',
        },
        {
          kind: 'question',
          id: 'qdd19dd8',
          text: '21 With regards to verifying the efficacy of security controls, select all that apply to the Applicant: (The Applicant can provide further explanation below)',
        },
        {
          kind: 'question',
          id: 'q9a7927c',
          text: 'Applicant uses Breach and Attack Simulation (BAS) software to verify the effectiveness of security controls.',
        },
        {
          kind: 'question',
          id: 'q632736e',
          text: 'Applicant has an internal “red team” that tests security controls and response.',
        },
        {
          kind: 'question',
          id: 'q7e8f9d6',
          text: 'Applicant has engaged an external party to simulate threat actors and test security controls in the last year.',
        },
        {
          kind: 'question',
          id: 'qdb6452d_8',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'q9ba8f4a',
          text: 'Additional commentary on controls verification:',
        },
        {
          kind: 'question',
          id: 'q2dbfc58',
          text: '22 With regards to disaster recovery capabilities, select all that apply to the Applicant:',
        },
        {
          kind: 'question',
          id: 'qe5372af',
          text: 'A process for creating backups exists, but it is undocumented and/or ad hoc',
        },
        {
          kind: 'question',
          id: 'qcc55f68',
          text: 'Applicant has a documented Disaster Recovery Policy, including standards for backups based on information criticality.',
        },
        {
          kind: 'question',
          id: 'q516d0c8',
          text: 'At least twice a year, Applicant tests its ability to restore different critical systems and data in a timely fashion from its backups.',
        },
        {
          kind: 'question',
          id: 'qdb6452d_9',
          text: 'None of the above.',
        },
        {
          kind: 'question',
          id: 'qe1d1d16',
          text: '23 What is the Applicant’s Recovery Time Objective (RTO) for critical systems?',
        },
        {
          kind: 'question',
          id: 'qa0a3488',
          text: 'Applicant does not have an RTO/Does not know',
        },
        {
          kind: 'question',
          id: 'q1261e7f',
          text: '< 4 hours.',
        },
        {
          kind: 'question',
          id: 'q47c9576',
          text: '4-24 hours.',
        },
        {
          kind: 'question',
          id: 'qe79e6aa',
          text: '1 to 2 days.',
        },
        {
          kind: 'question',
          id: 'q1e45708',
          text: '2-7 days.',
        },
        {
          kind: 'question',
          id: 'q424f9fc',
          text: '24 With respect to backup capabilities, select all that apply to the Applicant:',
        },
        {
          kind: 'question',
          id: 'qbd2d602',
          text: 'Applicant’s backup strategy includes offline backups (can be stored on site)',
        },
        {
          kind: 'question',
          id: 'q90faeeb',
          text: 'Applicant’s backup strategy includes offline backups stored offsite',
        },
        {
          kind: 'question',
          id: 'q06b9a42',
          text: 'Applicant’s backups can only be accessed via an authentication mechanism outside of our corporate Active Directory.',
        },
        {
          kind: 'question',
          id: 'q05d6580',
          text: 'Additional commentary on backup capabilities:',
        },
        {
          kind: 'question',
          id: 'qbec156c',
          text: '25 Does the Applicant have a policy that all portable devices use full disk encryption?',
        },
        {
          kind: 'question',
          id: 'qec6a98a_3',
          text: 'Yes',
        },
        {
          kind: 'question',
          id: 'q83e6a62_3',
          text: 'No',
        },
        {
          kind: 'question',
          id: 'qe34f656',
          text: 'Additional commentary:',
        },
        {
          kind: 'note',
          text: 'THIS SUPPLEMENTAL QUESTIONNAIRE IS INCORPORATED INTO AND MADE PART OF ANY APPLICATION FOR CYBER RISK PROTECTOR COVERAGE BY THE APPLICANT. ALL REPRESENTATIONS AND WARRANTIES MADE BY APPLICANT IN CONNECTION WITH SUCH APPLICATION ALSO APPLY TO THE INFORMATION PROVIDED IN THIS SUPPLEMENTAL QUESTIONNAIRE. SHOULD INSURER ISSUE A POLICY, APPLICANT AGREES THAT SUCH POLICY IS ISSUED IN RELIANCE UPON THE TRUTH OF THE STATEMENTS AND REPRESENTATIONS IN THIS SUPPLEMENTAL QUESTIONNAIRE OR INCORPORATED BY REFERENCE HEREIN. ANY MISREPRESENTATION, OMISSION, CONCEALMENT OR INCORRECT STATEMENT OF A MATERIAL FACT, IN THIS SUPPLEMENTAL QUESTIONNAIRE, INCORPORATED BY REFERENCE OR OTHERWISE, SHALL BE GROUNDS FOR THE RESCISSION OF ANY POLICY ISSUED. THE UNDERSIGNED HEREBY AGREES, WARRANTS, AND REPRESENTS THAT HE OR SHE IS A DULY AUTHORIZED REPRESENTATIVE OF THE APPLICANT, AND IS FULLY AUTHORIZED TO ANSWER AND MAKE STATEMENTS AND REPRESENTATIONS BY AND ON BEHALF OF THE APPLICANT.',
        },
        {
          kind: 'sign',
          text: 'Signed:',
        },
        {
          kind: 'question',
          id: 'q21ff474',
          text: '(Duly authorized representative, by and behalf of the Applicant)',
        },
        {
          kind: 'sign',
          text: 'Date:',
        },
        {
          kind: 'sign',
          text: 'Title:',
        },
        {
          kind: 'sign',
          text: 'Organization:',
        },
      ],
    },
    {
      key: 'form5',
      title: 'Form 5: Cyber – Additional Questionnaire',
      items: [
        {
          kind: 'question',
          id: 'qb6909da',
          text: 'Cyber Additional Information',
        },
        {
          kind: 'question',
          id: 'q626a1f6',
          text: '1. System interconnectivity between the Insured’s Parent, non-insured subsidiaries, sister companies & JV entities. If yes, please confirm name of entity, relationship and level of connectivity as per below pointers.',
        },
        {
          kind: 'question',
          id: 'q70a5ec8',
          text: 'Are the systems interconnected?',
        },
        {
          kind: 'question',
          id: 'q844eda8',
          text: 'By system interconnectivity we mean sharing any of the following:',
        },
        {
          kind: 'question',
          id: 'q59bdb06',
          text: 'i. Shared Folders',
        },
        {
          kind: 'question',
          id: 'q5042962',
          text: 'ii. Active directory',
        },
        {
          kind: 'question',
          id: 'q685517d',
          text: 'iii. Email Systems',
        },
        {
          kind: 'question',
          id: 'q4effcb3',
          text: 'iv. Security System',
        },
        {
          kind: 'question',
          id: 'q9162427',
          text: 'v. Network infrastructure',
        },
        {
          kind: 'question',
          id: 'qa2616cc',
          text: 'vi. Web Domain',
        },
        {
          kind: 'question',
          id: 'q07f9396',
          text: 'vii. ERM or CRM type applications (e.g. SAP, Salesforce, etc.)',
        },
        {
          kind: 'question',
          id: 'q28cd47a',
          text: 'viii. Common Datacenter',
        },
        {
          kind: 'question',
          id: 'q86b409c',
          text: 'ix. Common IT team managing multiple IT environment of group companies.',
        },
        {
          kind: 'question',
          id: 'qdd6ff55',
          text: 'x. End user systems',
        },
        {
          kind: 'question',
          id: 'qee45a9c',
          text: 'xi. Operational technology',
        },
        {
          kind: 'table',
          id: 't5186551',
          columns: ['Entity name', 'Relationship', 'Level of connectivity'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q8967890',
          text: '2. Listing of Subsidiaries covered by policy.',
        },
        {
          kind: 'question',
          id: 'qbe84281',
          text: 'Either confirmation that RW supplement represents control environment for all BU’s / regions / group entities covered by policy :',
        },
        {
          kind: 'question',
          id: 'qf88ce88',
          text: 'OR',
        },
        {
          kind: 'question',
          id: 'qc31c49c',
          text: 'If control environment is different across regions / group entities, then each differing environment will have to provide their own RW question supplement',
        },
        {
          kind: 'question',
          id: 'q2fe4867',
          text: 'Does the RW supplement represent all covered control environments?',
        },
        {
          kind: 'table',
          id: 'te124e89',
          columns: ['Sr. No.', 'Subsidiary Name', 'Subsidiary Domain', 'RWQS – Same as Parent?'],
          rows: [null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'qe57145b',
          text: '3. Additional details for key controls (Detail for each service account with Domain Admin rights )',
        },
        {
          kind: 'table',
          id: 'tf7f3146',
          columns: [
            'Username',
            'Purpose',
            'Why is Domain Admin Privilege required?',
            'Footprint of Account. (Used where)',
            'Login Type (Interactive / Non-Interactive)',
            'Compensating Controls (if any)',
            "Would Insured be able to remove 'Domain Admin' privilege for account? And by when?",
          ],
          rows: [null, null, null, null, null, null],
        },
        {
          kind: 'question',
          id: 'q7c5f72c',
          text: '4. Details for remote connectivity and multi-factor authentication',
        },
        {
          kind: 'table',
          id: 'tf9abe56',
          columns: [
            'Remote Connectivity Type',
            'MFA in Place? (Yes / No)',
            'What is 2nd factor in use?',
          ],
          rows: ['VPN', 'VDI', 'Email over Internet', 'Infrastructure hosted in Cloud'],
        },
        {
          kind: 'question',
          id: 'q52e6dab',
          text: 'Legacy email protocols such as POP3; IMAP and Exchange Active Sync have been disabled',
        },
        {
          kind: 'question',
          id: 'qea9fd76',
          text: 'No remote connectivity solution exposed to internet without MFA (example: RDP; VNC; SSH; AnyDesk; TeamViewer; etc)',
        },
        {
          kind: 'question',
          id: 'qc0b8067',
          text: '5. Details for EDR',
        },
        {
          kind: 'question',
          id: 'q04f242e',
          text: 'What EDR is in use? Please provide product link + modules implemented',
        },
        {
          kind: 'question',
          id: 'q6f72b56',
          text: 'What is coverage of EDR (Workstations, Servers, Cloud, etc)',
        },
        {
          kind: 'question',
          id: 'qc2afb14',
          text: 'Who performs review of EDR logs and at what frequency?',
        },
        {
          kind: 'question',
          id: 'q9580bcd',
          text: 'Is EDR implemented in block mode with tamperproof installation?',
        },
        {
          kind: 'question',
          id: 'q09eedf3',
          text: '6. Queries regarding Log4j vulnerabilities.',
        },
        {
          kind: 'question',
          id: 'q386bc1a',
          text: 'i. What have you done to identify assets that use Log4j in your environment, especially internet-facing ones?',
        },
        {
          kind: 'question',
          id: 'qc7ba931',
          text: 'ii. What affected systems have you patched so far, and when did you patch them?',
        },
        {
          kind: 'question',
          id: 'qe23cc3c',
          text: 'iii. How are you handling the potential compromise of those systems?',
        },
        {
          kind: 'question',
          id: 'q4827a82',
          text: 'iv. What steps have you taken to block Log4Shell attacks, and what extra monitoring, if any, are you doing?',
        },
        {
          kind: 'question',
          id: 'qad642e8',
          text: 'How does CrowdStrike integrate with insured’s existing security infrastructure, such as firewalls and intrusion detection systems?',
        },
        {
          kind: 'question',
          id: 'q5a7aac4',
          text: 'What kind of support does Crowdstrike provide to insured in relation to system and security posture?',
        },
        {
          kind: 'question',
          id: 'q9a39378',
          text: 'Impact of recent Cyber Incident of software update on insured’s system caused by software update of Crowdstrike?',
        },
      ],
    },
  ],
};
