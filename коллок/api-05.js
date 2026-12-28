// Локальный API. Не изменять!!!
(() => {
    const data = [
        {
            "id": 1,
            "title": "Городской",
            "hourlyRate": 180,
            "available": true,
            "deposit": 500
        },
        {
            "id": 2,
            "title": "Горный",
            "hourlyRate": 250,
            "available": true,
            "deposit": 800
        },
        {
            "id": 3,
            "title": "Детский",
            "hourlyRate": 120,
            "available": false,
            "deposit": 300
        },
        {
            "id": 4,
            "title": "Электрический",
            "hourlyRate": 400,
            "available": true,
            "deposit": 1200
        }
    ];
    const row = id => data.find(item => item.id === id);
    const money = x => Number.isFinite(x) && x >= 0;
    const positive = x => money(x) && x > 0;
    const text = x => typeof x === 'string' && x.trim().length > 0;
    const time = x => /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(x);
    const valid = x => row(x.bikeId)?.available &&
        time(x.start) &&
        time(x.end) &&
        x.start < x.end &&
        positive(x.totalPrice) &&
        money(x.deposit);

    function reply(status, body) {
        return new Response(JSON.stringify(body), {
            status, headers: { 'Content-Type': 'application/json' }
        });
    }

    window.apiFetch = async function (url, options = {}) {
        const method = (options.method || 'GET').toUpperCase();
        const fail = method === 'POST' && window.apiFetch.failNextPost === true;
        if (fail) window.apiFetch.failNextPost = false;
        await new Promise(resolve => setTimeout(resolve, 600));
        if (fail) return reply(500, {error: 'Учебный сбой'});
        if (method === 'GET' && url === '/bikes') return reply(200, data);
        if (method !== 'POST' || url !== '/rentals') {
            return reply(404, {error: 'Проверьте метод и адрес'});
        }
        let x;
        try { x = JSON.parse(options.body); }
        catch { return reply(400, {error: 'Ожидается JSON'}); }
        if (!text(x?.createdAt) || !Number.isFinite(Date.parse(x.createdAt))) {
            return reply(400, {error: 'Укажите дату createdAt в формате ISO 8601'});
        }
        if (!valid(x)) return reply(400, {error: 'Проверьте поля и типы данных запроса: bikeId, start, end, totalPrice, deposit, createdAt'});
        return reply(201, x);
    };
})();
