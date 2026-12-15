import { Router } from 'express';
import { changeOrderStatus, createOrder, getOrderById, listOrders } from '../services/orderService.js';
import {
    validateOrderCreate,
    validateOrderFilters,
    validateOrderId,
    validateOrderStatusId,
} from '../validation/orderValidation.js';

const router = Router();

router.get('/', async (req, res, next) => {
    const filterValidation = validateOrderFilters(req.query);
    if (!filterValidation.valid) {
        return res.status(filterValidation.status).json(filterValidation.body);
    }

    try {
        const orders = await listOrders(filterValidation.data);
        return res.status(200).json({ data: orders });
    } catch (err) {
        return next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    const { id } = req.params;

    const idValidation = validateOrderId(id);
    if (!idValidation.valid) {
        return res.status(idValidation.status).json(idValidation.body);
    }

    try {
        const order = await getOrderById(idValidation.data);

        if (!order) {
            return res.status(404).json({
                type: "about:blank",
                title: "Not Found",
                status: 404,
                detail: 'Nie znaleziono zamówienia' });
        }

        return res.status(200).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

router.post('/', async (req, res, next) => {
    if (!req.is('application/json')) {
        return res.status(415).json({
            type: "about:blank",
            title: "Unsupported Media Type",
            status: 415,
            detail: 'Wymagany Content-Type: application/json' });
    }

    const validation = validateOrderCreate(req.body);
    if (!validation.valid) {
        return res.status(validation.status).json(validation.body);
    }

    try {
        const order = await createOrder(validation.data);
        return res.status(201).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

router.patch('/:id/status', async (req, res, next) => {
    const { id } = req.params;
    const idValidation = validateOrderId(id);
    if (!idValidation.valid) {
        return res.status(idValidation.status).json(idValidation.body);
    }

    if (!req.is('application/json')) {
        return res.status(415).json({
            type: "about:blank",
            title: "Unsupported Media Type",
            status: 415,
            detail: 'Wymagany Content-Type: application/json' });
    }

    const statusValidation = validateOrderStatusId(req.body?.status_id);
    if (!statusValidation.valid) {
        return res.status(statusValidation.status).json(statusValidation.body);
    }

    try {
        const order = await changeOrderStatus(idValidation.data, statusValidation.data);
        return res.status(200).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

export default router;
