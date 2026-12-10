import { api, page, table, column, blood, field, groupField, fieldsHtml, formValues, esc } from '/shared/Utilities/ui.js';

export async function render(root, ctx) {
  const target = page(root, 'Find donors', '');
  const fields = [
    groupField('blood_group', 'Requested blood group'),
    field('district', 'District (blank = all)', { required: false, maxlength: 50 }),
    field('match', 'Blood group match', { options: [['compatible', 'Compatible groups'], ['exact', 'Same group only']] })
  ];
  const defaults = { blood_group: 'A+', district: '', match: 'compatible' };
  target.innerHTML = `<section class="card"><form class="inline-form">${fieldsHtml(fields, ctx.search || defaults)}
    <button type="submit">Search</button><button type="button" class="secondary" id="reset-search">Clear</button></form>
    <p class="muted" style="margin-top:12px">Only eligible, available donors appear. See Donors for all records.</p></section>
    <p id="search-summary" class="muted" style="margin-bottom:12px" aria-live="polite"></p><div id="matches"></div>`;
  const form = target.querySelector('form');
  const summary = target.querySelector('#search-summary');
  const results = target.querySelector('#matches');
  const searchButton = form.querySelector('button[type="submit"]');
  let version = 0;
  async function search() {
    const request = ++version;
    const values = formValues(form, fields);
    values.district = values.district.trim();
    ctx.search = values;
    searchButton.disabled = true;
    results.innerHTML = '';
    summary.textContent = 'Searching…';
    try {
      const rows = await api('/find?' + new URLSearchParams(values));
      if (request !== version) return;
      summary.textContent = `${rows.length} matching donor(s) · ${values.match === 'exact' ? 'Same group' : 'Compatible groups'} for ${values.blood_group} · ${values.district || 'All districts'}`;
      table(results, rows, [column('Name','full_name'), column('Blood group','blood_group',blood), column('District','district'), column('Phone','phone'), column('Last donation','last_donation')], undefined, {search:false, empty:'No eligible donors match. Try all districts or compatible groups.'});
    } catch (error) {
      if (request !== version) return;
      summary.textContent = 'Search failed. Please try again.';
      results.innerHTML = `<div class="notice">${esc(error.message)}</div>`;
    } finally { if (request === version) searchButton.disabled = false; }
  }
  form.onsubmit = e => { e.preventDefault(); search(); };
  target.querySelector('#reset-search').onclick = () => {
    for (const [key, value] of Object.entries(defaults)) form.elements.namedItem(key).value = value;
    search();
  };
  await search();
}
