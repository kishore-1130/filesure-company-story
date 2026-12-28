// src/data/testPresets.js

export const EMPTY_JSON = JSON.stringify(
  {
    company: 'Empty Holdings Private Limited',
    note: 'Edge-case test: zero filings.',
    filings: [],
  },
  null,
  2
);

export const INVALID_JSON = `{
  "company": "Broken Syntax Pvt Ltd",
  "filings": [
    { "id": "S1001", "form": "Incorporation", "filed": "2020-01-01"
  ]
}`;

export function generateVeryLongJson() {
  const filings = [
    {
      id: 'L1000',
      form: 'Incorporation',
      filed: '2005-04-01',
      financial_year: null,
      directors: ['Ananya Sharma', 'Vikram Mehta'],
      capital_inr: 500000,
    },
  ];

  for (let i = 0; i < 120; i += 1) {
    const year = 2005 + Math.floor(i / 6);
    const fy = `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
    const month = String((i % 12) + 1).padStart(2, '0');
    const day = String((i % 28) + 1).padStart(2, '0');

    if (i % 6 === 0) {
      filings.push({
        id: `L${1001 + i}`,
        form: 'Accounts',
        filed: `${year + 1}-10-28`,
        financial_year: fy,
        unit: 'lakhs',
        revenue: Number((50 + i * 12.5).toFixed(1)),
        profit: Number((5 + i * 1.1).toFixed(1)),
      });
    } else if (i % 6 === 1) {
      filings.push({
        id: `L${1001 + i}`,
        form: 'Annual return',
        filed: `${year + 1}-11-25`,
        financial_year: fy,
        shareholders: 2 + Math.floor(i / 18),
      });
    } else {
      filings.push({
        id: `L${1001 + i}`,
        form: 'Share allotment',
        filed: `${year}-${month}-${day}`,
        financial_year: null,
        shares: 1000,
        raised_inr: 250000,
      });
    }
  }

  return JSON.stringify(
    {
      note: 'Stress test with very long company name and 121 filings.',
      company:
        'Sri Venkateswara Industrial & Commercial Packaging Logistics Infrastructure Solutions Enterprises Private Limited (India Division - Unit IV)',
      filings,
    },
    null,
    2
  );
}