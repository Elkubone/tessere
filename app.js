// Registrazione Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js');
}

// Utility per IndexedDB (wrapper minimale)
const DB_NAME = 'loyaltyDB';
const STORE_NAME = 'cards';
let db;

function openDB() {
  return new Promise((res, rej) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, {keyPath: 'id', autoIncrement: true});
    request.onsuccess = () => { db = request.result; res(); };
    request.onerror = () => rej(request.error);
  });
}

function addCard(card) {
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).add(card);
  return tx.complete;
}

function getAllCards() {
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

// UI
const cardList = document.getElementById('cardList');
const modal = document.getElementById('modal');
const addBtn = document.getElementById('addBtn');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
let editId = null;

// Apertura modale
function openModal(editCard = null) {
  modal.classList.remove('hidden');
  document.getElementById('storeName').value = editCard?.store || '';
  document.getElementById('cardNumber').value = editCard?.number || '';
  document.getElementById('barcode').value = editCard?.barcode || '';
  editId = editCard?.id ?? null;
}

// Chiusura modale
function closeModal() {
  modal.classList.add('hidden');
  editId = null;
}

// Rendering della lista
function renderCards(cards) {
  cardList.innerHTML = '';
  cards.forEach(c => {
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `
      <h3>${c.store}</h3>
      <button data-id="${c.id}" class="showBtn">Mostra</button>
    `;
    cardList.appendChild(div);
  });
}

// Mostra dettagli (barcode + numero)
function showDetails(id) {
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const req = store.get(id);
  req.onsuccess = () => {
    const c = req.result;
    alert(
      `Negozio: ${c.store}\nNumero tessera: ${c.number}\nCodice a barre: ${c.barcode}`
    );
  };
}

// Event listeners
addBtn.onclick = () => openModal();

saveBtn.onclick = async () => {
  const store = document.getElementById('storeName').value.trim();
  const number = document.getElementById('cardNumber').value.trim();
  const barcode = document.getElementById('barcode').value.trim();
  if (!store) return alert('Inserisci il nome del negozio');
  const card = {store, number, barcode};
  if (editId) {
    // Update (semplificato: delete + add)
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(editId);
    tx.objectStore(STORE_NAME).add({...card, id: editId});
  } else {
    await addCard(card);
  }
  closeModal();
  init(); // ricarica lista
};

cancelBtn.onclick = closeModal;

cardList.addEventListener('click', e => {
  if (e.target.classList.contains('showBtn')) {
    const id = Number(e.target.dataset.id);
    showDetails(id);
  }
});

// Inizializzazione
async function init() {
  await openDB();
  const cards = await getAllCards();
  renderCards(cards);
}
init();