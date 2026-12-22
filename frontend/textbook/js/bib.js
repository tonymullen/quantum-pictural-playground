/**
 * The bibliography: one entry per work the textbook cites, by key.
 *
 * In the text a citation is  <a class="cite" data-key="nc2010" data-loc="§2.1.7"></a>
 * and renders as [Nielsen & Chuang 2010, §2.1.7], linked to references.html.
 *
 * Every entry and every location cited from it is checked against the work
 * itself (or the publisher's record) before it goes in; `checked` says what
 * was checked against. Nothing is cited from memory.
 */
export const BIB = {
  pqs: {
    short: 'PQS',
    authors: 'Aleks Kissinger and John van de Wetering',
    title: 'Picturing Quantum Software: An Introduction to the ZX-Calculus and Quantum Compilation',
    publisher: 'Preprint', year: 2024,
    url: 'https://zxcalc.github.io/book/html/main_html.html',
    note: 'Cited from the online HTML edition, Preprint Version 1.4.0 (13 October 2026), by section and by numbered result, '
      + 'algorithm and exercise. The book is published under the Creative Commons Attribution-NonCommercial 4.0 license (github.com/zxcalc/book).',
    checked: 'The HTML edition’s title page and contents; Chapter 4’s sections and numbered items (read 2026-12-08); the citation and license in the github.com/zxcalc/book README. '
      + '§4.1.3 (Eq. (4.4), Theorem 4.1.7, Algorithm 1) also against the PDF of Preprint Version 1.1.0, October 2024 (ir.cwi.nl/pub/34646), which eliminates by columns where Version 1.4.0 eliminates by rows.',
  },
  pqp: {
    short: 'PQP',
    authors: 'Bob Coecke and Aleks Kissinger',
    title: 'Picturing Quantum Processes: A First Course in Quantum Theory and Diagrammatic Reasoning',
    publisher: 'Cambridge University Press', year: 2017,
    isbn: '978-1-107-10422-8', doi: '10.1017/9781316219317',
    url: 'https://www.cs.ox.ac.uk/people/aleks.kissinger/PQP.pdf',
    note: 'Cited from the authors’ freely available PDF (the version dated 14 October 2020), by section, '
      + 'equation and result number; page numbers, where given, are the PDF’s printed page numbers.',
    checked: 'The PDF (sections, numbered results and equations); the publisher’s record (cambridge.org/9781108110440).',
  },
  nc2010: {
    short: 'Nielsen & Chuang 2010',
    authors: 'Michael A. Nielsen and Isaac L. Chuang',
    title: 'Quantum Computation and Quantum Information: 10th Anniversary Edition',
    publisher: 'Cambridge University Press', year: 2010,
    isbn: '978-1-107-00217-3',
    note: 'Cited by section and figure number (10th Anniversary Edition).',
    checked: 'The publisher’s front matter (contents, section numbers; fetched again 2026-11-22 for §1.3.5–1.3.7, §2.1.2–2.1.10, §2.4.3, §2.5); the text of §2.1 and Figure 2.1.',
  },
  dirac1939: {
    short: 'Dirac 1939',
    authors: 'P. A. M. Dirac',
    title: 'A new notation for quantum mechanics',
    journal: 'Mathematical Proceedings of the Cambridge Philosophical Society', volume: '35', issue: '3', pages: '416–418',
    year: 1939, doi: '10.1017/S0305004100021162',
    note: 'The paper that introduced the names “bra” and “ket”.',
    checked: 'The publisher’s record (Cambridge Core) and NASA ADS (1939PCPS...35..416D).',
  },
  wootters1982: {
    short: 'Wootters & Zurek 1982',
    authors: 'W. K. Wootters and W. H. Zurek',
    title: 'A single quantum cannot be cloned',
    journal: 'Nature', volume: '299', pages: '802–803', year: 1982, doi: '10.1038/299802a0',
    note: 'The no-cloning theorem.',
    checked: 'The publisher’s record (Crossref, doi:10.1038/299802a0).',
  },
  dieks1982: {
    short: 'Dieks 1982',
    authors: 'D. Dieks',
    title: 'Communication by EPR devices',
    journal: 'Physics Letters A', volume: '92', pages: '271–272', year: 1982, doi: '10.1016/0375-9601(82)90084-6',
    note: 'No-cloning, found independently of Wootters and Zurek.',
    checked: 'The publisher’s record (Crossref, doi:10.1016/0375-9601(82)90084-6).',
  },
  bennett1993: {
    short: 'Bennett et al. 1993',
    authors: 'C. H. Bennett, G. Brassard, C. Crépeau, R. Jozsa, A. Peres and W. K. Wootters',
    title: 'Teleporting an unknown quantum state via dual classical and Einstein–Podolsky–Rosen channels',
    journal: 'Physical Review Letters', volume: '70', pages: '1895–1899', year: 1993, doi: '10.1103/PhysRevLett.70.1895',
    note: 'Quantum teleportation.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.70.1895).',
  },
  choi1975: {
    short: 'Choi 1975',
    authors: 'Man-Duen Choi',
    title: 'Completely positive linear maps on complex matrices',
    journal: 'Linear Algebra and its Applications', volume: '10', pages: '285–290', year: 1975, doi: '10.1016/0024-3795(75)90075-0',
    note: 'One half of the Choi–Jamiołkowski correspondence between processes and states.',
    checked: 'The publisher’s record (Crossref, doi:10.1016/0024-3795(75)90075-0).',
  },
  jamiolkowski1972: {
    short: 'Jamiołkowski 1972',
    authors: 'A. Jamiołkowski',
    title: 'Linear transformations which preserve trace and positive semidefiniteness of operators',
    journal: 'Reports on Mathematical Physics', volume: '3', pages: '275–278', year: 1972, doi: '10.1016/0034-4877(72)90011-0',
    note: 'The other half of the Choi–Jamiołkowski correspondence.',
    checked: 'The publisher’s record (Crossref, doi:10.1016/0034-4877(72)90011-0).',
  },
  // ---- Chapter 6: quantum processes ----
  kraus1983: {
    short: 'Kraus 1983',
    authors: 'K. Kraus',
    title: 'States, Effects, and Operations: Fundamental Notions of Quantum Theory',
    publisher: 'Springer (Lecture Notes in Physics 190)', year: 1983, isbn: '978-3-540-12732-1', doi: '10.1007/3-540-12732-1',
    note: 'The Kraus (operator-sum) form of a quantum operation.',
    checked: 'Crossref (doi:10.1007/3-540-12732-1: title, ISBN, 1983); Springer records for the series volume, 2026-12-03.',
  },
  stinespring1955: {
    short: 'Stinespring 1955',
    authors: 'W. F. Stinespring',
    title: 'Positive functions on C*-algebras',
    journal: 'Proceedings of the American Mathematical Society', volume: '6', pages: '211–216', year: 1955, doi: '10.1090/S0002-9939-1955-0069403-4',
    note: 'The Stinespring dilation.',
    checked: 'The publisher’s record (Crossref, doi:10.1090/S0002-9939-1955-0069403-4), 2026-12-03.',
  },
  barnum1996: {
    short: 'Barnum et al. 1996',
    authors: 'H. Barnum, C. M. Caves, C. A. Fuchs, R. Jozsa and B. Schumacher',
    title: 'Noncommuting mixed states cannot be broadcast',
    journal: 'Physical Review Letters', volume: '76', issue: '15', pages: '2818–2821', year: 1996, doi: '10.1103/PhysRevLett.76.2818',
    note: 'The no-broadcasting theorem.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.76.2818), 2026-12-03.',
  },
  ghirardi1980: {
    short: 'Ghirardi et al. 1980',
    authors: 'G. C. Ghirardi, A. Rimini and T. Weber',
    title: 'A general argument against superluminal transmission through the quantum mechanical measurement process',
    journal: 'Lettere al Nuovo Cimento', volume: '27', pages: '293–298', year: 1980, doi: '10.1007/BF02817189',
    note: 'No-signaling in quantum theory.',
    checked: 'The publisher’s record (Crossref, doi:10.1007/BF02817189), 2026-12-03.',
  },
  // ---- Chapter 7: measurement ----
  gottesman1999: {
    short: 'Gottesman & Chuang 1999',
    authors: 'Daniel Gottesman and Isaac L. Chuang',
    title: 'Demonstrating the viability of universal quantum computation using teleportation and single-qubit operations',
    journal: 'Nature', volume: '402', issue: '6760', pages: '390–393', year: 1999, doi: '10.1038/46503',
    note: 'Gate teleportation.',
    checked: 'The publisher’s record (Crossref, doi:10.1038/46503), 2026-12-03.',
  },
  zukowski1993: {
    short: 'Żukowski et al. 1993',
    authors: 'M. Żukowski, A. Zeilinger, M. A. Horne and A. K. Ekert',
    title: '“Event-ready-detectors” Bell experiment via entanglement swapping',
    journal: 'Physical Review Letters', volume: '71', issue: '26', pages: '4287–4290', year: 1993, doi: '10.1103/PhysRevLett.71.4287',
    note: 'Entanglement swapping.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.71.4287), 2026-12-03.',
  },
  // ---- Chapter 8: classical-quantum processes ----
  bennettwiesner1992: {
    short: 'Bennett & Wiesner 1992',
    authors: 'Charles H. Bennett and Stephen J. Wiesner',
    title: 'Communication via one- and two-particle operators on Einstein-Podolsky-Rosen states',
    journal: 'Physical Review Letters', volume: '69', issue: '20', pages: '2881–2884', year: 1992, doi: '10.1103/PhysRevLett.69.2881',
    note: 'Dense coding.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.69.2881), 2026-12-03.',
  },
  coecke2013: {
    short: 'Coecke, Pavlović & Vicary 2013',
    authors: 'Bob Coecke, Dusko Pavlović and Jamie Vicary',
    title: 'A new description of orthogonal bases',
    journal: 'Mathematical Structures in Computer Science', volume: '23', issue: '3', pages: '555–567', year: 2013, doi: '10.1017/S0960129512000047',
    note: 'Spiders (commutative Frobenius algebras) are orthonormal bases. Cited as a whole; the text was not read.',
    checked: 'The publisher’s record (Crossref, doi:10.1017/S0960129512000047), 2026-12-03.',
  },
  // ---- Chapter 9: phases and complementarity ----
  bennett1984: {
    short: 'Bennett & Brassard 1984',
    authors: 'Charles H. Bennett and Gilles Brassard',
    title: 'Quantum cryptography: Public key distribution and coin tossing',
    journal: 'Theoretical Computer Science', volume: '560', pages: '7–11', year: 2014, doi: '10.1016/j.tcs.2014.05.025',
    note: 'BB84. First published in the Proceedings of the IEEE International Conference on Computers, Systems and Signal Processing, Bangalore, 1984; cited in its 2014 reprint, the version with a DOI.',
    checked: 'The publisher’s record of the reprint (Crossref, doi:10.1016/j.tcs.2014.05.025), 2026-12-03; the 1984 details are as the reprint gives them.',
  },
  ekert1991: {
    short: 'Ekert 1991',
    authors: 'Artur K. Ekert',
    title: 'Quantum cryptography based on Bell’s theorem',
    journal: 'Physical Review Letters', volume: '67', pages: '661–663', year: 1991, doi: '10.1103/PhysRevLett.67.661',
    note: 'Entanglement-based key distribution.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.67.661), 2026-12-03.',
  },
  coecke2011: {
    short: 'Coecke & Duncan 2011',
    authors: 'Bob Coecke and Ross Duncan',
    title: 'Interacting quantum observables: categorical algebra and diagrammatics',
    journal: 'New Journal of Physics', volume: '13', issue: '4', pages: '043016', year: 2011, doi: '10.1088/1367-2630/13/4/043016',
    note: 'The ZX-calculus: phases and (strong) complementarity with spiders.',
    checked: 'The publisher’s record (Crossref, doi:10.1088/1367-2630/13/4/043016), 2026-12-03.',
  },
  backens2014: {
    short: 'Backens 2014',
    authors: 'Miriam Backens',
    title: 'The ZX-calculus is complete for stabilizer quantum mechanics',
    journal: 'New Journal of Physics', volume: '16', issue: '9', pages: '093021', year: 2014, doi: '10.1088/1367-2630/16/9/093021',
    note: 'Completeness of the ZX-calculus for Clifford (stabilizer) diagrams.',
    checked: 'The publisher’s record (Crossref, doi:10.1088/1367-2630/16/9/093021), 2026-12-03.',
  },
  vandewetering2020: {
    short: 'van de Wetering 2020',
    authors: 'John van de Wetering',
    title: 'ZX-calculus for the working quantum computer scientist',
    arxiv: '2012.13966', year: 2020,
    note: 'A survey of the ZX-calculus.',
    checked: 'The arXiv abstract page (arxiv.org/abs/2012.13966, v1 of 27 December 2020), 2026-12-03.',
  },
  // ---- Chapter 10: the full picture ----
  selinger2007: {
    short: 'Selinger 2007',
    authors: 'Peter Selinger',
    title: 'Dagger compact closed categories and completely positive maps',
    journal: 'Electronic Notes in Theoretical Computer Science', volume: '170', pages: '139–163', year: 2007, doi: '10.1016/j.entcs.2006.12.018',
    note: 'Doubling (the CPM construction) and impure processes.',
    checked: 'The publisher’s record (Crossref, doi:10.1016/j.entcs.2006.12.018), 2026-12-03.',
  },
  abramsky2004: {
    short: 'Abramsky & Coecke 2004',
    authors: 'Samson Abramsky and Bob Coecke',
    title: 'A categorical semantics of quantum protocols',
    booktitle: 'Proceedings of the 19th Annual IEEE Symposium on Logic in Computer Science (LICS 2004)', pages: '415–425', year: 2004, doi: '10.1109/LICS.2004.1319636',
    note: 'The categorical axiomatics behind the pictures.',
    checked: 'The publisher’s record (Crossref, doi:10.1109/LICS.2004.1319636), 2026-12-03.',
  },
  // ---- Chapter 12: computation ----
  deutsch1992: {
    short: 'Deutsch & Jozsa 1992',
    authors: 'David Deutsch and Richard Jozsa',
    title: 'Rapid solution of problems by quantum computation',
    journal: 'Proceedings of the Royal Society of London. Series A: Mathematical and Physical Sciences', volume: '439', issue: '1907', pages: '553–558', year: 1992, doi: '10.1098/rspa.1992.0167',
    note: 'The Deutsch–Jozsa algorithm.',
    checked: 'The publisher’s record (Crossref, doi:10.1098/rspa.1992.0167), 2026-12-03.',
  },
  grover1996: {
    short: 'Grover 1996',
    authors: 'Lov K. Grover',
    title: 'A fast quantum mechanical algorithm for database search',
    booktitle: 'Proceedings of the Twenty-Eighth Annual ACM Symposium on Theory of Computing (STOC ’96)', pages: '212–219', year: 1996, doi: '10.1145/237814.237866',
    note: 'Quantum search.',
    checked: 'The publisher’s record (Crossref, doi:10.1145/237814.237866), 2026-12-03.',
  },
  simon1997: {
    short: 'Simon 1997',
    authors: 'Daniel R. Simon',
    title: 'On the power of quantum computation',
    journal: 'SIAM Journal on Computing', volume: '26', issue: '5', pages: '1474–1483', year: 1997, doi: '10.1137/S0097539796298637',
    note: 'Simon’s problem, the first hidden-subgroup algorithm with an exponential speed-up.',
    checked: 'The publisher’s record (Crossref, doi:10.1137/S0097539796298637), 2026-12-03.',
  },
  raussendorf2001: {
    short: 'Raussendorf & Briegel 2001',
    authors: 'Robert Raussendorf and Hans J. Briegel',
    title: 'A one-way quantum computer',
    journal: 'Physical Review Letters', volume: '86', issue: '22', pages: '5188–5191', year: 2001, doi: '10.1103/PhysRevLett.86.5188',
    note: 'Measurement-based (one-way) quantum computation.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.86.5188), 2026-12-03.',
  },
  backens2021: {
    short: 'Backens et al. 2021',
    authors: 'Miriam Backens, Hector Miller-Bakewell, Giovanni de Felice, Leo Lobski and John van de Wetering',
    title: 'There and back again: A circuit extraction tale',
    journal: 'Quantum', volume: '5', pages: '421', year: 2021, doi: '10.22331/q-2021-03-25-421',
    note: 'Gflow in three measurement planes, and circuits extracted from patterns with it; PQS §9.5 is based on it.',
    checked: 'The publisher’s record (Crossref, doi:10.22331/q-2021-03-25-421), 2026-12-10.',
  },
  backens2019: {
    short: 'Backens & Kissinger 2019',
    authors: 'Miriam Backens and Aleks Kissinger',
    title: 'ZH: A complete graphical calculus for quantum computations involving classical non-linearity',
    journal: 'Electronic Proceedings in Theoretical Computer Science', volume: '287', pages: '23–42', year: 2019, doi: '10.4204/EPTCS.287.2',
    note: 'The H-box and the ZH-calculus; PQS §10.2 takes its H-boxes from it.',
    checked: 'The publisher’s record (Crossref, doi:10.4204/EPTCS.287.2), 2026-12-10.',
  },
  hein2004: {
    short: 'Hein, Eisert & Briegel 2004',
    authors: 'M. Hein, J. Eisert and H. J. Briegel',
    title: 'Multiparty entanglement in graph states',
    journal: 'Physical Review A', volume: '69', issue: '6', pages: '062311', year: 2004, doi: '10.1103/PhysRevA.69.062311',
    note: 'Graph states.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevA.69.062311), 2026-12-03.',
  },
  // ---- Chapter 13: resources ----
  nielsen1999: {
    short: 'Nielsen 1999',
    authors: 'M. A. Nielsen',
    title: 'Conditions for a class of entanglement transformations',
    journal: 'Physical Review Letters', volume: '83', issue: '2', pages: '436–439', year: 1999, doi: '10.1103/PhysRevLett.83.436',
    note: 'Majorisation and LOCC conversion of pure states.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevLett.83.436), 2026-12-03.',
  },
  dur2000: {
    short: 'Dür, Vidal & Cirac 2000',
    authors: 'W. Dür, G. Vidal and J. I. Cirac',
    title: 'Three qubits can be entangled in two inequivalent ways',
    journal: 'Physical Review A', volume: '62', issue: '6', pages: '062314', year: 2000, doi: '10.1103/PhysRevA.62.062314',
    note: 'GHZ and W: the two SLOCC classes of genuinely entangled three-qubit states.',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevA.62.062314), 2026-12-03.',
  },
  coecke2010: {
    short: 'Coecke & Kissinger 2010',
    authors: 'Bob Coecke and Aleks Kissinger',
    title: 'The compositional structure of multipartite quantum entanglement',
    booktitle: 'Automata, Languages and Programming (ICALP 2010), Part II, Lecture Notes in Computer Science 6199', pages: '297–308', year: 2010, doi: '10.1007/978-3-642-14162-1_25',
    note: 'GHZ and W as spiders and anti-spiders. Longer version: arXiv:1002.2540.',
    checked: 'The Springer chapter page and the arXiv abstract page (arXiv:1002.2540), 2026-12-03.',
  },
  // ---- Chapter 11: foundations ----
  bell1964: {
    short: 'Bell 1964',
    authors: 'J. S. Bell',
    title: 'On the Einstein Podolsky Rosen paradox',
    journal: 'Physics Physique Fizika', volume: '1', issue: '3', pages: '195–200', year: 1964, doi: '10.1103/PhysicsPhysiqueFizika.1.195',
    note: 'The first non-locality proof (Bell’s theorem).',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysicsPhysiqueFizika.1.195), 2026-12-03.',
  },
  greenberger1990: {
    short: 'Greenberger et al. 1990',
    authors: 'Daniel M. Greenberger, Michael A. Horne, Abner Shimony and Anton Zeilinger',
    title: 'Bell’s theorem without inequalities',
    journal: 'American Journal of Physics', volume: '58', issue: '12', pages: '1131–1143', year: 1990, doi: '10.1119/1.16243',
    note: 'The GHZ state and argument.',
    checked: 'The publisher’s record (Crossref, doi:10.1119/1.16243), 2026-12-03.',
  },
  mermin1990: {
    short: 'Mermin 1990',
    authors: 'N. David Mermin',
    title: 'Quantum mysteries revisited',
    journal: 'American Journal of Physics', volume: '58', issue: '8', pages: '731–734', year: 1990, doi: '10.1119/1.16503',
    note: 'The GHZ argument with the measurements XXX, XYY, YXY, YYX.',
    checked: 'The publisher’s record (Crossref, doi:10.1119/1.16503), 2026-12-03.',
  },
  spekkens2007: {
    short: 'Spekkens 2007',
    authors: 'Robert W. Spekkens',
    title: 'Evidence for the epistemic view of quantum states: A toy theory',
    journal: 'Physical Review A', volume: '75', issue: '3', pages: '032110', year: 2007, doi: '10.1103/PhysRevA.75.032110',
    note: 'Spekkens’ toy theory. (Its arXiv version, quant-ph/0401052, is titled “In defense of the epistemic view of quantum states: a toy theory”.)',
    checked: 'The publisher’s record (Crossref, doi:10.1103/PhysRevA.75.032110: title, volume, issue, 2007) and the arXiv abstract page, 2026-12-03.',
  },
  coecke2011phase: {
    short: 'Coecke, Edwards & Spekkens 2011',
    authors: 'Bob Coecke, Bill Edwards and Robert W. Spekkens',
    title: 'Phase groups and the origin of non-locality for qubits',
    journal: 'Electronic Notes in Theoretical Computer Science', volume: '270', issue: '2', pages: '15–36', year: 2011, doi: '10.1016/j.entcs.2011.01.021',
    note: 'The phase group as the difference between qubits and the toy theory.',
    checked: 'The publisher’s record (Crossref, doi:10.1016/j.entcs.2011.01.021), 2026-12-03.',
  },
  backens2015: {
    short: 'Backens & Nabi Duman 2016',
    authors: 'Miriam Backens and Ali Nabi Duman',
    title: 'A complete graphical calculus for Spekkens’ toy bit theory',
    journal: 'Foundations of Physics', volume: '46', issue: '1', pages: '70–103', year: 2016, doi: '10.1007/s10701-015-9957-7',
    note: 'The toy-theory ZX-calculus and its completeness. Published online in 2015, the year PQP gives (arXiv:1411.1618).',
    checked: 'The publisher’s record (Crossref, doi:10.1007/s10701-015-9957-7: pages 70–103, volume 46, issue 1; online 2015-10-07), 2026-12-03.',
  },
  kitaev1997: {
    short: 'Kitaev 1997',
    authors: 'A. Yu. Kitaev',
    title: 'Quantum computations: algorithms and error correction',
    journal: 'Russian Mathematical Surveys', volume: '52', issue: '6', pages: '1191–1249', year: 1997, doi: '10.1070/RM1997v052n06ABEH002155',
    note: 'Among much else, the Solovay–Kitaev theorem and algorithm, as PQS §11.7 cites it.',
    checked: 'The publisher’s record (Crossref, doi:10.1070/RM1997v052n06ABEH002155: volume 52, issue 6, pages 1191–1249), 2026-12-21.',
  },
  dawson2006: {
    short: 'Dawson & Nielsen 2006',
    authors: 'Christopher M. Dawson and Michael A. Nielsen',
    title: 'The Solovay–Kitaev algorithm',
    journal: 'Quantum Information and Computation', volume: '6', issue: '1', pages: '81–95', year: 2006, doi: '10.26421/QIC6.1-6',
    note: 'The version of the algorithm the Approximation View runs: balanced group commutators, sequences of O(log^3.97(1/ε)) gates found in O(log^2.71(1/ε)) time (arXiv:quant-ph/0505030).',
    checked: 'The publisher’s record (Crossref, doi:10.26421/QIC6.1-6: volume 6, issue 1, pages 81–95, January 2006); the exponents from the arXiv abstract, 2026-12-21.',
  },
  matsumoto2008: {
    short: 'Matsumoto & Amano 2008',
    authors: 'Ken Matsumoto and Kazuyuki Amano',
    title: 'Representation of quantum circuits with Clifford and π/8 gates',
    arxiv: '0806.3834', year: 2008,
    note: 'A normal form for one-qubit Clifford+T circuits, unique for each unitary, and the count 192(3·2ⁿ − 2) of unitaries with at most n T gates (the 192 counts the eight global phases ω^k).',
    checked: 'The arXiv record and abstract (submitted 24 June 2008), 2026-12-21.',
  },
  ross2016: {
    short: 'Ross & Selinger 2016',
    authors: 'Neil J. Ross and Peter Selinger',
    title: 'Optimal ancilla-free Clifford+T approximation of z-rotations',
    journal: 'Quantum Information and Computation', volume: '16', issue: '11–12', pages: '901–953', year: 2016, doi: '10.26421/QIC16.11-12-1',
    note: 'Z rotations with about 3 log₂(1/ε) T gates, which is optimal, as PQS §11.7 cites it.',
    checked: 'The publisher’s record (Crossref, doi:10.26421/QIC16.11-12-1: volume 16, issue 11&12, pages 901–953, September 2016); the optimality as PQS §11.7 states it, 2026-12-21.',
  },
};

/** The full reference as HTML-safe text parts. */
export function formatEntry(e) {
  const article = e.journal || e.booktitle || e.arxiv;
  const parts = [`${e.authors}.`, article ? `“${e.title}.”` : `<em>${e.title}</em>.`];
  if (e.journal) parts.push(`<em>${e.journal}</em> ${e.volume}${e.issue ? `(${e.issue})` : ''}, ${e.pages}, ${e.year}.`);
  else if (e.booktitle) parts.push(`In <em>${e.booktitle}</em>, ${e.pages}, ${e.year}.`);   // a paper in proceedings
  else if (e.arxiv) parts.push(`arXiv:<a href="https://arxiv.org/abs/${e.arxiv}">${e.arxiv}</a>, ${e.year}.`);
  else parts.push(`${e.publisher}, ${e.year}.`);
  if (e.isbn) parts.push(`ISBN ${e.isbn}.`);
  if (e.doi) parts.push(`doi:<a href="https://doi.org/${e.doi}">${e.doi}</a>.`);
  if (e.url) parts.push(`<a href="${e.url}">${e.url}</a>`);
  return parts.join(' ');
}
