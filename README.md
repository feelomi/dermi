# Dermi

Вебзастосунок для аналізу стану шкіри за фото. Користувач завантажує зображення обличчя; бекенд детектує обличчя (MediaPipe BlazeFace), оцінює кількість акне-уражень (ONNX-модель ConvNeXt-Tiny), обчислює метрики червоності, жирності та зморшок (OpenCV), зберігає історію в SQLite та формує рекомендації з догляду через LLM (OpenAI-сумісний API).

## Стек

| Компонент | Технології |
|-----------|------------|
| Frontend | HTML, vanilla JS, Tailwind CSS (CDN), Nginx |
| Backend | Python 3.11, FastAPI, SQLAlchemy, JWT |
| ML / CV | ONNX Runtime, MediaPipe, OpenCV, NumPy, Pillow |
| БД | SQLite |
| Інфра | Docker, Docker Compose |

## Структура репозиторію

```
dermi/
├── dermi-backend/     # REST API (FastAPI)
│   ├── .env.example   # шаблон змінних середовища
│   └── models/        # ML-моделі (входять до репозиторію)
├── dermi-frontend/    # SPA-клієнт
├── notebooks/         # Jupyter-ноутбук для тренування моделі
└── docker-compose.yml
```

## Моделі

У репозиторії вже є файли в `dermi-backend/models/`:

| Файл | Призначення |
|------|-------------|
| `best_acne_regressor.onnx` | Оцінка кількості акне-уражень (ConvNeXt-Tiny) |
| `best_acne_regressor.onnx.data` | Ваги ONNX-моделі (Git LFS) |
| `blaze_face_short_range.tflite` | Детекція облич (MediaPipe BlazeFace, Git LFS) |

Файли моделей зберігаються через [Git LFS](https://git-lfs.com/). Після `git clone` виконайте `git lfs pull`.

Якщо `blaze_face_short_range.tflite` відсутній, бекенд завантажить його автоматично при першому старті.

Щоб перенавчити модель акне, використовуйте `notebooks/acne-regression.ipynb` і замініть файли в `dermi-backend/models/`. Нові моделі автоматично потраплять у LFS завдяки `.gitattributes`.

## Передумови

- **Docker Compose** — для запуску в контейнерах (рекомендовано).
- **Python 3.11+** — для локального запуску бекенду.
- **Git LFS** — для завантаження ML-моделей після клонування.

### Клонування репозиторію

```bash
git lfs install
git clone <url-репозиторію>
cd dermi
git lfs pull
```

Якщо репозиторій уже склоновано без LFS-файлів: `git lfs pull`.

## Запуск через Docker Compose

1. Створити `dermi-backend/.env` з прикладу:

```bash
cp dermi-backend/.env.example dermi-backend/.env
```

Відредагуйте `.env`: вкажіть `SECRET_KEY` та `OPENAI_API_KEY`. Повний перелік змінних — у `dermi-backend/.env.example`.

2. З кореня проекту:

```bash
docker compose up --build
```

3. Відкрити інтерфейс:

- Frontend: http://localhost
- Backend API: http://localhost:8000
- Swagger-документація: http://localhost:8000/docs

## Локальний запуск (без Docker)

### Backend

```bash
cd dermi-backend
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # Linux / macOS
pip install -r requirements.txt
```

Створити `.env` з прикладу і заповнити ключі:

```bash
cp .env.example .env
```

Потім:

```bash
python run.py
```

API слухає `http://0.0.0.0:8000`.

### Frontend

Статичні файли з `dermi-frontend/` можна віддати будь-яким HTTP-сервером. За замовчуванням `js/config.js` вказує на `http://127.0.0.1:8000`.

Приклад через Python:

```bash
cd dermi-frontend
python -m http.server 3000
```

Відкрити http://localhost:3000. Для локального режиму додати `http://localhost:3000` до `CORS_ORIGINS` у `.env` бекенду.

## API (основні ендпоінти)

| Метод | Шлях | Опис |
|-------|------|------|
| POST | `/register` | Реєстрація користувача |
| POST | `/token` | Отримання JWT (OAuth2 password flow) |
| POST | `/predict` | Аналіз зображення шкіри (потрібна авторизація) |
| POST | `/recommendation` | Генерація рекомендацій з догляду |
| GET | `/my-history` | Історія аналізів поточного користувача |

## Змінні середовища

Шаблон: `dermi-backend/.env.example`. Скопіюйте його в `dermi-backend/.env` і відредагуйте.

| Змінна | Опис | За замовчуванням |
|--------|------|------------------|
| `SECRET_KEY` | Ключ підпису JWT | `change-me-in-production` |
| `JWT_ALGORITHM` | Алгоритм підпису JWT | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Термін дії токена (хв) | `129600` (90 днів) |
| `DATABASE_URL` | URL підключення SQLAlchemy | `sqlite:///.../dermi.db` |
| `OPENAI_API_KEY` | Ключ LLM-провайдера | — |
| `OPENAI_BASE_URL` | Базовий URL OpenAI-сумісного API | `None` |
| `LLM_MODEL` | Назва моделі для рекомендацій | `llama-3.3-70b-versatile` |
| `CORS_ORIGINS` | JSON-масив дозволених origin | `["http://localhost:3000", ...]` |

У Docker Compose `DATABASE_URL` і `CORS_ORIGINS` перевизначаються в `docker-compose.yml`.
