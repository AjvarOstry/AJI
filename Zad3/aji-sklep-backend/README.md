# Instrukcja uruchomienia aplikacji

## 1. Niezbędne oprogramowanie

- `node.js 22.12.0 || >=24.0.0`
- `docker`
- `docker compose v2`

### Pakiety instalowane przez npm

Pakiety, które zostaną zainstalowane po użyciu komendy `npm install`:
- `express`
- `prisma`
- `@prisma/client`
- `@prisma/adapter-pg`
- `pg`
- `dotenv`
- `http-status-codes`
- `sanitize-html`
- `tsx`
- `@google/genai`


## 2. Plik .env

W katalogu głównym projektu znajduje się plik `.env-example` należy stworzyć plik `.env` o takiej samej zawartości i zmodyfikować dodając własne dane
```bash
# db
DB_USER= # nazwa użytkownika bazy danych
DB_PASSWD= # hasło dla użytkownika
DB_NAME= # nazwa bazy danych
DATABASE_URL= #url bazy danych - z takimi samymi wartościami jak powyżej

# ai
API_KEY= # klucz API gemini LLM
GEMINI_MODEL=gemini-3.6-flash # wersja LLM

```

## 3. Baza danych

Po upewnieniu się, że __wszystkie poprzednie kroki zostały wykonane__, można przejść do uruchomienia bazy danych.

1. Polecenie `npm run db:up` uruchomi nam odpowiedni kontener
2. Polecenie `npm run db:migrate` stworzy strukturę bazy danych
3. Polecenie `npm run db:seed` wypełni bazę danych danymi, które według treści zadania, mają być 'na sztywno'

Kroki 2 i 3 wykonujemy tylko przy pierwszym uruchomieniu aplikacji.

## 4. Uruchomienie aplikacji

- `npm run start` uruchamia aplikację w wersji produkcyjnej
- `npm run dev` uruchamia aplikację w wersji deweloperskiej i śledzenie logów
- `npm run test` uruchomia testy w celu upewnienia się, że wszystko działa poprawnie