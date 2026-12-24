let complexityValue = 0;
let isCalculated = false;
let currentTotal = 0;

function getServiceInfo() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('suv')) {
        return { slug: 'souvenir', name: 'Сувенирная продукция' };
    }
    if (path.includes('rec')) {
        return { slug: 'advertising', name: 'Стенды, вывески, банеры' };
    }
    if (path.includes('pol')) {
        return { slug: 'polygraphy', name: 'Полиграфическая продукция' };
    }
    return { slug: 'souvenir', name: 'Услуга' };
}

function saveCalcState() {
    const typeSelect = document.getElementById('calcType');
    const complexitySelect = document.getElementById('calcComplexity');
    if (!typeSelect || !complexitySelect) return;

    const state = {
        typeIndex: typeSelect.selectedIndex,
        complexityIndex: complexitySelect.selectedIndex,
        quantity: complexityValue,
        total: currentTotal,
        calculated: isCalculated
    };

    sessionStorage.setItem('calcState', JSON.stringify(state));
}

function restoreCalcState() {
    const saved = sessionStorage.getItem('calcState');
    if (!saved) return;

    try {
        const state = JSON.parse(saved);

        const typeSelect = document.getElementById('calcType');
        const complexitySelect = document.getElementById('calcComplexity');
        const totalElement = document.getElementById('totalPrice');
        const valueElement = document.getElementById('complexityValue');

        if (typeSelect && typeof state.typeIndex === 'number') {
            typeSelect.selectedIndex = state.typeIndex;
        }

        if (complexitySelect && typeof state.complexityIndex === 'number') {
            complexitySelect.selectedIndex = state.complexityIndex;
        }

        if (typeof state.quantity === 'number') {
            complexityValue = state.quantity;
            if (valueElement) {
                valueElement.textContent = complexityValue;
            }
        }

        if (typeof state.total === 'number') {
            currentTotal = state.total;
        }

        if (state.calculated && totalElement && currentTotal > 0) {
            totalElement.textContent = currentTotal + ' руб';
            totalElement.style.color = 'white';
            isCalculated = true;
        } else if (totalElement) {
            totalElement.textContent = '0 руб';
            totalElement.style.color = 'rgba(255, 255, 255, 0.5)';
            isCalculated = false;
        }
    } catch (err) {
        console.error('Не удалось восстановить состояние калькулятора:', err);
    }
}

function changeComplexity(change) {
    const valueElement = document.getElementById('complexityValue');
    if (!valueElement) return;

    complexityValue = Math.max(0, complexityValue + change);
    valueElement.textContent = complexityValue;

    isCalculated = false;
    currentTotal = 0;

    const totalElement = document.getElementById('totalPrice');
    if (totalElement) {
        totalElement.textContent = '0 руб';
        totalElement.style.color = 'rgba(255, 255, 255, 0.5)';
    }

    saveCalcState();
}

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

function calculateTotal() {
    const typeSelect = document.getElementById('calcType');
    const complexitySelect = document.getElementById('calcComplexity');
    const totalElement = document.getElementById('totalPrice');

    if (!typeSelect || !complexitySelect || !totalElement) return;

    if (typeSelect.selectedIndex === 0) {
        showNotification('Пожалуйста, выберите вид работы');
        return;
    }

    if (complexitySelect.selectedIndex === 0) {
        showNotification('Пожалуйста, выберите сложность дизайна');
        return;
    }

    if (complexityValue <= 0) {
        showNotification('Пожалуйста, выберите количество (больше 0)');
        return;
    }

    const basePrice = parseInt(typeSelect.value) || 0;
    const complexityMultiplier = parseFloat(complexitySelect.value) || 1;

    const total = basePrice * complexityMultiplier * complexityValue;
    currentTotal = total;

    totalElement.textContent = total + ' руб';
    totalElement.style.color = 'white';
    isCalculated = true;

    saveCalcState();
    showNotification('Расчет выполнен успешно!', 'success');
}

function orderSubmit() {
    const totalElement = document.getElementById('totalPrice');
    if (!isCalculated || !totalElement || totalElement.textContent === '0 руб') {
        showNotification('Пожалуйста, сначала рассчитайте стоимость');
        return;
    }

    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (!user) {
        saveCalcState();
        sessionStorage.setItem('redirectAfterLogin', window.location.pathname);
        showNotification('Чтобы оформить заказ, войдите в аккаунт', 'error');
        setTimeout(() => {
            window.location.href = '/html/login.html';
        }, 1200);
        return;
    }

    openOrderModal();
}

const modalOverlay = document.getElementById('modalOverlay');
const modalOrder = document.getElementById('modalOrder');
const modalSuccess = document.getElementById('modalSuccess');
const orderForm = document.getElementById('orderForm');

