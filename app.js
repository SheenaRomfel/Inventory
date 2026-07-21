import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://mstzxhutwdyztmgfmofe.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1zdHp4aHV0d2R5enRtZ2Ztb2ZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ1MzE5NDIsImV4cCI6MjEwMDEwNzk0Mn0.uZCbCldG0YVGEY9PBFRTneYNfa6PykJuMtNdDAmjErs';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const TYPE_LABEL = { IN: 'Stock In', OUT: 'Stock Out', RETURN: 'Returned', TRANSFER: 'Transfer' };
const ITEM_ICON = {
  ANTENNA: '📡', 'DATA CABINET': '🗄️', ACCESSORIES: '🧰', UPS: '🔋',
  'SLOTTED ANGLE BAR': '📏', 'ANGLE BAR': '📐', ECOFLOW: '🔌',
};

let items = [];          // from current_stock
let locations = [];      // from locations
let locationTotals = []; // aggregated from location_stock
let transactions = [];
let selectedType = 'IN';
let searchTerm = '';

const loadingScreen = document.getElementById('loadingScreen');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');

function showLoading(on){
  loadingScreen.style.display = on ? 'flex' : 'none';
}

function showToast(message, ok = true){
  if (toastMessage) toastMessage.textContent = message;
  else toast.textContent = message;
  toast.style.background = ok ? '#16a34a' : '#ef4444';
  toast.style.display = 'block';
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { toast.style.display = 'none'; }, 2600);
}

