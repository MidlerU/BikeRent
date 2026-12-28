let bikes = [];
let selectedBikeId = null;

const bikesListEl = document.getElementById('bikes-list');
const loadErrorEl = document.getElementById('load-error');
const onlyAvailableCheckbox = document.getElementById('only-available');

async function loadBikes() {
    try {
        loadErrorEl.classList.add('hidden');
        const response = await window.apiFetch('/bikes');

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `Ошибка сервера: ${response.status}`);
        }

        const data = await response.json();
        bikes = data.map(bike => ({
            ...bike,
            rented: false
        }));
        renderBikes();
    } catch (error) {
        bikesListEl.innerHTML = '';
        loadErrorEl.textContent = `Не удалось загрузить список велосипедов: ${error.message}`;
        loadErrorEl.classList.remove('hidden');
    }
}

function getBikeStatus(bike) {
    if (bike.rented) {
        return { text: 'Арендован', className: 'status-rented' };
    }
    if (!bike.available) {
        return { text: 'Недоступен', className: 'status-unavailable' };
    }
    if (bike.id === selectedBikeId) {
        return { text: 'Выбран', className: 'status-selected' };
    }
    return { text: 'Доступен', className: 'status-available' };
}

function selectBike(id) {
    const bike = bikes.find(item => item.id === id);
    if (!bike || !bike.available || bike.rented) return;

    selectedBikeId = selectedBikeId === id ? null : id;
    renderBikes();
}

function renderBikes() {
    bikesListEl.innerHTML = '';

    const showOnlyAvailable = onlyAvailableCheckbox.checked;
    const filteredBikes = showOnlyAvailable
        ? bikes.filter(bike => bike.available && !bike.rented)
        : bikes;

    if (filteredBikes.length === 0) {
        bikesListEl.innerHTML = '<p>Нет доступных велосипедов.</p>';
        return;
    }

    filteredBikes.forEach(bike => {
        const status = getBikeStatus(bike);
        const canSelect = bike.available && !bike.rented;

        const card = document.createElement('div');
        card.className = `bike-card ${status.className}`;

        card.innerHTML = `
            <div>
                <h3>${bike.title}</h3>
                <p>Тариф: <strong>${bike.hourlyRate} ₽/час</strong></p>
                <p>Залог: <strong>${bike.deposit} ₽</strong></p>
                <p>Статус: <strong>${status.text}</strong></p>
            </div>
        `;

        if (canSelect) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'select-btn';
            btn.textContent = bike.id === selectedBikeId ? 'Снять выбор' : 'Выбрать';
            btn.addEventListener('click', () => selectBike(bike.id));
            card.appendChild(btn);
        }

        bikesListEl.appendChild(card);
    });
}

onlyAvailableCheckbox.addEventListener('change', renderBikes);

loadBikes();
