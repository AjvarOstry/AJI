import { findAll, findById, add, update } from '../repositories/productRepository.js';

export function listAllProducts() {
    return findAll();
}

export function getProductById(productId) {
    return findById(productId);
}

export function createProduct(product) {
    return add(product);
}

export function updateProduct(product) {
    return update(product);
}