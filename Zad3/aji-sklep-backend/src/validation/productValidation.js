import { isValidUuid } from './commonValidation.js';

const allowedFields = ['name', 'description', 'unit_price', 'unit_weight', 'category_id'];
const maxUnitPrice = 9999999999.99;
const maxUnitWeight = 99999999.9999;

function invalid(status, detail) {
    const titles = {
        400: 'Bad Request',
        422: 'Unprocessable Content',
    };

    return {
        valid: false,
        status,
        body: {
            type: 'about:blank',
            title: titles[status],
            status,
            detail,
        },
    };
}

function valid(data) {
    return { valid: true, data };
}

export function validateProductId(id) {
    if (!isValidUuid(id)) {
        return invalid(400, 'Nieprawidłowy format id produktu');
    }

    return valid(id);
}

export function validateProductCreate(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return invalid(422, 'Treść żądania musi być obiektem JSON');
    }

    const body = input;
    const keys = Object.keys(body);
    const missingFields = allowedFields.filter((field) => !Object.hasOwn(body, field));
    if (missingFields.length > 0) {
        return invalid(422, `Brak wymaganych pól produktu: ${missingFields.join(', ')}`);
    }

    const unexpectedFields = keys.filter((key) => !allowedFields.includes(key));
    if (unexpectedFields.length > 0) {
        return invalid(422, `Niedozwolone pola produktu: ${unexpectedFields.join(', ')}`);
    }

    if (typeof body.name !== 'string' || !body.name.trim()) {
        return invalid(422, 'Pole name musi być niepustym tekstem');
    }
    if (typeof body.description !== 'string' || !body.description.trim()) {
        return invalid(422, 'Pole description musi być niepustym tekstem');
    }
    if (typeof body.unit_price !== 'number' || !Number.isFinite(body.unit_price) || body.unit_price <= 0 || body.unit_price > maxUnitPrice) {
        return invalid(422, 'Pole unit_price musi być większe od zera i mieścić się w zakresie bazy danych');
    }
    if (typeof body.unit_weight !== 'number' || !Number.isFinite(body.unit_weight) || body.unit_weight <= 0 || body.unit_weight > maxUnitWeight) {
        return invalid(422, 'Pole unit_weight musi być większe od zera i mieścić się w zakresie bazy danych');
    }
    if (!isValidUuid(body.category_id)) {
        return invalid(422, 'Pole category_id musi być prawidłowym UUID kategorii');
    }

    return valid({
        name: body.name.trim(),
        description: body.description.trim(),
        unit_price: body.unit_price,
        unit_weight: body.unit_weight,
        category_id: body.category_id,
    });
}

export function validateProductPatch(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return invalid(422, 'Treść żądania musi być obiektem JSON');
    }

    const body = input;
    const keys = Object.keys(body);
    if (keys.length === 0) {
        return invalid(422, 'Żądanie nie zawiera pól do zmiany');
    }

    const unexpectedFields = keys.filter((key) => !allowedFields.includes(key));
    if (unexpectedFields.length > 0) {
        return invalid(422, `Niedozwolone pola produktu: ${unexpectedFields.join(', ')}`);
    }

    if (Object.hasOwn(body, 'name') && (typeof body.name !== 'string' || !body.name.trim())) {
        return invalid(422, 'Pole name musi być niepustym tekstem');
    }
    if (Object.hasOwn(body, 'description') && (typeof body.description !== 'string' || !body.description.trim())) {
        return invalid(422, 'Pole description musi być niepustym tekstem');
    }
    if (Object.hasOwn(body, 'unit_price') && (typeof body.unit_price !== 'number' || !Number.isFinite(body.unit_price) || body.unit_price <= 0 || body.unit_price > maxUnitPrice)) {
        return invalid(422, 'Pole unit_price musi być większe od zera i mieścić się w zakresie bazy danych');
    }
    if (Object.hasOwn(body, 'unit_weight') && (typeof body.unit_weight !== 'number' || !Number.isFinite(body.unit_weight) || body.unit_weight <= 0 || body.unit_weight > maxUnitWeight)) {
        return invalid(422, 'Pole unit_weight musi być większe od zera i mieścić się w zakresie bazy danych');
    }
    if (Object.hasOwn(body, 'category_id') && !isValidUuid(body.category_id)) {
        return invalid(422, 'Pole category_id musi być prawidłowym UUID kategorii');
    }

    const changes = { ...body };
    if (typeof changes.name === 'string') {
        changes.name = changes.name.trim();
    }
    if (typeof changes.description === 'string') {
        changes.description = changes.description.trim();
    }

    return valid(changes);
}
