let allOrders = [];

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

function logout() {
    localStorage.removeItem('user');
    window.location.href = '/html/login.html';
}

function statusLabel(status) {
    return { sent: 'Отправлен', progress: 'Делается', done: 'Готов' }[status] || status;
}

function complexityLabel(complexity) {
    return { low: 'Низкая', medium: 'Средняя', high: 'Высокая' }[complexity] || complexity;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderOrders(orders) {
    const list = document.getElementById('ordersList');
    const empty = document.getElementById('ordersEmpty');
    if (!list) return;

    list.innerHTML = '';

    if (!orders || orders.length === 0) {
        if (empty) empty.style.display = 'block';
        return;
    }

    if (empty) empty.style.display = 'none';

    orders.forEach(order => {
        const card = document.createElement('div');
        card.className = `profile_order profile_order_${order.status}`;
        card.innerHTML = `
            <div>
                <div class="profile_order_name">${escapeHtml(order.service_name)}</div>
                <div class="profile_order_meta">Заказ №${order.id}</div>
            </div>
            <div class="profile_order_cell">
                <span>Сложность</span>
                ${escapeHtml(complexityLabel(order.complexity))}
            </div>
            <div class="profile_order_cell">
                <span>Кол-во</span>
                ${order.quantity}
            </div>
            <div class="profile_order_cell">
                <span>Статус</span>
                <span class="profile_status profile_status_${order.status}">
                    ${escapeHtml(statusLabel(order.status))}
                </span>
            </div>
        `;
        list.appendChild(card);
    });
}

function applyFilter(filter) {
    if (filter === 'all') {
        renderOrders(allOrders);
    } else {
        renderOrders(allOrders.filter(o => o.status === filter));
    }
}

async function loadAccount() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (!user || !user.id) {
        window.location.href = '/html/login.html';
        return;
    }

    try {
        const res = await fetch(`/api/account/${user.id}`);
        const data = await res.json();

        if (!res.ok) {
            if (res.status === 404 || res.status === 401) {
                localStorage.removeItem('user');
                window.location.href = '/html/login.html';
                return;
            }
            showNotification(data.error || 'Не удалось загрузить данные');
            return;
        }
        const u = data.user;
        document.getElementById('userSurname').textContent = u.surname || '—';
        document.getElementById('userName').textContent = u.name || '—';
        document.getElementById('userPatronymic').textContent = u.patronymic || '—';
        document.getElementById('userEmail').textContent = u.email || '—';
        document.getElementById('userPhone').textContent = u.phone || '—';
        document.getElementById('statTotal').textContent = data.stats.total;
        document.getElementById('statSent').textContent = data.stats.sent;
        document.getElementById('statProgress').textContent = data.stats.progress;
        document.getElementById('statDone').textContent = data.stats.done;
        allOrders = data.orders || [];
        renderOrders(allOrders);
    } catch (err) {
        console.error('Ошибка загрузки кабинета:', err);
        showNotification('Ошибка соединения с сервером');
    }
}

document.querySelectorAll('.profile_filter').forEach(btn => {
    btn.addEventListener('click', function () {
        document.querySelectorAll('.profile_filter').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        applyFilter(this.dataset.filter);
    });
});

document.addEventListener('DOMContentLoaded', function () {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    loadAccount();
});

document.addEventListener('DOMContentLoaded', function () {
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
});
