let bikes = [];
let selectedBikeId = null;

const bikesListEl = document.getElementById('bikes-list');
const loadErrorEl = document.getElementById('load-error');
const onlyAvailableCheckbox = document.getElementById('only-available');
const startTimeSelect = document.getElementById('start-time');
const endTimeSelect = document.getElementById('end-time');
const resetBtn = document.getElementById('reset-btn');
const timeErrorEl = document.getElementById('time-error');
const durationDisplayEl = document.getElementById('duration-display');

function formatMinutesToTime(totalMinutes) {
    const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const minutes = String(totalMinutes % 60).padStart(2, '0');
    return `${hours}:${minutes}`;
}

function parseTimeToMinutes(timeStr) {
    if (!timeStr) return null;
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
}

function populateTimeSelects() {
    const startOptions = ['<option value="">Выберите время</option>'];
    const endOptions = ['<option value="">Выберите время</option>'];

    for (let mins = 8 * 60; mins <= 22 * 60; mins += 15) {
        const timeStr = formatMinutesToTime(mins);
        if (mins < 22 * 60) {
            startOptions.push(`<option value="${timeStr}">${timeStr}</option>`);
        }
        if (mins > 8 * 60) {
            endOptions.push(`<option value="${timeStr}">${timeStr}</option>`);
        }
    }

    startTimeSelect.innerHTML = startOptions.join('');
    endTimeSelect.innerHTML = endOptions.join('');
}

function validateTimeRange() {
    const startStr = startTimeSelect.value;
    const endStr = endTimeSelect.value;

    if (!startStr || !endStr) {
        return { valid: false, error: '', durationMinutes: 0 };
    }

    const startMins = parseTimeToMinutes(startStr);
    const endMins = parseTimeToMinutes(endStr);

    if (startMins < 8 * 60 || endMins > 22 * 60) {
        return { valid: false, error: 'Пункт проката работает с 08:00 до 22:00.', durationMinutes: 0 };
    }

    if (endMins <= startMins) {
        return { valid: false, error: 'Время окончания аренды должно быть позднее времени начала.', durationMinutes: 0 };
    }

    const duration = endMins - startMins;

    if (duration < 30) {
        return { valid: false, error: 'Минимальная продолжительность аренды составляет 30 минут.', durationMinutes: 0 };
    }

    if (duration > 8 * 60) {
        return { valid: false, error: 'Максимальная продолжительность аренды составляет 8 часов.', durationMinutes: 0 };
    }

    return { valid: true, error: '', durationMinutes: duration };
}

function formatDuration(minutes) {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const parts = [];
    if (hrs > 0) parts.push(`${hrs} ч`);
    if (mins > 0) parts.push(`${mins} мин`);
    return parts.join(' ');
}

function updateTimeState() {
    const state = validateTimeRange();

    if (state.error) {
        timeErrorEl.textContent = state.error;
        timeErrorEl.classList.remove('hidden');
        durationDisplayEl.textContent = 'Продолжительность: не выбрана';
        return;
    }

    timeErrorEl.classList.add('hidden');

    if (state.valid) {
        durationDisplayEl.textContent = `Продолжительность: ${formatDuration(state.durationMinutes)}`;
    } else {
        durationDisplayEl.textContent = 'Продолжительность: не выбрана';
    }
}

function resetSelection() {
    selectedBikeId = null;
    startTimeSelect.value = '';
    endTimeSelect.value = '';
    timeErrorEl.classList.add('hidden');
    durationDisplayEl.textContent = 'Продолжительность: не выбрана';
    renderBikes();
}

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
startTimeSelect.addEventListener('change', updateTimeState);
endTimeSelect.addEventListener('change', updateTimeState);
resetBtn.addEventListener('click', resetSelection);

populateTimeSelects();
loadBikes();