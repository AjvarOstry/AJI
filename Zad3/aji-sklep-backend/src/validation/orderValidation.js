import { HttpError } from '../middleware/HttpError.js';
import { isValidUuid } from './commonValidation.js';

const requiredOrderFields = ['user_name', 'user_email', 'user_phone_nr', 'items'];
const requiredItemFields = ['product_id', 'quantity'];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9]{7,15}$/;

export function validateOrderFilters(query) {
    if (!query || typeof query !== 'object' || Array.isArray(query)) {
        throw new HttpError(400, 'Parametry filtrowania muszą być poprawnym obiektem');
    }

    const filters = {};

    if (Object.hasOwn(query, 'status')) {
        if (!isValidUuid(query.status)) {
            throw new HttpError(400, 'Parametr status musi być prawidłowym UUID stanu zamówienia');
        }
        filters.order_status_id = query.status.toLowerCase();
    }

    if (Object.hasOwn(query, 'username')) {
        if (typeof query.username !== 'string' || !query.username.trim()) {
            throw new HttpError(400, 'Parametr username musi być niepustym tekstem');
        }
        filters.user_name = query.username.trim();
    }

    return filters;
}

export function validateOrderId(id) {
    if (!isValidUuid(id)) {
        throw new HttpError(400, 'Nieprawidłowy format id zamówienia');
    }

    return id.toLowerCase();
}

export function validateOrderCreate(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new HttpError(422, 'Treść żądania musi być obiektem JSON');
    }

    const body = input;
    const keys = Object.keys(body);
    const missingFields = requiredOrderFields.filter((field) => !Object.hasOwn(body, field));
    if (missingFields.length > 0) {
        throw new HttpError(422, `Zamówienie nie zawiera wymaganych pól: ${missingFields.join(', ')}`);
    }

    const unexpectedFields = keys.filter((field) => !requiredOrderFields.includes(field));
    if (unexpectedFields.length > 0) {
        throw new HttpError(422, `Zamówienie zawiera niedozwolone pola: ${unexpectedFields.join(', ')}`);
    }

    const userName = typeof body.user_name === 'string' ? body.user_name.trim() : '';
    const userEmail = typeof body.user_email === 'string' ? body.user_email.trim() : '';
    const userPhoneNr = typeof body.user_phone_nr === 'string' ? body.user_phone_nr.trim() : '';

    if (!userName) {
        throw new HttpError(422, 'Pole user_name musi być niepustym tekstem');
    }
    if (!userEmail) {
        throw new HttpError(422, 'Pole user_email musi być niepustym tekstem');
    }
    if (!userPhoneNr) {
        throw new HttpError(422, 'Pole user_phone_nr musi być niepustym tekstem');
    }

    if (!emailPattern.test(userEmail)) {
        throw new HttpError(422, 'Pole user_email zawiera dane niezgodne z formatem');
    }

    const phoneDigits = userPhoneNr.replace(/[ -]/g, '');
    if (!phonePattern.test(phoneDigits)) {
        throw new HttpError(422, 'Pole user_phone_nr zawiera dane niezgodne z formatem');
    }


    if (!Array.isArray(body.items) || body.items.length === 0) {
        throw new HttpError(422, 'Zamówienie musi zawierać co najmniej jedną pozycję');
    }

    const items = [];
    for (const [index, item] of body.items.entries()) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
            throw new HttpError(422, `Pozycja ${index + 1} musi być obiektem`);
        }

        const itemKeys = Object.keys(item);
        const missingItemFields = requiredItemFields.filter((field) => !Object.hasOwn(item, field));
        if (missingItemFields.length > 0) {
            throw new HttpError(422, `Pozycja ${index + 1} nie zawiera wymaganych pól: ${missingItemFields.join(', ')}`);
        }

        const unexpectedItemFields = itemKeys.filter((field) => !requiredItemFields.includes(field));
        if (unexpectedItemFields.length > 0) {
            throw new HttpError(422, `Pozycja ${index + 1} zawiera niedozwolone pola: ${unexpectedItemFields.join(', ')}`);
        }

        if (!isValidUuid(item.product_id)) {
            throw new HttpError(422, `Pozycja ${index + 1} ma nieprawidłowe product_id`);
        }
        if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0 || item.quantity > 2147483647) {
            throw new HttpError(422, `Pozycja ${index + 1} ma nieprawidłową quantity: oczekiwana jest dodatnia liczba całkowita w zakresie bazy danych`);
        }

        const productId = item.product_id.toLowerCase();
        items.push({ product_id: productId, quantity: item.quantity });
    }

    return {
        user_name: userName,
        user_email: userEmail,
        user_phone_nr: userPhoneNr,
        items,
    };
}

export function validateOrderStatusId(statusId) {
    if (!isValidUuid(statusId)) {
        throw new HttpError(422, 'status_id musi być prawidłowym UUID stanu zamówienia');
    }

    return statusId.toLowerCase();
}

export function validateOrderStatusPayload(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new HttpError(422, 'Treść żądania musi być obiektem JSON');
    }

    const keys = Object.keys(input);
    if (!Object.hasOwn(input, 'status_id')) {
        throw new HttpError(422, 'Brak wymaganego pola status_id');
    }

    const unexpectedFields = keys.filter((field) => field !== 'status_id');
    if (unexpectedFields.length > 0) {
        throw new HttpError(422, `Niedozwolone pola: ${unexpectedFields.join(', ')}`);
    }

    return validateOrderStatusId(input.status_id);
}
