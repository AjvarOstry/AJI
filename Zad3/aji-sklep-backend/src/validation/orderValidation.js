import { isValidUuid } from './commonValidation.js';

const requiredOrderFields = ['user_name', 'user_email', 'user_phone_nr', 'items'];
const requiredItemFields = ['product_id', 'quantity'];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9]{7,15}$/;

function invalid(status, body) {
    return { valid: false, status, body };
}

function valid(data) {
    return { valid: true, data };
}

export function validateOrderFilters(query) {
    const filters = {};

    if (query.status) {
        if (!isValidUuid(query.status)) {
            return invalid(400, {
                type: "about:blank",
                title: "Bad Request",
                status: 400,
                detail: 'Parametr status musi być prawidłowym UUID stanu zamówienia' });
        }
        filters.order_status_id = query.status.toLowerCase();
    }

    if (query.username) {
        if (typeof query.username != 'string' || !query.username.trim()) {
            return invalid(400, {
                type: "about:blank",
                title: "Bad Request",
                status: 400,
                detail: 'Parametr username nie może być pusty' });
        }
        filters.user_name = query.username.trim();
    }

    return valid(filters);
}

export function validateOrderId(id) {
    if (!isValidUuid(id)) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Nieprawidłowy format id zamówienia' });
    }

    return valid(id.toLowerCase());
}

export function validateOrderCreate(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Body musi być obiektem JSON' });
    }

    const body = input;
    const keys = Object.keys(body);
    const missingFields = requiredOrderFields.filter((field) => !Object.hasOwn(body, field));
    if (missingFields.length > 0) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Zamówienie nie zawiera wymaganych pól: ',missingFields
        });
    }

    const unexpectedFields = keys.filter((field) => !requiredOrderFields.includes(field));
    if (unexpectedFields.length > 0) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Zamówienie zawiera niedozwolone pola', unexpectedFields
        });
    }

    const userName = typeof body.user_name === 'string' ? body.user_name.trim() : '';
    const userEmail = typeof body.user_email === 'string' ? body.user_email.trim() : '';
    const userPhoneNr = typeof body.user_phone_nr === 'string' ? body.user_phone_nr.trim() : '';

    if (!userName) {
        return invalid(422, {
            type: "about:blank",
            title: "Unprocessable Content",
            status: 422,
            detail: 'Pole user_name nie może być puste' });
    }
    if (!userEmail) {
        return invalid(422, {
            type: "about:blank",
            title: "Unprocessable Content",
            status: 422,
            detail: 'Pole user_email nie może być puste' });
    }
    if (!userPhoneNr) {
        return invalid(422, {
            type: "about:blank",
            title: "Unprocessable Content",
            status: 422,
            detail: 'Pole user_phone_nr nie może być puste' });
    }

    if (!emailPattern.test(userEmail)) {
        return invalid(422, {
            type: "about:blank",
            title: "Unprocessable Content",
            status: 422,
            detail: 'Pole user_email zawiera dane niezgodne z formatem' });
    }

    const phoneDigits = userPhoneNr.replace(/[ -]/g, '');
    if (!phonePattern.test(phoneDigits)) {
        return invalid(422, {
            type: "about:blank",
            title: "Unprocessable Content",
            status: 422,
            detail: 'Pole user_phone_nr zawiera dane niezgodne z formatem' });
    }


    if (!Array.isArray(body.items) || body.items.length === 0) {
        return invalid(422, {
            type: "about:blank",
            title: "Unprocessed Content",
            status: 422,
            detail: 'Zamówienie musi zawierać co najmniej jedną pozycję' });
    }

    const seenProductIds = new Set();
    const items = [];
    for (const [index, item] of body.items.entries()) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
            return invalid(422, {
                type: "about:blank",
                title: "Unprocessed Content",
                status: 422,
                detail: `Pozycja ${index + 1} musi być obiektem` });
        }

        const itemKeys = Object.keys(item);
        const missingItemFields = requiredItemFields.filter((field) => !Object.hasOwn(item, field));
        if (missingItemFields.length > 0) {
            return invalid(422, {
                type: "about:blank",
                title: "Unprocessed Content",
                status: 422,
                detail: `Pozycja ${index + 1} nie zawiera wymaganych pól`,
                missingFields: missingItemFields,
            });
        }

        const unexpectedItemFields = itemKeys.filter((field) => !requiredItemFields.includes(field));
        if (unexpectedItemFields.length > 0) {
            return invalid(422, {
                type: "about:blank",
                title: "Unprocessed Content",
                status: 422,
                detail: `Pozycja ${index + 1} zawiera niedozwolone pola`,
                unexpectedFields: unexpectedItemFields,
            });
        }

        if (!isValidUuid(item.product_id)) {
            return invalid(400, {
                type: "about:blank",
                title: "Bad Request",
                status: 400,
                detail: `Pozycja ${index + 1} ma nieprawidłowe product_id` });
        }
        if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
            return invalid(400, {
                type: "about:blank",
                title: "Bad Request",
                status: 400,
                detail: `Pozycja ${index + 1} ma nieprawidłową quantity` });
        }

        const productId = item.product_id.toLowerCase();
        if (seenProductIds.has(productId)) {
            return invalid(400, {
                type: "about:blank",
                title: "Bad Request",
                status: 400,
                detail: 'Produkt może wystąpić w zamówieniu tylko raz' });
        }

        seenProductIds.add(productId);
        items.push({ product_id: productId, quantity: item.quantity });
    }

    return valid({
        user_name: userName,
        user_email: userEmail,
        user_phone_nr: userPhoneNr,
        items,
    });
}

export function validateOrderStatusId(statusId) {
    if (!isValidUuid(statusId)) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: "status_id musi być prawidłowym UUID stanu zamówienia"
        });
    }

    return valid(statusId.toLowerCase());
}
