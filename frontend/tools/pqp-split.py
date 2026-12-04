#!/usr/bin/env python3
"""
pqp-split — PQP's text, one file per chapter, with page markers, for
checking citations while writing the textbook.

    python3 -m pip install pypdf
    python3 tools/pqp-split.py /path/to/PQP.pdf OUT_DIR [first last]

Writes OUT_DIR/chNN.txt for chapters first..last (default 3..13), each page
headed  === PDF page N (printed page P) ===  so a result can be cited by
its printed page. The PDF is the authors' (cs.ox.ac.uk/people/aleks.kissinger/PQP.pdf);
its top-level outline gives the chapters, in order (Preface = 0, Introduction = 1, …).
Formulas and diagrams come out garbled: open the PDF pages to see them.
"""
import os, sys
import pypdf

src, out = sys.argv[1], sys.argv[2]
first, last = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (3, 13)
r = pypdf.PdfReader(src)
n = len(r.pages)
labels = r.page_labels if hasattr(r, 'page_labels') else [str(i + 1) for i in range(n)]
tops = []
for item in r.outline:
    if isinstance(item, list):
        continue
    try:
        tops.append((item.title, r.get_destination_page_number(item)))
    except Exception:
        pass
os.makedirs(out, exist_ok=True)
for i, (title, p) in enumerate(tops):
    if not (first <= i <= last):
        continue
    end = min([q for _, q in tops if q > p] + [n])
    with open(os.path.join(out, f'ch{i:02d}.txt'), 'w') as f:
        for k in range(p, end):
            f.write(f'\n=== PDF page {k + 1} (printed page {labels[k]}) ===\n')
            try:
                f.write(r.pages[k].extract_text() or '')
            except Exception as ex:
                f.write(f'[extract failed: {ex}]')
    print(f'ch{i:02d}: PDF pages {p + 1}-{end}, printed {labels[p]}-{labels[end - 1]}  {title}')
