/** A second click confirms (the app has no dialogs): the first one asks the question on the button, for 4 seconds. */
export function confirmClick(btn, question, action) {
  if (btn.dataset.armed) { action(); return; }
  btn.dataset.armed = '1';
  const was = btn.textContent;
  btn.textContent = question;
  btn.classList.add('armed');
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = was; btn.classList.remove('armed'); } }, 4000);
}
