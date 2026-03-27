// All Hebrew UI strings. Never hardcode Hebrew text inline in components.

export const HE = {
  // App
  appTitle: 'MyStory — סיפורים קסומים',

  // Form
  formTitle: 'צור סיפור קסום ✨',
  heroNamesLabel: 'שמות הגיבורים',
  heroNamePlaceholder: (n: number) => `גיבור ${n}`,
  addHero: '+ הוסף גיבור',
  removeHero: 'הסר',
  heroGenderMale: '♂ זכר',
  heroGenderFemale: '♀ נקבה',
  heroGenderAuto: '✦ ימציא',
  heroAutoNameOn: '🎲 להמציא שם',
  heroAutoNameOff: 'הזן שם',
  heroAutoNamePlaceholder: 'המודל ימציא שם...',
  themeLabel: 'נושא הסיפור',
  themePlaceholder: 'לדוגמה: הרפתקה ביער',
  childAgeLabel: 'גיל הילד',
  generateButton: 'צור סיפור! 🪄',

  // Age group labels
  ageGroupToddler: 'פעוט (2–4)',
  ageGroupChild: 'ילד (5–7)',
  ageGroupOlder: 'גדול (8–10)',

  // Loading
  loadingStory: 'כותבים את הסיפור שלך... ✍️',
  loadingImages: 'מציירים את התמונות... 🎨',
  loadingAlmost: 'כמעט מוכן! ✨',

  // Book
  previousPage: 'הקודם',
  nextPage: 'הבא',
  pageOf: (current: number, total: number) => `עמוד ${current} מתוך ${total}`,
  coverPage: 'שער הסיפור',
  startNewStory: 'סיפור חדש',

  // Errors
  errorGeneral: 'אופס! משהו השתבש. אנא נסה שוב.',
  errorNetwork: 'שגיאת רשת. בדוק את החיבור שלך.',
  errorRateLimit: 'השרת עמוס כרגע. נסה שוב בעוד דקה.',
  errorParse: 'אירעה שגיאה ביצירת הסיפור. נסה שוב.',
  retryButton: 'נסה שוב',

  // Validation
  validationHeroRequired: 'נדרש לפחות גיבור אחד',
  validationThemeRequired: 'נא להזין נושא לסיפור',
  validationAgeRange: 'גיל חייב להיות בין 2 ל-10',
  validationHeroEmpty: 'שם הגיבור לא יכול להיות ריק',

  // Images
  imageLoadingAlt: 'טוען תמונה...',
  imagePlaceholderAlt: 'תמונה לא זמינה',
  pageImageAlt: (n: number) => `איור לעמוד ${n}`,
  pageTabLabel: (n: number) => `עמוד ${n}`,
  pageDotsLabel: 'ניווט בין עמודים',

  // Errors (hook fallback)
  errorUnknown: 'שגיאה לא ידועה',

  // History
  myStoriesButton: 'הסיפורים שלי 📚',
  historyTitle: 'הסיפורים שלי',
  historyEmpty: 'עדיין אין סיפורים שמורים. צור סיפור חדש!',
  historyLoading: 'טוען סיפורים...',
  historyError: 'לא ניתן לטעון את הסיפורים. נסה שוב.',
  historyBack: '← חזור',
  historyOpenStory: 'פתח',
  historyDeleteStory: 'מחק',
  historySavedAt: (dateStr: string) => `נשמר ב-${dateStr}`,
  historyPageCount: (n: number) => `${n} עמודים`,
  historyHeroes: (names: string[]) => names.join(', '),
} as const;
