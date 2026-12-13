// "Build with me" contact dialog.
// - Opens from any [data-contact-open] (links are intercepted) or when the URL hash is #build-with-me.
// - Closes on ×, Escape (native), backdrop click, or the success "Close" button.
// - Validates on submit; after the first attempt, fields re-validate as you type.
// Messages are saved to Supabase `messages` (read in /admin). The database re-checks every field and
// limits each email to 3 messages per 10 minutes (supabase/schema.sql), so this check is only for quick feedback.
import { supabase } from '@/lib/supabase';

type Payload = { firstName: string; lastName: string; email: string; company: string; message: string };

async function sendMessage(p: Payload): Promise<void> {
  if (!supabase) throw new Error('The contact form isn’t connected yet. Please reach me on Facebook for now.');
  const { error } = await supabase.from('messages').insert({
    first_name: p.firstName, last_name: p.lastName, email: p.email, company: p.company, message: p.message,
  });
  if (error) throw new Error(error.message.includes('Too many') ? error.message : 'Sorry, your message couldn’t be sent. Please try again.');
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initContactDialog(dialog: HTMLDialogElement) {
  const form = dialog.querySelector<HTMLFormElement>('[data-contact-form]')!;
  const success = dialog.querySelector<HTMLElement>('[data-contact-success]')!;
  const successText = dialog.querySelector<HTMLElement>('[data-contact-success-text]')!;
  const submit = form.querySelector<HTMLButtonElement>('[data-contact-submit]')!;
  const submitLabel = submit.querySelector('span')!;
  const sendError = form.querySelector<HTMLElement>('[data-contact-error]')!;
  const idleLabel = submitLabel.textContent ?? '';
  const errorsMsg = JSON.parse(dialog.dataset.errors ?? '{}') as Record<string, string>;
  let attempted = false;
  let opener: HTMLElement | null = null;

  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;

  const rules: Record<string, (v: string) => boolean> = {
    firstName: (v) => v.length > 0,
    lastName: (v) => v.length > 0,
    email: (v) => EMAIL_RE.test(v),
    message: (v) => v.length >= 10,
  };

  const check = (name: string) => {
    const el = field(name);
    const ok = rules[name](el.value.trim());
    const err = document.getElementById(`${el.id}-error`);
    el.setAttribute('aria-invalid', String(!ok));
    if (err) err.textContent = ok ? '' : errorsMsg[name] ?? '';
    return ok;
  };

  const reset = () => {
    form.reset();
    attempted = false;
    Object.keys(rules).forEach((n) => {
      const el = field(n);
      el.removeAttribute('aria-invalid');
      const err = document.getElementById(`${el.id}-error`);
      if (err) err.textContent = '';
    });
    form.hidden = false;
    sendError.textContent = '';
    success.classList.add('hidden');
    submit.disabled = false;
    submitLabel.textContent = idleLabel;
  };

  const open = (from?: HTMLElement | null) => {
    if (dialog.open) return;
    opener = from ?? (document.activeElement as HTMLElement | null);
    if (!success.classList.contains('hidden')) reset(); // start fresh after a sent message
    dialog.showModal();
    field('firstName').focus();
  };

  const close = () => dialog.close();

  // openers (delegated, so cards added later from Supabase work too)
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest?.<HTMLElement>('[data-contact-open]');
    if (el) { e.preventDefault(); open(el); }
  });
  if (location.hash === `#${dialog.id}`) open();
  window.addEventListener('hashchange', () => { if (location.hash === `#${dialog.id}`) open(); });

  // closers
  dialog.querySelectorAll<HTMLElement>('[data-contact-close]').forEach((el) => el.addEventListener('click', close));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); }); // backdrop
  dialog.addEventListener('close', () => {
    if (location.hash === `#${dialog.id}`) history.replaceState(null, '', location.pathname + location.search);
    opener?.focus();
  });

  // live re-validation after the first submit attempt
  form.addEventListener('input', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (attempted && rules[name]) check(name);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    attempted = true;
    const results = Object.keys(rules).map((n) => [n, check(n)] as const);
    const firstBad = results.find(([, ok]) => !ok);
    if (firstBad) { field(firstBad[0]).focus(); return; }

    const data = Object.fromEntries(new FormData(form)) as unknown as Payload;
    (Object.keys(data) as (keyof Payload)[]).forEach((k) => (data[k] = String(data[k]).trim()));

    sendError.textContent = '';
    submit.disabled = true;
    submitLabel.textContent = dialog.dataset.sending ?? 'Sending…';
    try {
      await sendMessage(data);
      successText.textContent = (dialog.dataset.successText ?? '')
        .replace('{name}', data.firstName)
        .replace('{email}', data.email);
      form.hidden = true;
      success.classList.remove('hidden');
      success.querySelector<HTMLElement>('[data-contact-close]')?.focus();
    } catch (err) {
      submit.disabled = false;
      submitLabel.textContent = idleLabel;
      sendError.textContent = err instanceof Error ? err.message : String(err);
    }
  });
}
