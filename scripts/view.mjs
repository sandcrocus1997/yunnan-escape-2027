const safe = Symbol('safe-html');
export function raw(value) {
  return { [safe]: value };
}
export function escape(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ],
  );
}
function content(value) {
  if (Array.isArray(value)) return value.map(content).join('');
  return value && typeof value === 'object' && safe in value
    ? value[safe]
    : escape(value);
}
export function h(strings, ...values) {
  return raw(
    strings.reduce(
      (html, part, index) => html + part + content(values[index]),
      '',
    ),
  );
}
export function markup(fragment) {
  return content(fragment);
}
export function render(element, fragment) {
  element.innerHTML = markup(fragment);
}
export function attr(enabled, name) {
  return enabled ? raw(` ${name}`) : '';
}
export function asList(value) {
  return Array.isArray(value) ? value : value ? [value] : [];
}
export function text(value) {
  if (Array.isArray(value)) return value.map(text).join(' · ');
  if (value && typeof value === 'object')
    return Object.values(value).filter(Boolean).map(text).join(' · ');
  return String(value ?? '');
}
export function link(url, label, cssClass = 'link-button') {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password)
      return h`<a href="${parsed.href}" class="${cssClass}" rel="noopener noreferrer">${label}</a>`;
  } catch {
    /* Missing or malformed link. */
  }
  return '';
}
export function btn(label, action, value = '', options = {}) {
  return h`<button type="button" class="button${options.primary ? ' primary' : ''}" data-action="${action}" data-value="${value}"${attr(options.disabled, 'disabled')}${options.pressed !== undefined ? h` aria-pressed="${options.pressed}"` : ''}>${label}</button>`;
}
export function jump(label, url, primary = false) {
  return h`<a href="${url}" class="button${primary ? ' primary' : ''}">${label}</a>`;
}
export function field(label, input) {
  return h`<label class="field"><span>${label}</span>${input}</label>`;
}
export function select(label, key, options, value, item = '') {
  return field(
    label,
    h`<select data-field="${key}" data-item="${item}">${options.map(([id, title]) => h`<option value="${id}"${attr(String(id) === String(value), 'selected')}>${title}</option>`)}</select>`,
  );
}
export function details(title, body, options = {}) {
  return h`<details class="details ${options.className || ''}" id="${options.id || ''}"${attr(options.open, 'open')}><summary>${title}</summary><div class="details-body">${body}</div></details>`;
}
export function list(values) {
  const items = asList(values).filter(Boolean);
  return items.length
    ? h`<ul class="compact-list">${items.map((item) => h`<li>${text(item)}</li>`)}</ul>`
    : '';
}
export function facts(pairs, kind = 'facts') {
  return h`<dl class="${kind}">${pairs.filter(([, value]) => value !== '' && value !== null && value !== undefined).map(([label, value]) => h`<dt>${label}</dt><dd>${value}</dd>`)}</dl>`;
}
export function head(kicker, title, description = '') {
  return h`<div class="page-head shell"><p class="eyebrow">${kicker}</p><h1>${title}</h1>${description ? h`<p class="muted">${description}</p>` : ''}</div>`;
}
export function section(title, body, description = '') {
  return h`<section class="shell section"><div class="section-head"><h2>${title}</h2>${description ? h`<p class="muted">${description}</p>` : ''}</div>${body}</section>`;
}
const iconPaths = {
  home: 'M3 10 12 3l9 7v10h-7v-6h-4v6H3z',
  plans: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',
  itinerary: 'M6 5h12v16H6z M8 3v4 M16 3v4 M6 9h12 M9 13h6 M9 17h6',
  wishlist: 'M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z',
  budget: 'M3 6h18v12H3z M3 10h18 M7 15h4',
};
export function navIcon(key) {
  return h`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${iconPaths[key]}"></path></svg>`;
}