function openOrderModal() {
    const typeSelect = document.getElementById('calcType');
    const complexitySelect = document.getElementById('calcComplexity');

    const summaryType = document.getElementById('summaryType');
    const summaryComplexity = document.getElementById('summaryComplexity');
    const summaryQuantity = document.getElementById('summaryQuantity');

    if (summaryType && typeSelect && typeSelect.selectedIndex > 0) {
        summaryType.textContent = typeSelect.options[typeSelect.selectedIndex].text.replace(/\s*\(.*?\)\s*$/, '');
    }
    if (summaryComplexity && complexitySelect && complexitySelect.selectedIndex > 0) {
        summaryComplexity.textContent = complexitySelect.options[complexitySelect.selectedIndex].text;
    }
    if (summaryQuantity) {
        summaryQuantity.textContent = complexityValue;
    }

    if (modalOverlay) {
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeOrderModal() {
    if (modalOverlay) {
        modalOverlay.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
    if (orderForm) {
        orderForm.reset();
        document.querySelectorAll('.modalfield').forEach(field => {
            field.classList.remove('error');
        });
    }
}

function openSuccessModal() {
    if (modalSuccess) {
        modalSuccess.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeSuccessModal() {
    if (modalSuccess) {
        modalSuccess.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
    setTimeout(() => {
        window.location.href = '/html/main.html#feedback';
    }, 300);
}

['calcType', 'calcComplexity'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('change', function() {
            if (isCalculated) {
                isCalculated = false;
                currentTotal = 0;
                const totalElement = document.getElementById('totalPrice');
                if (totalElement) {
                    totalElement.textContent = '0 руб';
                    totalElement.style.color = 'rgba(255, 255, 255, 0.5)';
                }
            }
            saveCalcState();
        });
    }
});

if (orderForm) {
    orderForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const user = JSON.parse(localStorage.getItem('user') || 'null');
        if (!user) {
            closeOrderModal();
            saveCalcState();
            showNotification('Сессия истекла. Войдите снова.', 'error');
            sessionStorage.setItem('redirectAfterLogin', window.location.pathname);
            setTimeout(() => window.location.href = '/html/login.html', 1200);
            return;
        }

        document.querySelectorAll('.modalfield').forEach(field => {
            field.classList.remove('error');
        });

        const surnameInput = document.getElementById('surname');
        const phoneInput = document.getElementById('phone');

        const surname = surnameInput ? surnameInput.value.trim() : '';
        const phone = phoneInput ? phoneInput.value.trim() : '';

        let hasError = false;

        if (!surname) {
            if (surnameInput) surnameInput.closest('.modalfield').classList.add('error');
            hasError = true;
        }

        const phoneClean = phone.replace(/[^0-9+]/g, '');
        if (!phone || phoneClean.length < 10) {
            if (phoneInput) phoneInput.closest('.modalfield').classList.add('error');
            hasError = true;
        }

        if (hasError) {
            showNotification('Пожалуйста, заполните все поля корректно');
            return;
        }

        const typeSelect = document.getElementById('calcType');
        const complexitySelect = document.getElementById('calcComplexity');

        const itemType = typeSelect && typeSelect.selectedIndex > 0
            ? typeSelect.options[typeSelect.selectedIndex].text.replace(/\s*\(.*?\)\s*$/, '')
            : '';

        const complexityText = complexitySelect && complexitySelect.selectedIndex > 0
            ? complexitySelect.options[complexitySelect.selectedIndex].text
            : '';

        let complexityDb = 'low';
        if (complexityText.toLowerCase().includes('сред')) complexityDb = 'medium';
        else if (complexityText.toLowerCase().includes('выс')) complexityDb = 'high';

        const service = getServiceInfo();

        const payload = {
            userId: user.id,
            serviceSlug: service.slug,
            serviceName: service.name,
            itemType: itemType,
            complexity: complexityDb,
            quantity: complexityValue,
            totalPrice: currentTotal,
            customerSurname: surname,
            customerPhone: phone
        };

        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (!res.ok) {
                showNotification(data.error || 'Не удалось оформить заказ', 'error');
                return;
            }

            sessionStorage.removeItem('calcState');

            closeOrderModal();
            setTimeout(() => {
                openSuccessModal();
            }, 300);

            setTimeout(() => {
                closeSuccessModal();
            }, 5000);
        } catch (err) {
            console.error('Ошибка сети при оформлении заказа:', err);
            showNotification('Ошибка соединения с сервером', 'error');
        }
    });
}

document.querySelectorAll('.modalfield input').forEach(input => {
    input.addEventListener('input', function() {
        const field = this.closest('.modalfield');
        if (field && field.classList.contains('error')) {
            field.classList.remove('error');
        }
    });
});

if (modalOverlay) {
    modalOverlay.addEventListener('click', function(e) {
        if (e.target === modalOverlay) {
            closeOrderModal();
        }
    });
}

if (modalSuccess) {
    modalSuccess.addEventListener('click', function(e) {
        if (e.target === modalSuccess) {
            closeSuccessModal();
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    restoreCalcState();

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