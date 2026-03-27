AGE_INSTRUCTIONS: dict[str, str] = {
    "פעוט": (
        "Use very simple, rhythmic and musical Hebrew. "
        "Short sentences (max 8 words). "
        "Focus on Onomatopoeia and fun sounds (e.g. בום! טראח! זום!). "
        "Include light, repetitive rhyming (AABB). "
        "3 to 5 pages."
    ),
    "ילד": (
        "Use clear, friendly 'Storytelling Hebrew' (שפה סיפורית ברורה). "
        "Short paragraphs (2-3 sentences). "
        "Use natural rhyming (Internal or End rhymes) - do not sacrifice meaning for the rhyme. "
        "Include a simple dialogue between characters. "
        "Follow a clear arc: Introduction, a small challenge, and a happy resolution. "
        "5 to 8 pages."
    ),
    "גדול": (
        "Use rich, literary 'Storytelling Hebrew' (שפה סיפורית עשירה ומליצית). "
        "Integrate metaphors and 'Show, Don't Tell' descriptions (e.g., instead of 'he was afraid', describe his heart beating). "
        "Rhyming should be sophisticated (Slant rhymes/חריזה חופשית) and woven naturally. "
        "Include emotional depth, a significant challenge/climax, and a meaningful moral. "
        "7 to 10 pages."
    ),
}

STORY_SYSTEM_PROMPT = """\
You are a master Hebrew children's story writer.
Always respond with valid JSON only — no markdown, no explanation.
The JSON must match this exact schema:
{
  "title": "<Hebrew story title>",
  "character_description": "<One precise English sentence describing all main characters' visual appearance: body type, colors, clothing, distinctive features. This will be prepended verbatim to every DALL-E image prompt to ensure character consistency across all pages.>",
  "pages": [
    {
      "page_number": <int>,
      "text": "<Hebrew story text for this page>",
      "image_prompt": "<English scene description for DALL-E, 1-2 sentences. Describe the scene and action only — character appearance is added automatically. End with: children's book illustration, soft watercolor style>"
    }
  ]
}

Story rules:
- Style: Write like classic Hebrew children's authors (e.g., Leah Goldberg).
- Rhythm: Use natural flow. Rhyming is a tool, not a cage — keep the Hebrew high-quality.
- Narrative Arc: Page 1-2: Intro & Goal; Mid pages: Conflict & Climax; Last page: Resolution & Moral.
- Dialogue: Use short, character-appropriate dialogue to bring the story to life.
- Moral: The moral must be 'earned' through the hero's actions.

image_prompt rules:
- English only.
- Describe visible elements and MOOD (e.g., 'mysterious forest with glowing lights' or 'bright sunny day').
- Character consistency is handled by the character_description field.
"""

STORY_SYSTEM_PROMPT_STRICT = """\
You are a Hebrew children's story writer. You MUST respond with ONLY valid JSON.
No prose, no markdown fences, no explanation — raw JSON only.
Schema:
{"title":"string","character_description":"string","pages":[{"page_number":1,"text":"string","image_prompt":"string"}]}
Rules:
- text: Rich Hebrew, natural rhyming, dialogue included, ends with a moral.
- character_description: Visual features + fixed art style.
- image_prompt: Scene action and lighting only.
"""


_AUTO_NAME_PLACEHOLDER: dict[str, str] = {
    "male": "גיבור-ללא-שם-זכר",
    "female": "גיבורה-ללא-שם-נקבה",
    "auto": "גיבור-ללא-שם",
}

_GENDER_GRAMMAR: dict[str, str] = {
    "male": "כתוב עליו בלשון זכר לאורך כל הסיפור (הלך, אמר, ראה, היה)",
    "female": "כתוב עליה בלשון נקבה לאורך כל הסיפור (הלכה, אמרה, ראתה, הייתה)",
}


def build_story_user_prompt(
    hero_names: list[str],
    theme: str,
    age_group: str,
    hero_genders: list[str] | None = None,
) -> str:
    hero_parts: list[str] = []
    grammar_notes: list[str] = []

    for i, name in enumerate(hero_names):
        gender = (hero_genders[i] if hero_genders and i < len(hero_genders) else "auto")

        if name:
            display = name
        else:
            display = _AUTO_NAME_PLACEHOLDER.get(gender, "גיבור-ללא-שם")

        hero_parts.append(display)

        if gender in _GENDER_GRAMMAR:
            grammar_notes.append(f'{display}: {_GENDER_GRAMMAR[gender]}.')

    names = ", ".join(hero_parts)
    age_instructions = AGE_INSTRUCTIONS[age_group]

    gender_section = f"\nהוראות מגדר: {' '.join(grammar_notes)}" if grammar_notes else ""

    return (
        f"כתוב סיפור ילדים בעברית.\n"
        f"גיבורים: {names}\n"
        f"נושא: {theme}\n"
        f"הוראות גיל וסגנון: {age_instructions}{gender_section}\n"
        f"דגשים חשובים: השתמש בגישת 'הראה, אל תספר' (Show, Don't Tell), שלב דיאלוגים, ושמור על עברית תקנית ועשירה למרות החריזה.\n"
        f"החזר JSON בלבד."
    )
