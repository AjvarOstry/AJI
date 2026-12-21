import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { ORDER_STATUS } from '../src/domainmodel/orderStatusesEnum.js';

const testId = randomUUID();
const orderEmail = 'opinion-test-' + testId + '@example.com';
let category;
let baseUrl;
let server;
let statuses;
let product;
let unconfirmedOrder;
let completedOrder;
let cancelledOrder;

async function request(method, path, body) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }

    const response = await fetch(baseUrl + path, options);
    return { response, body: await response.json() };
}

async function createOrder() {
    const result = await request('POST', '/orders', {
        user_name: 'Test opinii',
        user_email: orderEmail,
        user_phone_nr: '+48123456789',
        items: [{ product_id: product.product_id, quantity: 1 }],
    });
    assert.equal(result.response.status, 201);
    return result.body.data;
}

async function changeStatus(orderId, statusName) {
    const result = await request('PATCH', '/orders/' + orderId + '/status', {
        status_id: statuses.get(statusName).status_id,
    });
    assert.equal(result.response.status, 200);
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

    category = await prisma.category.create({ data: { name: 'opinion-test-' + testId } });

    server = createServer(app);
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = 'http://127.0.0.1:' + server.address().port;

    const createdProduct = await request('POST', '/products', {
        name: 'Produkt do opinii ' + testId,
        description: 'Produkt utworzony przez test opinii',
        unit_price: 19.99,
        unit_weight: 0.3,
        category_id: category.category_id,
    });
    assert.equal(createdProduct.response.status, 201);
    product = createdProduct.body.data;

    unconfirmedOrder = await createOrder();

    completedOrder = await createOrder();
    await changeStatus(completedOrder.order_id, ORDER_STATUS.CONFIRMED);
    await changeStatus(completedOrder.order_id, ORDER_STATUS.COMPLETED);

    cancelledOrder = await createOrder();
    await changeStatus(cancelledOrder.order_id, ORDER_STATUS.CANCELLED);
});

after(async () => {
    if (server && server.listening) {
        await new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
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

test('odrzuca opinię do zamówienia, które nie jest zrealizowane ani anulowane', async () => {
    const { response, body } = await request(
        'POST',
        '/orders/' + unconfirmedOrder.order_id + '/opinions',
        { rating: 5, content: 'Za wcześnie na opinię' },
    );

    assert.equal(response.status, 409);
    assert.equal(body.status, 409);
    assert.match(body.detail, /ZREALIZOWANE/);
});

test('odrzuca opinię z niepoprawną oceną lub pustą treścią', async () => {
    const path = '/orders/' + completedOrder.order_id + '/opinions';

    const badRating = await request('POST', path, { rating: 6, content: 'Treść' });
    assert.equal(badRating.response.status, 422);
    assert.match(badRating.body.detail, /rating/);

    const fractionalRating = await request('POST', path, { rating: 4.5, content: 'Treść' });
    assert.equal(fractionalRating.response.status, 422);
    assert.match(fractionalRating.body.detail, /rating/);

    const emptyContent = await request('POST', path, { rating: 4, content: '   ' });
    assert.equal(emptyContent.response.status, 422);
    assert.match(emptyContent.body.detail, /content/);
});

test('dodaje opinię do zrealizowanego zamówienia i pozwala ją pobrać', async () => {
    const path = '/orders/' + completedOrder.order_id + '/opinions';

    const created = await request('POST', path, { rating: 5, content: 'Wszystko w porządku' });
    assert.equal(created.response.status, 201);
    assert.equal(created.body.data.rating, 5);
    assert.equal(created.body.data.content, 'Wszystko w porządku');
    assert.equal(created.body.data.order_id, completedOrder.order_id);
    assert.ok(!Number.isNaN(Date.parse(created.body.data.creation_date)));

    const fetched = await request('GET', path);
    assert.equal(fetched.response.status, 200);
    assert.equal(fetched.body.data.rating, 5);
    assert.equal(fetched.body.data.content, 'Wszystko w porządku');
});

test('dodaje opinię do anulowanego zamówienia i odrzuca drugą do tego samego', async () => {
    const path = '/orders/' + cancelledOrder.order_id + '/opinions';

    const first = await request('POST', path, { rating: 2, content: 'Zamówienie anulowane' });
    assert.equal(first.response.status, 201);

    const second = await request('POST', path, { rating: 4, content: 'Druga opinia' });
    assert.equal(second.response.status, 409);
    assert.equal(second.body.status, 409);
    assert.ok(second.body.detail);

    const fetched = await request('GET', path);
    assert.equal(fetched.body.data.rating, 2);
});

test('zwraca 404 dla zamówienia, które nie ma opinii', async () => {
    const { response, body } = await request(
        'GET',
        '/orders/' + unconfirmedOrder.order_id + '/opinions',
    );

    assert.equal(response.status, 404);
    assert.equal(body.status, 404);
    assert.match(body.detail, /opinii/);
});