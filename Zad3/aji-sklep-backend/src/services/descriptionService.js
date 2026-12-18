import {GoogleGenAI} from "@google/genai";
import sanitizeHtml from "sanitize-html";
import {HttpError} from "../middleware/HttpError.js";

const ALLOWED_TAGS = ["h2", "h3", "p", "ul", "ol", "li", "strong", "em"];
const REQUEST_TIMEOUT_MS = 100000;

function validateAndSanitizeHtml(rawContent) {
    if (typeof rawContent !== "string" || rawContent.trim().length === 0) {
        throw new Error("Model zwrócił pustą odpowiedź.");
    }

    const sanitized = sanitizeHtml(rawContent, {
        allowedTags: ALLOWED_TAGS,
        allowedAttributes: {},
        disallowedTagsMode: "discard",
    }).trim();

    if (!sanitized) {
        throw new Error("Wygenerowany HTML okazał się pusty po sanityzacji.");
    }

    return sanitized;
}

export async function generateSaoDescription(product, createClient = (options) => new GoogleGenAI(options)) {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new HttpError(500, "Brak lub niepoprawny klucz API");
    }

    const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";
    let response;

    try {
        const client = createClient({
            apiKey,
            httpOptions: {timeout: REQUEST_TIMEOUT_MS},
        });
        response = await client.models.generateContent({
            model,
            contents: `Przygotuj opis produktu zoptymalizowany pod SEO na podstawie danych:\n${JSON.stringify(product, null, 2)}`,
            config: {
                systemInstruction: "Jesteś copywriterem SEO. Zwracaj WYŁĄCZNIE poprawny fragment HTML (używając tagów: h2, h3, p, ul, ol, li, strong, em) bez bloków markdown ``` i bez komentarzy wstępnych.",
                temperature: 0.4,
            },
        });
    } catch (error) {
        console.error("SDK_ERR:", error);
        if (error?.name === "TimeoutError" || error?.name === "AbortError") {
            throw new HttpError(504, "Przekroczono czas oczekiwania na odpowiedź Gemini");
        }
        const upstreamStatus = Number.isInteger(error?.status) ? ` (status ${error.status})` : "";
        throw new HttpError(502, `Błąd komunikacji z modelem AI${upstreamStatus}`);
    }

    try {
        return validateAndSanitizeHtml(response?.text);
    } catch {
        console.error("HTML_ERR:", validationError, "RAW:", response?.text);
        throw new HttpError(502, "Gemini nie zwróciło użytecznego fragmentu HTML");
    }
}