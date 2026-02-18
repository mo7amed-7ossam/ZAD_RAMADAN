
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  DHIKR_LIST, 
  PRAYER_COLUMNS, 
  WORSHIP_COLUMNS, 
  TRACKING_COLUMNS, 
  SUNNAH_MAPPING,
  MORNING_ADHKAR_CONTENT,
  EVENING_ADHKAR_CONTENT,
  AdhkarContent
} from './constants';
import { DailyProgress, TableColumn } from './types';
import { getDailyInspiration } from './services/geminiService';
import { 
  Check, 
  RotateCcw, 
  Quote, 
  X, 
  Plus, 
  Star, 
  Sunrise, 
  Sun, 
  CloudSun, 
  Sunset, 
  MoonStar, 
  BookOpen, 
  Heart, 
  Sparkles, 
  Moon, 
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Trophy,
  SunMedium,
  Zap,
  Tent,
  Volume2,
  VolumeX
} from 'lucide-react';

const App: React.FC = () => {
  const getTodayString = () => new Date().toISOString().split('T')[0];

  const [currentDate, setCurrentDate] = useState(getTodayString());
  const [progress, setProgress] = useState<DailyProgress>({
    date: currentDate,
    dhikrCounts: {},
    checkpoints: {}
  });
  const [inspiration, setInspiration] = useState<string>('');
  const [loadingInspiration, setLoadingInspiration] = useState(false);
  
  const [activeDhikrId, setActiveDhikrId] = useState<number | null>(null);
  const [sessionCount, setSessionCount] = useState(0);

  const [activeAdhkarType, setActiveAdhkarType] = useState<'morning' | 'evening' | null>(null);
  const [adhkarIndex, setAdhkarIndex] = useState(0);
  const [adhkarCurrentRep, setAdhkarCurrentRep] = useState(0);
  const [tapEffect, setTapEffect] = useState(false);
  const [isMuted, setIsMuted] = useState(() => {
    const saved = localStorage.getItem('zad_muted');
    return saved ? JSON.parse(saved) : false;
  });

  const audioContextRef = useRef<AudioContext | null>(null);

  const ZAD_BROWN = "#412115";
  const ZAD_ORANGE = "#c36d28";

  // دالة لتوليد نقرة خفيفة جداً وغير مزعجة
  const playSound = (type: 'tick' | 'success' | 'complete') => {
    if (isMuted) return;

    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const gain = ctx.createGain();
      gain.connect(ctx.destination);

      const playClick = (freq: number, duration: number, volume: number) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.connect(gain);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      };

      if (type === 'tick') {
        playClick(600, 0.03, 0.05);
      } else if (type === 'success') {
        playClick(800, 0.05, 0.06);
        setTimeout(() => playClick(1000, 0.05, 0.06), 50);
      } else if (type === 'complete') {
        playClick(700, 0.08, 0.08);
        setTimeout(() => playClick(900, 0.08, 0.08), 80);
        setTimeout(() => playClick(1100, 0.08, 0.08), 160);
      }
    } catch (e) {
      console.warn("Audio Context error:", e);
    }
  };

  useEffect(() => {
    localStorage.setItem('zad_muted', JSON.stringify(isMuted));
  }, [isMuted]);

  useEffect(() => {
    const checkDateChange = setInterval(() => {
      const today = getTodayString();
      if (today !== currentDate) {
        setCurrentDate(today);
      }
    }, 60000); 

    return () => clearInterval(checkDateChange);
  }, [currentDate]);

  useEffect(() => {
    const saved = localStorage.getItem(`muhasaba_${currentDate}`);
    if (saved) {
      setProgress(JSON.parse(saved));
    } else {
      const initialProgress = {
        date: currentDate,
        dhikrCounts: {},
        checkpoints: {}
      };
      setProgress(initialProgress);
      localStorage.setItem(`muhasaba_${currentDate}`, JSON.stringify(initialProgress));
    }
  }, [currentDate]);

  useEffect(() => {
    const fetchInspiration = async () => {
      setLoadingInspiration(true);
      const msg = await getDailyInspiration();
      setInspiration(msg);
      setLoadingInspiration(false);
    };
    fetchInspiration();
  }, [currentDate]); 

  const updateProgress = useCallback((newProgress: DailyProgress) => {
    setProgress(newProgress);
    localStorage.setItem(`muhasaba_${newProgress.date}`, JSON.stringify(newProgress));
  }, []);

  const openDhikrModal = (id: number) => {
    setActiveDhikrId(id);
    setSessionCount(0);
  };

  const saveAndCloseModal = () => {
    if (activeDhikrId !== null) {
      const currentDailyTotal = progress.dhikrCounts[activeDhikrId] || 0;
      updateProgress({
        ...progress,
        dhikrCounts: { 
          ...progress.dhikrCounts, 
          [activeDhikrId]: currentDailyTotal + sessionCount 
        }
      });
    }
    setActiveDhikrId(null);
    setSessionCount(0);
  };

  const resetDhikrTotal = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if(confirm('هل تريد تصفير عداد هذا اليوم؟')) {
      updateProgress({
        ...progress,
        dhikrCounts: { ...progress.dhikrCounts, [id]: 0 }
      });
    }
  };

  const toggleCheckpoint = (col: string) => {
    if (col === TableColumn.MorningAdhkar) {
      setActiveAdhkarType('morning');
      setAdhkarIndex(0);
      setAdhkarCurrentRep(0);
      return;
    }
    if (col === TableColumn.EveningAdhkar) {
      setActiveAdhkarType('evening');
      setAdhkarIndex(0);
      setAdhkarCurrentRep(0);
      return;
    }

    const newValue = !progress.checkpoints[col];
    if (newValue) playSound('success');

    updateProgress({
      ...progress,
      checkpoints: { ...progress.checkpoints, [col]: newValue }
    });
  };

  const handleAdhkarRepClick = () => {
    const content = activeAdhkarType === 'morning' ? MORNING_ADHKAR_CONTENT : EVENING_ADHKAR_CONTENT;
    const currentItem = content[adhkarIndex];

    setTapEffect(true);
    setTimeout(() => setTapEffect(false), 150);

    if (adhkarCurrentRep + 1 < currentItem.count) {
      playSound('tick');
      setAdhkarCurrentRep(prev => prev + 1);
    } else {
      playSound('success');
      if (adhkarIndex + 1 < content.length) {
        setAdhkarIndex(prev => prev + 1);
        setAdhkarCurrentRep(0);
      } else {
        playSound('complete');
        const col = activeAdhkarType === 'morning' ? TableColumn.MorningAdhkar : TableColumn.EveningAdhkar;
        updateProgress({
          ...progress,
          checkpoints: { ...progress.checkpoints, [col]: true }
        });
        setActiveAdhkarType(null);
      }
    }
  };

  const getIconForColumn = (col: string, size: string = "w-5 h-5") => {
    switch (col) {
      case TableColumn.Fajr: return <Sunrise className={size} />;
      case TableColumn.DuhaPrayer: return <SunMedium className={size} />;
      case TableColumn.Dhuhr: return <Sun className={size} />;
      case TableColumn.Asr: return <CloudSun className={size} />;
      case TableColumn.Maghrib: return <Sunset className={size} />;
      case TableColumn.Isha: return <MoonStar className={size} />;
      case TableColumn.MorningAdhkar: return <Sunrise className={size} />;
      case TableColumn.EveningAdhkar: return <Moon className={size} />;
      case TableColumn.QuranProgress: return <BookOpen className={size} />;
      case TableColumn.VisitsFamilyTies: return <Heart className={size} />;
      case TableColumn.SunnahPrayers: return <Star className={size} />;
      case TableColumn.NightPrayer: return <Tent className={size} />;
      case TableColumn.Tahajjud: return <Moon className={size} />;
      default: return <Check className={size} strokeWidth={3} />;
    }
  };

  const activeDhikr = DHIKR_LIST.find(d => d.id === activeDhikrId);
  const currentAdhkarList = activeAdhkarType === 'morning' ? MORNING_ADHKAR_CONTENT : EVENING_ADHKAR_CONTENT;
  const currentAdhkarItem = currentAdhkarList[adhkarIndex];

  return (
    <div className="min-h-screen pb-24 selection:bg-[#c36d28]/20 selection:text-[#412115]">
      {/* Header */}
      <header style={{ backgroundColor: ZAD_BROWN }} className="text-white pt-10 pb-16 px-6 relative overflow-hidden shadow-2xl border-b-4 border-[#c36d28]/30">
        <div className="absolute top-4 left-6 opacity-20 lantern-animation">
           <Zap style={{ color: ZAD_ORANGE }} className="w-12 h-12 rotate-180" />
        </div>
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className="absolute top-6 right-6 p-3 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all z-20"
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <h1 className="text-5xl md:text-6xl font-black dhikr-font tracking-tight mb-2">زاد</h1>
          <div className="flex items-center justify-center gap-2 mb-4">
             <Star style={{ color: ZAD_ORANGE }} className="w-3 h-3 fill-current" />
             <h2 className="text-lg md:text-xl font-bold dhikr-font opacity-80 tracking-widest">مُحاسبة رمضانية</h2>
             <Star style={{ color: ZAD_ORANGE }} className="w-3 h-3 fill-current" />
          </div>
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10 backdrop-blur-sm text-[10px] font-bold opacity-60 uppercase tracking-widest tabular-nums">
             {currentDate}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-[-2rem] space-y-12 relative z-20">
        {/* Inspiration */}
        {inspiration && (
          <section className="bg-white/95 backdrop-blur-md rounded-[2.5rem] border border-orange-100 shadow-xl p-6 flex flex-col sm:flex-row items-center gap-5 transition-all hover:shadow-2xl">
            <div style={{ backgroundColor: ZAD_ORANGE }} className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <p style={{ color: ZAD_BROWN }} className="text-lg md:text-xl dhikr-font font-semibold leading-relaxed text-center sm:text-right">
              {loadingInspiration ? 'يُهديكم زاد نصيحة...' : inspiration}
            </p>
          </section>
        )}

        {/* 1. الصلوات والسنن الرواتب - التصميم المطور */}
        <section>
          <div className="flex items-center gap-3 mb-6 border-b border-slate-200/50 pb-4">
            <div style={{ backgroundColor: ZAD_BROWN }} className="w-2 h-6 rounded-full"></div>
            <h2 className="text-xl font-black text-[#412115] dhikr-font">الصلوات والسنن الرواتب</h2>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 items-stretch">
            {PRAYER_COLUMNS.map((prayer) => {
              const sunnah = SUNNAH_MAPPING[prayer];
              const isPrayerChecked = !!progress.checkpoints[prayer];
              const isDuha = prayer === TableColumn.DuhaPrayer;
              
              return (
                <div key={prayer} className="flex flex-col h-full bg-white rounded-[1.8rem] sm:rounded-[2.2rem] border border-slate-200/60 shadow-sm overflow-hidden transition-all hover:shadow-md hover:-translate-y-1">
                  {/* قسم الفرض */}
                  <button
                    onClick={() => toggleCheckpoint(prayer)}
                    className={`relative w-full p-4 sm:p-5 flex flex-col items-center gap-2 sm:gap-3 transition-all duration-300 flex-shrink-0 ${
                      isPrayerChecked ? 'text-white' : 'bg-white text-slate-500 hover:bg-orange-50/20'
                    }`}
                    style={isPrayerChecked ? { backgroundColor: isDuha ? ZAD_ORANGE : ZAD_BROWN } : {}}
                  >
                    <div className={`${isPrayerChecked ? 'animate-prayer-complete' : ''}`} style={isPrayerChecked ? { color: 'white' } : { color: isDuha ? ZAD_ORANGE : ZAD_BROWN }}>
                      {getIconForColumn(prayer, "w-7 h-7 sm:w-8 sm:h-8")}
                    </div>
                    <span className="text-xs sm:text-sm font-black dhikr-font tracking-tight text-center leading-tight">
                      {prayer.replace("صلاة ", "")}
                    </span>
                    {isPrayerChecked && <div className="absolute top-2 right-2 bg-white/20 p-1 rounded-full"><Check className="w-2 h-2 text-white" /></div>}
                  </button>

                  {/* قسم السنن الموحد */}
                  <div className="flex-1 p-2 sm:p-3 bg-slate-50/50 flex flex-col gap-2 justify-center min-h-[105px] sm:min-h-[125px]">
                    {sunnah ? (
                      <div className="space-y-1.5 sm:space-y-2 h-full flex flex-col">
                        {/* قبلية */}
                        <div className="flex-1 min-h-[40px]">
                          {sunnah.before ? (
                            <button 
                              onClick={() => toggleCheckpoint(`${prayer}_sunnah_before`)}
                              className={`w-full h-full flex flex-col items-center justify-center p-1 rounded-xl sm:rounded-[1.2rem] border transition-all ${
                                progress.checkpoints[`${prayer}_sunnah_before`] 
                                ? 'bg-orange-600 text-white border-transparent' 
                                : 'bg-white border-slate-100 text-slate-400 hover:border-orange-200'
                              }`}
                            >
                              <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tighter opacity-60">قبلية</span>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] sm:text-xs font-black tabular-nums">{sunnah.before}</span>
                                <Star className={`w-2 h-2 sm:w-2.5 sm:h-2.5 ${progress.checkpoints[`${prayer}_sunnah_before`] ? 'fill-current' : 'opacity-20'}`} />
                              </div>
                            </button>
                          ) : <div className="h-full flex items-center justify-center opacity-10 text-[8px]">—</div>}
                        </div>
                        
                        {/* بعدية */}
                        <div className="flex-1 min-h-[40px]">
                          {sunnah.after ? (
                            <button 
                              onClick={() => toggleCheckpoint(`${prayer}_sunnah_after`)}
                              className={`w-full h-full flex flex-col items-center justify-center p-1 rounded-xl sm:rounded-[1.2rem] border transition-all ${
                                progress.checkpoints[`${prayer}_sunnah_after`] 
                                ? 'bg-orange-600 text-white border-transparent' 
                                : 'bg-white border-slate-100 text-slate-400 hover:border-orange-200'
                              }`}
                            >
                              <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tighter opacity-60">بعدية</span>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] sm:text-xs font-black tabular-nums">{sunnah.after}</span>
                                <Star className={`w-2 h-2 sm:w-2.5 sm:h-2.5 ${progress.checkpoints[`${prayer}_sunnah_after`] ? 'fill-current' : 'opacity-20'}`} />
                              </div>
                            </button>
                          ) : <div className="h-full flex items-center justify-center opacity-10 text-[8px]">—</div>}
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-center px-1">
                        <div className="w-1.5 h-1.5 bg-slate-200 rounded-full mb-1"></div>
                        <span className="text-[9px] sm:text-[10px] text-slate-300 dhikr-font italic leading-tight">
                          {isDuha ? "سنة" : "فرض"}
                        </span>
                        <div className="w-1.5 h-1.5 bg-slate-200 rounded-full mt-1"></div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. الطاعات */}
        <section>
          <div className="flex items-center gap-3 mb-6 border-b border-slate-200/50 pb-4">
            <div style={{ backgroundColor: ZAD_ORANGE }} className="w-2 h-6 rounded-full"></div>
            <h2 className="text-xl font-black text-[#412115] dhikr-font">طاعات الشهر الفضيل</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {WORSHIP_COLUMNS.map((col) => {
              const isChecked = !!progress.checkpoints[col];
              return (
                <button
                  key={col}
                  onClick={() => toggleCheckpoint(col)}
                  className={`flex items-center gap-5 p-5 rounded-[2.2rem] border transition-all ${isChecked ? 'bg-orange-50/50 border-orange-200 shadow-sm' : 'bg-white border-slate-100 hover:shadow-md'}`}
                >
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${isChecked ? 'bg-orange-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400'}`}>
                    {getIconForColumn(col, "w-6 h-6")}
                  </div>
                  <span className={`flex-1 text-right text-base font-black dhikr-font ${isChecked ? 'text-orange-950' : 'text-slate-700'}`}>{col}</span>
                  {isChecked && <div className="bg-orange-600 p-1.5 rounded-full"><Check className="w-3 h-3 text-white" /></div>}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. الأذكار */}
        <section>
          <div className="flex items-center gap-3 mb-6 border-b border-slate-200/50 pb-4">
            <div style={{ backgroundColor: ZAD_BROWN }} className="w-2 h-6 rounded-full"></div>
            <h2 className="text-xl font-black text-[#412115] dhikr-font">أوراد الذاكرين</h2>
          </div>
          <div className="space-y-4">
            {DHIKR_LIST.map((dhikr) => {
              const dailyTotal = progress.dhikrCounts[dhikr.id] || 0;
              const isCompleted = dailyTotal >= dhikr.target;
              return (
                <div key={dhikr.id} onClick={() => openDhikrModal(dhikr.id)} className={`cursor-pointer bg-white rounded-[2.5rem] border p-6 sm:p-7 flex flex-col md:flex-row items-center gap-5 sm:gap-7 transition-all hover:shadow-xl ${isCompleted ? 'border-orange-300 bg-orange-50/10' : 'border-slate-100'}`}>
                  <div className="flex-1 w-full text-right">
                    <div className="flex items-start gap-4 sm:gap-5 mb-4 justify-start">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-orange-50 text-orange-600 text-sm font-black tabular-nums">
                         {String(dhikr.id).padStart(2, '0')}
                      </div>
                      <p className={`dhikr-font text-lg md:text-xl flex-1 leading-relaxed ${isCompleted ? 'text-orange-950 font-bold' : 'text-[#412115]'}`}>{dhikr.text}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full transition-all duration-1000" style={{ width: `${Math.min((dailyTotal / dhikr.target) * 100, 100)}%`, backgroundColor: isCompleted ? ZAD_ORANGE : ZAD_BROWN }} />
                      </div>
                      <div className="text-left min-w-[70px]">
                        <span className="text-xl font-black tabular-nums">{dailyTotal}</span>
                        <span className="text-[10px] text-slate-400 font-bold ml-1">/{dhikr.target}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end md:self-center">
                    <button onClick={(e) => resetDhikrTotal(e, dhikr.id)} className="p-3 text-slate-200 hover:text-red-500"><RotateCcw className="w-5 h-5" /></button>
                    <div style={{ backgroundColor: isCompleted ? ZAD_ORANGE : ZAD_BROWN }} className="w-16 h-16 rounded-[1.8rem] shadow-lg flex items-center justify-center text-white"><Plus className="w-8 h-8" /></div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Adhkar Modal */}
      {activeAdhkarType !== null && currentAdhkarItem && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
          <div style={{ backgroundColor: ZAD_BROWN + 'F5' }} className="absolute inset-0 backdrop-blur-2xl" onClick={() => setActiveAdhkarType(null)}></div>
          <div className="relative bg-[#fffdfa] w-full max-w-4xl h-[95dvh] sm:h-auto sm:max-h-[92vh] rounded-t-[2.5rem] sm:rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-24 duration-500">
            <div className="flex items-center justify-between px-6 sm:px-12 py-5 border-b border-orange-50 bg-[#fdfcfb] flex-shrink-0">
               <div className="flex items-center gap-4">
                  <div style={{ backgroundColor: ZAD_ORANGE + '15', color: ZAD_ORANGE }} className="p-3 rounded-2xl shadow-sm">
                    {activeAdhkarType === 'morning' ? <Sunrise className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
                  </div>
                  <div className="text-right">
                    <h2 className="text-lg sm:text-xl font-black dhikr-font leading-none">{activeAdhkarType === 'morning' ? 'أذكار الصباح' : 'أذكار المساء'}</h2>
                    <p className="text-[10px] font-black uppercase text-orange-600 tracking-widest mt-1">الذكر {adhkarIndex + 1} من {currentAdhkarList.length}</p>
                  </div>
               </div>
               <button onClick={() => setActiveAdhkarType(null)} className="p-3 text-slate-300 hover:text-slate-600 rounded-full transition-all"><X className="w-7 h-7" /></button>
            </div>
            <div className={`flex-1 flex flex-col items-center justify-center p-6 sm:p-12 text-center cursor-pointer select-none overflow-y-auto no-scrollbar transition-colors ${tapEffect ? 'bg-orange-50/30' : ''}`} onClick={handleAdhkarRepClick}>
              <div className="w-full max-w-2xl mx-auto space-y-8">
                {currentAdhkarItem.title && <div className="inline-block px-6 py-1.5 bg-orange-100/50 text-orange-700 text-xs sm:text-base font-black rounded-full dhikr-font">{currentAdhkarItem.title}</div>}
                <p className={`dhikr-font text-xl sm:text-3xl md:text-4xl font-medium text-[#412115] leading-relaxed transition-all ${tapEffect ? 'scale-[1.02]' : 'scale-100'}`}>{currentAdhkarItem.text}</p>
                {currentAdhkarItem.reward && <div className="p-5 sm:p-8 rounded-[2rem] bg-orange-50/20 border border-orange-100/30 text-right flex items-start gap-4">
                  <Trophy className="w-5 h-5 text-orange-600 flex-shrink-0 mt-1" />
                  <p className="text-xs sm:text-base leading-relaxed dhikr-font italic opacity-90">{currentAdhkarItem.reward}</p>
                </div>}
              </div>
              <div className="relative mt-12 mb-4">
                <div className={`w-36 h-36 sm:w-56 sm:h-56 rounded-full flex flex-col items-center justify-center border-[8px] sm:border-[12px] shadow-2xl text-white transition-all ${adhkarCurrentRep + 1 === currentAdhkarItem.count ? 'bg-[#c36d28]' : 'bg-[#412115]'}`} style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                   <span className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">المتبقي</span>
                   <span className="text-6xl sm:text-9xl font-black tabular-nums leading-none">{currentAdhkarItem.count - adhkarCurrentRep}</span>
                </div>
                {tapEffect && <div className="absolute inset-0 bg-white/20 rounded-full animate-ping scale-125"></div>}
              </div>
            </div>
            <div className="px-6 sm:px-12 py-6 bg-[#fafafa] border-t border-slate-100 flex items-center justify-between gap-4">
              <button disabled={adhkarIndex === 0} onClick={(e) => { e.stopPropagation(); if (adhkarIndex > 0) { setAdhkarIndex(idx => idx - 1); setAdhkarCurrentRep(0); }}} className={`flex items-center gap-2 p-4 rounded-2xl font-black text-sm transition-all ${adhkarIndex === 0 ? 'text-slate-200' : 'text-slate-400 hover:bg-white hover:text-orange-950'}`}>
                <ChevronRight className="w-6 h-6" /> <span className="hidden sm:inline">السابق</span>
              </button>
              <div className="flex gap-1.5 overflow-hidden max-w-[40%]">
                {currentAdhkarList.map((_, i) => <div key={i} className={`h-2 rounded-full transition-all duration-500 ${i === adhkarIndex ? 'w-10 bg-[#412115]' : 'w-2 bg-slate-200'}`} />)}
              </div>
              <button onClick={(e) => { e.stopPropagation(); if (adhkarIndex < currentAdhkarList.length - 1) { setAdhkarIndex(idx => idx + 1); setAdhkarCurrentRep(0); } else { handleAdhkarRepClick(); }}} className="flex items-center gap-2 bg-[#412115] text-white px-6 sm:px-10 py-4 rounded-[2rem] font-black text-sm sm:text-lg shadow-xl active:scale-95 transition-all">
                <span>{adhkarIndex === currentAdhkarList.length - 1 ? 'إتمام' : 'التالي'}</span> <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dhikr Counter Modal */}
      {activeDhikrId !== null && activeDhikr && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div style={{ backgroundColor: ZAD_BROWN + 'E6' }} className="absolute inset-0 backdrop-blur-2xl" onClick={saveAndCloseModal}></div>
          <div className="relative bg-white w-full max-w-xl h-[85dvh] sm:h-auto sm:max-h-[90vh] rounded-t-[3rem] sm:rounded-[4rem] shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-32 duration-500">
            <div className="p-6 text-center border-b border-slate-50 relative bg-[#fdfcfb]">
              <button onClick={saveAndCloseModal} className="absolute top-6 left-6 p-3 text-slate-300 hover:bg-slate-50 rounded-full transition-all"><X className="w-7 h-7" /></button>
              <p className="text-[10px] text-orange-600 font-black uppercase tracking-[0.4em] mb-4 dhikr-font">خلوة الذاكرين</p>
              <h2 className="dhikr-font text-lg sm:text-2xl font-bold text-[#412115] px-10 leading-tight">{activeDhikr.text}</h2>
            </div>
            <div className="p-8 flex-1 flex flex-col items-center justify-center bg-white overflow-hidden">
              <div className="text-8xl sm:text-[10rem] font-black mb-10 tabular-nums text-[#412115] tracking-tighter leading-none">{sessionCount}</div>
              <button onClick={() => { setSessionCount(prev => prev + 1); playSound('tick'); }} className="w-48 h-48 sm:w-64 sm:h-64 bg-[#412115] text-white rounded-[3rem] sm:rounded-[4rem] flex items-center justify-center shadow-2xl active:scale-90 transition-all border-[15px] border-white/5 group relative">
                <div className="absolute inset-0 bg-white/5 scale-0 group-active:scale-150 transition-transform duration-500 rounded-full"></div>
                <span className="text-3xl sm:text-4xl font-black uppercase tracking-widest dhikr-font">سبّح</span>
              </button>
              <div className="mt-12 flex gap-4 w-full max-w-xs">
                 <div className="flex-1 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                    <p className="text-[10px] text-slate-400 font-bold mb-1 uppercase tracking-widest dhikr-font">اليوم</p>
                    <p className="font-black text-xl text-slate-700 tabular-nums">{progress.dhikrCounts[activeDhikrId] || 0}</p>
                 </div>
                 <div className="flex-1 p-4 bg-orange-50/50 rounded-2xl border border-orange-100 text-center">
                    <p className="text-[10px] text-orange-600 font-bold mb-1 uppercase tracking-widest dhikr-font">المجموع</p>
                    <p className="font-black text-xl text-[#412115] tabular-nums">{(progress.dhikrCounts[activeDhikrId] || 0) + sessionCount}</p>
                 </div>
              </div>
            </div>
            <div className="p-6 sm:p-10 bg-[#fafafa] border-t border-slate-50 flex gap-4">
              <button onClick={() => setSessionCount(0)} className="p-5 text-slate-200 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all"><RotateCcw className="w-7 h-7" /></button>
              <button onClick={saveAndCloseModal} className="flex-1 py-5 bg-[#412115] text-white font-black text-lg rounded-[1.8rem] shadow-xl transition-all active:scale-95 dhikr-font">حفظ الورد</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
