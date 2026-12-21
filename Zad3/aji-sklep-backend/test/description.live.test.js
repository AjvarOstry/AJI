import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

const testId = randomUUID();
let category;
let baseUrl;
let server;
let product;

async function request(method, path, body) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }

    const response = await fetch(baseUrl + path, options);
    return { response, body: await response.json() };
}

before(async () => {
    category = await prisma.category.create({ data: { name: 'seo-test-' + testId } });

    server = createServer(app);
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = 'http://127.0.0.1:' + server.address().port;

    const created = await request('POST', '/products', {
        name: 'Mysz bezprzewodowa ' + testId,
        description: 'Lekka mysz do pracy biurowej, łączy się przez Bluetooth.',
        unit_price: 49.99,
        unit_weight: 0.2,
        category_id: category.category_id,
    });
    assert.equal(created.response.status, 201);
    product = created.body.data;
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
        if (category) {
            await prisma.product.deleteMany({ where: { category_id: category.category_id } });
            await prisma.category.delete({ where: { category_id: category.category_id } });
        }
    } finally {
        await prisma.$disconnect();
    }
});

test(
    'generuje opis SEO produktu przez prawdziwy model',
    { skip: process.env.RUN_LIVE_AI !== '1', timeout: 60000 },
    async () => {
        const { response, body } = await request(
            'POST',
            '/products/' + product.product_id + '/seo-description',
        );

        console.log('--- Opis po oczyszczeniu ---');
        console.log(body.description);
        console.log('----------------------------');

        assert.equal(response.status, 200);
        assert.equal(body.productId, product.product_id);
        assert.equal(body.name, product.name);
        assert.equal(typeof body.description, 'string');
        assert.ok(body.description.trim().length > 0);
        assert.ok(!/<script/i.test(body.description));
    },
);