import { isValidUuid } from './commonValidation.js';

const allowedFields = ['name', 'description', 'unit_price', 'unit_weight', 'category_id'];

function invalid(status, body) {
    return { valid: false, status, body };
}

function valid(data) {
    return { valid: true, data };
}

export function validateProductId(id) {
    if (!isValidUuid(id)) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Nieprawidłowy format id' });
    }

    return valid(id);
}

export function validateProductCreate(input) {
    const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const keys = Object.keys(body);
    const missingFields = allowedFields.filter((field) => !Object.hasOwn(body, field));
    if (missingFields.length > 0) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Wymagane są wszystkie pola produktu: ', missingFields,
        });
    }

    const unexpectedFields = keys.filter((key) => !allowedFields.includes(key));
    if (unexpectedFields.length > 0) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Przekazano niedozwolone pola produktu: ', unexpectedFields,
        });
    }

    if (
        typeof body.name !== 'string' || !body.name.trim() ||
        typeof body.description !== 'string' || !body.description.trim() ||
        typeof body.unit_price !== 'number' || !Number.isFinite(body.unit_price) || body.unit_price < 0 ||
        typeof body.unit_weight !== 'number' || !Number.isFinite(body.unit_weight) || body.unit_weight < 0 ||
        !isValidUuid(body.category_id)
    ) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Nieprawidłowa wartość pola produktu' });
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
    const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const keys = Object.keys(body);
    if (keys.length === 0 || keys.some((key) => !allowedFields.includes(key))) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Brak pól do zmiany albo niedozwolone pole' });
    }

    if (
        ('name' in body && (typeof body.name !== 'string' || !body.name.trim())) ||
        ('description' in body && (typeof body.description !== 'string' || !body.description.trim())) ||
        ('unit_price' in body && (typeof body.unit_price !== 'number' || !Number.isFinite(body.unit_price) || body.unit_price < 0)) ||
        ('unit_weight' in body && (typeof body.unit_weight !== 'number' || !Number.isFinite(body.unit_weight) || body.unit_weight < 0)) ||
        ('category_id' in body && !isValidUuid(body.category_id))
    ) {
        return invalid(400, {
            type: "about:blank",
            title: "Bad Request",
            status: 400,
            detail: 'Nieprawidłowa wartość pola produktu' });
    }

    return valid(body);
}
