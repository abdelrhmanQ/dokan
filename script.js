// =======================
// LocalStorage Order App
// =======================

const STORAGE_KEY = "dokanlebs_orders_v2";

// UI Elements
const navItems = document.querySelectorAll(".nav__item");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");

const globalSearch = document.getElementById("globalSearch");
const miniReceivedCount = document.getElementById("miniReceivedCount");
const miniShippingCount = document.getElementById("miniShippingCount");
const miniNotReceivedCount = document.getElementById("miniNotReceivedCount");

const miniReceivedList = document.getElementById("miniReceivedList");
const miniShippingList = document.getElementById("miniShippingList");
const miniNotReceivedList = document.getElementById("miniNotReceivedList");

const miniStatsItems = document.querySelectorAll(".mini-stats__item--click");


// Orders Page
const ordersTbody = document.getElementById("ordersTbody");
const ordersCountText = document.getElementById("ordersCountText");

const filterStatus = document.getElementById("filterStatus");
const filterSource = document.getElementById("filterSource");
const filterGov = document.getElementById("filterGov");
const sortBy = document.getElementById("sortBy");
const btnResetFilters = document.getElementById("btnResetFilters");
const btnBackup = document.getElementById("btnBackup");
const btnRestore = document.getElementById("btnRestore");
const backupFile = document.getElementById("backupFile");
const btnClearAllOrders = document.getElementById("btnClearAllOrders");

// Add Order
const addOrderForm = document.getElementById("addOrderForm");
const btnGoOrders = document.getElementById("btnGoOrders");


const btnAddPhone = document.getElementById("btnAddPhone");
const btnAddProduct = document.getElementById("btnAddProduct");
const extraPhonesWrap = document.getElementById("extraPhones");
const extraCodesWrap = document.getElementById("extraCodes");

function addExtraInput(wrap, cls, placeholder, type="text") {
  if (!wrap) return;
  const input = document.createElement("input");
  input.type = type;
  input.placeholder = placeholder;
  input.className = `extra-input ${cls}`;
  wrap.appendChild(input);
  input.focus();
}

btnAddPhone?.addEventListener("click", () => {
  addExtraInput(extraPhonesWrap, "extra-phone", "رقم إضافي", "tel");
});

btnAddProduct?.addEventListener("click", () => {
  addExtraInput(extraCodesWrap, "extra-code", "كود منتج إضافي", "text");
});


// Modal
const modalBackdrop = document.getElementById("modalBackdrop");
const modalClose = document.getElementById("modalClose");
const modalBody = document.getElementById("modalBody");
const modalOrderId = document.getElementById("modalOrderId");
const modalPrint = document.getElementById("modalPrint");
const modalDelete = document.getElementById("modalDelete");
const modalSaveEdits = document.getElementById("modalSaveEdits");

// Print
const printDate = document.getElementById("printDate");
const printName = document.getElementById("printName");
const printPhone = document.getElementById("printPhone");
const printCode = document.getElementById("printCode");
const printStatus = document.getElementById("printStatus");
const printSource = document.getElementById("printSource");
const printGov = document.getElementById("printGov");
const printAddress = document.getElementById("printAddress");
const printPrice = document.getElementById("printPrice");

// Toasts
const toasts = document.getElementById("toasts");

// Confirm Modal
const confirmBackdrop = document.getElementById("confirmBackdrop");
const confirmClose = document.getElementById("confirmClose");
const confirmMessage = document.getElementById("confirmMessage");
const confirmYes = document.getElementById("confirmYes");
const confirmNo = document.getElementById("confirmNo");

let _confirmResolve = null;

// -----------------------
// Backup enforcement
// -----------------------
const BACKUP_LAST_AT_KEY = "dokanlebs_last_backup_at";
const BACKUP_NEEDS_KEY = "dokanlebs_needs_backup";

let needsBackup = false;

function readBackupState(){
  try {
    const raw = localStorage.getItem(BACKUP_NEEDS_KEY);
    const last = localStorage.getItem(BACKUP_LAST_AT_KEY);
    // If user never backed up before, still require a backup.
    needsBackup = raw === "1" || !last;
  } catch {
    needsBackup = true;
  }
}

