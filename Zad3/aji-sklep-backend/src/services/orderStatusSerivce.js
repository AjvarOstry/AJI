import { getAll } from "../repositories/orderStatusRepository.js";

export function listAllOrderStatuses() {
    return getAll();
}