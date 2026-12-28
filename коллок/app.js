let bikes = [];

const bikesListEl = document.getElementById('bikes-list');
const loadErrorEl = document.getElementById('load-error');

async function loadBikes() {
    try {
        loadErrorEl.classList.add('hidden');
        const response = await window.apiFetch('/bikes');

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `Ошибка сервера: ${response.status}`);
        }

        bikes = await response.json();
        renderBikes();
    } catch (error) {
        bikesListEl.innerHTML = '';
        loadErrorEl.textContent = `Не удалось загрузить список велосипедов: ${error.message}`;
        loadErrorEl.classList.remove('hidden');
    }
}

function renderBikes() {
    bikesListEl.innerHTML = '';

    bikes.forEach(bike => {
        const card = document.createElement('div');
        card.className = 'bike-card';

        card.innerHTML = `
            <h3>${bike.title}</h3>
            <p>Тариф: <strong>${bike.hourlyRate} ₽/час</strong></p>
            <p>Залог: <strong>${bike.deposit} ₽</strong></p>
            <p>Статус: <strong>${bike.available ? 'Доступен' : 'Недоступен'}</strong></p>
        `;

        bikesListEl.appendChild(card);
    });
}

loadBikes();