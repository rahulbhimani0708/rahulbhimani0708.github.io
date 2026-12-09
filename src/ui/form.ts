/** Contact form: posts to Formspree (VITE_FORMSPREE_ENDPOINT) without leaving the page. */
export function initForm(): void {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;

  const status = form.querySelector<HTMLElement>('[data-form-status]');
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const typeSelect = form.querySelector<HTMLSelectElement>('select[name="type"]');

  // "Book a training programme" etc. preselect the enquiry type.
  document.addEventListener('click', (e) => {
    const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-contact-type]');
    if (trigger && typeSelect) typeSelect.value = trigger.dataset.contactType ?? '';
  });

  // Validation state: aria-invalid only after the visitor has interacted with a field
  // (left it, or tried to submit), so an untouched form never opens covered in errors.
  type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const fields = Array.from(form.querySelectorAll<Field>('.field__input'));
  const touched = new WeakSet<Field>();
  const markValidity = (el: Field): void => {
    if (!touched.has(el)) return;
    if (el.validity.valid) el.removeAttribute('aria-invalid');
    else el.setAttribute('aria-invalid', 'true');
  };
  for (const el of fields) {
    el.addEventListener('blur', () => {
      touched.add(el);
      markValidity(el);
    });
    el.addEventListener('input', () => markValidity(el));
    el.addEventListener('change', () => markValidity(el));
    // Fired by the browser for each invalid field when submission is attempted.
    el.addEventListener('invalid', () => {
      touched.add(el);
      el.setAttribute('aria-invalid', 'true');
    });
  }
  form.addEventListener('reset', () => {
    for (const el of fields) {
      touched.delete(el);
      el.removeAttribute('aria-invalid');
    }
  });

  const setStatus = (text: string, kind: 'success' | 'error' | '') => {
    if (!status) return;
    status.textContent = text;
    status.classList.toggle('is-success', kind === 'success');
    status.classList.toggle('is-error', kind === 'error');
  };

  form.addEventListener('submit', async (e) => {
    const endpoint = form.getAttribute('action');
    if (!endpoint || !submit) return;
    e.preventDefault();

    // Honeypot filled in: quietly pretend success.
    const trap = form.elements.namedItem('_gotcha') as HTMLInputElement | null;
    if (trap?.value) {
      form.reset();
      setStatus(status?.dataset.success ?? '', 'success');
      return;
    }

    submit.disabled = true;
    submit.textContent = submit.dataset.labelBusy ?? '';
    setStatus('', '');

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      setStatus(status?.dataset.success ?? '', 'success');
      window.dispatchEvent(new CustomEvent('rb:formsuccess'));
    } catch {
      setStatus(status?.dataset.error ?? '', 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = submit.dataset.label ?? '';
    }
  });
}
