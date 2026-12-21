import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { HttpError } from '../src/middleware/HttpError.js';
import { initializeProducts } from '../src/services/initializeService.js';
import { validateProductImport } from '../src/validation/productImportValidation.js';

const categoryId = randomUUID();
const categories = [{ category_id: categoryId, name: 'Elektronika' }];
let baseUrl;
let server;

function createDatabase(initialProducts = []) {
    const products = [...initialProducts];
    let transactionCount = 0;
    let createManyCount = 0;

    return {
        products,
        get transactionCount() {
            return transactionCount;
        },
        get createManyCount() {
            return createManyCount;
        },
        async $transaction(operation) {
            transactionCount += 1;
            const pendingProducts = [];
            const transaction = {
                product: {
                    count: async () => products.length,
                    createMany: async ({ data }) => {
                        createManyCount += 1;
                        pendingProducts.push(...data);
                        return { count: data.length };
                    },
                },
                category: {
                    findMany: async ({ where }) => categories.filter(({ name }) => where.name.in.includes(name)),
                },
            };

            const result = await operation(transaction);
            products.push(...pendingProducts);
            return result;
        },
    };
}

function product(overrides = {}) {
    return {
        name: 'Mysz bezprzewodowa',
        description: 'Mysz do pracy',
        unit_price: 49.99,
        unit_weight: 0.2,
        category: 'Elektronika',
        ...overrides,
    };
}

test('walidacja importu zwraca dane lub rzuca HttpError', () => {
    const input = { products: [product()] };

    assert.deepEqual(validateProductImport(input), input);
    assert.throws(() => validateProductImport({ products: [] }), (error) => {
        return error instanceof HttpError && error.status === 422;
    });
});

async function request(path, options) {
    const response = await fetch(`${baseUrl}${path}`, options);
    return { response, body: await response.json() };
}

before(async () => {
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
});

test('importuje poprawne produkty i zwraca ich liczbę', async () => {
    const database = createDatabase();
    const input = {
        products: [
            product(),
            product({ name: 'Klawiatura', unit_price: 129.99, unit_weight: 0.8 }),
        ],
    };

    const added = await initializeProducts(input, database);

    assert.equal(added, 2);
    assert.equal(database.products.length, 2);
    assert.deepEqual(database.products, [
        {
            name: 'Mysz bezprzewodowa',
            description: 'Mysz do pracy',
            unit_price: 49.99,
            unit_weight: 0.2,
            category_id: categoryId,
        },
        {
            name: 'Klawiatura',
            description: 'Mysz do pracy',
            unit_price: 129.99,
            unit_weight: 0.8,
            category_id: categoryId,
        },
    ]);
    assert.equal(database.createManyCount, 1);
});

test('odrzuca niepoprawny format importu przed rozpoczęciem transakcji', async () => {
    const database = createDatabase();

    await assert.rejects(initializeProducts({ products: [] }, database), { status: 422 });

    assert.equal(database.transactionCount, 0);
    assert.deepEqual(database.products, []);
});

test('odrzuca import, gdy w bazie są już produkty', async () => {
    const existingProduct = { name: 'Istniejący produkt' };
    const database = createDatabase([existingProduct]);

    await assert.rejects(initializeProducts({ products: [product()] }, database), { status: 409 });

    assert.deepEqual(database.products, [existingProduct]);
    assert.equal(database.createManyCount, 0);
});

test('nie zapisuje żadnego produktu, gdy jeden z importowanych produktów jest niepoprawny', async () => {
    const database = createDatabase();
    const input = {
        products: [
            product(),
            product({ name: 'Produkt z niepoprawną ceną', unit_price: 0 }),
        ],
    };

    await assert.rejects(initializeProducts(input, database), { status: 422 });

    assert.deepEqual(database.products, []);
    assert.equal(database.createManyCount, 0);
});

test('odrzuca import produktu z kategorią, której nie ma w bazie', async () => {
    const database = createDatabase();

    await assert.rejects(
        initializeProducts({ products: [product({ category: 'Nieistniejąca kategoria' })] }, database),
        { status: 404 },
    );

    assert.deepEqual(database.products, []);
    assert.equal(database.createManyCount, 0);
});

test('odrzuca duplikaty w imporcie bez zapisywania produktów', async () => {
    const database = createDatabase();

    await assert.rejects(
        initializeProducts({ products: [product(), product()] }, database),
        { status: 409 },
    );

    assert.deepEqual(database.products, []);
    assert.equal(database.createManyCount, 0);
});

test('endpoint init wymaga formatu JSON', async () => {
    const { response, body } = await request('/init', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: 'products=[]',
    });

    assert.equal(response.status, 415);
    assert.equal(body.status, 415);
    assert.match(body.detail, /application\/json/);
});

test('endpoint init zwraca szczegóły błędu dla niepoprawnego importu', async () => {
    const { response, body } = await request('/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: [] }),
    });

    assert.equal(response.status, 422);
    assert.equal(body.status, 422);
    assert.ok(body.detail);
});