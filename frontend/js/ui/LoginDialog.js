/**
 * LoginDialog — sign in with an email address and password.
 *
 * During development the server accepts any email with the password
 * "password" (backend AUTH_MODE=password); the dialog says so. Real sign-in
 * (Google, GitHub) will replace this dialog's form, not its callers.
 *
 *   openLoginDialog(Account) → Promise<user | null>   (null if cancelled)
 */
export function openLoginDialog(account) {
  if (document.querySelector('.login-backdrop')) return Promise.resolve(null);
  return new Promise(resolve => {
    const back = document.createElement('div');
    back.className = 'login-backdrop';
    back.innerHTML = `
      <form class="login-dialog" novalidate>
        <h2>Log in</h2>
        <label>Email <input name="email" type="email" autocomplete="username" spellcheck="false" required></label>
        <label>Password <input name="password" type="password" autocomplete="current-password" required></label>
        <p class="login-note">Development sign-in: any email address works, and the password is <code>password</code>.
          Your account is created the first time you log in.</p>
        <p class="login-error" hidden></p>
        <div class="login-buttons">
          <button type="button" class="wb-btn login-cancel">Cancel</button>
          <button type="submit" class="wb-btn login-submit">Log in</button>
        </div>
      </form>`;
    document.body.appendChild(back);
    const form = back.querySelector('form'), err = back.querySelector('.login-error');
    const email = form.elements.email, password = form.elements.password;
    try { email.value = localStorage.getItem('qpp.lastEmail') || ''; } catch { /* no storage */ }
    (email.value ? password : email).focus();

    const close = user => { back.remove(); window.removeEventListener('keydown', onKey, true); resolve(user); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } };
    window.addEventListener('keydown', onKey, true);
    back.addEventListener('mousedown', e => { if (e.target === back) close(null); });
    back.querySelector('.login-cancel').addEventListener('click', () => close(null));
    // keys typed here are not editor shortcuts
    form.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      err.hidden = true;
      const btn = form.querySelector('.login-submit');
      btn.disabled = true;
      try {
        const user = await account.login(email.value, password.value);
        try { localStorage.setItem('qpp.lastEmail', user.email || email.value); } catch { /* no storage */ }
        close(user);
      } catch (ex) {
        err.textContent = ex.message; err.hidden = false;
        btn.disabled = false;
      }
    });
  });
}
