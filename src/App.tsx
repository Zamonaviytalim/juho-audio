import {
  ArrowDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Download,
  Expand,
  Forward,
  Headphones,
  Heart,
  Info,
  ListFilter,
  Moon,
  MoreHorizontal,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Rewind,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { lessons, type Lesson } from './data/lessons';
import { bookInfo } from './data/book';
import {
  clearStoredProgress,
  loadState,
  saveState,
  type PersistedState,
} from './lib/storage';
import {
  filterLessons,
  formatTime,
  getAdjacentAvailableLesson,
  getAdjacentSpeed,
  getProgressPercent,
  isComplete,
  lessonStatus,
  SPEEDS,
  type LessonFilter,
} from './lib/utils';

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const filterOptions: Array<{ id: LessonFilter; label: string }> = [
  { id: 'all', label: 'Barchasi' },
  { id: 'new', label: 'Boshlanmagan' },
  { id: 'progress', label: 'Davom etayotgan' },
  { id: 'complete', label: 'Tinglangan' },
  { id: 'favorite', label: 'Sevimlilar' },
];

function App() {
  const [stored, setStored] = useState<PersistedState>(() => loadState());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LessonFilter>('all');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(stored.lastLessonId);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [sleepDeadline, setSleepDeadline] = useState<number | null>(null);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);
  const [speedOpen, setSpeedOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const shouldPlayRef = useRef(false);
  const lastSavedSecondRef = useRef(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const activeLesson = lessons.find((lesson) => lesson.id === activeLessonId) ?? null;
  const availableCount = lessons.filter((lesson) => lesson.isAvailable).length;

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) window.setInterval(() => void registration.update(), 60 * 60 * 1000);
    },
  });

  const commitStored = useCallback((updater: (value: PersistedState) => PersistedState) => {
    setStored((value) => {
      const next = updater(value);
      saveState(next);
      return next;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((value) => (value === message ? null : value)), 3200);
  }, []);

  const saveCurrentProgress = useCallback(
    (time = currentTime, total = duration) => {
      if (!activeLesson || total <= 0) return;
      const percent = getProgressPercent(time, total);
      commitStored((value) => ({
        ...value,
        lastLessonId: activeLesson.id,
        progress: {
          ...value.progress,
          [activeLesson.id]: {
            currentTime: time,
            duration: total,
            percent,
            completed: isComplete(time, total),
            updatedAt: new Date().toISOString(),
          },
        },
      }));
    },
    [activeLesson, commitStored, currentTime, duration],
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', stored.theme === 'dark');
    document.documentElement.style.colorScheme = stored.theme;
  }, [stored.theme]);

  useEffect(() => {
    const handleInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleInstall);
  }, []);

  useEffect(() => {
    const handleHash = () => {
      const id = window.location.hash.slice(1);
      if (!/^lesson-\d{2}$/.test(id)) return;
      setQuery('');
      setFilter('all');
      setHighlightedId(id);
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      window.setTimeout(() => setHighlightedId((value) => (value === id ? null : value)), 3600);
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeLesson) return;
    if (!activeLesson.isAvailable) {
      setActiveLessonId(null);
      return;
    }

    setAudioError(null);
    setIsLoading(true);
    setCurrentTime(0);
    setDuration(0);
    audio.src = assetUrl(activeLesson.audioSrc);
    audio.preload = 'metadata';
    audio.load();
  }, [activeLesson]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (!audio) return;
      const total = audio.duration;
      if (activeLessonId && Number.isFinite(total) && total > 0) {
        const time = audio.currentTime;
        const value = loadState();
        saveState({
          ...value,
          lastLessonId: activeLessonId,
          progress: {
            ...value.progress,
            [activeLessonId]: {
              currentTime: time,
              duration: total,
              percent: getProgressPercent(time, total),
              completed: isComplete(time, total),
              updatedAt: new Date().toISOString(),
            },
          },
        });
      }
    };
  }, [activeLessonId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = stored.playbackRate;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [isMuted, stored.playbackRate, volume]);

  useEffect(() => {
    const handleBeforeUnload = () => saveCurrentProgress();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveCurrentProgress]);

  useEffect(() => {
    if (!playerOpen && !installOpen && !confirmClearOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPlayerOpen(false);
        setInstallOpen(false);
        setConfirmClearOpen(false);
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const nodes = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, [tabindex]:not([tabindex="-1"])',
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    window.setTimeout(() => dialogRef.current?.querySelector<HTMLElement>('button')?.focus(), 20);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [confirmClearOpen, installOpen, playerOpen]);

  useEffect(() => {
    if (!sleepDeadline) {
      setSleepRemaining(null);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, sleepDeadline - Date.now());
      setSleepRemaining(remaining);
      if (remaining === 0) {
        const audio = audioRef.current;
        if (audio) {
          const startVolume = audio.volume;
          let step = 0;
          const fade = window.setInterval(() => {
            step += 1;
            if (!audio || step >= 8) {
              window.clearInterval(fade);
              audio?.pause();
              if (audio) audio.volume = startVolume;
              return;
            }
            audio.volume = Math.max(0, startVolume * (1 - step / 8));
          }, 90);
        }
        setSleepDeadline(null);
        commitStored((value) => ({ ...value, sleepTimerMinutes: null }));
        showToast('Uyqu taymeri tugadi. Audio to‘xtatildi.');
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [commitStored, showToast, sleepDeadline]);

  useEffect(() => {
    if (!activeLesson || !('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: activeLesson.titleArabic,
      artist: `${activeLesson.number}-dars`,
      album: bookInfo.shortTitle,
      artwork: [
        { src: assetUrl('icons/icon-192.png'), sizes: '192x192', type: 'image/png' },
        { src: assetUrl('icons/icon-512.png'), sizes: '512x512', type: 'image/png' },
      ],
    });
    const setAction = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Some browsers expose Media Session without every action.
      }
    };
    setAction('play', () => void audioRef.current?.play());
    setAction('pause', () => audioRef.current?.pause());
    setAction('seekbackward', (details) => seekBy(-(details.seekOffset ?? 10)));
    setAction('seekforward', (details) => seekBy(details.seekOffset ?? 10));
    setAction('previoustrack', () => playAdjacent(-1));
    setAction('nexttrack', () => playAdjacent(1));
    setAction('seekto', (details) => {
      if (details.seekTime != null) seekTo(details.seekTime);
    });
  });

  const completedCount = Object.values(stored.progress).filter((item) => item.completed).length;
  const overallPercent = Math.round((completedCount / lessons.length) * 100);
  const filteredLessons = useMemo(
    () => filterLessons(lessons, query, filter, stored.progress, stored.favorites),
    [filter, query, stored.favorites, stored.progress],
  );
  const resumeLesson = stored.lastLessonId
    ? lessons.find((lesson) => lesson.id === stored.lastLessonId && lesson.isAvailable)
    : undefined;

  function chooseLesson(lesson: Lesson, autoplay = true) {
    if (!lesson.isAvailable) {
      showToast('Bu darsning audiosi hali joylanmagan.');
      return;
    }
    const audio = audioRef.current;
    if (activeLessonId === lesson.id && audio) {
      if (audio.paused && autoplay) void audio.play();
      else if (!audio.paused) audio.pause();
      return;
    }
    saveCurrentProgress();
    shouldPlayRef.current = autoplay;
    setActiveLessonId(lesson.id);
    commitStored((value) => ({ ...value, lastLessonId: lesson.id }));
  }

  function handleLoadedMetadata() {
    const audio = audioRef.current;
    if (!audio || !activeLesson) return;
    const saved = stored.progress[activeLesson.id];
    const total = Number.isFinite(audio.duration) ? audio.duration : 0;
    const safeResume = saved && !saved.completed ? Math.min(saved.currentTime, Math.max(0, total - 1)) : 0;
    audio.currentTime = safeResume;
    setCurrentTime(safeResume);
    setDuration(total);
    setIsLoading(false);
    if (shouldPlayRef.current) {
      shouldPlayRef.current = false;
      void audio.play().catch(() => {
        setAudioError('Audio ijrosini boshlash uchun play tugmasini bosing.');
      });
    }
  }

  function handleTimeUpdate() {
    const audio = audioRef.current;
    if (!audio) return;
    const nextTime = audio.currentTime;
    setCurrentTime(nextTime);
    if ('mediaSession' in navigator && Number.isFinite(audio.duration) && audio.duration > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration: audio.duration,
          playbackRate: audio.playbackRate,
          position: Math.min(nextTime, audio.duration),
        });
      } catch {
        // Position state is progressive enhancement.
      }
    }
    const wholeSecond = Math.floor(nextTime);
    if (wholeSecond > 0 && wholeSecond % 5 === 0 && wholeSecond !== lastSavedSecondRef.current) {
      lastSavedSecondRef.current = wholeSecond;
      saveCurrentProgress(nextTime, audio.duration);
    }
  }

  function handleEnded() {
    const audio = audioRef.current;
    if (!activeLesson || !audio) return;
    saveCurrentProgress(audio.duration, audio.duration);
    setIsPlaying(false);
    if (stored.sleepTimerMinutes === 'lesson-end') {
      commitStored((value) => ({ ...value, sleepTimerMinutes: null }));
      showToast('Dars tugadi. Uyqu taymeri audio ijrosini to‘xtatdi.');
      return;
    }
    if (stored.autoplay) playAdjacent(1);
  }

  function togglePlayback() {
    const audio = audioRef.current;
    if (!activeLesson || !audio) return;
    if (audio.paused) void audio.play();
    else audio.pause();
  }

  function seekTo(value: number) {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.max(0, Math.min(value, audio.duration));
    setCurrentTime(audio.currentTime);
  }

  function seekBy(offset: number) {
    seekTo((audioRef.current?.currentTime ?? 0) + offset);
  }

  function playAdjacent(direction: 1 | -1) {
    if (!activeLesson) return;
    const target = getAdjacentAvailableLesson(lessons, activeLesson.id, direction);
    if (target) chooseLesson(target, true);
    else showToast(direction === 1 ? 'Keyingi mavjud dars topilmadi.' : 'Oldingi mavjud dars topilmadi.');
  }

  function changeSpeed(speed: number) {
    if (audioRef.current) audioRef.current.playbackRate = speed;
    commitStored((value) => ({ ...value, playbackRate: speed }));
    setSpeedOpen(false);
  }

  function changeVolume(event: ChangeEvent<HTMLInputElement>) {
    const next = Number(event.target.value);
    setVolume(next);
    setIsMuted(next === 0);
    if (audioRef.current) {
      audioRef.current.volume = next;
      audioRef.current.muted = next === 0;
    }
  }

  function toggleMute() {
    const next = !isMuted;
    setIsMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  }

  function toggleFavorite(lessonId: string) {
    commitStored((value) => ({
      ...value,
      favorites: value.favorites.includes(lessonId)
        ? value.favorites.filter((id) => id !== lessonId)
        : [...value.favorites, lessonId],
    }));
  }

  async function shareLesson(lesson: Lesson) {
    const url = new URL(window.location.href);
    url.hash = lesson.id;
    const shareData = {
      title: `${lesson.number}-dars — ${bookInfo.shortTitle}`,
      text: lesson.titleArabic,
      url: url.toString(),
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(shareData.url);
        showToast('Dars havolasi nusxalandi.');
      }
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError') showToast('Havolani ulashib bo‘lmadi.');
    }
  }

  async function requestInstall() {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setInstallPrompt(null);
      return;
    }
    setInstallOpen(true);
  }

  function setSleepTimer(value: number | 'lesson-end' | null) {
    setSleepDeadline(typeof value === 'number' ? Date.now() + value * 60_000 : null);
    commitStored((state) => ({ ...state, sleepTimerMinutes: value }));
    if (value === null) showToast('Uyqu taymeri o‘chirildi.');
    else if (value === 'lesson-end') showToast('Audio joriy dars tugaganda to‘xtaydi.');
    else showToast(`Uyqu taymeri ${value} daqiqaga yoqildi.`);
  }

  function handlePlayerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return;
    if (event.code === 'Space') {
      event.preventDefault();
      togglePlayback();
    }
    if (event.key === 'ArrowLeft') seekBy(-10);
    if (event.key === 'ArrowRight') seekBy(10);
  }

  function scrollToLessons() {
    document.getElementById('lessons')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      <audio
        ref={audioRef}
        aria-label="Juho audio playeri"
        onLoadedMetadata={handleLoadedMetadata}
        onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => {
          setIsPlaying(true);
          setAudioError(null);
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
        }}
        onPause={(event) => {
          setIsPlaying(false);
          saveCurrentProgress(event.currentTarget.currentTime, event.currentTarget.duration);
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
        }}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
          setAudioError(
            navigator.onLine
              ? 'Audio yuklanmadi. Faylni tekshirib, qayta urinib ko‘ring.'
              : 'Bu audioni tinglash uchun internet aloqasi kerak.',
          );
        }}
        onEnded={handleEnded}
      />

      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="Bosh sahifaga qaytish">
            <span className="brand-mark"><BookOpen aria-hidden="true" /></span>
            <span className="brand-copy">
              <strong>Juho</strong>
              <small>Audio qo‘llanma</small>
            </span>
          </a>
          <nav className="header-actions" aria-label="Asosiy amallar">
            <button
              className="icon-button"
              type="button"
              onClick={() =>
                commitStored((value) => ({ ...value, theme: value.theme === 'dark' ? 'light' : 'dark' }))
              }
              aria-label={stored.theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
            >
              {stored.theme === 'dark' ? <Sun /> : <Moon />}
            </button>
            <button className="button button-small button-header" type="button" onClick={() => void requestInstall()} aria-label="Ilovani o‘rnatish">
              <Download aria-hidden="true" />
              <span>O‘rnatish</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero section-frame" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles aria-hidden="true" /> Arabcha o‘qish qo‘llanmasi</div>
            <h1 id="hero-title">Juho va uning hikoyalari{bookInfo.part === '2-qism' && <small className="hero-part"> · 2-qism</small>}</h1>
            <p className="hero-lead">
              Ushbu audio platforma “Juho va uning hikoyalari” qo‘llanmasidagi {bookInfo.count} ta hikoyani qulay
              tartibda tinglash uchun yaratildi. Kerakli darsni tanlang, tinglash tezligini sozlang va
              istalgan vaqtda to‘xtagan joyingizdan davom eting.
            </p>
            <div className="hero-meta" aria-label="Qo‘llanma ma’lumotlari">
              <span><Headphones aria-hidden="true" /> {bookInfo.count} ta audio hikoya</span>
              <span><BookOpen aria-hidden="true" /> {bookInfo.part}</span>
              <span><Clock3 aria-hidden="true" /> {availableCount ? `${availableCount} ta audio tayyor` : 'Audiolar kutilmoqda'}</span>
            </div>
            <div className="hero-actions">
              <button className="button button-primary" type="button" onClick={scrollToLessons}>
                <Play fill="currentColor" aria-hidden="true" /> Tinglashni boshlash
              </button>
              {resumeLesson && (
                <button className="button button-secondary" type="button" onClick={() => chooseLesson(resumeLesson)}>
                  <RefreshCw aria-hidden="true" /> Oxirgi darsdan davom etish
                </button>
              )}
              <button className="button button-ghost" type="button" onClick={() => void requestInstall()}>
                <Smartphone aria-hidden="true" /> Ilovani o‘rnatish
              </button>
              <a className="button button-ghost" href={bookInfo.otherPart.href}>
                <BookOpen aria-hidden="true" /> {bookInfo.otherPart.label}
              </a>
            </div>
          </div>
          <div className="hero-art" aria-label="Qo‘llanmaning yupqa kitob ko‘rinishidagi muqovasi">
            <BookMockup />
            <div className="cover-caption"><span>{bookInfo.count}</span> hikoya · arabcha matn · audio</div>
          </div>
          <button className="scroll-cue" type="button" onClick={scrollToLessons} aria-label="Darslarga o‘tish">
            <ArrowDown aria-hidden="true" />
          </button>
        </section>

        <section className="intro section-frame" aria-labelledby="guide-title">
          <div className="section-heading compact-heading">
            <div>
              <span className="kicker">Qanday foydalaniladi?</span>
              <h2 id="guide-title">Tinglash uchun uch oddiy qadam</h2>
            </div>
            <p>Sayt tinglangan darslar va to‘xtagan joyingizni shu qurilmada eslab qoladi.</p>
          </div>
          <ol className="steps">
            <li><span>1</span><div><strong>Darsni tanlang</strong><p>Mundarijadan kerakli hikoyani oching.</p></div></li>
            <li><span>2</span><div><strong>Tezlikni moslang</strong><p>O‘zingizga qulay tinglash tezligini belgilang.</p></div></li>
            <li><span>3</span><div><strong>Davom eting</strong><p>Keyingi safar aynan to‘xtagan joyingizdan boshlang.</p></div></li>
          </ol>
        </section>

        {resumeLesson && stored.progress[resumeLesson.id] && (
          <section className="resume-card section-frame" aria-labelledby="resume-title">
            <div className="resume-icon"><Headphones aria-hidden="true" /></div>
            <div className="resume-copy">
              <span className="kicker" id="resume-title">Tinglashni davom ettiring</span>
              <strong>{resumeLesson.number}-dars</strong>
              <span lang="ar" dir="rtl" className="arabic-title small-arabic">{resumeLesson.titleArabic}</span>
              <p>
                {formatTime(stored.progress[resumeLesson.id].currentTime)} da to‘xtatilgan ·{' '}
                {stored.progress[resumeLesson.id].percent}%
              </p>
            </div>
            <button className="round-play" type="button" onClick={() => chooseLesson(resumeLesson)} aria-label={`${resumeLesson.number}-darsni davom ettirish`}>
              <Play fill="currentColor" aria-hidden="true" />
            </button>
          </section>
        )}

        <section className="catalogue section-frame" id="lessons" aria-labelledby="lessons-title">
          <div className="section-heading lessons-heading">
            <div>
              <span className="kicker">Mundarija</span>
              <h2 id="lessons-title">{bookInfo.count} ta hikoya</h2>
              <p>Kitobdagi tartib saqlangan. Arabcha sarlavhalar to‘liq harakatlari bilan berilgan.</p>
            </div>
            <div className="overall-progress" aria-label={`${completedCount} ta darsdan ${bookInfo.count} tasi tinglandi, ${overallPercent} foiz`}>
              <div className="progress-ring" style={{ '--progress': `${overallPercent * 3.6}deg` } as React.CSSProperties}>
                <span>{overallPercent}%</span>
              </div>
              <div><strong>{completedCount}/{bookInfo.count}</strong><span>dars tinglandi</span></div>
            </div>
          </div>

          {availableCount === 0 && (
            <div className="content-notice" role="status">
              <Info aria-hidden="true" />
              <div>
                <strong>Audiolar keyinroq joylanadi</strong>
                <p>Hozir barcha {bookInfo.count} dars va player arxitekturasi tayyor. Audio fayllar qo‘shilgach, play tugmalari avtomatik faollashadi.</p>
              </div>
            </div>
          )}

          <div className="catalogue-tools">
            <label className="search-field">
              <Search aria-hidden="true" />
              <span className="sr-only">Darslarni qidirish</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Raqam yoki arabcha sarlavha bo‘yicha qidiring"
                type="search"
              />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Qidiruvni tozalash"><X /></button>}
            </label>
            <div className="filter-row" role="group" aria-label="Darslarni saralash">
              <span className="filter-label"><ListFilter aria-hidden="true" /> Holati:</span>
              {filterOptions.map((option) => (
                <button
                  className={filter === option.id ? 'filter-chip active' : 'filter-chip'}
                  type="button"
                  key={option.id}
                  aria-pressed={filter === option.id}
                  onClick={() => setFilter(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {filteredLessons.length ? (
            <div className="lesson-grid">
              {filteredLessons.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  progress={stored.progress[lesson.id]}
                  favorite={stored.favorites.includes(lesson.id)}
                  active={activeLessonId === lesson.id}
                  playing={activeLessonId === lesson.id && isPlaying}
                  highlighted={highlightedId === lesson.id}
                  onPlay={() => chooseLesson(lesson)}
                  onFavorite={() => toggleFavorite(lesson.id)}
                  onShare={() => void shareLesson(lesson)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search aria-hidden="true" />
              <h3>Bu yerda dars topilmadi</h3>
              <p>Qidiruv matnini o‘zgartiring yoki boshqa filter tanlang.</p>
              <button className="button button-secondary" type="button" onClick={() => { setQuery(''); setFilter('all'); }}>Barcha darslarni ko‘rsatish</button>
            </div>
          )}

          <div className="catalogue-footer">
            <p><Info aria-hidden="true" /> Tinglash tarixi faqat shu qurilmada saqlanadi.</p>
            <button className="text-button danger" type="button" onClick={() => setConfirmClearOpen(true)} disabled={!Object.keys(stored.progress).length}>
              <Trash2 aria-hidden="true" /> Tinglash tarixini tozalash
            </button>
          </div>
        </section>

        <section className="install-section section-frame" aria-labelledby="install-title">
          <div className="install-visual"><Smartphone aria-hidden="true" /><span><Download aria-hidden="true" /></span></div>
          <div>
            <span className="kicker">Doimo yoningizda</span>
            <h2 id="install-title">Saytni ilova kabi ishlating</h2>
            <p>Juho Audio’ni bosh ekranga o‘rnating. Darslar ro‘yxati va saqlangan progressingiz internet bo‘lmasa ham ochiladi.</p>
            <button className="button button-gold" type="button" onClick={() => void requestInstall()}><Download aria-hidden="true" /> O‘rnatish yo‘riqnomasi</button>
          </div>
          <div className="install-points">
            <span><Check aria-hidden="true" /> Android va iPhone</span>
            <span><Check aria-hidden="true" /> Tezkor kirish</span>
            <span><Check aria-hidden="true" /> Progress saqlanadi</span>
          </div>
        </section>
      </main>

      <footer className="footer section-frame">
        <div className="brand footer-brand"><span className="brand-mark"><BookOpen /></span><span className="brand-copy"><strong>Juho</strong><small>Audio qo‘llanma</small></span></div>
        <p>Arabcha o‘qishni hikoyalar bilan maroqli o‘rganing.</p>
        <p className="footer-note">© {new Date().getFullYear()} Juho Audio · Barcha progress qurilmangizda saqlanadi.</p>
      </footer>

      {activeLesson && (
        <MiniPlayer
          lesson={activeLesson}
          currentTime={currentTime}
          duration={duration}
          isPlaying={isPlaying}
          isLoading={isLoading}
          speed={stored.playbackRate}
          error={audioError}
          onToggle={togglePlayback}
          onSeek={seekTo}
          onBack={() => seekBy(-10)}
          onNext={() => playAdjacent(1)}
          onOpen={() => setPlayerOpen(true)}
          onSpeed={() => setSpeedOpen((value) => !value)}
          speedOpen={speedOpen}
          onChangeSpeed={changeSpeed}
        />
      )}

      {playerOpen && activeLesson && (
        <PlayerDialog
          dialogRef={dialogRef}
          lesson={activeLesson}
          currentTime={currentTime}
          duration={duration}
          playing={isPlaying}
          loading={isLoading}
          error={audioError}
          speed={stored.playbackRate}
          volume={volume}
          muted={isMuted}
          favorite={stored.favorites.includes(activeLesson.id)}
          autoplay={stored.autoplay}
          sleepTimer={stored.sleepTimerMinutes}
          sleepRemaining={sleepRemaining}
          onClose={() => setPlayerOpen(false)}
          onToggle={togglePlayback}
          onSeek={seekTo}
          onSkip={seekBy}
          onAdjacent={playAdjacent}
          onSpeed={changeSpeed}
          onVolume={changeVolume}
          onMute={toggleMute}
          onFavorite={() => toggleFavorite(activeLesson.id)}
          onShare={() => void shareLesson(activeLesson)}
          onAutoplay={(enabled) => commitStored((value) => ({ ...value, autoplay: enabled }))}
          onSleep={setSleepTimer}
          onKeyDown={handlePlayerKeyDown}
        />
      )}

      {installOpen && (
        <InstallDialog dialogRef={dialogRef} onClose={() => setInstallOpen(false)} />
      )}

      {confirmClearOpen && (
        <ConfirmDialog
          dialogRef={dialogRef}
          onCancel={() => setConfirmClearOpen(false)}
          onConfirm={() => {
            audioRef.current?.pause();
            if (audioRef.current) audioRef.current.currentTime = 0;
            setCurrentTime(0);
            setDuration(0);
            setActiveLessonId(null);
            setStored((value) => clearStoredProgress(value));
            setConfirmClearOpen(false);
            showToast('Tinglash tarixi tozalandi.');
          }}
        />
      )}

      {needRefresh && import.meta.env.PROD && (
        <div className="update-toast" role="status">
          <RefreshCw aria-hidden="true" />
          <span>Saytning yangi versiyasi tayyor.</span>
          <button type="button" onClick={() => void updateServiceWorker(true)}>Yangilash</button>
          <button type="button" onClick={() => setNeedRefresh(false)} aria-label="Yangilash xabarini yopish"><X /></button>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function BookMockup() {
  return (
    <div className="book-stage" data-mockup-target>
      <div className="book-shadow" />
      <div className="book" aria-hidden="true">
        <div className="book-pages"><i /><i /><i /></div>
        <div className="book-spine" />
        <img src={assetUrl('images/cover-optimized.webp')} width="1334" height="2048" alt="" />
        <div className="book-shine" />
      </div>
    </div>
  );
}

interface LessonCardProps {
  lesson: Lesson;
  progress?: PersistedState['progress'][string];
  favorite: boolean;
  active: boolean;
  playing: boolean;
  highlighted: boolean;
  onPlay: () => void;
  onFavorite: () => void;
  onShare: () => void;
}

function LessonCard({ lesson, progress, favorite, active, playing, highlighted, onPlay, onFavorite, onShare }: LessonCardProps) {
  const status = lessonStatus(progress);
  const percent = progress?.percent ?? 0;
  const [tab, setTab] = useState<'audio' | 'tarjima' | 'soz'>('audio');
  return (
    <article id={lesson.id} className={`lesson-card ${active ? 'active' : ''} ${highlighted ? 'highlighted' : ''}`}>
      <div className="lesson-topline">
        <span className="lesson-number">{String(lesson.number).padStart(2, '0')}</span>
        <div className="lesson-actions">
          <button className={favorite ? 'mini-icon active' : 'mini-icon'} type="button" onClick={onFavorite} aria-label={favorite ? `${lesson.number}-darsni sevimlilardan olib tashlash` : `${lesson.number}-darsni sevimlilarga qo‘shish`} aria-pressed={favorite}>
            <Heart fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
          <button className="mini-icon" type="button" onClick={onShare} aria-label={`${lesson.number}-dars havolasini ulashish`}><Share2 aria-hidden="true" /></button>
        </div>
      </div>
      <h3 lang="ar" dir="rtl" className="arabic-title">{lesson.titleArabic}</h3>
      {(lesson.words || lesson.translation) && (
        <div className="lesson-tabs-wrap">
          <div className="lesson-tabs" role="tablist" aria-label={`${lesson.number}-dars bo‘limlari`}>
            {([['audio', '🎧 Audio'], ['tarjima', '📖 Tarjima'], ['soz', '🗂 So‘z boyligi']] as const).map(([key, label]) => (
              <button key={key} type="button" role="tab" id={`${lesson.id}-tab-${key}`} aria-selected={tab === key} aria-controls={`${lesson.id}-panel`} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
          {tab !== 'audio' && (
            <div className="lesson-panel" role="tabpanel" id={`${lesson.id}-panel`} aria-labelledby={`${lesson.id}-tab-${tab}`}>
              {tab === 'tarjima' && lesson.translation && (
                <div className="tr-text">
                  {lesson.translation.paras.map((para, i) => <p key={i}>{para}</p>)}
                  <p className="tr-ibra"><strong>Ibrat:</strong> {lesson.translation.ibra}</p>
                </div>
              )}
              {tab === 'soz' && lesson.words && (
                <ul className="words-grid">
                  {lesson.words.map(([ar, uz]) => (
                    <li key={ar}><span lang="ar" dir="rtl" className="w-ar">{ar}</span><span className="w-uz">{uz}</span></li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
      <div className="lesson-meta">
        {lesson.isAvailable ? <span><Clock3 aria-hidden="true" /> {progress?.duration ? formatTime(progress.duration) : 'Davomiylik aniqlanadi'}</span> : <span className="unavailable"><CircleAlert aria-hidden="true" /> Audio hali joylanmagan</span>}
        {status === 'complete' && <span className="status complete"><Check aria-hidden="true" /> Tinglandi</span>}
        {status === 'progress' && <span className="status in-progress">Davom ettirish</span>}
      </div>
      <div className="lesson-progress" aria-label={`${lesson.number}-dars ${percent} foiz tinglangan`}>
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="lesson-bottom">
        <span className="percent-label">{percent ? `${percent}% tinglandi` : 'Boshlanmagan'}</span>
        <button className="card-play" type="button" onClick={onPlay} disabled={!lesson.isAvailable} aria-label={!lesson.isAvailable ? `${lesson.number}-dars audiosi hali mavjud emas` : playing ? `${lesson.number}-darsni pauza qilish` : `${lesson.number}-darsni tinglash`}>
          {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
      </div>
    </article>
  );
}

interface MiniPlayerProps {
  lesson: Lesson;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isLoading: boolean;
  speed: number;
  error: string | null;
  speedOpen: boolean;
  onToggle: () => void;
  onSeek: (value: number) => void;
  onBack: () => void;
  onNext: () => void;
  onOpen: () => void;
  onSpeed: () => void;
  onChangeSpeed: (speed: number) => void;
}

function MiniPlayer(props: MiniPlayerProps) {
  const slowerSpeed = getAdjacentSpeed(props.speed, -1);
  const fasterSpeed = getAdjacentSpeed(props.speed, 1);

  return (
    <aside className="mini-player" aria-label="Mini player">
      <div className="mini-progress" style={{ width: `${getProgressPercent(props.currentTime, props.duration)}%` }} />
      <div className="mini-inner">
        <button className="mini-track" type="button" onClick={props.onOpen} aria-label="To‘liq playerni ochish">
          <img src={assetUrl('images/cover-optimized.webp')} alt="" width="52" height="78" />
          <span><small>{props.lesson.number}-dars</small><strong lang="ar" dir="rtl">{props.lesson.titleArabic}</strong>{props.error && <em>{props.error}</em>}</span>
        </button>
        <div className="mini-time"><span>{formatTime(props.currentTime)}</span><input type="range" min="0" max={props.duration || 0} step="0.1" value={Math.min(props.currentTime, props.duration || 0)} onChange={(event) => props.onSeek(Number(event.target.value))} aria-label="Audio vaqti" aria-valuetext={`${formatTime(props.currentTime)} / ${formatTime(props.duration)}`} /><span>{formatTime(props.duration)}</span></div>
        <div className="mini-controls">
          <button type="button" onClick={props.onBack} aria-label="10 soniya orqaga"><Rewind /></button>
          <button className="mini-main-play" type="button" onClick={props.onToggle} aria-label={props.isPlaying ? 'Pauza' : 'Ijro etish'}>{props.isLoading ? <span className="spinner" /> : props.isPlaying ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
          <button type="button" onClick={props.onNext} aria-label="Keyingi dars"><ChevronRight /></button>
          <div className="mini-speed-stepper" role="group" aria-label="Tinglash tezligi">
            <button type="button" onClick={() => props.onChangeSpeed(slowerSpeed)} disabled={slowerSpeed === props.speed} aria-label="Audioni sekinlashtirish" title="Sekinlashtirish"><Minus /></button>
            <div className="speed-menu-wrap">
              <button className="speed-button" type="button" onClick={props.onSpeed} aria-expanded={props.speedOpen} aria-label={`Joriy tinglash tezligi: ${props.speed} karra`}>{props.speed}×</button>
              {props.speedOpen && <div className="speed-popover">{SPEEDS.map((speed) => <button type="button" className={speed === props.speed ? 'selected' : ''} onClick={() => props.onChangeSpeed(speed)} key={speed}>{speed}×</button>)}</div>}
            </div>
            <button type="button" onClick={() => props.onChangeSpeed(fasterSpeed)} disabled={fasterSpeed === props.speed} aria-label="Audioni tezlashtirish" title="Tezlashtirish"><Plus /></button>
          </div>
          <button type="button" onClick={props.onOpen} aria-label="To‘liq playerni ochish"><Expand /></button>
        </div>
      </div>
    </aside>
  );
}

interface PlayerDialogProps {
  dialogRef: React.MutableRefObject<HTMLDivElement | null>;
  lesson: Lesson;
  currentTime: number;
  duration: number;
  playing: boolean;
  loading: boolean;
  error: string | null;
  speed: number;
  volume: number;
  muted: boolean;
  favorite: boolean;
  autoplay: boolean;
  sleepTimer: number | 'lesson-end' | null;
  sleepRemaining: number | null;
  onClose: () => void;
  onToggle: () => void;
  onSeek: (value: number) => void;
  onSkip: (value: number) => void;
  onAdjacent: (direction: 1 | -1) => void;
  onSpeed: (speed: number) => void;
  onVolume: (event: ChangeEvent<HTMLInputElement>) => void;
  onMute: () => void;
  onFavorite: () => void;
  onShare: () => void;
  onAutoplay: (enabled: boolean) => void;
  onSleep: (value: number | 'lesson-end' | null) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}

function PlayerDialog(props: PlayerDialogProps) {
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const slowerSpeed = getAdjacentSpeed(props.speed, -1);
  const fasterSpeed = getAdjacentSpeed(props.speed, 1);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event: MouseEvent<HTMLDivElement>) => { if (event.target === event.currentTarget) props.onClose(); }}>
      <div className="player-dialog" ref={props.dialogRef} role="dialog" aria-modal="true" aria-labelledby="player-title" tabIndex={-1} onKeyDown={props.onKeyDown}>
        <div className="dialog-handle" />
        <div className="player-dialog-header">
          <button type="button" className="icon-button" onClick={props.onClose} aria-label="Playerni yopish"><ChevronDown /></button>
          <span>Hozir tinglanmoqda</span>
          <button type="button" className="icon-button" aria-label="Qo‘shimcha ma’lumot" onClick={() => setSleepMenuOpen((value) => !value)}><MoreHorizontal /></button>
        </div>
        <div className="player-content">
          <div className="player-cover-wrap"><img className="player-cover" src={assetUrl('images/cover-optimized.webp')} width="1334" height="2048" alt={bookInfo.coverAlt} /></div>
          <div className="player-details">
            <span className="player-lesson-number">{props.lesson.number}-dars</span>
            <h2 id="player-title" lang="ar" dir="rtl" className="arabic-title player-arabic">{props.lesson.titleArabic}</h2>
            <p>{bookInfo.shortTitle}</p>
          </div>
          {props.error && <div className="player-error" role="alert"><CircleAlert /> {props.error}</div>}
          <div className="main-scrubber">
            <input type="range" min="0" max={props.duration || 0} step="0.1" value={Math.min(props.currentTime, props.duration || 0)} onChange={(event) => props.onSeek(Number(event.target.value))} aria-label="Audio vaqti" aria-valuetext={`${formatTime(props.currentTime)} / ${formatTime(props.duration)}`} />
            <div><span>{formatTime(props.currentTime)}</span><span>-{formatTime(Math.max(0, props.duration - props.currentTime))}</span></div>
          </div>
          <div className="main-controls">
            <button type="button" onClick={() => props.onAdjacent(-1)} aria-label="Oldingi dars"><ChevronLeft /><span className="sr-only">Oldingi dars</span></button>
            <button type="button" onClick={() => props.onSkip(-10)} aria-label="10 soniya orqaga" className="skip-control"><Rewind /><span>10</span></button>
            <button type="button" onClick={props.onToggle} aria-label={props.playing ? 'Pauza' : 'Ijro etish'} className="main-play">{props.loading ? <span className="spinner" /> : props.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
            <button type="button" onClick={() => props.onSkip(10)} aria-label="10 soniya oldinga" className="skip-control"><Forward /><span>10</span></button>
            <button type="button" onClick={() => props.onAdjacent(1)} aria-label="Keyingi dars"><ChevronRight /><span className="sr-only">Keyingi dars</span></button>
          </div>
          <div className="player-settings">
            <div className="full-speed-setting">
              <span>Tinglash tezligi</span>
              <div className="full-speed-stepper" role="group" aria-label="Tinglash tezligini boshqarish">
                <button type="button" onClick={() => props.onSpeed(slowerSpeed)} disabled={slowerSpeed === props.speed} aria-label="Audioni sekinlashtirish"><Minus /><span>Sekinroq</span></button>
                <strong aria-live="polite">{props.speed}×</strong>
                <button type="button" onClick={() => props.onSpeed(fasterSpeed)} disabled={fasterSpeed === props.speed} aria-label="Audioni tezlashtirish"><Plus /><span>Tezroq</span></button>
              </div>
            </div>
            <div className="volume-control"><button type="button" onClick={props.onMute} aria-label={props.muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}>{props.muted ? <VolumeX /> : <Volume2 />}</button><input type="range" min="0" max="1" step="0.05" value={props.muted ? 0 : props.volume} onChange={props.onVolume} aria-label="Ovoz balandligi" /></div>
          </div>
          <div className="player-utility-row">
            <button type="button" className={props.favorite ? 'active' : ''} onClick={props.onFavorite} aria-pressed={props.favorite}><Heart fill={props.favorite ? 'currentColor' : 'none'} /> <span>Sevimli</span></button>
            <div className="sleep-wrap"><button type="button" className={props.sleepTimer ? 'active' : ''} onClick={() => setSleepMenuOpen((value) => !value)} aria-expanded={sleepMenuOpen}><Timer /> <span>{props.sleepRemaining != null ? formatCountdown(props.sleepRemaining) : props.sleepTimer === 'lesson-end' ? 'Dars oxiri' : 'Uyqu taymeri'}</span></button>{sleepMenuOpen && <SleepMenu value={props.sleepTimer} onChange={(value) => { props.onSleep(value); setSleepMenuOpen(false); }} />}</div>
            <button type="button" onClick={props.onShare}><Share2 /> <span>Ulashish</span></button>
          </div>
          <label className="autoplay-row"><span><strong>Keyingi darsni avtomatik boshlash</strong><small>Audio tugagach keyingi mavjud dars ijro etiladi.</small></span><input type="checkbox" checked={props.autoplay} onChange={(event) => props.onAutoplay(event.target.checked)} /><i aria-hidden="true" /></label>
        </div>
      </div>
    </div>
  );
}

function SleepMenu({ value, onChange }: { value: number | 'lesson-end' | null; onChange: (value: number | 'lesson-end' | null) => void }) {
  const options: Array<{ value: number | 'lesson-end' | null; label: string }> = [
    { value: 5, label: '5 daqiqa' }, { value: 10, label: '10 daqiqa' }, { value: 15, label: '15 daqiqa' },
    { value: 30, label: '30 daqiqa' }, { value: 'lesson-end', label: 'Dars tugaganda' }, { value: null, label: 'O‘chirish' },
  ];
  return <div className="sleep-menu" role="menu">{options.map((option) => <button type="button" role="menuitemradio" aria-checked={option.value === value} key={String(option.value)} onClick={() => onChange(option.value)}>{option.value === value && <Check />} {option.label}</button>)}</div>;
}

function InstallDialog({ dialogRef, onClose }: { dialogRef: React.MutableRefObject<HTMLDivElement | null>; onClose: () => void }) {
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="simple-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="install-dialog-title">
        <button className="dialog-close" type="button" onClick={onClose} aria-label="Oynani yopish"><X /></button>
        <div className="dialog-icon"><Smartphone /></div>
        <span className="kicker">Bosh ekranga qo‘shish</span>
        <h2 id="install-dialog-title">Juho Audio’ni ilova kabi oching</h2>
        {isIos ? (
          <ol className="install-steps"><li><span>1</span> Safari pastidagi <strong>Share</strong> tugmasini bosing.</li><li><span>2</span> <strong>“Add to Home Screen”</strong> bandini tanlang.</li><li><span>3</span> Yuqoridagi <strong>Add</strong> tugmasini bosing.</li></ol>
        ) : (
          <ol className="install-steps"><li><span>1</span> Brauzer menyusini oching.</li><li><span>2</span> <strong>“Ilovani o‘rnatish”</strong> yoki <strong>“Bosh ekranga qo‘shish”</strong> bandini tanlang.</li><li><span>3</span> O‘rnatishni tasdiqlang.</li></ol>
        )}
        <p className="dialog-note"><Info /> Agar ilova allaqachon o‘rnatilgan bo‘lsa, o‘rnatish bandi ko‘rinmasligi mumkin.</p>
        <button className="button button-primary full-button" type="button" onClick={onClose}>Tushunarli</button>
      </div>
    </div>
  );
}

function ConfirmDialog({ dialogRef, onCancel, onConfirm }: { dialogRef: React.MutableRefObject<HTMLDivElement | null>; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <div className="simple-dialog confirm-dialog" ref={dialogRef} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description">
        <div className="dialog-icon danger-icon"><Trash2 /></div>
        <h2 id="confirm-title">Tinglash tarixini tozalaysizmi?</h2>
        <p id="confirm-description">Barcha darslardagi saqlangan vaqt va tinglangan holat o‘chadi. Sevimlilar saqlanib qoladi.</p>
        <div className="confirm-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Bekor qilish</button><button className="button button-danger" type="button" onClick={onConfirm}>Ha, tozalash</button></div>
      </div>
    </div>
  );
}

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default App;
