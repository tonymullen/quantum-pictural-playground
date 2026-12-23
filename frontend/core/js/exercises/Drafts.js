/**
 * Drafts — an exercise a teacher is writing: the same fields as an exercise (title, level, statement, done,
 * checks …), with draft: true, the starter workbook saved with it, and the classes it is assigned to.
 *
 *   newDraft(title)          an empty draft
 *   draftFrom(ex, starter)   one's own version of an existing exercise (a textbook one): the same statement and
 *                            checks, as a draft; `starter` (documents and layout) becomes its starter
 */
export function newDraft(title = '') {
  return { draft: true, title, level: 1, statement: '', done: '', ungraded: [], checks: [], starter: null, assigned: [] };
}

export function draftFrom(ex, starter = null) {
  const { id, number, book, chapter, className, answers, ...rest } = JSON.parse(JSON.stringify(ex));   // eslint-disable-line no-unused-vars
  return { ...newDraft(), ...rest, title: rest.title || '', draft: true, starter, assigned: [] };
}
