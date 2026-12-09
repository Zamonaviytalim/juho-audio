import { audioFilesByLesson as audioFiles1 } from './audioAvailability.generated';
import { audioFilesByLesson as audioFiles2 } from './audioAvailability2.generated';
import { lessonTitles2, lessonWords2 } from './lessons2';
import { translations2, type LessonTranslation } from './translations2';
import { BOOK } from './book';

export interface Lesson {
  id: `lesson-${string}`;
  number: number;
  titleArabic: string;
  audioSrc: string;
  duration?: number;
  description?: string;
  isAvailable: boolean;
  words?: ReadonlyArray<readonly [string, string]>;
  translation?: LessonTranslation;
}

export const lessonTitles = [
  'جُحَا وَ الْمِفْتَاحُ الضَّائِعُ',
  'جُحَا وَ رَائِحَةُ الطَّعَامِ',
  'جُحَا وَ حِمَارُهُ',
  'جُحَا وَ الْقِدْرُ',
  'جُحَا وَ بَابُ الْبَيْتِ',
  'جُحَا وَ الْجَارُ الْبَخِيلُ',
  'جُحَا وَ الْقَمِيصُ الْجَدِيدُ',
  'جُحَا وَ الضَّيْفُ الثَّقِيلُ',
  'جُحَا وَ بَائِعُ الدَّقِيقِ',
  'جُحَا وَ حِذَاؤُهُ',
  'جُحَا وَ ثَمَنُ الْبَيْضِ',
  'جُحَا وَ الْقَمَرُ فِي الْبِئْرِ',
  'جُحَا وَ السَّمَكَةُ الصَّغِيرَةُ',
  'جُحَا وَ لَبَنُ الْبُحَيْرَةِ',
  'جُحَا وَ الْحَبْلُ',
  'جُحَا وَ مِلْعَقَةُ الشَّايِ',
  'جُحَا وَ الْحِمَارُ الضَّائِعُ',
  'جُحَا وَ ضَفَادِعُ الْبِرْكَةِ',
  'جُحَا وَ الْعِمَامَةُ الْجَدِيدَةُ',
  'جُحَا وَ شُورْبَةُ الْقِدْرِ الْفَارِغَةِ',
  'جُحَا وَ السُّلَّمُ فِي الْبُسْتَانِ',
  'جُحَا وَ جَارُهُ الْمُزْعِجُ',
  'جُحَا وَ الْبُلْبُلُ فَوْقَ شَجَرَةِ الْمِشْمِشِ',
  'جُحَا وَ اللِّصُّ الَّذِي نَقَلَ أَثَاثَهُ',
  'جُحَا وَ رُكُوبُ الْحِمَارِ بِالْعَكْسِ',
  'جُحَا وَ الْحَمِيرُ الْعَشَرَةُ',
  'جُحَا وَ الْخَصْمَانِ',
  'جُحَا وَ مِسْمَارُهُ',
  'جُحَا وَ الرِّسَالَةُ الْغَامِضَةُ',
  'جُحَا وَ جَرَّةُ الْخَلِّ',
] as const;

const e2eFixtureEnabled = import.meta.env.MODE === 'e2e';

const activeTitles: ReadonlyArray<string> = BOOK === 2 ? lessonTitles2 : lessonTitles;
const audioFilesByLesson: Record<string, string> = BOOK === 2 ? audioFiles2 : audioFiles1;

export const lessons: Lesson[] = activeTitles.map((titleArabic, index) => {
  const number = index + 1;
  const id = `lesson-${String(number).padStart(2, '0')}` as const;

  return {
    id,
    number,
    titleArabic,
    audioSrc: audioFilesByLesson[id] ?? `audio/${id}.mp3`,
    isAvailable: id in audioFilesByLesson || (e2eFixtureEnabled && number <= 2),
    words: BOOK === 2 ? lessonWords2[number] : undefined,
    translation: BOOK === 2 ? translations2[number] : undefined,
  };
});
