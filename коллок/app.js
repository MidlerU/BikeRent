let bikes = [];
let selectedBikeId = null;
let operationPending = false;

const bikesListEl = document.getElementById('bikes-list');
const loadErrorEl = document.getElementById('load-error');
const onlyAvailableCheckbox = document.getElementById('only-available');
const startTimeSelect = document.getElementById('start-time');
const endTimeSelect = document.getElementById('end-time');
const resetBtn = document.getElementById('reset-btn');
const timeErrorEl = document.getElementById('time-error');
const durationDisplayEl = document.getElementById('duration-display');
const costPlaceholderEl = document.getElementById('cost-placeholder');
const costSummaryEl = document.getElementById('cost-summary');
const baseCostEl = document.getElementById('base-cost');
const discountPercentEl = document.getElementById('discount-percent');
const discountAmountEl = document.getElementById('discount-amount');
const discountedCostEl = document.getElementById('discounted-cost');
const depositAmountEl = document.getElementById('deposit-amount');
const totalPayableEl = document.getElementById('total-payable');
const submitBtn = document.getElementById('submit-btn');
const loadingIndicatorEl = document.getElementById('loading-indicator');
const submitMessageEl = document.getElementById('submit-message');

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
    const startOptions = ['Выберите время'];
    const endOptions = ['Выберите время'];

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
        return {
            valid: false,
            error: 'Пункт проката работает с 08:00 до 22:00.',
            durationMinutes: 0
        };
    }

    if (endMins <= startMins) {
        return {
            valid: false,
            error: 'Время окончания аренды должно быть позднее времени начала.',
            durationMinutes: 0
        };
    }

    const duration = endMins - startMins;

    if (duration < 30) {
        return {
            valid: false,
            error: 'Минимальная продолжительность аренды составляет 30 минут.',
            durationMinutes: 0
        };
    }

    if (duration > 8 * 60) {
        return {
            valid: false,
            error: 'Максимальная продолжительность аренды составляет 8 часов.',
            durationMinutes: 0
        };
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

function getDiscountPercent(durationMinutes) {
    const hours = durationMinutes / 60;

    if (hours < 2) return 0;
    if (hours <= 4) return 10;
    if (hours <= 6) return 15;

    return 25;
}

function calculateRentalCost(bike, durationMinutes) {
    const hours = durationMinutes / 60;
    const baseCost = Number((bike.hourlyRate * hours).toFixed(2));
    const discountPercent = getDiscountPercent(durationMinutes);
    const discountAmount = Number((baseCost * (discountPercent / 100)).toFixed(2));
    const discountedCost = Number((baseCost - discountAmount).toFixed(2));
    const deposit = Number(bike.deposit.toFixed(2));
    const totalPayable = Number((discountedCost + deposit).toFixed(2));

    return {
        baseCost,
        discountPercent,
        discountAmount,
        discountedCost,
        deposit,
        totalPayable
    };
}

function showSubmitMessage(text, isError) {
    submitMessageEl.textContent = text;
    submitMessageEl.className = isError ? 'error-box' : 'success-box';
}

function hideSubmitMessage() {
    submitMessageEl.textContent = '';
    submitMessageEl.className = 'hidden';
}

function setPendingState(pending) {
    operationPending = pending;

    onlyAvailableCheckbox.disabled = pending;
    startTimeSelect.disabled = pending;
    endTimeSelect.disabled = pending;
    resetBtn.disabled = pending;

    if (pending) {
        submitBtn.disabled = true;
        loadingIndicatorEl.classList.remove('hidden');
    } else {
        loadingIndicatorEl.classList.add('hidden');
    }

    renderBikes();

    if (!pending) {
        updateSummary();
    }
}

function updateSummary() {
    const timeState = validateTimeRange();

    if (timeState.error) {
        timeErrorEl.textContent = timeState.error;
        timeErrorEl.classList.remove('hidden');
        durationDisplayEl.textContent = 'Продолжительность: не выбрана';
    } else {
        timeErrorEl.classList.add('hidden');

        durationDisplayEl.textContent = timeState.valid
            ? `Продолжительность: ${formatDuration(timeState.durationMinutes)}`
            : 'Продолжительность: не выбрана';
    }

    const selectedBike = bikes.find(
        b => b.id === selectedBikeId && b.available && !b.rented
    );

    if (!selectedBike || !timeState.valid) {
        costPlaceholderEl.classList.remove('hidden');
        costSummaryEl.classList.add('hidden');
        submitBtn.disabled = true;

        return null;
    }

    const calc = calculateRentalCost(selectedBike, timeState.durationMinutes);

    baseCostEl.textContent = `${calc.baseCost.toFixed(2)} ₽`;
    discountPercentEl.textContent = calc.discountPercent;
    discountAmountEl.textContent = `${calc.discountAmount.toFixed(2)} ₽`;
    discountedCostEl.textContent = `${calc.discountedCost.toFixed(2)} ₽`;
    depositAmountEl.textContent = `${calc.deposit.toFixed(2)} ₽`;
    totalPayableEl.textContent = `${calc.totalPayable.toFixed(2)} ₽`;

    costPlaceholderEl.classList.add('hidden');
    costSummaryEl.classList.remove('hidden');

    submitBtn.disabled = operationPending;

    return {
        bike: selectedBike,
        start: startTimeSelect.value,
        end: endTimeSelect.value,
        durationMinutes: timeState.durationMinutes,
        ...calc
    };
}

function resetSelection() {
    if (operationPending) return;

    selectedBikeId = null;
    startTimeSelect.value = '';
    endTimeSelect.value = '';

    renderBikes();
    updateSummary();
}

async function submitRental() {
    if (operationPending) return;

    const summary = updateSummary();

    if (!summary) return;

    hideSubmitMessage();
    setPendingState(true);

    const payload = {
        bikeId: summary.bike.id,
        start: summary.start,
        end: summary.end,
        totalPrice: summary.discountedCost,
        deposit: summary.deposit,
        createdAt: new Date().toISOString()
    };

    try {
        const response = await window.apiFetch('/rentals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || `Ошибка сервера: ${response.status}`);
        }

        const rentedBike = bikes.find(b => b.id === summary.bike.id);

        if (rentedBike) {
            rentedBike.rented = true;
        }

        selectedBikeId = null;
        startTimeSelect.value = '';
        endTimeSelect.value = '';

        showSubmitMessage(
            `Аренда велосипеда «${summary.bike.title}» успешно оформлена!`,
            false
        );
    } catch (error) {
        showSubmitMessage(
            `Ошибка при оформлении аренды: ${error.message}`,
            true
        );
    } finally {
        setPendingState(false);
    }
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
        updateSummary();
    } catch (error) {
        bikesListEl.innerHTML = '';

        loadErrorEl.textContent =
            `Не удалось загрузить список велосипедов: ${error.message}`;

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
    if (operationPending) return;

    const bike = bikes.find(item => item.id === id);

    if (!bike || !bike.available || bike.rented) return;

    hideSubmitMessage();

    selectedBikeId = selectedBikeId === id ? null : id;

    renderBikes();
    updateSummary();
}

function renderBikes() {
    bikesListEl.innerHTML = '';

    const showOnlyAvailable = onlyAvailableCheckbox.checked;

    const filteredBikes = showOnlyAvailable
        ? bikes.filter(bike => bike.available && !bike.rented)
        : bikes;

    if (filteredBikes.length === 0) {
        bikesListEl.innerHTML = 'Нет доступных велосипедов.';
        return;
    }

    filteredBikes.forEach(bike => {
        const status = getBikeStatus(bike);
        const canSelect = bike.available && !bike.rented;

        const card = document.createElement('div');
        card.className = `bike-card ${status.className}`;

        const infoDiv = document.createElement('div');

        const titleEl = document.createElement('h3');
        titleEl.textContent = bike.title;

        const rateEl = document.createElement('p');
        rateEl.innerHTML = `Тариф: <strong>${bike.hourlyRate} ₽/час</strong>`;

        const depositEl = document.createElement('p');
        depositEl.innerHTML = `Залог: <strong>${bike.deposit} ₽</strong>`;

        const statusEl = document.createElement('p');
        statusEl.innerHTML = `Статус: <strong>${status.text}</strong>`;

        infoDiv.appendChild(titleEl);
        infoDiv.appendChild(rateEl);
        infoDiv.appendChild(depositEl);
        infoDiv.appendChild(statusEl);

        card.appendChild(infoDiv);

        if (canSelect) {
            const btn = document.createElement('button');

            btn.type = 'button';
            btn.className = 'select-btn';
            btn.disabled = operationPending;
            btn.textContent = bike.id === selectedBikeId
                ? 'Снять выбор'
                : 'Выбрать';

            btn.addEventListener('click', () => selectBike(bike.id));

            card.appendChild(btn);
        }

        bikesListEl.appendChild(card);
    });
}

onlyAvailableCheckbox.addEventListener('change', renderBikes);

startTimeSelect.addEventListener('change', () => {
    hideSubmitMessage();
    updateSummary();
});

endTimeSelect.addEventListener('change', () => {
    hideSubmitMessage();
    updateSummary();
});

resetBtn.addEventListener('click', () => {
    hideSubmitMessage();
    resetSelection();
});

submitBtn.addEventListener('click', submitRental);

populateTimeSelects();
loadBikes();