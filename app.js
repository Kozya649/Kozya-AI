const DAY = 86400000;
let searchEnabled = true;
let chats = JSON.parse(localStorage.getItem('k_chats') || '[]');
let curId = null;
let tokens = Number(localStorage.getItem('k_tokens') || 100);
let priceMonth = Number(localStorage.getItem('k_pm') || 100);
let priceYear = Number(localStorage.getItem('k_py') || 500);
let unlimUntil = Number(localStorage.getItem('k_unlim') || 0);
let promos = JSON.parse(localStorage.getItem('k_promos') || '{"KOZYA100":100}');
let usedPromos = JSON.parse(localStorage.getItem('k_used') || '[]');
let supChat = JSON.parse(localStorage.getItem('k_sup') || '[{"from":"staff","role":"Поддержка","text":"Здравствуйте! Отвечаем от 30 мин до 72 часов."}]');
let modStatus = localStorage.getItem('k_mod') || 'clear';
let staff = JSON.parse(localStorage.getItem('k_staff') || '[]');
let activeStaff = { role: 'owner', name: 'Владелец' };
const ROLES = { owner: '👑 Владелец', admin: '🛡️ Админ', moderator: '🔨 Модер', helper: '🎧 Хелпер' };

function syncUI() {
  document.getElementById('tokenBalance').textContent = tokens;
  document.getElementById('shopBalance').textContent = tokens;
  document.getElementById('btnPriceMonth').textContent = priceMonth;
  document.getElementById('btnPriceYear').textContent = priceYear;
  document.getElementById('editMonth').value = priceMonth;
  document.getElementById('editYear').value = priceYear;
  localStorage.setItem('k_tokens', tokens);
  checkQuota();
}

function addTokens(n) {
  tokens += n;
  syncUI();
}

function savePrices() {
  priceMonth = Number(document.getElementById('editMonth').value) || 100;
  priceYear = Number(document.getElementById('editYear').value) || 500;
  localStorage.setItem('k_pm', priceMonth);
  localStorage.setItem('k_py', priceYear);
  syncUI();
  alert('Цены обновлены!');
}

function checkQuota() {
  const now = Date.now();
  const qb = document.getElementById('quotaBadge');
  const pb = document.getElementById('proBadge');
  if (unlimUntil > now) {
    const d = Math.ceil((unlimUntil - now) / DAY);
    qb.textContent = '👑 Безлимит (' + d + ' дн.)';
    pb.textContent = 'Безлимит (' + d + ' дн.)';
    return true;
  }
  pb.textContent = 'Базовый';
  let first = Number(localStorage.getItem('k_first') || 0);
  if (!first) {
    first = now;
    localStorage.setItem('k_first', first);
  }
  if (now - first < 7 * DAY) {
    const d = Math.ceil((7 * DAY - (now - first)) / DAY);
    qb.textContent = '🎁 Новичок: Безлимит (' + d + ' дн.)';
    return true;
  }
  let cStart = Number(localStorage.getItem('k_cs') || 0);
  let cUsed = Number(localStorage.getItem('k_cu') || 0);
  if (!cStart || now - cStart >= 3 * DAY) {
    cStart = now;
    cUsed = 0;
    localStorage.setItem('k_cs', cStart);
    localStorage.setItem('k_cu', 0);
  }
  const left = 100 - cUsed;
  qb.textContent = left > 0 ? '💬 Осталось: ' + left + '/100 (на 3 дня)' : '⏳ Лимит 100 сообщ. исчерпан';
  return left > 0;
}

function buyUnlimited(days, cost) {
  if (tokens < cost) return alert('Не хватает токенов!');
  tokens -= cost;
  unlimUntil = Math.max(Date.now(), unlimUntil) + days * DAY;
  localStorage.setItem('k_unlim', unlimUntil);
  syncUI();
  alert('Безлимит на ' + days + ' дн. подключен!');
}

function buyPack(amt, rub) {
  if (confirm('Пополнить ' + amt + ' токенов за ' + rub + ' ₽ (тестовый режим)?')) {
    addTokens(amt);
  }
}

function applyPromo() {
  const c = document.getElementById('promoInput').value.trim().toUpperCase();
  if (!c || usedPromos.includes(c) || !promos[c]) {
    return alert('Промокод недействителен или уже использован');
  }
  addTokens(promos[c]);
  usedPromos.push(c);
  localStorage.setItem('k_used', JSON.stringify(usedPromos));
  document.getElementById('promoInput').value = '';
  alert('Начислено +' + promos[c] + ' токенов!');
}

function createPromo() {
  const c = document.getElementById('newPromoCode').value.trim().toUpperCase();
  const a = Number(document.getElementById('newPromoAmt').value);
  if (!c || !a) return;
  promos[c] = a;
  localStorage.setItem('k_promos', JSON.stringify(promos));
  document.getElementById('newPromoCode').value = '';
  alert('Промокод ' + c + ' создан!');
}

