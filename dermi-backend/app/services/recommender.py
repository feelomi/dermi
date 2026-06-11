import openai
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from app.config import settings
from app.db.models import Ingredient


def get_safe_ingredients(
    lesion_count: float,
    redness_score: float,
    oiliness_score: float,
    wrinkle_score: float,
    db: Session,
) -> list[dict]:
    concern_filters = []
    
    if lesion_count > settings.acne_threshold:
        concern_filters.append(Ingredient.targets_acne.is_(True))
    
    if redness_score > settings.redness_threshold:
        concern_filters.append(Ingredient.targets_redness.is_(True))
    
    if oiliness_score > settings.oiliness_threshold:
        concern_filters.append(Ingredient.targets_oiliness.is_(True))
    
    if wrinkle_score > settings.wrinkle_threshold:
        concern_filters.append(Ingredient.targets_wrinkles.is_(True))

    if not concern_filters:
        return []

    stmt = (
        select(Ingredient)
        .where(or_(*concern_filters))
        .where(Ingredient.max_redness_allowed > redness_score)
    )

    rows = db.execute(stmt).scalars().all()

    return [
        {
            "id": row.id,
            "name": row.name,
            "category": row.category,
            "targets_acne": row.targets_acne,
            "targets_redness": row.targets_redness,
            "targets_oiliness": row.targets_oiliness,
            "targets_wrinkles": row.targets_wrinkles,
            "max_redness_allowed": row.max_redness_allowed,
            "acne_reason": row.acne_reason,
            "redness_reason": row.redness_reason,
            "oiliness_reason": row.oiliness_reason,
            "wrinkles_reason": row.wrinkles_reason,
        }
        for row in rows
    ]


async def generate_routine_text(metrics: dict, safe_ingredients: list[dict]) -> str:
    if not settings.openai_api_key:
        raise ValueError("OPENAI_API_KEY is not set")

    ingredients_with_reasons = []
    
    for ing in safe_ingredients:
        reasons = []

        if ing["targets_acne"] and metrics["lesion_count"] > settings.acne_threshold and ing.get("acne_reason"):
            reasons.append(ing["acne_reason"])
        
        if ing["targets_redness"] and metrics["redness_score"] > settings.redness_threshold and ing.get("redness_reason"):
            reasons.append(ing["redness_reason"])
        
        if ing["targets_oiliness"] and metrics["oiliness_score"] > settings.oiliness_threshold and ing.get("oiliness_reason"):
            reasons.append(ing["oiliness_reason"])
        
        if ing["targets_wrinkles"] and metrics["wrinkle_score"] > settings.wrinkle_threshold and ing.get("wrinkles_reason"):
            reasons.append(ing["wrinkles_reason"])

        if not reasons:
            if ing["category"] == "moisturizer":
                reasons.append("базове зволоження та підтримка бар'єру")
            elif ing["category"] == "cleanser":
                reasons.append("делікатне очищення")
            else:
                reasons.append("загальне покращення стану шкіри")

        label = f"{ing['name']} (Призначення: {', '.join(reasons)})"
        ingredients_with_reasons.append(label)

    prompt = f"""
Ти суворий, професійний дерматолог.
Твоє завдання: скласти коротку рутину догляду (Ранок і Вечір) та ПОЯСНИТИ вибір активних компонентів.

ДАНІ ПАЦІЄНТА:
- Метрики: {metrics}
- Дозволені інгредієнти: {ingredients_with_reasons}

ПРАВИЛА ТА СЛОВНИК (СУВОРО ДОТРИМУВАТИСЯ):
1. МОВА: Тільки бездоганна українська. Заборонено використовувати слова: "face", "noci", ієрогліфи. 
2. ТЕРМІНИ: Використовуй "обличчя", "зморшки", "вночі", "засіб".
3. БЕЗ ВОДИ: Жодних привітань, побажань чи вступних фраз.
4. ЛОГІКА КОСМЕТИКИ: 
   - Етап 'Очищення' — це ЗАВЖДИ "гель" або "пінка" для вмивання. 
   - Етап 'Догляд' — це ЗАВЖДИ "сироватка" або "тонік".
   - Етап 'Зволоження' — це ЗАВЖДИ "крем".
5. НЕ ВКАЗУЙ концентрації (жодних %).

ФОРМАТ ВІДПОВІДІ (Markdown):

☀️ **Ранок:**
* **Очищення:** [Опис]
* **Догляд:** [Опис]
* **Захист:** Сонцезахисний крем (SPF 30+)

🌙 **Вечір:**
* **Очищення:** [Опис]
* **Догляд:** [Опис]
* **Зволоження:** [Опис]

---
🧪 **Чому ми обрали ці компоненти:**
[Для КОЖНОГО інгредієнта напиши один рядок у форматі: "Назва: [Текст із дужок]". 
Наприклад: "Salicylic Acid: боротьба із запаленнями, регуляція жирності".
НІЧОГО НЕ ВИГАДУЙ, не додавай від себе слів "ефективно", просто скопіюй причину з наданих даних!]
"""

    client = openai.AsyncOpenAI(api_key=settings.openai_api_key, base_url=settings.openai_base_url)
    response = await client.chat.completions.create(model=settings.llm_model, messages=[{"role": "system", "content": prompt}])
    return response.choices[0].message.content
