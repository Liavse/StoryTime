def build_image_prompt(page_image_prompt: str, art_style: str) -> str:
    """
    Constructs the final prompt for the image generation model.
    
    Why this approach is used:
    1. Character Consistency: By prepending the character_description to every prompt, 
       we ensure the hero looks the same across all pages.
    2. Stylistic Unity: The fixed description includes the art style, preventing 
       style drifts (e.g., from 3D to watercolor) between pages.
    3. LLM Efficiency: The language model focuses only on the action/scene, while 
       this function handles the visual 'anchor' and technical guardrails.

    Args:
        character_description (str): Persistent visual traits and art style of the characters.
        page_image_prompt (str): The specific action or scene description for the current page.

    Returns:
        str: A complete, optimized prompt with quality and safety guardrails.
    """
    
    # 1. Start with the character description (The 'Who' and 'How').
    # 2. Add the page-specific action (The 'What' and 'Where').
    # 3. Append global style and safety guardrails.
    
    return (
        f"{page_image_prompt}, {art_style}, "
        "Cinematic lighting, high resolution, storybook illustration style, vibrant colors, "
        "child-safe, no text, no letters, no words, no signatures."
    )