function markNeedsBackup(){
  needsBackup = true;
  try { localStorage.setItem(BACKUP_NEEDS_KEY, "1"); } catch {}
}

function markBackedUp(){
  needsBackup = false;
  try {
    localStorage.setItem(BACKUP_NEEDS_KEY, "0");
    localStorage.setItem(BACKUP_LAST_AT_KEY, String(Date.now()));
  } catch {}
}

// Ask the user to backup before closing the site (browser will show its own message)
window.addEventListener("beforeunload", (e) => {
  if (!needsBackup) return;
  e.preventDefault();
  e.returnValue = "";
});

function openConfirm(message){
  confirmMessage.textContent = message || "متأكد؟";
  confirmBackdrop.classList.remove("hidden");
  return new Promise((resolve)=>{
    _confirmResolve = resolve;
  });
}

function closeConfirm(result=false){
  confirmBackdrop.classList.add("hidden");
  if (typeof _confirmResolve === "function") {
    _confirmResolve(result);
  }
  _confirmResolve = null;
}

if (confirmClose) confirmClose.addEventListener("click", ()=> closeConfirm(false));
if (confirmNo) confirmNo.addEventListener("click", ()=> closeConfirm(false));
if (confirmYes) confirmYes.addEventListener("click", ()=> closeConfirm(true));
if (confirmBackdrop) confirmBackdrop.addEventListener("click", (e)=>{
  if (e.target === confirmBackdrop) closeConfirm(false);
});


// State
let orders = [];
let activeModalOrderId = null;

const STATUS_OPTIONS = ["تحت الشحن", "استلم", "لم يستلم"];