// ---------------- data loading ----------------
async function loadAll(){
  showLoading(true);
  const [itemsRes, locRes, locStockRes, txRes] = await Promise.all([
    supabase.from('current_stock').select('*').order('name'),
    supabase.from('locations').select('*').order('name'),
    supabase.from('location_stock').select('*'),
    supabase.from('transactions')
      .select('*, items(name), locations(name)')
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  if (itemsRes.error){
    showLoading(false);
    showToast("Couldn't reach the database", false);
    return;
  }

  items = itemsRes.data || [];
  locations = locRes.data || [];
  transactions = txRes.data || [];

  const byLocation = {};
  (locStockRes.data || []).forEach(r => {
    if (!byLocation[r.location_id]) byLocation[r.location_id] = { name: r.location_name, kind: r.kind, total: 0 };
    byLocation[r.location_id].total += r.net_quantity;
  });
  locationTotals = Object.values(byLocation).filter(l => l.total !== 0);

  renderKpis();
  renderAlerts();
  renderInventory();
  renderLocations();
  renderActivity();
  populateModalSelects();

  showLoading(false);
}

// ---------------- KPIs ----------------
function renderKpis(){
  const totalItems = items.length;
  const totalStock = items.reduce((sum, it) => sum + it.on_hand, 0);
  const lowStock = items.filter(it => it.on_hand <= it.reorder_threshold * 1.5).length;
  document.getElementById('totalItems').textContent = totalItems;
  document.getElementById('totalStock').textContent = totalStock.toLocaleString();
  document.getElementById('lowStock').textContent = lowStock;
  document.getElementById('totalLocations').textContent = locationTotals.length;
}

// ---------------- alerts ----------------
function renderAlerts(){
  const el = document.getElementById('alerts');
  const flagged = items
    .filter(it => it.on_hand <= it.reorder_threshold * 1.5)
    .sort((a, b) => a.on_hand - b.on_hand);

  if (!flagged.length){
    el.innerHTML = `<div class="alert green">✅ Everything's well stocked — nothing needs attention right now.</div>`;
    return;
  }

  el.innerHTML = flagged.map(it => {
    const critical = it.on_hand <= it.reorder_threshold;
    return `
      <div class="alert ${critical ? 'red' : 'orange'}">
        <div><strong>${ITEM_ICON[it.name] || '📦'} ${it.name}</strong> — ${it.on_hand} in stock (reorder point: ${it.reorder_threshold})</div>
        <div>${critical ? 'Reorder now' : 'Getting low'}</div>
      </div>`;
  }).join('');
}

// ---------------- inventory grid ----------------
function renderInventory(){
  const grid = document.getElementById('inventoryGrid');
  const list = items.filter(it => it.name.toLowerCase().includes(searchTerm));
  if (!list.length){
    grid.innerHTML = `<div style="color:var(--muted); padding:20px;">No items match your search.</div>`;
    return;
  }
  grid.innerHTML = list.map(it => {
    const pct = it.reorder_threshold > 0
      ? Math.max(6, Math.min(100, Math.round((it.on_hand / (it.reorder_threshold * 3)) * 100)))
      : 100;
    const barColor = it.on_hand <= it.reorder_threshold ? 'var(--danger)'
      : it.on_hand <= it.reorder_threshold * 1.5 ? 'var(--warning)'
      : 'var(--primary)';
    return `
      <div class="inventory-card">
        <h3>${ITEM_ICON[it.name] || '📦'} ${it.name}</h3>
        <div class="stock">${it.on_hand}</div>
        <div class="progress"><span style="width:${pct}%; background:${barColor};"></span></div>
      </div>`;
  }).join('');
}

// ---------------- locations grid ----------------
function renderLocations(){
  const grid = document.getElementById('locationsGrid');
  if (!locationTotals.length){
    grid.innerHTML = `<div style="color:var(--muted); padding:20px;">No stock has been sent to a location yet.</div>`;
    return;
  }
  grid.innerHTML = locationTotals
    .sort((a, b) => b.total - a.total)
    .map(l => `
      <div class="inventory-card">
        <h3>📍 ${l.name}</h3>
        <div class="stock" style="font-size:28px;">${l.total.toLocaleString()}</div>
        <div style="color:var(--muted); font-size:13px; margin-top:6px; text-transform:capitalize;">${l.kind}</div>
      </div>`)
    .join('');
}

// ---------------- activity table ----------------
function renderActivity(){
  const tbody = document.getElementById('activityTable');
  const list = transactions.filter(t =>
    !searchTerm || (t.items && t.items.name.toLowerCase().includes(searchTerm))
  );
  if (!list.length){
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted); text-align:center; padding:24px;">Nothing logged yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(t => `
    <tr>
      <td>${t.occurred_on}</td>
      <td>${TYPE_LABEL[t.type] || t.type}</td>
      <td>${t.items ? ITEM_ICON[t.items.name] || '' : ''} ${t.items ? t.items.name : '—'}</td>
      <td>${t.quantity}</td>
      <td>${t.locations ? t.locations.name : '—'}</td>
    </tr>
  `).join('');
}

// ---------------- search ----------------
const searchInput = document.getElementById('searchInput');
if (searchInput){
  searchInput.addEventListener('input', () => {
    searchTerm = searchInput.value.trim().toLowerCase();
    renderInventory();
    renderActivity();
  });
}

// ---------------- modal ----------------
const modal = document.getElementById('transactionModal');
const modalItem = document.getElementById('modalItem');
const modalQty = document.getElementById('modalQty');
const modalLocation = document.getElementById('modalLocation');
const modalDate = document.getElementById('modalDate');
const transactionTitle = document.getElementById('transactionTitle');

function populateModalSelects(){
  modalItem.innerHTML = items.map(it => `<option value="${it.item_id}">${it.name} — ${it.on_hand} in stock</option>`).join('');
  modalLocation.innerHTML =
    `<option value="">— no specific location —</option>` +
    locations.map(l => `<option value="${l.id}">${l.name}</option>`).join('') +
    `<option value="__new__">+ Add a new location…</option>`;
}

function openModal(type, title){
  selectedType = type;
  transactionTitle.textContent = title;
  modalDate.value = new Date().toISOString().slice(0, 10);
  modalQty.value = '';
  modal.showModal();
}

document.getElementById('newTransactionBtn')?.addEventListener('click', () => openModal('IN', 'New Transaction'));
document.querySelector('.action-btn.stock-in')?.addEventListener('click', () => openModal('IN', 'Stock In'));
document.querySelector('.action-btn.stock-out')?.addEventListener('click', () => openModal('OUT', 'Stock Out'));
document.querySelector('.action-btn.transfer')?.addEventListener('click', () => openModal('TRANSFER', 'Transfer'));
document.querySelector('.action-btn.return')?.addEventListener('click', () => openModal('RETURN', 'Return'));

document.getElementById('closeModal')?.addEventListener('click', () => modal.close());
document.getElementById('cancelTransaction')?.addEventListener('click', () => modal.close());

document.getElementById('modalLocation')?.addEventListener('change', async (e) => {
  if (e.target.value !== '__new__') return;
  const name = prompt('Name for the new location (warehouse, site, or person):');
  e.target.value = '';
  if (!name || !name.trim()) return;
  const { data, error } = await supabase.from('locations').insert({ name: name.trim(), kind: 'field' }).select().single();
  if (error){ showToast("Couldn't add that location", false); return; }
  locations.push(data);
  populateModalSelects();
  modalLocation.value = data.id;
});

const transactionForm = modal?.querySelector('form');
transactionForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const itemId = modalItem.value;
  const qty = parseInt(modalQty.value, 10);
  const locationId = modalLocation.value && modalLocation.value !== '__new__' ? modalLocation.value : null;
  const occurredOn = modalDate.value || new Date().toISOString().slice(0, 10);

  if (!itemId || !qty || qty <= 0){
    showToast('Please pick an item and enter a quantity', false);
    return;
  }

  const saveBtn = document.getElementById('saveTransaction');
  saveBtn.disabled = true;

  const { error } = await supabase.from('transactions').insert({
    item_id: itemId,
    location_id: locationId,
    type: selectedType,
    quantity: qty,
    occurred_on: occurredOn,
  });

  saveBtn.disabled = false;

  if (error){
    showToast('Something went wrong: ' + error.message, false);
    return;
  }

  modal.close();
  showToast('Transaction Saved Successfully');
  await loadAll();
});

// ---------------- boot ----------------
loadAll();
setInterval(loadAll, 30000);