/**
 * Contact Form Mailer — Cloudflare Worker + Firebase Mailer
 * Notifies: johanvanantwerp@gmail.com, ai@ionity.today, robin.d@ionity.today
 */
(function () {
  'use strict';

  const WORKER_ENDPOINT =
    (window.IONITY_CONTACT_WORKER || 'https://ionity-contact-mailer.ai-6c0.workers.dev') + '/api/contact';
  const FALLBACK_TO = 'johanvanantwerp@gmail.com,ai@ionity.today,robin.d@ionity.today';

  function init() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const btn = form.querySelector('button[type="submit"]');
    const statusEl = document.getElementById('contactStatus');

    const setStatus = (html, color) => {
      if (!statusEl) return;
      statusEl.innerHTML = html;
      statusEl.style.color = color || 'var(--cyan)';
      statusEl.style.display = 'block';
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = (document.getElementById('cf-name')?.value || '').trim();
      const email = (document.getElementById('cf-email')?.value || '').trim();
      const topic = (document.getElementById('cf-topic')?.value || 'General Inquiry').trim();
      const message = (document.getElementById('cf-msg')?.value || '').trim();
      const website = (document.getElementById('cf-hp')?.value || '').trim();

      if (!name || !email || !message) {
        setStatus('Please enter your name, email, and message.', '#ff6b6b');
        return;
      }

      const prevHtml = btn ? btn.innerHTML : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      setStatus('Transmitting to Johan, AI Desk & Robin…', 'var(--cyan)');

      try {
        const res = await fetch(WORKER_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, topic, message, website, source: window.location.href })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);

        setStatus('Sent! Johan, ai@ionity.today, and robin.d@ionity.today have been notified.', '#25d366');
        form.reset();
      } catch (err) {
        console.error('Contact mailer error:', err);
        const subj = encodeURIComponent(`[ionity.co.za] ${topic} — ${name}`);
        const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`);
        setStatus(
          `Could not reach the live mailer right now. <a href="mailto:${FALLBACK_TO}?subject=${subj}&body=${body}" style="color:var(--cyan);text-decoration:underline">Open email client</a> or <a href="https://wa.me/27646999877" target="_blank" rel="noopener" style="color:#25d366;text-decoration:underline">WhatsApp me</a>.`,
          '#ffb74d'
        );
      } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = prevHtml; }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
