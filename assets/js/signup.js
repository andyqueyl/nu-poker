// Join form: checks the fields, then sends to whatever endpoint is set in data-endpoint
// (a Google Form "formResponse" URL or a Formspree URL). With no endpoint yet, it says so.
(function () {
  const form = document.getElementById('signup');
  const msg = document.getElementById('signupMsg');
  if (!form) return;
  const NU_EMAIL = /^[^\s@]+@(u\.)?northwestern\.edu$/i;

  function say(text, ok) {
    msg.textContent = text;
    msg.hidden = false;
    msg.classList.toggle('ok', !!ok);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    if (!name) { say('Add your name.'); form.name.focus(); return; }
    if (!NU_EMAIL.test(email)) { say('Use your Northwestern email.'); form.email.focus(); return; }

    const endpoint = form.dataset.endpoint;
    if (!endpoint) { say('Sign-ups open soon.'); return; }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' }, mode: endpoint.includes('docs.google.com') ? 'no-cors' : 'cors' });
      if (res.type !== 'opaque' && !res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      say("You're on the list.", true);
    } catch (err) {
      say('Something went wrong. Try again or email us.');
    } finally {
      button.disabled = false;
    }
  });
})();
