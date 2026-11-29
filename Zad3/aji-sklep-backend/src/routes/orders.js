import { Router } from 'express';
import { changeOrderStatus, createOrder, getOrderById, listOrders } from '../services/orderService.js';

const router = Router();
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

router.get('/', async (req, res, next) => {
    const filters = {};

    if (req.query.status !== undefined) {
        if (typeof req.query.status !== 'string' || !uuidPattern.test(req.query.status)) {
            return res.status(400).json({ error: 'Parametr status musi być prawidłowym UUID stanu zamówienia' });
        }
        filters.order_status_id = req.query.status.toLowerCase();
    }

    if (req.query.username !== undefined) {
        if (typeof req.query.username !== 'string' || !req.query.username.trim()) {
            return res.status(400).json({ error: 'Parametr username nie może być pusty' });
        }
        filters.user_name = req.query.username.trim();
    }

    try {
        const orders = await listOrders(filters);
        return res.status(200).json({ data: orders });
    } catch (err) {
        return next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    const { id } = req.params;

    if (!uuidPattern.test(id)) {
        return res.status(400).json({ error: 'Nieprawidłowy format id zamówienia' });
    }

    try {
        const order = await getOrderById(id.toLowerCase());

        if (!order) {
            return res.status(404).json({ error: 'Nie znaleziono zamówienia' });
        }

        return res.status(200).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

router.post('/', async (req, res, next) => {
    if (!req.is('application/json')) {
        return res.status(415).json({ error: 'Wymagany Content-Type: application/json' });
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Body musi być obiektem JSON' });
    }

    const allowedFields = ['user_name', 'user_email', 'user_phone_nr', 'items'];
    if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
        return res.status(422).json({ error: 'Zamówienie zawiera niedozwolone pola' });
    }

    const userName = typeof body.user_name === 'string' ? body.user_name.trim() : '';
    const userEmail = typeof body.user_email === 'string' ? body.user_email.trim() : '';
    const userPhoneNr = typeof body.user_phone_nr === 'string' ? body.user_phone_nr.trim() : '';
    const phoneDigits = userPhoneNr.replace(/\D/g, '');

    if (!userName) {
        return res.status(422).json({ error: 'Pole user_name nie może być puste' });
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
        return res.status(422).json({ error: 'Zamówienie musi zawierać co najmniej jedną pozycję' });
    }

    const seenProductIds = new Set();
    const items = [];
    for (const [index, item] of body.items.entries()) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
            return res.status(422).json({ error: `Pozycja ${index + 1} musi być obiektem` });
        }
        if (typeof item.product_id !== 'string' || !uuidPattern.test(item.product_id)) {
            return res.status(422).json({ error: `Pozycja ${index + 1} ma nieprawidłowe product_id` });
        }
        if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
            return res.status(422).json({ error: `Pozycja ${index + 1} ma nieprawidłową quantity` });
        }

        const productId = item.product_id.toLowerCase();
        if (seenProductIds.has(productId)) {
            return res.status(422).json({ error: 'Produkt może wystąpić w zamówieniu tylko raz' });
        }

        seenProductIds.add(productId);
        items.push({ product_id: productId, quantity: item.quantity });
    }

    try {
        const order = await createOrder({
            user_name: userName,
            user_email: userEmail,
            user_phone_nr: userPhoneNr,
            items,
        });
        return res.status(201).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

router.patch('/:id/status', async (req, res, next) => {
    const { id } = req.params;
    if (!uuidPattern.test(id)) {
        return res.status(400).json({ error: 'Nieprawidłowy format id zamówienia' });
    }

    if (!req.is('application/json')) {
        return res.status(415).json({ error: 'Wymagany Content-Type: application/json' });
    }

    const body = req.body;
    if (typeof body.status_id !== 'string' || !uuidPattern.test(body.status_id)) {
        return res.status(422).json({ error: 'status_id musi być prawidłowym UUID stanu zamówienia' });
    }

    try {
        const order = await changeOrderStatus(id.toLowerCase(), body.status_id.toLowerCase());
        return res.status(200).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

export default router;
