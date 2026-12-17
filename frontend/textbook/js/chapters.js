/**
 * The textbook's chapters, in order.
 *   Part I   follows Picturing Quantum Processes (B. Coecke and A. Kissinger):
 *            each chapter the PQP chapter with the same number
 *   Part II  follows Picturing Quantum Software (A. Kissinger and J. van de
 *            Wetering), each chapter the PQS chapter with the same number (from Chapter 2;
 *            PQS Chapter 1 is its introduction)
 * A chapter without a page is not written yet; it is listed, grayed out.
 */
export const PARTS = { 1: 'Part I · Picturing Quantum Processes', 2: 'Part II · Picturing Quantum Software' };

export const CHAPTERS = [
  { n: 3, title: 'Processes as diagrams', page: 'ch03.html' },
  { n: 4, title: 'String diagrams', page: 'ch04.html' },
  { n: 5, title: 'Hilbert space from diagrams', page: 'ch05.html' },
  { n: 6, title: 'Quantum processes', page: 'ch06.html' },
  { n: 7, title: 'Quantum measurement', page: 'ch07.html' },
  { n: 8, title: 'Picturing classical-quantum processes', page: 'ch08.html' },
  { n: 9, title: 'Picturing phases and complementarity', page: 'ch09.html' },
  { n: 10, title: 'Quantum theory: the full picture', page: 'ch10.html' },
  { n: 11, title: 'Quantum foundations', page: 'ch11.html' },
  { n: 12, title: 'Quantum computation', page: 'ch12.html' },
  { n: 13, title: 'Quantum resources', page: 'ch13.html' },
  { n: 2, part: 2, title: 'The quantum circuit model', page: 'pqs02.html' },
  { n: 3, part: 2, title: 'The ZX-calculus', page: 'pqs03.html' },
  { n: 4, part: 2, title: 'CNOT circuits and parity matrices', page: 'pqs04.html' },
  { n: 5, part: 2, title: 'Clifford circuits and diagrams', page: 'pqs05.html' },
  { n: 6, part: 2, title: 'Stabilizer theory', page: 'pqs06.html' },
  { n: 7, part: 2, title: 'Universal circuits', page: 'pqs07.html' },
  { n: 9, part: 2, title: 'Measurement-based quantum computation', page: 'pqs09.html' },
  { n: 10, part: 2, title: 'Controlled gates and classical oracles', page: 'pqs10.html' },
  { n: 11, part: 2, title: 'Clifford+T', page: 'pqs11.html' },
  { n: 12, part: 2, title: 'Fault-tolerant quantum computation', page: 'pqs12.html' },
];

/** Which part a chapter is in. */
export const partOf = ch => ch.part || 1;
