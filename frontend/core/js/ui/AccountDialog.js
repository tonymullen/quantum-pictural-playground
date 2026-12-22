/**
 * AccountDialog — logging in, creating an account, setting a password from a
 * link, and changing it: one modal card in the welcome splash's style.
 *
 *   openAccountDialog(Account, { mode, token, link }) → Promise<user | null>   (null if canceled)
 *
 *   mode 'login'     email and password; "Create an account" switches to…
 *        'register'  name, email, password (twice); with an invitation link (token, link:
 *                    { kind: 'invite', email, role }) the email is the invitation's
 *        'reset'     a new password (twice), from a password-reset link (token, link)
 *        'change'    the current password and a new one (signed in)
 *
 * There is no "forgot password" email: the app sends none. The administrator
 * (or a teacher, through them) makes a reset link instead, and the dialog says so.
 */
import { DIAGRAM } from './Splash.js';

const MIN = 8;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const FORMS = {
  login: () => `
    <h2>Log in</h2>
    <label>Email <input name="email" type="email" autocomplete="username" spellcheck="false" required></label>
    <label>Password <input name="password" type="password" autocomplete="current-password" required></label>
    <p class="login-note">No account yet? <a href="#" data-go="register">Create one</a>.
      Forgotten your password? Ask your teacher or the site’s administrator for a link to set a new one.</p>`,
  register: link => `
    <h2>${link && link.role === 'teacher' ? 'You’re invited to teach' : 'Create an account'}</h2>
    ${link ? `<p class="login-note">${link.role === 'teacher'
      ? 'Your account will be a teacher’s: you can create classes and assign your own exercises.'
      : 'Finish setting up your account.'}</p>` : ''}
    <label>Name <span class="login-hint">(shown to your classmates and teachers)</span>
      <input name="displayName" type="text" autocomplete="name" maxlength="80"></label>
    <label>Email <input name="email" type="email" autocomplete="username" spellcheck="false" required
      ${link ? `value="${esc(link.email)}" readonly` : ''}></label>
    <label>Password <span class="login-hint">(at least ${MIN} characters)</span>
      <input name="password" type="password" autocomplete="new-password" minlength="${MIN}" required></label>
    <label>Password again <input name="password2" type="password" autocomplete="new-password" required></label>
    ${link ? '' : '<p class="login-note">Already have an account? <a href="#" data-go="login">Log in</a>.</p>'}`,
  reset: link => `
    <h2>Set a new password</h2>
    <p class="login-note">For <strong>${esc(link.email)}</strong>. Other places you are logged in will be logged out.</p>
    <input name="email" type="email" autocomplete="username" value="${esc(link.email)}" hidden>
    <label>New password <span class="login-hint">(at least ${MIN} characters)</span>
      <input name="password" type="password" autocomplete="new-password" minlength="${MIN}" required></label>
    <label>New password again <input name="password2" type="password" autocomplete="new-password" required></label>`,
  change: () => `
    <h2>Change your password</h2>
    <label>Current password <input name="current" type="password" autocomplete="current-password" required></label>
    <label>New password <span class="login-hint">(at least ${MIN} characters)</span>
      <input name="password" type="password" autocomplete="new-password" minlength="${MIN}" required></label>
    <label>New password again <input name="password2" type="password" autocomplete="new-password" required></label>
    <p class="login-note">Other places you are logged in will be logged out.</p>`,
};
const SUBMIT = { login: 'Log in', register: 'Create account', reset: 'Set password', change: 'Change password' };

export function openAccountDialog(account, { mode = 'login', token = null, link = null } = {}) {
  if (document.querySelector('.login-backdrop')) return Promise.resolve(null);
  return new Promise(resolve => {
    const back = document.createElement('div');
    back.className = 'login-backdrop';
    back.innerHTML = `
      <div class="login-card" role="dialog" aria-modal="true">
        <div class="login-art">${DIAGRAM}</div>
        <form class="login-dialog" novalidate></form>
      </div>`;
    document.body.appendChild(back);
    const form = back.querySelector('form');

    const close = user => { back.remove(); window.removeEventListener('keydown', onKey, true); resolve(user); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } };
    window.addEventListener('keydown', onKey, true);
    back.addEventListener('mousedown', e => { if (e.target === back) close(null); });
    // keys typed here are not editor shortcuts
    form.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });

    const show = m => {
      mode = m;
      back.querySelector('.login-card').setAttribute('aria-label', SUBMIT[m]);
      form.innerHTML = FORMS[m](link) + `
        <p class="login-error" role="alert" hidden></p>
        <div class="login-buttons">
          <button type="button" class="wb-btn login-cancel">Cancel</button>
          <button type="submit" class="wb-btn login-submit">${SUBMIT[m]}</button>
        </div>`;
      form.querySelector('.login-cancel').addEventListener('click', () => close(null));
      for (const a of form.querySelectorAll('[data-go]')) a.addEventListener('click', e => { e.preventDefault(); keepEmail(() => show(a.dataset.go)); });
      const f = form.elements;
      if (f.email && !f.email.value && m === 'login') { try { f.email.value = localStorage.getItem('qpp.lastEmail') || ''; } catch { /* no storage */ } }
      const first = [...form.querySelectorAll('input:not([hidden]):not([readonly])')].find(i => !i.value);
      (first || form.querySelector('input:not([hidden])')).focus();
    };
    // switching between Log in and Create an account keeps what was typed as the email
    const keepEmail = fn => { const v = form.elements.email ? form.elements.email.value : ''; fn(); if (v && form.elements.email && !form.elements.email.readOnly) form.elements.email.value = v; };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = form.querySelector('.login-error'), btn = form.querySelector('.login-submit');
      const f = form.elements, say = msg => { err.textContent = msg; err.hidden = false; };
      err.hidden = true;
      if (f.password2 && f.password.value !== f.password2.value) return say('The two passwords are not the same');
      if (mode !== 'login' && f.password.value.length < MIN) return say(`Use at least ${MIN} characters for the password`);
      btn.disabled = true;
      try {
        let user;
        if (mode === 'login') user = await account.login(f.email.value, f.password.value);
        else if (mode === 'register') user = await account.register({ email: f.email.value, password: f.password.value, displayName: f.displayName.value, token });
        else if (mode === 'reset') user = await account.resetPassword(token, f.password.value);
        else { await account.changePassword(f.current.value, f.password.value); user = account.user; }
        try { if (user && user.email) localStorage.setItem('qpp.lastEmail', user.email); } catch { /* no storage */ }
        close(user);
      } catch (ex) {
        say(ex.message);
        btn.disabled = false;
      }
    });
    show(mode);
  });
}
