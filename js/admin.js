let currentUser = null;
let pendingDeleteId = null;

function showNotification(message, type = 'error') {
    const notification = document.getElementById('notification');
    const text = document.getElementById('notificationText');
    if (!notification || !text) return;

    text.textContent = message;
    notification.className = 'notification';
    notification.classList.add(type);

    setTimeout(() => {
        notification.classList.add('show');
    }, 10);

    clearTimeout(window.notificationTimeout);
    window.notificationTimeout = setTimeout(() => {
        closeNotification();
    }, 4000);
}

function closeNotification() {
    const notification = document.getElementById('notification');
    if (notification) {
        notification.classList.remove('show');
    }
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function statusLabel(s) {
    return { sent: 'Отправлен', progress: 'Делается', done: 'Готов' }[s] || s;
}

function complexityLabel(c) {
    return { low: 'Низкая', medium: 'Средняя', high: 'Высокая' }[c] || c;
}

function logout() {
    localStorage.removeItem('user');
    window.location.href = '/html/login.html';
}

function checkAdminAccess() {
    currentUser = JSON.parse(localStorage.getItem('user') || 'null');

    if (!currentUser || !currentUser.id) {
        window.location.href = '/html/login.html';
        return false;
    }

    if (currentUser.role !== 'admin') {
        window.location.href = '/html/account.html';
        return false;
    }

    return true;
}

async function loadUsers() {
    const tbody = document.getElementById('usersBody');
    const empty = document.getElementById('usersEmpty');
    if (!tbody) return;

    try {
        const res = await fetch('/api/admin/users');
        const data = await res.json();

        if (!res.ok) {
            showNotification(data.error || 'Ошибка загрузки пользователей');
            return;
        }

        tbody.innerHTML = '';

        if (!data.users || data.users.length === 0) {
            if (empty) empty.style.display = 'block';
            return;
        }

        if (empty) empty.style.display = 'none';

        data.users.forEach(user => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${escapeHtml(user.surname)}</td>
                <td>${escapeHtml(user.name)}</td>
                <td>${escapeHtml(user.patronymic || '')}</td>
                <td>${escapeHtml(user.email)}</td>
                <td>${escapeHtml(user.phone)}</td>
                <td>
                    <button class="admin_del_btn" data-id="${user.id}">Удалить</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        tbody.querySelectorAll('.admin_del_btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                const row = btn.closest('tr');
                const name = row
                    ? `${row.children[0].textContent} ${row.children[1].textContent}`.trim()
                    : '';
                openDeleteModal(id, name);
            });
        });
    } catch (err) {
        console.error('Ошибка loadUsers:', err);
        showNotification('Ошибка соединения');
    }
}

async function loadOrders() {
    try {
        const res = await fetch('/api/admin/orders');
        const data = await res.json();

        if (!res.ok) {
            showNotification(data.error || 'Ошибка загрузки заказов');
            return;
        }

        const groups = { sent: [], progress: [], done: [] };
        data.orders.forEach(order => {
            if (groups[order.status]) {
                groups[order.status].push(order);
            }
        });

        renderOrderGroup('sentBody', 'sentEmpty', groups.sent);
        renderOrderGroup('progressBody', 'progressEmpty', groups.progress);
        renderOrderGroup('doneBody', 'doneEmpty', groups.done);

        const countSent = document.getElementById('countSent');
        const countProgress = document.getElementById('countProgress');
        const countDone = document.getElementById('countDone');

        if (countSent) countSent.textContent = groups.sent.length;
        if (countProgress) countProgress.textContent = groups.progress.length;
        if (countDone) countDone.textContent = groups.done.length;
    } catch (err) {
        console.error('Ошибка loadOrders:', err);
        showNotification('Ошибка соединения');
    }
}

function renderOrderGroup(tbodyId, emptyId, orders) {
    const tbody = document.getElementById(tbodyId);
    const empty = document.getElementById(emptyId);
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!orders || orders.length === 0) {
        if (empty) empty.style.display = 'block';
        return;
    }

    if (empty) empty.style.display = 'none';

    orders.forEach(order => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${order.id}</td>
            <td>${escapeHtml(order.service_name)}</td>
            <td>${escapeHtml(complexityLabel(order.complexity))}</td>
            <td>${order.quantity}</td>
            <td>
                <span class="admin_status admin_status_${order.status}">
                    ${escapeHtml(statusLabel(order.status))}
                </span>
            </td>
            <td>
                <select class="admin_select" data-id="${order.id}">
                    <option value="sent" ${order.status === 'sent' ? 'selected' : ''}>Отправлен</option>
                    <option value="progress" ${order.status === 'progress' ? 'selected' : ''}>Делается</option>
                    <option value="done" ${order.status === 'done' ? 'selected' : ''}>Готов</option>
                </select>
            </td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.admin_select').forEach(sel => {
        sel.addEventListener('change', async () => {
            const id = sel.dataset.id;
            const status = sel.value;

            try {
                const res = await fetch(`/api/admin/orders/${id}/status`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status })
                });
                const data = await res.json();

                if (!res.ok) {
                    showNotification(data.error || 'Не удалось сменить статус');
                    await loadOrders();
                    return;
                }

                showNotification('Статус обновлён', 'success');
                await loadOrders();
            } catch (err) {
                console.error(err);
                showNotification('Ошибка соединения');
                await loadOrders();
            }
        });
    });
}

function openUserModal() {
    const modal = document.getElementById('userModal');
    if (modal) modal.classList.add('active');
}

function closeUserModal() {
    const modal = document.getElementById('userModal');
    const form = document.getElementById('userForm');
    if (modal) modal.classList.remove('active');
    if (form) form.reset();
}

