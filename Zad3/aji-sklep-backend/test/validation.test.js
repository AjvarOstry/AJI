import assert from 'node:assert/strict';
import test from 'node:test';
import {
    validateProductCreate,
    validateProductId,
    validateProductPatch,
} from '../src/validation/productValidation.js';
import {
    validateOrderCreate,
    validateOrderFilters,
    validateOrderId,
    validateOrderStatusPayload,
} from '../src/validation/orderValidation.js';

const categoryId = '123e4567-e89b-42d3-a456-426614174000';
const productId = '123e4567-e89b-42d3-a456-426614174001';

const product = {
    name: 'Klawiatura',
    description: 'Klawiatura USB',
    unit_price: 49.99,
    unit_weight: 0.5,
    category_id: categoryId,
};

const order = {
    user_name: 'Jan Kowalski',
    user_email: 'jan.kowalski@example.com',
    user_phone_nr: '+48123456789',
    items: [{ product_id: productId, quantity: 1 }],
};

function assertInvalid(result, status = 422) {
    assert.equal(result.valid, false);
    assert.equal(result.status, status);
    assert.deepEqual(Object.keys(result.body).sort(), ['detail', 'status', 'title', 'type']);
    assert.ok(result.body.detail);
}

test('product creation rejects non-positive price and weight', () => {
    for (const [field, value] of [
        ['unit_price', 0],
        ['unit_price', -1],
        ['unit_weight', 0],
        ['unit_weight', -1],
    ]) {
        assertInvalid(validateProductCreate({ ...product, [field]: value }));
    }
});

test('product patch rejects non-positive price and weight', () => {
    for (const [field, value] of [
        ['unit_price', 0],
        ['unit_price', -1],
        ['unit_weight', 0],
        ['unit_weight', -1],
    ]) {
        assertInvalid(validateProductPatch({ [field]: value }));
    }
});

test('product validation rejects blank text, invalid category IDs, and unknown fields', () => {
    assertInvalid(validateProductCreate({ ...product, name: '  ' }));
    assertInvalid(validateProductCreate({ ...product, description: '' }));
    assertInvalid(validateProductCreate({ ...product, category_id: 'not-a-uuid' }));
    assertInvalid(validateProductPatch({ product_id: productId }));
});

test('product validation rejects numbers outside database column ranges', () => {
    assertInvalid(validateProductCreate({ ...product, unit_price: 10000000000 }));
    assertInvalid(validateProductPatch({ unit_weight: 100000000 }));
});

test('product validation accepts valid create and partial update payloads', () => {
    assert.equal(validateProductCreate(product).valid, true);
    assert.deepEqual(validateProductPatch({ name: '  Mysz  ' }).data, { name: 'Mysz' });
});

test('product route IDs must be UUIDs', () => {
    assertInvalid(validateProductId('not-a-uuid'), 400);
});

test('order creation rejects empty user fields and malformed email or phone', () => {
    assertInvalid(validateOrderCreate({ ...order, user_name: '  ' }));
    assertInvalid(validateOrderCreate({ ...order, user_email: 'not-an-email' }));
    assertInvalid(validateOrderCreate({ ...order, user_phone_nr: 'abc' }));
});

test('order creation requires at least one product', () => {
    assertInvalid(validateOrderCreate({ ...order, items: [] }));
});

test('order creation rejects malformed product IDs and invalid quantities', () => {
    assertInvalid(validateOrderCreate({
        ...order,
        items: [{ product_id: 'not-a-uuid', quantity: 1 }],
    }));

    for (const quantity of [-1, 0, 1.5]) {
        assertInvalid(validateOrderCreate({
            ...order,
            items: [{ product_id: productId, quantity }],
        }));
    }

    assertInvalid(validateOrderCreate({
        ...order,
        items: [{ product_id: productId, quantity: 2147483648 }],
    }));
});

test('order validation rejects invalid filters and IDs', () => {
    assertInvalid(validateOrderFilters({ username: '  ' }), 400);
    assertInvalid(validateOrderFilters({ status: 'not-a-uuid' }), 400);
    assertInvalid(validateOrderId('not-a-uuid'), 400);
    assertInvalid(validateOrderStatusPayload({ status_id: 'not-a-uuid' }));
    assertInvalid(validateOrderStatusPayload({ status_id: 'not-a-uuid', extra: true }));
});

test('order creation accepts a valid order payload', () => {
    assert.equal(validateOrderCreate(order).valid, true);
});

test('order creation accepts multiple lines containing the same product', () => {
    const result = validateOrderCreate({
        ...order,
        items: [
            { product_id: productId, quantity: 1 },
            { product_id: productId, quantity: 2 },
        ],
    });

    assert.equal(result.valid, true);
    assert.equal(result.data.items.length, 2);
});
