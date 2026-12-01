const API = (window.API_URL || 'http://localhost:3000').replace(/\/+$/, '');

const $ = (sel) => document.querySelector(sel);
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

let products = [];

// ---------- Chamadas a API ----------
async function api(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Erro HTTP ${res.status}`);
  return body;
}

const listProducts = () => api('/products');
const getProduct = (id) => api(`/products/${id}`);
const createProduct = (p) => api('/products', { method: 'POST', body: JSON.stringify(p) });
const updateProduct = (id, p) => api(`/products/${id}`, { method: 'PUT', body: JSON.stringify(p) });
const deleteProduct = (id) => api(`/products/${id}`, { method: 'DELETE' });

// ---------- UI helpers ----------
let toastTimer;
function toast(msg, type = '') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = 'toast'), 2800);
}

function setStatus(ok) {
  const el = $('#api-status');
  el.textContent = ok ? 'API online' : 'API offline';
  el.className = `status ${ok ? 'status--ok' : 'status--error'}`;
}

function formData(form) {
  const fd = new FormData(form);
  return {
    name: fd.get('name').trim(),
    description: fd.get('description').trim(),
    price: Number(fd.get('price')),
  };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function productCard(p, { withActions = true, detailed = false } = {}) {
  const card = el('article', 'product');

  const top = el('div', 'product__top');
  top.append(el('span', 'product__name', p.name), el('span', 'product__id', `#${p.id}`));
  card.append(top);
  card.append(el('p', 'product__desc', p.description || ''));
  card.append(el('span', 'product__price', money.format(Number(p.price) || 0)));

  if (detailed && p.created_at) {
    card.append(el('span', 'detail-meta',
      `Cadastrado em ${new Date(p.created_at).toLocaleString('pt-BR')}`));
  }

  if (withActions) {
    const actions = el('div', 'product__actions');
    const edit = el('button', 'btn btn--ghost btn--sm', 'Editar');
    edit.type = 'button';
    edit.addEventListener('click', () => openEdit(p));
    const del = el('button', 'btn btn--danger btn--sm', 'Excluir');
    del.type = 'button';
    del.addEventListener('click', () => onDelete(p));
    actions.append(edit, del);
    card.append(actions);
  }
  return card;
}

// ---------- Lista ----------
function render() {
  const term = $('#filter').value.trim().toLowerCase();
  const visible = products.filter((p) => p.name.toLowerCase().includes(term));
  const grid = $('#products');
  grid.replaceChildren(...visible.map((p) => productCard(p)));
  $('#count').textContent = products.length;
  $('#empty').hidden = visible.length > 0;
  $('#empty').textContent = products.length ? 'Nenhum produto encontrado no filtro.' : 'Nenhum produto cadastrado.';
}

async function refresh() {
  try {
    products = await listProducts();
    setStatus(true);
    render();
  } catch (err) {
    setStatus(false);
    toast(`NÃ£o foi possÃ­vel carregar os produtos: ${err.message}`, 'error');
  }
}

// ---------- Cadastro ----------
$('#create-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const created = await createProduct(formData(form));
    form.reset();
    toast(`Produto "${created.name}" cadastrado.`, 'success');
    await refresh();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
});

// ---------- EdiÃ§Ã£o (update) ----------
const dialog = $('#edit-dialog');
const editForm = $('#edit-form');
let editingId = null;

function openEdit(p) {
  editingId = p.id;
  $('#edit-id').textContent = `#${p.id}`;
  editForm.elements['name'].value = p.name;
  editForm.elements['description'].value = p.description || '';
  editForm.elements['price'].value = p.price;
  dialog.showModal();
}

$('#edit-cancel').addEventListener('click', () => dialog.close());

editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = editForm.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const updated = await updateProduct(editingId, formData(editForm));
    dialog.close();
    toast(`Produto "${updated.name}" atualizado.`, 'success');
    await refresh();
    refreshSearchResult(updated.id);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
});

// ---------- ExclusÃ£o ----------
async function onDelete(p) {
  if (!confirm(`Excluir o produto "${p.name}"?`)) return;
  try {
    await deleteProduct(p.id);
    toast(`Produto "${p.name}" excluÃ­do.`, 'success');
    await refresh();
    if (lastSearchedId === p.id) $('#search-result').replaceChildren();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ---------- Consulta por ID ----------
let lastSearchedId = null;

async function showSearch(id) {
  const box = $('#search-result');
  try {
    const p = await getProduct(id);
    lastSearchedId = p.id;
    box.replaceChildren(productCard(p, { detailed: true }));
  } catch (err) {
    lastSearchedId = null;
    box.replaceChildren(el('div', 'alert', err.message));
  }
}

function refreshSearchResult(id) {
  if (lastSearchedId === id) showSearch(id);
}

$('#search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  showSearch(Number(e.currentTarget.elements['id'].value));
});

// ---------- Abas ----------
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('is-active', t === tab));
    document.querySelectorAll('.tab-panel').forEach((panel) =>
      panel.classList.toggle('is-active', panel.id === `tab-${tab.dataset.tab}`));
  });
});

$('#filter').addEventListener('input', render);

refresh();