// -----------------------
// Helpers
// -----------------------
function uid() {
  return "ord_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

function formatMoneyEGP(value) {
  const n = Number(value || 0);
  return n.toLocaleString("ar-EG") + " جنيه";
}

function priceNumber(value) {
  // Supports numeric strings; returns 0 for non-numeric (ex: sizes like 2XL)
  const n = Number(String(value ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatPriceDisplay(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "--";
  // If it's mostly numeric, format as money; otherwise keep as-is
  const n = priceNumber(raw);
  if (n > 0 && /\d/.test(raw) && /^[0-9.,\s\-]+$/.test(raw)) return formatMoneyEGP(n);
  return raw;
}

function safeText(v) {
  return String(v ?? "").replace(/[<>&"]/g, (c) => ({
    "<":"&lt;", ">":"&gt;", "&":"&amp;", '"':"&quot;"
  }[c]));
}

function showToast(title, msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `
    <div class="toast__title">${safeText(title)}</div>
    <div class="toast__msg">${safeText(msg)}</div>
  `;
  toasts.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    el.style.transition = "all .25s ease";
  }, 2600);
  setTimeout(() => el.remove(), 3100);
}


function normalizeSearch(s) {
  return String(s ?? "").trim().toLowerCase();
}
function getPhoneDisplay(o){
  const extras = (o?.extraPhones || []).filter(Boolean);
  return [o?.phoneNumber, ...extras].filter(Boolean).join(" - ");
}
function getCodeDisplay(o){
  const extras = (o?.extraCodes || []).filter(Boolean);
  return [o?.orderCode, ...extras].filter(Boolean).join(" - ");
}


// -----------------------
// Storage
// -----------------------
async function loadOrders() {
  // Try backend (SQLite via Python app). If not available, fallback to localStorage.
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 800);
    const res = await fetch("/api/orders", { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(t);
    if (!res.ok) throw new Error("api not ok");
    const data = await res.json();
    const arr = Array.isArray(data) ? data : [];
    // IMPORTANT: do not auto-seed SQLite from localStorage.
    // This prevented edits from persisting for some users.
    return arr;
  } catch (e) {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}

function saveOrders() {
  // Fire-and-forget: persist to backend if available, otherwise keep localStorage.
  try {
    fetch("/api/orders/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orders }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {}
}

// -----------------------
// Backup (export to .txt)
// -----------------------
async function getAllOrdersForBackup(){
  // Prefer backend (SQLite) so backup always matches what's in DB.
  try {
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (!res.ok) throw new Error("api not ok");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    // Fallback to in-memory / localStorage
    if (Array.isArray(orders) && orders.length) return orders;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}

function downloadTextFile(filename, text){
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

// -----------------------
// Navigation
// -----------------------
function setActivePage(targetId) {
  pages.forEach(p => p.classList.remove("active"));
  document.getElementById(targetId).classList.add("active");

  navItems.forEach(n => n.classList.remove("active"));
  [...navItems].find(n => n.dataset.target === targetId)?.classList.add("active");

  const map = {
    pageOrders: ["الطلبات", "راجع الطلبات وغيّر الحالة واطبع الفاتورة"],
    pageAdd: ["إضافة طلب", "سجّل طلب جديد في ثواني"],
    pageReports: ["التقارير", "التقرير الشهري للمبيعات"],
  };
  const [t, s] = map[targetId] || ["", ""];
  pageTitle.textContent = t;
  pageSubtitle.textContent = s;

  // When switching to orders, rerender to apply current global search
  if (targetId === "pageOrders") renderOrders();
}

navItems.forEach(btn => {
  btn.addEventListener("click", () => setActivePage(btn.dataset.target));
});

// -----------------------
// Sidebar mini-stats
// -----------------------
function renderSidebarStats() {
  bindMiniStatsClicks();

  const received = orders
    .filter(o => o.status === "استلم")
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const shipping = orders
    .filter(o => o.status === "تحت الشحن")
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const notReceived = orders
    .filter(o => o.status === "لم يستلم")
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (miniReceivedCount) miniReceivedCount.textContent = received.length.toLocaleString("ar-EG");
  if (miniShippingCount) miniShippingCount.textContent = shipping.length.toLocaleString("ar-EG");
  if (miniNotReceivedCount) miniNotReceivedCount.textContent = notReceived.length.toLocaleString("ar-EG");

  fillMiniList(miniReceivedList, received, "استلم");
  fillMiniList(miniShippingList, shipping, "تحت الشحن");
  fillMiniList(miniNotReceivedList, notReceived, "لم يستلم");
}

let miniStatsBound = false;

function bindMiniStatsClicks() {
  if (miniStatsBound) return;
  miniStatsBound = true;

  miniStatsItems.forEach(item => {
    item.addEventListener("click", (e) => {
      const status = item.dataset.status || "";
      setActivePage("pageOrders");
      if (filterStatus) filterStatus.value = status;
      if (globalSearch) globalSearch.value = "";
      renderOrders();
    });
  });
}

function fillMiniList(listEl, list, status) {
  // Keep mini lists empty to prevent UI breaking when many orders exist.
  // Only counts are shown in the mini-stats cards (no per-order chips/buttons).
  if (!listEl) return;
  listEl.innerHTML = "";
}




// -----------------------
// Orders Rendering + Filters
// -----------------------
function getAllGovernorates(list) {
  const set = new Set(list.map(o => (o.governorate || "").trim()).filter(Boolean));
  return [...set].sort((a,b) => a.localeCompare(b, "ar"));
}

function renderGovFilterOptions() {
  const govs = getAllGovernorates(orders);
  const current = filterGov.value;
  filterGov.innerHTML = `<option value="">الكل</option>` + govs.map(g => `<option value="${safeText(g)}">${safeText(g)}</option>`).join("");
  // try keep selection
  if (govs.includes(current)) filterGov.value = current;
}

function statusPillClass(status) {
  if (status === "استلم") return "pill pill--ok";
  if (status === "تحت الشحن") return "pill pill--warn";
  if (status === "لم يستلم") return "pill pill--bad";
  return "pill";
}

function applyFilters(list) {
  const q = normalizeSearch(globalSearch.value);
  const st = filterStatus.value;
  const src = filterSource.value;
  const gov = filterGov.value;

  return list.filter(o => {
    const matchesSearch = !q || (
      normalizeSearch(o.customerName).includes(q) ||
      normalizeSearch(o.phoneNumber).includes(q) ||
      normalizeSearch(o.orderCode).includes(q) ||
      normalizeSearch((o.extraPhones||[]).join(" ")).includes(q) ||
      normalizeSearch((o.extraCodes||[]).join(" ")).includes(q)
    );
    const matchesStatus = !st || o.status === st;
    const matchesSource = !src || o.source === src;
    const matchesGov = !gov || o.governorate === gov;
    return matchesSearch && matchesStatus && matchesSource && matchesGov;
  });
}

function applySort(list) {
  const mode = sortBy.value;
  const sorted = [...list];
  if (mode === "newest") sorted.sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
  if (mode === "oldest") sorted.sort((a,b) => (a.createdAt||0) - (b.createdAt||0));
  if (mode === "priceHigh") sorted.sort((a,b) => priceNumber(b.price) - priceNumber(a.price));
  if (mode === "priceLow") sorted.sort((a,b) => priceNumber(a.price) - priceNumber(b.price));
  return sorted;
}

function renderOrders() {
  renderGovFilterOptions();

  const filtered = applyFilters(orders);
  const list = applySort(filtered);

  ordersTbody.innerHTML = "";
  if (list.length === 0) {
    ordersTbody.innerHTML = `
      <tr>
        <td colspan="8" class="muted">مفيش طلبات مطابقة للبحث/الفلاتر.</td>
      </tr>
    `;
    ordersCountText.textContent = "0 طلب";
    return;
  }

  for (const o of list) {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${safeText(o.customerName)}</td>
      <td>${safeText(getPhoneDisplay(o))}</td>
      <td>${safeText(o.governorate)}</td>
      <td>${safeText(formatPriceDisplay(o.price))}</td>
      <td><span class="pill">${safeText(o.source)}</span></td>
      <td>
        <select class="status-select" data-id="${safeText(o.id)}">
          ${STATUS_OPTIONS.map(s => `
            <option value="${s}" ${o.status===s ? "selected":""}>${s}</option>
          `).join("")}
        </select>
        <div style="margin-top:6px">
          <span class="${statusPillClass(o.status)}">${safeText(o.status)}</span>
        </div>
      </td>
      <td>${safeText(getCodeDisplay(o) || "--")}</td>
      <td>${safeText(o.orderTime || "--")}</td>
      <td>
        <div class="row-actions">
          <button class="btn btn--ghost" data-action="view" data-id="${safeText(o.id)}">عرض</button>
          <button class="btn btn--ghost" data-action="print" data-id="${safeText(o.id)}">طباعة الفاتورة</button>
          <button class="btn btn--danger" data-action="delete" data-id="${safeText(o.id)}">حذف</button>
        </div>
      </td>
    `;

    ordersTbody.appendChild(tr);
  }

  // Bind actions
  ordersTbody.querySelectorAll("button[data-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === "view") openModal(id);
      if (action === "print") printInvoiceById(id);
      if (action === "delete") deleteOrderById(id);
    });
  });

  ordersTbody.querySelectorAll(".status-select").forEach(sel => {
    sel.addEventListener("change", () => {
      const id = sel.dataset.id;
      updateOrderStatus(id, sel.value);
    });
  });

  ordersCountText.textContent = `${list.length.toLocaleString("ar-EG")} طلب`;
}

// -----------------------
// CRUD
// -----------------------
function addOrder(order) {
  orders.unshift(order);
  markNeedsBackup();
  saveOrders();
  renderSidebarStats();
  renderOrders();
}

function updateOrder(id, patch) {
  const idx = orders.findIndex(o => o.id === id);
  if (idx === -1) return;
  orders[idx] = { ...orders[idx], ...patch };
  markNeedsBackup();
  saveOrders();
  renderSidebarStats();
  renderOrders();
}

function updateOrderStatus(id, status) {
  updateOrder(id, { status });
  showToast("تمام", "اتحدّثت حالة الطلب");
}

async function deleteOrderById(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;

  const ok = await openConfirm(`متأكد إنك عايز تحذف طلب "${o.customerName}"؟`);
  if (!ok) return;

  orders = orders.filter(x => x.id !== id);
  markNeedsBackup();
  saveOrders();
  closeModal();
  renderSidebarStats();
  renderOrders();
  showToast("اتمسح", "تم حذف الطلب");
}

// -----------------------
// Modal
// -----------------------
function openModal(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;

  activeModalOrderId = id;
  modalOrderId.textContent = `ID: ${o.id}`;

  modalBody.innerHTML = `
    <div class="detail-grid">
      <div class="detail">
        <div class="detail__label">اسم العميل</div>
        <div class="detail__value">
          <input id="m_customerName" value="${safeText(o.customerName)}" />
        </div>
      </div>

      <div class="detail">
        <div class="detail__label">رقم التليفون</div>
        <div class="detail__value">
          <input id="m_phoneNumber" value="${safeText(o.phoneNumber)}" />
        </div>
      </div>

      <div class="detail">
        <div class="detail__label">المحافظة</div>
        <div class="detail__value">
          <input id="m_governorate" value="${safeText(o.governorate)}" />
        </div>
      </div>

      <div class="detail">
        <div class="detail__label">السعر (جنيه)</div>
        <div class="detail__value">
          <input id="m_price" value="${safeText(o.price)}" />
        </div>
      </div>

      <div class="detail">
        <div class="detail__label">المصدر</div>
        <div class="detail__value">
          <select id="m_source">
            <option value="فيسبوك" ${o.source==="فيسبوك"?"selected":""}>فيسبوك</option>
            <option value="إنستجرام" ${o.source==="إنستجرام"?"selected":""}>إنستجرام</option>
          </select>
        </div>
      </div>

      <div class="detail">
        <div class="detail__label">حالة الطلب</div>
        <div class="detail__value">
          <select id="m_status">
            ${STATUS_OPTIONS.map(s => `
              <option value="${s}" ${o.status===s ? "selected":""}>${s}</option>
            `).join("")}
          </select>
        </div>
      </div>

      <div class="detail">
        <div class="detail__label">كود الطلب</div>
        <div class="detail__value">
          <input id="m_orderCode" value="${safeText(o.orderCode)}" />
        </div>
      </div>

      <div class="detail">
        <div class="detail__label">وقت الطلب</div>
        <div class="detail__value">
          <input id="m_orderTime" value="${safeText(o.orderTime)}" />
        </div>
      </div>

      <div class="detail" style="grid-column:1/-1">
        <div class="detail__label">العنوان</div>
        <div class="detail__value">
          <input id="m_address" value="${safeText(o.address)}" />
        </div>
      </div>
    </div>
  `;

  modalBackdrop.classList.remove("hidden");
}

function closeModal() {
  modalBackdrop.classList.add("hidden");
  activeModalOrderId = null;
}

modalClose.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeModal();
});

modalPrint.addEventListener("click", () => {
  if (!activeModalOrderId) return;
  printInvoiceById(activeModalOrderId);
});

modalDelete.addEventListener("click", () => {
  if (!activeModalOrderId) return;
  deleteOrderById(activeModalOrderId);
});

modalSaveEdits.addEventListener("click", () => {
  if (!activeModalOrderId) return;

  const patch = {
    customerName: document.getElementById("m_customerName").value.trim(),
    phoneNumber: document.getElementById("m_phoneNumber").value.trim(),
    governorate: document.getElementById("m_governorate").value.trim(),
    price: document.getElementById("m_price").value.trim(),
    source: document.getElementById("m_source").value,
    status: document.getElementById("m_status").value,
    orderCode: document.getElementById("m_orderCode").value.trim(),
    orderTime: document.getElementById("m_orderTime").value.trim(),
    address: document.getElementById("m_address").value.trim(),
  };

  // Basic validation
  if (!patch.customerName || !patch.phoneNumber || !patch.governorate || !patch.orderCode || !patch.orderTime || !patch.address) {
    showToast("مش مظبوط", "فيه بيانات ناقصة، راجع الحقول");
    return;
  }

  if (!/^01\d{9}$/.test(patch.phoneNumber)) {
    showToast("رقم غلط", "رقم التليفون لازم يبقى 11 رقم ويبدأ بـ 01");
    return;
  }

  updateOrder(activeModalOrderId, patch);
  showToast("تمام", "اتحفظت التعديلات");
  closeModal();
});

// -----------------------
// Printing (ONLY name + phone + price)
// -----------------------
function printInvoiceById(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;

  const d = new Date();
  printDate.textContent = "تاريخ الطباعة: " + d.toLocaleString("ar-EG");
  printName.textContent = o.customerName || "--";
  printPhone.textContent = getPhoneDisplay(o) || "--";
  if (printCode) printCode.textContent = getCodeDisplay(o) || "--";
  if (printStatus) printStatus.textContent = o.status || "--";
  if (printSource) printSource.textContent = o.source || "--";
  if (printGov) printGov.textContent = o.governorate || "--";
  if (printAddress) printAddress.textContent = o.address || "--";
  let priceText = formatPriceDisplay(o.price);
  // Shipping is mandatory
  if (!/الشحن/.test(priceText) && priceText !== "--") priceText = `${priceText} + الشحن`;
  if (priceText !== "--") priceText = `${priceText}`;
  printPrice.textContent = priceText;

  showToast("تمام", "جاري فتح الطباعة...");
  setTimeout(() => window.print(), 150);
}

// -----------------------
// Add Order Form
// -----------------------

// Add Order submit mode (save vs save+print)
let addFormSubmitMode = "save";
document.querySelectorAll('#addOrderForm button[type="submit"][data-submit-mode]').forEach(b=>{
  b.addEventListener("click", ()=>{ addFormSubmitMode = b.dataset.submitMode || "save"; });
});

addOrderForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const customerName = document.getElementById("customerName").value.trim();
  const address = document.getElementById("address").value.trim();
  const orderCode = document.getElementById("orderCode").value.trim();
  const orderTime = document.getElementById("orderTime").value.trim();
  const phoneNumber = document.getElementById("phoneNumber").value.trim();

  const extraPhones = Array.from(document.querySelectorAll("#extraPhones .extra-phone"))
    .map(i => i.value.trim())
    .filter(Boolean);

  const extraCodes = Array.from(document.querySelectorAll("#extraCodes .extra-code"))
    .map(i => i.value.trim())
    .filter(Boolean);

  const governorate = document.getElementById("governorate").value.trim();
  const price = document.getElementById("price").value.trim();
  const source = document.getElementById("source").value;
  const status = document.getElementById("status").value;

  if (!customerName || !address || !orderCode || !orderTime || !phoneNumber || !governorate) {
    showToast("مش مظبوط", "فيه بيانات ناقصة، راجع الحقول");
    return;
  }

  if (!/^01\d{9}$/.test(phoneNumber)) {
    showToast("رقم غلط", "رقم التليفون لازم يبقى 11 رقم ويبدأ بـ 01");
    return;
  }

  if (extraPhones.some(p => !/^01\d{9}$/.test(p))) {
    showToast("رقم غلط", "أي رقم إضافي لازم يبقى 11 رقم ويبدأ بـ 01");
    return;
  }

  const ok = await openConfirm("تأكيد إضافة الأوردر؟");
  if (!ok) return;

  const order = {
    id: uid(),
    customerName,
    address,
    orderCode,
    extraCodes,

    orderTime,
    phoneNumber,
    extraPhones,

    governorate,
    price,
    source,
    status,
    createdAt: Date.now()
  };

  addOrder(order);
  addOrderForm.reset();
  if (extraPhonesWrap) extraPhonesWrap.innerHTML = "";
  if (extraCodesWrap) extraCodesWrap.innerHTML = "";

  document.getElementById("orderTime").value = new Date().toISOString().slice(0,16);

  showToast("تمام", "اتسجل الطلب بنجاح");
  setActivePage("pageOrders");
  if (addFormSubmitMode === "print") {
    // print the newly created order
    setTimeout(() => printInvoiceById(order.id), 120);
  }
});

btnGoOrders.addEventListener("click", () => setActivePage("pageOrders"));

// -----------------------
// Global Search & Filters
// -----------------------
globalSearch.addEventListener("input", () => {
  // If searching, show orders page automatically for convenience
  const q = globalSearch.value.trim();
  if (q.length > 0) {
    setActivePage("pageOrders");
  }
  renderOrders();
});

[filterStatus, filterSource, filterGov, sortBy].forEach(el => {
  el.addEventListener("change", renderOrders);
});

btnResetFilters.addEventListener("click", () => {
  filterStatus.value = "";
  filterSource.value = "";
  filterGov.value = "";
  sortBy.value = "newest";
  globalSearch.value = "";
  renderOrders();
  showToast("تمام", "اتمسحت الفلاتر");
});

// Backup button
btnBackup?.addEventListener("click", async () => {
  try {
    const data = await getAllOrdersForBackup();
    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const payload = {
      app: "Dokanlebs",
      exportedAt: now.toISOString(),
      count: Array.isArray(data) ? data.length : 0,
      orders: data
    };
    const text = JSON.stringify(payload, null, 2);
    downloadTextFile(`Dokanlebs_Backup_${stamp}.txt`, text);
    markBackedUp();
    showToast("تم", "اتعمل Backup واتحمل على جهازك");
  } catch (e) {
    console.error(e);
    showToast("خطأ", "ماقدرناش نعمل Backup دلوقتي");
  }
});

// Restore / Import backup from file
btnRestore?.addEventListener("click", () => {
  if (!backupFile) return;
  backupFile.value = "";
  backupFile.click();
});

backupFile?.addEventListener("change", async () => {
  const file = backupFile.files && backupFile.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("not json");
    }

    let importedOrders = [];
    if (Array.isArray(parsed)) {
      importedOrders = parsed;
    } else if (parsed && Array.isArray(parsed.orders)) {
      importedOrders = parsed.orders;
    } else {
      throw new Error("bad format");
    }

    // Normalize & basic validation
    importedOrders = importedOrders
      .filter(o => o && typeof o === "object")
      .map((o) => ({
        id: String(o.id || uid()),
        customerName: String(o.customerName ?? ""),
        address: String(o.address ?? ""),
        orderCode: String(o.orderCode ?? ""),
        orderTime: String(o.orderTime ?? ""),
        phoneNumber: String(o.phoneNumber ?? ""),
        governorate: String(o.governorate ?? ""),
        price: String(o.price ?? ""),
        source: String(o.source ?? ""),
        status: String(o.status ?? "تحت الشحن"),
        createdAt: Number.isFinite(+o.createdAt) ? +o.createdAt : Date.now(),
      }))
      .filter(o => o.customerName || o.phoneNumber || o.orderCode);

    if (!importedOrders.length) {
      showToast("خطأ", "الملف ده مفيهوش طلبات صالحة");
      return;
    }

    const ok = await openConfirm(
      `هتستورد ${importedOrders.length} طلب.\nده هيستبدل كل الطلبات الحالية. متأكد؟`
    );
    if (!ok) return;

    orders = importedOrders;
    saveOrders();
    renderSidebarStats();
    renderOrders();
    markBackedUp(); // الاستيراد نفسه يعتبر إن عندك نسخة محفوظة
    showToast("تم", "اتعمل استيراد للـ Backup بنجاح");
  } catch (e) {
    console.error(e);
    showToast("خطأ", "مش قادر أقرأ ملف الـ Backup. تأكد إنه ملف Backup صحيح");
  }
});

// Danger: clear all orders from DB and UI
btnClearAllOrders?.addEventListener("click", async () => {
  const ok = await openConfirm("متأكد إنك عايز تمسح كل الطلبات؟ العملية دي مش هتقدر ترجعها.");
  if (!ok) return;

  // Clear backend first
  try {
    await fetch("/api/orders/clear", { method: "POST" });
  } catch {}

  // Clear UI memory + localStorage fallback
  orders = [];
  markNeedsBackup();
  try { localStorage.removeItem(STORAGE_KEY); } catch {}

  renderSidebarStats();
  renderOrders();
  showToast("تم", "اتمسحت كل الطلبات");
});

// -----------------------
// Init
// -----------------------
async function init() {
  readBackupState();
  orders = await loadOrders();

  // default time now for add form
  const orderTimeInput = document.getElementById("orderTime");
  if (orderTimeInput && !orderTimeInput.value) {
    orderTimeInput.value = new Date().toISOString().slice(0,16);
  }

  renderSidebarStats();
  renderOrders();

  // default page
  setActivePage("pageOrders");
}

init().catch(err => console.error(err));

// -----------------------
// Reports (Monthly)
// -----------------------
function getMonthKeyFromOrder(order){
  // orderTime is datetime-local string: YYYY-MM-DDTHH:mm
  if(!order || !order.orderTime) return "";
  return String(order.orderTime).slice(0,7); // YYYY-MM
}

function getDayFromOrder(order){
  if(!order || !order.orderTime) return "-";
  return String(order.orderTime).slice(0,10); // YYYY-MM-DD
}

function getMonthlySales(month){
  // "اتباع" = نعتبرها الطلبات اللي حالتها "استلم"
  return orders
    .filter(o => getMonthKeyFromOrder(o) === month)
    .filter(o => (o.status || "").trim() === "استلم")
    .sort((a,b) => String(a.orderTime||"").localeCompare(String(b.orderTime||"")));
}

function generateMonthlyReport(){
  const month = document.getElementById("reportMonth")?.value;
  if(!month){
    showToast("اختار الشهر", "لازم تختار الشهر الأول");
    return;
  }

  const tbody = document.querySelector("#reportTable tbody");
  const meta = document.getElementById("reportMeta");
  if(!tbody || !meta) return;

  tbody.innerHTML = "";
  const list = getMonthlySales(month);

  if(list.length === 0){
    meta.textContent = "مفيش مبيعات (استلم) في الشهر ده.";
    return;
  }

  list.forEach(o => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${safeText(o.orderCode || "-")}</td>
      <td>${safeText(o.price || "-")}</td>
      <td>${safeText(getDayFromOrder(o))}</td>
      <td>${safeText(o.customerName || "-")}</td>
    `;
    tbody.appendChild(tr);
  });

  meta.textContent = `عدد المبيعات في ${month}: ${list.length}`;
}

function printMonthlyReport(){
  const month = document.getElementById("reportMonth")?.value;
  if(!month){
    showToast("اختار الشهر", "لازم تختار الشهر الأول");
    return;
  }

  const list = getMonthlySales(month);
  if(list.length === 0){
    showToast("مفيش بيانات", "اعرض التقرير الأول وبعدين اطبع");
    return;
  }

  const rowsHtml = list.map(o => `
    <tr>
      <td>${safeText(o.orderCode || "-")}</td>
      <td>${safeText(o.price || "-")}</td>
      <td>${safeText(getDayFromOrder(o))}</td>
      <td>${safeText(o.customerName || "-")}</td>
    </tr>
  `).join("");

  const w = window.open("", "_blank", "width=980,height=700");
  w.document.write(`
    <!doctype html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>تقرير مبيعات ${month}</title>
<style>
  @page{ size: 80mm 100mm; margin: 0; }

  html, body{
    width:100%;
    margin:0;
    padding:0;
    background:#fff;
  }

  body{
    display:flex;
    justify-content:center;
    align-items:flex-start;
    font-family: Arial, sans-serif;
  }

  .report-print{
    width:80mm;
    max-height:100mm;
    overflow:hidden;
    padding:5mm;
  }

  h1{
    font-size:14px;
    margin:0 0 6px;
    text-align:center;
  }

  .muted{
    font-size:11px;
    margin-bottom:6px;
    text-align:center;
  }

  table{
    width:100%;
    border-collapse:collapse;
    font-size:11px;
  }

  th,td{
    border:1px solid #000;
    padding:4px;
    text-align:center;
  }
</style>

    </head>
    <body>
      <div class="report-print">
      <h1>التقارير الشهرية - مبيعات (استلم)</h1>
      <div class="muted">الشهر: ${month} — عدد العمليات: ${list.length}</div>
      <table>
        <thead>
          <tr>
            <th>كود المنتج</th>
            <th>السعر</th>
            <th>اليوم</th>
            <th>اسم العميل</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <script>window.onload = () => window.print();</script>
        </div>
    </body>
    </html>
  `);
  w.document.close();
}

document.getElementById("btnGenerateReport")?.addEventListener("click", generateMonthlyReport);
document.getElementById("btnPrintReport")?.addEventListener("click", printMonthlyReport);