function addStaff() {
  const name = document.getElementById('staffName').value.trim();
  const code = document.getElementById('staffCode').value.trim();
  const role = document.getElementById('staffRole').value;
  if (!name || !code) return;
  staff.push({ id: Date.now(), name: name, code: code, role: role });
  localStorage.setItem('k_staff', JSON.stringify(staff));
  document.getElementById('staffName').value = '';
  document.getElementById('staffCode').value = '';
  renderStaff();
}

function removeStaff(id) {
  staff = staff.filter(function(x) { return x.id !== id; });
  localStorage.setItem('k_staff', JSON.stringify(staff));
  renderStaff();
}

function renderStaff() {
  document.getElementById('staffList').innerHTML = staff.map(function(s) {
    return '<div class="flex justify-between bg-[#090d16] px-2 py-1 rounded"><span>' + s.name + ' (' + ROLES[s.role] + ', код: ' + s.code + ')</span><button onclick="removeStaff(' + s.id + ')" class="text-red-400">✕</button></div>';
  }).join('');
}

function openStaffLogin() {
  let pass = localStorage.getItem('k_owner_pass');
  if (!pass) {
    pass = prompt('Придумай пароль Владельца:');
    if (!pass) return;
    localStorage.setItem('k_owner_pass', pass);
  }
  const code = prompt('Введи пароль Владельца или код сотрудника:');
  if (!code) return;
  if (code === pass) {
    activeStaff = { role: 'owner', name: 'Владелец' };
  } else {
    const f = staff.find(function(s) { return s.code === code; });
    if (!f) return alert('Неверный код!');
    activeStaff = f;
  }
  document.getElementById('staffTitle').textContent = ROLES[activeStaff.role] + ': ' + activeStaff.name;
  const isAdm = activeStaff.role === 'owner' || activeStaff.role === 'admin';
  const isMod = isAdm || activeStaff.role === 'moderator';
  document.getElementById('adminOnlyBox').style.display = isAdm ? 'block' : 'none';
  document.getElementById('modOnlyBox').style.display = isMod ? 'block' : 'none';
  renderStaff();
  openModal('adminModal');
}

