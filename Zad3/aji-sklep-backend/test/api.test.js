import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { ORDER_STATUS } from '../src/domainmodel/orderStatusesEnum.js';

const testId = randomUUID();
const orderEmail = `api-test-${testId}@example.com`;
let category;
let baseUrl;
let server;
let statuses;
let firstProduct;
let secondProduct;
let order;

async function request(method, path, body) {
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        ...(body === undefined ? {} : {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }),
    });

    return { response, body: await response.json() };
}

async function createProduct(name) {
    const product = {
        name,
        description: 'Produkt utworzony przez test API',
        unit_price: 29.99,
        unit_weight: 0.5,
        category_id: category.category_id,
    };
    const result = await request('POST', '/products', product);

    assert.equal(result.response.status, 201);
    assert.equal(result.body.data.name, product.name);
    assert.equal(Number(result.body.data.unit_price), product.unit_price);
    assert.equal(result.body.data.category.category_id, category.category_id);

    return result.body.data;
}

before(async () => {
    statuses = new Map();
    for (const name of Object.values(ORDER_STATUS)) {
        const status = await prisma.order_status.upsert({
            where: { name },
            update: {},
            create: { name },
        });
        statuses.set(name, status);
    }

    category = await prisma.category.create({ data: { name: `api-test-${testId}` } });
    server = createServer(app);
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server?.listening) {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }

    try {
        await prisma.order.deleteMany({ where: { user_email: orderEmail } });
        if (category) {
            await prisma.product.deleteMany({ where: { category_id: category.category_id } });
            await prisma.category.delete({ where: { category_id: category.category_id } });
        }
    } finally {
        await prisma.$disconnect();
    }
});

test('dodaje poprawny produkt przez API', async () => {
    firstProduct = await createProduct(`Produkt API ${testId} 1`);
});

test('odrzuca produkt z niepoprawnymi danymi przez API', async () => {
    const { response, body } = await request('POST', '/products', {
        name: `Niepoprawny produkt ${testId}`,
        description: 'Nie powinien zostać zapisany',
        unit_price: 0,
        unit_weight: 0.5,
        category_id: category.category_id,
    });

    assert.equal(response.status, 422);
    assert.equal(body.status, 422);
    assert.ok(body.detail);
});

test('tworzy zamówienie z co najmniej dwoma różnymi produktami przez API', async () => {
    secondProduct = await createProduct(`Produkt API ${testId} 2`);
    const { response, body } = await request('POST', '/orders', {
        user_name: 'Test API',
        user_email: orderEmail,
        user_phone_nr: '+48123456789',
        items: [
            { product_id: firstProduct.product_id, quantity: 2 },
            { product_id: secondProduct.product_id, quantity: 1 },
        ],
    });

    assert.equal(response.status, 201);
    assert.equal(body.data.user_email, orderEmail);
    assert.equal(body.data.status.name, ORDER_STATUS.UNCONFIRMED);
    assert.deepEqual(
        body.data.items.map((item) => item.product_id).sort(),
        [firstProduct.product_id, secondProduct.product_id].sort(),
    );
    assert.equal(body.data.items.length, 2);
    order = body.data;
});

test('odrzuca zamówienie zawierające nieistniejący produkt przez API', async () => {
    const { response, body } = await request('POST', '/orders', {
        user_name: 'Test API',
        user_email: `missing-product-${testId}@example.com`,
        user_phone_nr: '+48123456789',
        items: [{ product_id: randomUUID(), quantity: 1 }],
    });

    assert.equal(response.status, 404);
    assert.equal(body.status, 404);
    assert.ok(body.detail);
});

test('odrzuca niedozwoloną zmianę stanu zamówienia przez API', async () => {
    const { response, body } = await request(
        'PATCH',
        `/orders/${order.order_id}/status`,
        { status_id: statuses.get(ORDER_STATUS.COMPLETED).status_id },
    );

    assert.equal(response.status, 409);
    assert.equal(body.status, 409);
    assert.ok(body.detail);
});

test('zmiana ceny produktu nie zmienia wartości istniejącego zamówienia', async () => {
    const updatedPrice = 79.99;
    const updateResult = await request('PATCH', `/products/${firstProduct.product_id}`, {
        unit_price: updatedPrice,
    });

    assert.equal(updateResult.response.status, 200);
    assert.equal(Number(updateResult.body.data.unit_price), updatedPrice);

    const { response, body } = await request('GET', `/orders/${order.order_id}`);
    assert.equal(response.status, 200);

    const orderedItem = body.data.items.find((item) => item.product_id === firstProduct.product_id);
    assert.ok(orderedItem);
    assert.equal(Number(orderedItem.unit_price), Number(firstProduct.unit_price));
    assert.equal(Number(orderedItem.product.unit_price), updatedPrice);
});
