const API = '/v1/contact';

function qs(sel) { return document.querySelector(sel); }
function qsa(sel) { return document.querySelectorAll(sel); }

const contactsList = qs('#contactsList');
const btnNew = qs('#btnNew');
const form = qs('#contactForm');
const contactIdInput = qs('#contactId');
const nameInput = qs('#name');
const emailInput = qs('#email');
const phoneInput = qs('#phone');
const saveBtn = qs('#saveBtn');
const deleteBtn = qs('#deleteBtn');
const formTitle = qs('#formTitle');
const msgEl = qs('#msg');

function showMessage(text, timeout=3000) {
  msgEl.textContent = text;
  setTimeout(()=> msgEl.textContent = '', timeout);
}

async function fetchContacts() {
  const res = await fetch(API);
  if (!res.ok) { showMessage('Ошибка загрузки'); return []; }
  return await res.json();
}

async function renderList() {
  const contacts = await fetchContacts();
  contactsList.innerHTML = '';
  contacts.forEach(c => {
    const li = document.createElement('li');
    li.className = 'list-item';
    li.textContent = c.name || '(без имени)';
    li.dataset.id = c._id;
    li.addEventListener('click', () => loadContact(c._id));
    contactsList.appendChild(li);
  });
}

async function loadContact(id) {
  const res = await fetch(`${API}/${id}`);
  if (!res.ok) { showMessage('Ошибка загрузки контакта'); return; }
  const c = await res.json();
  contactIdInput.value = c._id || '';
  nameInput.value = c.name || '';
  emailInput.value = c.email || '';
  phoneInput.value = c.phone || '';
  formTitle.textContent = 'Редактирование';
  deleteBtn.style.display = 'inline-block';
}

function clearForm() {
  contactIdInput.value = '';
  nameInput.value = '';
  emailInput.value = '';
  phoneInput.value = '';
  formTitle.textContent = 'Новый контакт';
  deleteBtn.style.display = 'none';
}

btnNew.addEventListener('click', () => {
  clearForm();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value.trim()
  };
  const id = contactIdInput.value;
  if (!payload.name) { showMessage('Поле имя обязательно'); return; }

  if (id) {
    // update
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      await renderList();
      showMessage('Контакт обновлён');
    } else {
      showMessage('Ошибка при обновлении');
    }
  } else {
    // create
    const res = await fetch(API, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      clearForm();
      await renderList();
      showMessage('Контакт создан');
    } else {
      showMessage('Ошибка при создании');
    }
  }
});

deleteBtn.addEventListener('click', async () => {
  const id = contactIdInput.value;
  if (!id) return;
  if (!confirm('Удалить контакт?')) return;
  const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
  if (res.status === 204) {
    clearForm();
    await renderList();
    showMessage('Контакт удалён');
  } else {
    showMessage('Ошибка при удалении');
  }
});

// initial
clearForm();
renderList();
