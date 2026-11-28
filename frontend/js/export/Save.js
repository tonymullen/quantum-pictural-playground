/**
 * Save — write an export to a file the user picks.
 *
 * Where the browser can (Chrome, Edge: the File System Access API), Save
 * opens a save dialog, so the user chooses the folder and the name. Elsewhere
 * the file is downloaded (to the browser's downloads folder, or wherever its
 * settings say — some browsers ask each time).
 */
export const canChooseLocation = () => typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';

const TYPES = {
  png: { description: 'PNG image', accept: { 'image/png': ['.png'] } },
  jpg: { description: 'JPEG image', accept: { 'image/jpeg': ['.jpg', '.jpeg'] } },
  pdf: { description: 'PDF document', accept: { 'application/pdf': ['.pdf'] } },
  tex: { description: 'LaTeX', accept: { 'text/x-tex': ['.tex'] } },
};

/**
 * @param {Blob} blob
 * @param {string} name   the suggested file name, with its extension
 * @returns {Promise<{ how: 'picked'|'downloaded'|'cancelled', name: string }>}
 */
export async function saveBlob(blob, name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (canChooseLocation()) {
    try {
      const handle = await window.showSaveFilePicker({ suggestedName: name, types: TYPES[ext] ? [TYPES[ext]] : undefined });
      const w = await handle.createWritable();
      await w.write(blob); await w.close();
      return { how: 'picked', name: handle.name };
    } catch (e) {
      if (e && e.name === 'AbortError') return { how: 'cancelled', name };
      // e.g. not allowed here: fall back to a download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { how: 'downloaded', name };
}
