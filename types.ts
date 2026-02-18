
export interface DhikrItem {
  id: number;
  text: string;
  target: number;
}

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  dhikrCounts: Record<number, number>;
  checkpoints: Record<string, boolean | string>;
}

export enum TableColumn {
  Fajr = "صلاة الفجر",
  Dhuhr = "صلاة الظهر",
  Asr = "صلاة العصر",
  Maghrib = "صلاة المغرب",
  Isha = "صلاة العشاء",
  MorningAdhkar = "أذكار الصباح",
  EveningAdhkar = "أذكار المساء",
  SunnahPrayers = "السنن الرواتب",
  QuranProgress = "ورد القرآن الكريم",
  DuhaPrayer = "صلاة الضحى",
  NightPrayer = "قيام الليل / التراويح",
  Tahajjud = "صلاة التهجد",
  VisitsFamilyTies = "صلة الأرحام والبر"
}
