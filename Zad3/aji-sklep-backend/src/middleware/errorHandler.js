import { HttpError } from "./HttpError.js";

const titles = {
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    405: "Method Not Allowed",
    409: "Conflict",
    415: "Unsupported Media Type",
    422: "Unprocessable Content",
    500: "Internal Server Error",
};

export function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    const invalidJson = error.type === "entity.parse.failed";
    const candidateStatus = error.statusCode ?? error.status;
    const status = invalidJson
        ? 400
        : Number.isInteger(candidateStatus) && candidateStatus >= 400 && candidateStatus < 600
            ? candidateStatus
            : 500;
    const httpError = error instanceof HttpError
        ? error
        : new HttpError(status, invalidJson
            ? "Treść żądania nie jest poprawnym JSON-em."
            : error.message);

    const detail = status === 500
        ? "Serwer napotkał nieoczekiwany błąd."
        : error.message;

    return res.status(httpError.status).json({
        type: "about:blank",
        title: titles[httpError.status] ?? "Error",
        status: httpError.status,
        detail: detail,
    });
}