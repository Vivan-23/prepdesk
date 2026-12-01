const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../data/quant.json');

// Independently enumerate actual subsets, rather than copying source explanations.
function committees(men, women, size, accept) {
  let count = 0;
  for (let mask = 0; mask < 2 ** (men + women); mask++) {
    const members = Array.from({length: men + women}, (_, i) => i).filter(i => mask & (1 << i));
    const m = members.filter(i => i < men).length;
    if (members.length === size && accept(m, size - m, members)) count++;
  }
  return count;
}
const cases = [
  ['indiabix-permutation-combination-8fbfbd2dc9', 7, 6, 5, m => m >= 3, 756],
  ['quantitative-ebook-p582-q03', 8, 6, 4, (m,w) => m >= 2 && w >= 2, 420],
  ['quantitative-ebook-p584-q06', 8, 6, 5, m => m >= 3, 1316],
  ['quantitative-ebook-p586-q10', 6, 4, 3, (m,w) => m >= 1 && w >= 1, 96],
  ['quantitative-ebook-p588-q13', 10, 0, 4, (m,w,ids) => ids.includes(0) && ids.includes(1), 28],
  ['quantitative-ebook-p589-q14', 6, 4, 3, m => m >= 2, 80],
  ['quantitative-ebook-p590-q15', 8, 4, 4, (m,w) => m === 2 && w === 2, 168],
  ['quantitative-ebook-p591-q16', 5, 4, 3, (m,w) => m >= 1 && w >= 1, 70],
  ['quantitative-ebook-p592-q17', 5, 5, 3, (m,w) => m >= 1 || w >= 1, 120],
  ['quantitative-ebook-p596-q23', 5, 6, 4, (m,w) => m === 2 && w === 2, 150],
  ['quantitative-ebook-p600-q30', 8, 0, 4, () => true, 70],
  ['quantitative-ebook-p600-q31', 4, 6, 3, (m,w) => m >= 1 && w >= 1, 96],
  ['quantitative-ebook-p603-q34', 3, 4, 5, (m,w) => m >= 2 && w >= 2, 18],
  ['quantitative-ebook-p609-q38', 10, 5, 5, (m,w) => m >= 2 && w >= 2, 1650],
  ['quantitative-ebook-p615-q45', 5, 3, 4, (m,w) => w >= 1, 65],
  ['quantitative-ebook-p619-q50', 4, 6, 4, (m,w) => m === 2 && w === 2, 90],
];

test('every committee question has a correct key or is withheld', () => {
  assert.deepEqual(bank.filter(q => /committee/i.test(q.question)).map(q => q.id).sort(), cases.map(c => c[0]).sort());
  for (const [id, men, women, size, accept, expected] of cases) {
    const actual = committees(men, women, size, accept);
    assert.equal(actual, expected, id);
    const q = bank.find(q => q.id === id);
    if (q.auditStatus !== 'quarantined') assert.equal(Number(q.options[q.answer]), actual, id);
  }
});

test('reported 5-men 3-women question cannot be served with its invalid options', () => {
  const q = bank.find(q => q.id === 'quantitative-ebook-p615-q45');
  assert.equal(committees(5, 3, 4, (m,w) => w >= 1), 65);
  assert.ok(!q.options.includes('65'));
  assert.equal(q.auditStatus, 'quarantined');
  assert.equal(require('../data/answer-key-overrides.json')[q.id].auditStatus, 'quarantined');
});
