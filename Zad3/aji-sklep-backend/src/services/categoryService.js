import { getAll } from "../repositories/categoryRepository.js";

export function listAllCategories() {
    
    return getAll();
}