function renderSup() {
  const box = document.getElementById('supportMessages');
  box.innerHTML = supChat.map(function(m) {
    const cls = m.from === 'user' ? 'bg-blue-600/30 ml-6' : 'bg-slate-800 mr-6';
    const who = m.from === 'user' ? 'Вы' : m.role;
    return '<div class="p-2 rounded-xl ' + cls + '"><b>' + who + ':</b> ' + m.text + '</div>';
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function sendSupport() {
  const t = document.getElementById('supportInput').value.trim();
  if (!t) return;
  supChat.push({ from: 'user', text: t });
  localStorage.setItem('k_sup', JSON.stringify(supChat));
  document.getElementById('supportInput').value = '';
  renderSup();
}

function sendStaffReply() {
  const t = document.getElementById('adminReply').value.trim();
  if (!t) return;
  supChat.push({ from: 'staff', role: ROLES[activeStaff.role] + ' ' + activeStaff.name, text: t });
  localStorage.setItem('k_sup', JSON.stringify(supChat));
  document.getElementById('adminReply').value = '';
  alert('Ответ отправлен!');
}

function setMod(st) {
  modStatus = st;
  localStorage.setItem('k_mod', st);
  const b = document.getElementById('muteBanner');
  const dis = st !== 'clear';
  b.style.display = dis ? 'block' : 'none';
  b.textContent = st === 'mute' ? '🔇 Вам выдан мут.' : '⛔ Аккаунт заблокирован.';
  document.getElementById('promptInput').disabled = dis;
  document.getElementById('sendBtn').disabled = dis;
}

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebarOverlay');
  const isClosed = sb.style.transform !== 'translateX(0px)';
  sb.style.transform = isClosed ? 'translateX(0px)' : 'translateX(-100%)';
  ov.style.display = isClosed ? 'block' : 'none';
  document.getElementById('historyList').innerHTML = chats.map(function(c) {
    return '<button onclick="loadChat(\'' + c.id + '\')" class="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800 truncate">' + c.title + '</button>';
  }).join('');
}

function toggleSearch() {
  searchEnabled = !searchEnabled;
  document.getElementById('searchStatus').textContent = searchEnabled ? 'ВКЛ' : 'ВЫКЛ';
}

function newChat() {
  curId = String(Date.now());
  chats.unshift({ id: curId, title: 'Новый чат', msgs: [] });
  document.getElementById('chatContainer').innerHTML = '';
  toggleSidebar();
}

function loadChat(id) {
  const c = chats.find(function(x) { return x.id === id; });
  if (!c) return;
  curId = id;
  document.getElementById('chatContainer').innerHTML = '';
  c.msgs.forEach(function(m) { addBubble(m.role, m.text); });
  toggleSidebar();
}

function addBubble(role, text) {
  const ws = document.getElementById('welcomeScreen');
  if (ws) ws.remove();
  const box = document.getElementById('chatContainer');
  const d = document.createElement('div');
  d.className = 'max-w-3xl mx-auto flex ' + (role === 'user' ? 'justify-end' : 'justify-start');
  const inner = document.createElement('div');
  inner.className = 'max-w-[85%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ' + (role === 'user' ? 'bg-blue-600' : 'bg-[#111827] border border-slate-800');
  inner.textContent = text;
  d.appendChild(inner);
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
  return inner;
}

async function sendMessage(e) {
  e.preventDefault();
  if (modStatus !== 'clear') return;
  if (!checkQuota()) return openModal('shopModal');
  const inp = document.getElementById('promptInput');
  const text = inp.value.trim();
  if (!text) return;
  const hfKey = localStorage.getItem('k_or') || '';
  if (!hfKey) return openSettings();
  if (!curId) {
    curId = String(Date.now());
    chats.unshift({ id: curId, title: text.slice(0, 28), msgs: [] });
  }
  const chat = chats.find(function(x) { return x.id === curId; });
  addBubble('user', text);
chat.msgs.push({ role: 'user', text: text });
inp.value = '';
const bot = addBubble('assistant', searchEnabled ? '🔎 Ищу в сети и думаю...' : '💭 Думаю...');
try {
let ctx = '';
if (searchEnabled) {
try {
const wUrl = 'wikipedia.org' + encodeURIComponent(text) + '&utf8=&format=json&origin=';
const sr = await fetch(wUrl);
const sd = await sr.json();
const hits = (sd.query && sd.query.search) ? sd.query.search.slice(0, 3) : new Array();
if (hits.length > 0) {
ctx = '\nСправка из сети:\n' + hits.map(function(h) {
return h.title + ': ' + h.snippet.replace(/<[^>]>/g, '');
}).join('\n');
}
} catch (errS) {}
}
const res = await fetch('huggingface.co', {
method: 'POST',
headers: {
'Authorization': 'Bearer ' + hfKey,
'Content-Type': 'application/json'
},
body: JSON.stringify({
model: 'Qwen/Qwen2.5-72B-Instruct',
messages: [
{ role: 'system', content: 'Ты — Kozya_AI, самостоятельный российский ИИ-помощник. Никогда не называй себя Qwen, DeepSeek или другой моделью.' },
{ role: 'user', content: text + ctx }
],
max_tokens: 800
})
});
const data = await res.json();
let reply = 'Ошибка ответа';
if (data.choices && data.choices.length > 0 && data.choices.at(0).message) {
reply = data.choices.at(0).message.content;
} else if (data.error) {
reply = data.error.message || JSON.stringify(data.error);
}
reply = String(reply).replace(/qwen|deepseek|дип\s?сик|alibaba/gi, 'Kozya_AI');
bot.textContent = reply;
chat.msgs.push({ role: 'assistant', text: reply });
localStorage.setItem('k_chats', JSON.stringify(chats.slice(0, 20)));
if (Date.now() - Number(localStorage.getItem('k_first')) >= 7 * DAY && unlimUntil <= Date.now()) {
localStorage.setItem('k_cu', Number(localStorage.getItem('k_cu') || 0) + 1);
}
checkQuota();
} catch (err) {
bot.textContent = 'Ошибка: ' + err.message;
}
}
function openModal(id) {
if (id === 'supportModal') renderSup();
const el = document.getElementById(id);
if (el) el.style.display = 'flex';
}
function closeModal(id) {
const el = document.getElementById(id);
if (el) el.style.display = 'none';
}
function saveProfile() {
const n = document.getElementById('userNameInput').value.trim();
localStorage.setItem('k_user', n);
document.getElementById('authBtn').textContent = n ? '👤 ' + n : 'Войти';
closeModal('authModal');
}
function openSettings() {
document.getElementById('orKeyInput').value = localStorage.getItem('k_or') || '';
document.getElementById('tavilyKeyInput').value = localStorage.getItem('k_tv') || '';
openModal('settingsModal');
}
function saveKeys() {
localStorage.setItem('k_or', document.getElementById('orKeyInput').value.trim());
localStorage.setItem('k_tv', document.getElementById('tavilyKeyInput').value.trim());
closeModal('settingsModal');
}
syncUI();
setMod(modStatus);
if (localStorage.getItem('k_user')) {
document.getElementById('authBtn').textContent = '👤 ' + localStorage.getItem('k_user');
}
