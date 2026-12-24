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

const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const surname = document.getElementById('regSurname')?.value.trim() || '';
        const name = document.getElementById('regName')?.value.trim() || '';
        const patronymic = document.getElementById('regPatronymic')?.value.trim() || '';
        const email = document.getElementById('regEmail')?.value.trim() || '';
        const phone = document.getElementById('regPhone')?.value.trim() || '';
        const password = document.getElementById('regPassword')?.value || '';

        if (!surname || !name || !email || !phone || !password) {
            showNotification('Пожалуйста, заполните все обязательные поля');
            return;
        }

        if (password.length < 6) {
            showNotification('Пароль должен быть не менее 6 символов');
            return;
        }

        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    surname,
                    name,
                    patronymic,
                    email,
                    phone,
                    password
                })
            });

            const data = await res.json();

            if (!res.ok) {
                showNotification(data.error || 'Ошибка регистрации');
                return;
            }

            if (data.user) {
                localStorage.setItem('user', JSON.stringify(data.user));
            }

            showNotification('Регистрация успешна!', 'success');
            registerForm.reset();

            const redirect = sessionStorage.getItem('redirectAfterLogin');
            sessionStorage.removeItem('redirectAfterLogin');

            setTimeout(() => {
                if (redirect) {
                    window.location.href = redirect;
                } else if (data.user && data.user.role === 'admin') {
                    window.location.href = '/html/admin.html';
                } else {
                    window.location.href = '/html/account.html';
                }
            }, 1200);
        } catch (err) {
            console.error('Ошибка сети при регистрации:', err);
            showNotification('Ошибка соединения с сервером');
        }
    });
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const email = document.getElementById('loginEmail')?.value.trim() || '';
        const password = document.getElementById('loginPassword')?.value || '';

        if (!email || !password) {
            showNotification('Введите почту и пароль');
            return;
        }

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (!res.ok) {
                showNotification(data.error || 'Неверная почта или пароль');
                return;
            }

            localStorage.setItem('user', JSON.stringify(data.user));

            showNotification('Вы успешно вошли!', 'success');

            const redirect = sessionStorage.getItem('redirectAfterLogin');
            sessionStorage.removeItem('redirectAfterLogin');

            setTimeout(() => {
                if (redirect) {
                    window.location.href = redirect;
                } else if (data.user.role === 'admin') {
                    window.location.href = '/html/admin.html';
                } else {
                    window.location.href = '/html/account.html';
                }
            }, 1000);
        } catch (err) {
            console.error('Ошибка сети при входе:', err);
            showNotification('Ошибка соединения с сервером');
        }
    });
}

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