function openDeleteModal(id, name) {
    const modal = document.getElementById('deleteModal');
    const text = document.getElementById('deleteModalText');
    if (!modal) return;

    pendingDeleteId = id;

    if (text) {
        text.textContent = name
            ? `Пользователь «${name}» будет удалён без возможности восстановления.`
            : 'Пользователь будет удалён без возможности восстановления.';
    }

    modal.classList.add('active');
}

function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    if (modal) modal.classList.remove('active');
    pendingDeleteId = null;
}

async function confirmDeleteUser() {
    if (!pendingDeleteId) return;

    const id = pendingDeleteId;

    try {
        const delRes = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
        const delData = await delRes.json();

        if (!delRes.ok) {
            showNotification(delData.error || 'Не удалось удалить');
            return;
        }

        closeDeleteModal();
        showNotification('Пользователь удалён', 'success');
        await loadUsers();
    } catch (err) {
        console.error(err);
        showNotification('Ошибка соединения');
    }
}

document.addEventListener('DOMContentLoaded', async function () {
    if (!checkAdminAccess()) return;

    const logoutLink = document.querySelector('.admin_logout');
    if (logoutLink) {
        logoutLink.addEventListener('click', function (e) {
            e.preventDefault();
            logout();
        });
    }

    const addBtn = document.getElementById('addUserBtn');
    if (addBtn) addBtn.addEventListener('click', openUserModal);

    const cancelBtn = document.getElementById('cancelUserBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', closeUserModal);

    const userModal = document.getElementById('userModal');
    if (userModal) {
        userModal.addEventListener('click', function (e) {
            if (e.target === userModal) closeUserModal();
        });
    }

    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) {
        deleteModal.addEventListener('click', function (e) {
            if (e.target === deleteModal) closeDeleteModal();
        });
    }

    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    if (cancelDeleteBtn) {
        cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    }

    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', confirmDeleteUser);
    }

    const userForm = document.getElementById('userForm');
    if (userForm) {
        userForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const body = {
                surname: document.getElementById('newSurname').value.trim(),
                name: document.getElementById('newName').value.trim(),
                patronymic: document.getElementById('newPatronymic').value.trim(),
                email: document.getElementById('newEmail').value.trim(),
                phone: document.getElementById('newPhone').value.trim()
            };

            try {
                const res = await fetch('/api/admin/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });
                const data = await res.json();

                if (!res.ok) {
                    showNotification(data.error || 'Не удалось добавить пользователя');
                    return;
                }

                closeUserModal();
                showNotification('Пользователь добавлен (пароль по умолчанию: changeme123)', 'success');
                await loadUsers();
            } catch (err) {
                console.error(err);
                showNotification('Ошибка соединения');
            }
        });
    }

    await loadUsers();
    await loadOrders();
    initSearch();
});

function initSearch() {
    const searchInput = document.querySelector('.searchinp');
    const searchBtn = document.querySelector('.searchbtn');
    const searchContainer = document.querySelector('.search');
    if (!searchContainer) return;

    let resultsDiv = document.getElementById('searchResults');
    if (!resultsDiv) {
        resultsDiv = document.createElement('div');
        resultsDiv.className = 'search-results';
        resultsDiv.id = 'searchResults';
        searchContainer.appendChild(resultsDiv);
    }

    const data = [
        { title: 'О нас', url: '/html/main.html#about', desc: 'Информация о компании' },
        { title: 'Каталог', url: '/html/main.html#catalog', desc: 'Сувениры, стенды, полиграфия' },
        { title: 'Отзывы', url: '/html/main.html#feedback', desc: 'Отзывы клиентов' },
        { title: 'Контакты', url: '/html/main.html#contact', desc: 'Наши контакты' },
        { title: 'Сувенирная продукция', url: '/html/suv.html', desc: 'Вымпелы, кепки, кубки' },
        { title: 'Стенды и вывески', url: '/html/rec.html', desc: 'Стенды, вывески, банеры' },
        { title: 'Полиграфия', url: '/html/pol.html', desc: 'Журналы, визитки' }
    ];

    function search(query) {
        const container = document.getElementById('searchResults');
        if (!container) return;

        const q = query.trim().toLowerCase();
        if (!q) {
            container.classList.remove('active');
            return;
        }

        const results = data.filter(item =>
            item.title.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q)
        );

        container.innerHTML = results.length
            ? results.map(item => {
                const idx = item.title.toLowerCase().indexOf(q);
                const titleHTML = idx > -1
                    ? item.title.slice(0, idx) +
                      `<span class="highlight">${item.title.slice(idx, idx + q.length)}</span>` +
                      item.title.slice(idx + q.length)
                    : item.title;
                return `<div class="result-item"><a href="${item.url}"><div>${titleHTML}</div><div class="desc">${item.desc}</div></a></div>`;
            }).join('')
            : '<div class="no-results">Ничего не найдено</div>';

        container.classList.add('active');
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => search(searchInput.value));
        searchInput.addEventListener('blur', () => {
            setTimeout(() => {
                const c = document.getElementById('searchResults');
                if (c) c.classList.remove('active');
            }, 200);
        });
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const first = document.querySelector('.search-results .result-item a');
                if (first) window.location.href = first.getAttribute('href');
            }
        });
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (searchInput && searchInput.value.trim()) {
                const first = document.querySelector('.search-results .result-item a');
                if (first) window.location.href = first.getAttribute('href');
            }
        });
    }

    document.addEventListener('click', (e) => {
        const container = document.getElementById('searchResults');
        if (container && !e.target.closest('.search')) {
            container.classList.remove('active');
        }
    });
}