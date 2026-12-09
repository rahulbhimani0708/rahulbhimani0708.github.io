import { contact } from '../../content/site';
import { esc } from '../html';
import { linkAttrs, newTabHint, openSection, sectionEyebrow } from './shared';

export function renderContact(formEndpoint: string): string {
  const f = contact.form;
  const direct = contact.direct
    .map(
      (d) => `<li><span class="direct__label">${esc(d.label)}</span><a class="direct__link" ${linkAttrs(d.href)}>${esc(d.text)}${newTabHint(d.href)}</a></li>`,
    )
    .join('');
  const options = f.types.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
  const ready = Boolean(formEndpoint);

  return `
${openSection('contact')}
  <div class="container contact">
    <div class="contact__intro">
      ${sectionEyebrow('contact')}
      <h2 class="section__title" id="contact-heading">${esc(contact.heading)}</h2>
      <p class="section__body">${esc(contact.body)}</p>
      <h3 class="direct__heading">${esc(contact.directHeading)}</h3>
      <ul class="direct">${direct}</ul>
    </div>
    <form class="card form" aria-label="${esc(f.label)}" data-contact-form method="POST"${ready ? ` action="${esc(formEndpoint)}"` : ''}>
      <input type="hidden" name="_subject" value="${esc(f.subject)}" />
      <div class="form__hp" aria-hidden="true">
        <label>Leave this empty <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" /></label>
      </div>
      <div class="form__row form__row--2">
        <label class="field">
          <span class="field__label">${esc(f.fields.name)}</span>
          <input class="field__input" type="text" name="name" autocomplete="name" required maxlength="120" />
        </label>
        <label class="field">
          <span class="field__label">${esc(f.fields.email)}</span>
          <input class="field__input" type="email" name="email" autocomplete="email" required maxlength="200" />
        </label>
      </div>
      <div class="form__row form__row--2">
        <label class="field">
          <span class="field__label">${esc(f.fields.organisation)} <span class="field__hint">(${esc(f.fields.organisationHint)})</span></span>
          <input class="field__input" type="text" name="organisation" autocomplete="organization" maxlength="160" />
        </label>
        <label class="field">
          <span class="field__label">${esc(f.fields.type)}</span>
          <select class="field__input" name="type" required>
            <option value="" disabled selected>${esc(f.fields.typePlaceholder)}</option>
            ${options}
          </select>
        </label>
      </div>
      <label class="field">
        <span class="field__label">${esc(f.fields.message)}</span>
        <textarea class="field__input" name="message" rows="6" required maxlength="5000"></textarea>
      </label>
      <div class="form__foot">
        <button class="btn btn--primary" type="submit"${ready ? '' : ' disabled aria-describedby="form-status"'}
          data-label="${esc(f.submit)}" data-label-busy="${esc(f.sending)}">${esc(f.submit)}</button>
        <p class="form__status" id="form-status" role="status" aria-live="polite" data-form-status
          data-success="${esc(f.success)}" data-error="${esc(f.error)}">${ready ? '' : esc(f.notConfigured)}</p>
      </div>
    </form>
  </div>
</section>`;
}
