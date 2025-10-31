import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { generateScript, generateSpeech, analyzeSentence, fetchLessonsFromSheet, fetchOptionsFromSheet } from './services/geminiService';
import { fetchUsers, addUser, addHistory, fetchHistoryForUser } from './services/sheetService';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { FeedbackStatus, Level, AnalysisResult, Duration, Option, Lesson, User, HistoryEntry } from './types';

import Header from './components/Header';
import Controls from './components/Controls';
import LoadingSpinner from './components/LoadingSpinner';
import CustomizationControls from './components/CustomizationControls';
import WordInput from './components/WordInput';
import AnalysisDisplay from './components/AnalysisDisplay';
import ScriptModal from './components/ScriptModal';
import ScoreDisplay from './components/ScoreDisplay';
import PronunciationPractice from './components/PronunciationPractice';
import LessonPicker from './components/LessonPicker';
import UserProfileModal from './components/UserProfileModal';
import HistoryDisplay from './components/HistoryDisplay';
import SettingsModal, { AppSettings } from './components/SettingsModal';


interface CustomizationOptions {
    levels: Option[];
    durations: Option[];
    voices: Option[];
    types: Option[];
    topics: Option[];
}

interface CustomizationAPIData {
    levels: string[];
    types: string[];
    topics: string[];
}

const STATIC_OPTIONS = {
    durations: [
        { value: 'Ngắn', label: 'Ngắn (2-3 câu)' },
        { value: 'Trung bình', label: 'Trung bình (4-5 câu)' },
        { value: 'Dài', label: 'Dài (6-8 câu)' },
    ],
    voices: [
        { value: 'Kore', label: 'Giọng Nữ 1 (Kore)' },
        { value: 'Puck', label: 'Giọng Nam 1 (Puck)' },
        { value: 'Zephyr', label: 'Giọng Nữ 2 (Zephyr)' },
        { value: 'Charon', label: 'Giọng Nam 2 (Charon)' },
    ],
};

const DEFAULT_SETTINGS: AppSettings = {
    autoplayOnStart: true,
    repeatCount: 5,
    repeatDelay: 1,
};


const App: React.FC = () => {
    // Content and State
    const [script, setScript] = useState<string[]>([]);
    const [currentSentenceIndex, setCurrentSentenceIndex] = useState<number>(0);
    const [userWords, setUserWords] = useState<string[]>([]);
    const [feedback, setFeedback] = useState<FeedbackStatus>(FeedbackStatus.IDLE);
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
    const [score, setScore] = useState<{ correct: number; total: number } | null>(null);
    const [audioCache, setAudioCache] = useState<Record<number, string>>({});
    const [currentLessonTitle, setCurrentLessonTitle] = useState<string>('');
    const [correctIndices, setCorrectIndices] = useState<Set<number>>(new Set());
    const justLoadedLesson = useRef(false);


    // UI/UX State
    const [isGenerating, setIsGenerating] = useState<boolean>(false);
    const [generationProgress, setGenerationProgress] = useState<string | null>(null);
    const [isChecking, setIsChecking] = useState<boolean>(false);
    const [isFetchingAudio, setIsFetchingAudio] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [activeWordIndex, setActiveWordIndex] = useState<number>(0);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [isUserProfileModalOpen, setIsUserProfileModalOpen] = useState<boolean>(false);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
    const [wantsAnalysis, setWantsAnalysis] = useState<boolean>(false);
    const [isFullscreen, setIsFullscreen] = useState<boolean>(false);


    // Settings State
    const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

    // Customization State
    const [level, setLevel] = useState<Level>('Trung cấp');
    const [listeningType, setListeningType] = useState<string>('Hội thoại hàng ngày');
    const [topic, setTopic] = useState<string>('Chủ đề ngẫu nhiên');
    const [duration, setDuration] = useState<Duration>(STATIC_OPTIONS.durations[1].value as Duration);
    const [voice, setVoice] = useState<string>(STATIC_OPTIONS.voices[0].value);
    const [customizationApiData, setCustomizationApiData] = useState<CustomizationAPIData>({ levels: [], types: [], topics: [] });
    const [isFetchingOptions, setIsFetchingOptions] = useState<boolean>(true);
    
    // View Mode and Lessons State
    const [viewMode, setViewMode] = useState<'custom' | 'lessons' | 'history'>('custom');
    const [lessons, setLessons] = useState<Lesson[]>([]);
    const [isFetchingLessons, setIsFetchingLessons] = useState<boolean>(true);
    const [lessonFetchError, setLessonFetchError] = useState<string | null>(null);
    const [lessonFilters, setLessonFilters] = useState({ level: 'all', type: 'all', topic: 'all' });

    // User and History State
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [isFetchingUsers, setIsFetchingUsers] = useState<boolean>(true);
    const [isFetchingHistory, setIsFetchingHistory] = useState<boolean>(false);


    const { play, pause, resume, stopAudio, playbackState } = useAudioPlayer();

    const currentSentence = useMemo(() => script[currentSentenceIndex] || '', [script, currentSentenceIndex]);
    const sentenceWords = useMemo(() => currentSentence.trim().split(/\s+/).filter(Boolean), [currentSentence]);

    const customizationOptions = useMemo((): CustomizationOptions => {
        // If API data from 'options' sheet is not loaded yet, provide minimal defaults to prevent crashing.
        if (customizationApiData.levels.length === 0 && customizationApiData.types.length === 0 && customizationApiData.topics.length === 0) {
            return {
                levels: [{ value: 'Trung cấp', label: 'Trung cấp' }],
                types: [{ value: 'Hội thoại hàng ngày', label: 'Hội thoại hàng ngày' }],
                topics: [{ value: 'Chủ đề ngẫu nhiên', label: 'Chủ đề ngẫu nhiên' }],
                durations: STATIC_OPTIONS.durations,
                voices: STATIC_OPTIONS.voices,
            };
        }
        
        return {
            levels: customizationApiData.levels.map(v => ({ value: v, label: v })),
            types: customizationApiData.types.map(v => ({ value: v, label: v })),
            topics: customizationApiData.topics.map(v => ({ value: v, label: v })),
            durations: STATIC_OPTIONS.durations,
            voices: STATIC_OPTIONS.voices,
        };
    }, [customizationApiData]);

    // Load settings from localStorage on mount
    useEffect(() => {
        try {
            const savedSettings = localStorage.getItem('dictationAppSettings');
            if (savedSettings) {
                setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) });
            }
        } catch (e) {
            console.error("Failed to load settings from localStorage", e);
        }
    }, []);

    // Save settings to localStorage when they change
    const handleSaveSettings = (newSettings: AppSettings) => {
        setSettings(newSettings);
        try {
            localStorage.setItem('dictationAppSettings', JSON.stringify(newSettings));
        } catch(e) {
            console.error("Failed to save settings to localStorage", e);
        }
    };

    // Fullscreen handler
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, []);

    const handleToggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
    };

    // Fetch users and check local storage on mount
    useEffect(() => {
        const initializeApp = async () => {
            setIsFetchingUsers(true);
            try {
                const fetchedUsers = await fetchUsers();
                setUsers(fetchedUsers);

                const savedUserJSON = localStorage.getItem('dictationAppUser');
                if (savedUserJSON) {
                    const user = JSON.parse(savedUserJSON) as User;
                     if (fetchedUsers.some(u => u.id === user.id)) {
                        setCurrentUser(user);
                    } else {
                        localStorage.removeItem('dictationAppUser');
                    }
                }
            } catch (err) {
                setError("Không thể tải dữ liệu người dùng. Bạn đang dùng ở chế độ khách.");
            } finally {
                setIsFetchingUsers(false);
            }
        };
        initializeApp();
    }, []);

    // Fetch user history when current user changes
    useEffect(() => {
        const loadHistory = async () => {
            if (currentUser) {
                setIsFetchingHistory(true);
                try {
                    const userHistory = await fetchHistoryForUser(currentUser.id);
                    setHistory(userHistory);
                } catch (err) {
                    setError("Không thể tải lịch sử học tập.");
                } finally {
                    setIsFetchingHistory(false);
                }
            } else {
                setHistory([]); // Clear history if user logs out
            }
        };
        loadHistory();
    }, [currentUser]);

    // Fetch customization options from 'options' sheet on mount
    useEffect(() => {
        const loadOptions = async () => {
            setIsFetchingOptions(true);
            try {
                const fetchedOptions = await fetchOptionsFromSheet();
                setCustomizationApiData(fetchedOptions);

                // Set default customization options based on fetched options
                if (fetchedOptions.levels.length > 0 && !fetchedOptions.levels.includes(level)) {
                    setLevel(fetchedOptions.levels[0] as Level);
                }
                if (fetchedOptions.types.length > 0 && !fetchedOptions.types.includes(listeningType)) {
                    setListeningType(fetchedOptions.types[0]);
                }
                if (fetchedOptions.topics.length > 0 && !fetchedOptions.topics.includes(topic)) {
                    setTopic(fetchedOptions.topics[0]);
                }
            } catch (err: any) {
                setError(err.message || "Không thể tải các tùy chọn tạo bài học.");
            } finally {
                setIsFetchingOptions(false);
            }
        };
        loadOptions();
    }, []);

    // Fetch lessons on component mount
    useEffect(() => {
        const loadLessons = async () => {
            try {
                const fetchedLessons = await fetchLessonsFromSheet();
                setLessons(fetchedLessons);
            } catch (err: any) {
                setLessonFetchError(err.message || 'An unknown error occurred while fetching lessons.');
            } finally {
                setIsFetchingLessons(false);
            }
        };
        loadLessons();
    }, []);

    const handlePlayCurrentSentence = useCallback(async () => {
        if (isFetchingAudio) return;
        if (playbackState === 'PLAYING') {
            pause();
            return;
        }
        if (playbackState === 'PAUSED') {
            resume();
            return;
        }
        let audioToPlay = audioCache[currentSentenceIndex];
        if (!audioToPlay) {
            setIsFetchingAudio(true);
            try {
                const audioB64 = await generateSpeech(currentSentence, voice);
                setAudioCache(prev => ({ ...prev, [currentSentenceIndex]: audioB64 }));
                audioToPlay = audioB64;
            } catch (err: any) {
                setError(err.message || "Không thể tạo âm thanh cho câu này.");
            } finally {
                setIsFetchingAudio(false);
            }
        }
        if (audioToPlay) play(audioToPlay, settings.repeatCount, settings.repeatDelay);
    }, [isFetchingAudio, playbackState, audioCache, currentSentenceIndex, currentSentence, voice, play, pause, resume, settings]);

    // Autoplay on new lesson
    useEffect(() => {
        if (script.length > 0 && justLoadedLesson.current && settings.autoplayOnStart) {
            handlePlayCurrentSentence();
            justLoadedLesson.current = false;
        }
    }, [script, settings.autoplayOnStart, handlePlayCurrentSentence]);

    // Effect to reset UI state when the sentence changes
    useEffect(() => {
        if (script.length > 0) {
            setError(null);
            setFeedback(FeedbackStatus.IDLE);
            setAnalysis(null);
            setScore(null);
            setCorrectIndices(new Set());
            stopAudio();
            
            const words = script[currentSentenceIndex].trim().split(/\s+/).filter(Boolean);
            setUserWords(Array(words.length).fill(''));
            setActiveWordIndex(0);
        }
    }, [currentSentenceIndex, script, stopAudio]);

    const handleSelectUser = (user: User) => {
        setCurrentUser(user);
        localStorage.setItem('dictationAppUser', JSON.stringify(user));
        setIsUserProfileModalOpen(false);
    };

    const handleCreateUser = async (name: string) => {
        try {
            const newUser = await addUser(name);
            setUsers([...users, newUser]);
            handleSelectUser(newUser);
            return true;
        } catch (error) {
            setError("Không thể tạo người dùng mới.");
            return false;
        }
    };

    const handleUseAnonymous = () => {
        setCurrentUser(null);
        localStorage.removeItem('dictationAppUser');
        setIsUserProfileModalOpen(false);
    };


    const handleGenerateScript = useCallback(async () => {
        setIsGenerating(true);
        setGenerationProgress('Đang tạo kịch bản...');
        setError(null);
        setScript([]);
        setAudioCache({});
        setCurrentSentenceIndex(0);
        setCurrentLessonTitle(`Tùy chỉnh: ${topic}`);
        
        try {
            const newScript = await generateScript(level, listeningType, topic, duration);
            if (newScript.length === 0) {
                 throw new Error('Không thể tạo nội dung. Vui lòng thử lại với lựa chọn khác.');
            }
            justLoadedLesson.current = true;
            setScript(newScript);
            setCurrentSentenceIndex(0);
        } catch (err: any) {
             setError(err.message || 'Không thể tạo nội dung. Vui lòng thử lại.');
             setScript([]);
        } finally {
            setIsGenerating(false);
            setGenerationProgress(null);
        }
    }, [level, listeningType, topic, duration]);

    const handleSelectLesson = useCallback(async (lesson: Lesson) => {
        setIsGenerating(true);
        setGenerationProgress('Đang tải bài học...');
        setError(null);
        setScript([]);
        setAudioCache({});
        setCurrentSentenceIndex(0);
        setCurrentLessonTitle(lesson.title);
        setLevel(lesson.level as Level); // Set level from lesson

        try {
            const newScript = lesson.script;
            if (newScript.length === 0) {
                throw new Error('Bài học này không có nội dung. Vui lòng chọn bài khác.');
            }
            justLoadedLesson.current = true;
            setScript(newScript);
            setCurrentSentenceIndex(0);

        } catch (err: any) {
            setError(err.message || 'Không thể tải bài học. Vui lòng thử lại.');
            setScript([]);
        } finally {
            setIsGenerating(false);
            setGenerationProgress(null);
        }
    }, []);


    useEffect(() => {
        if (feedback !== FeedbackStatus.IDLE) {
            setFeedback(FeedbackStatus.IDLE);
            setScore(null);
            setCorrectIndices(new Set());
        }
    }, [userWords]);

    const goToSentence = (index: number) => {
        if (index >= 0 && index < script.length) {
            setCurrentSentenceIndex(index);
        }
    };

    const normalizeText = (text: string): string => {
        return text.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?]/g, "");
    };

    const fetchAnalysis = useCallback(async () => {
        try {
            const analysisResult = await analyzeSentence(currentSentence);
            setAnalysis(analysisResult);
        } catch (error) {
            console.error("Failed to analyze sentence:", error);
            setError("Không thể tải phân tích cho câu này.");
        }
    }, [currentSentence]);

    const logHistory = useCallback(async (newScore: { correct: number; total: number }) => {
        if (!currentUser) return;
        try {
            await addHistory({
                userId: currentUser.id,
                userName: currentUser.name,
                lessonTitle: currentLessonTitle,
                sentence: currentSentence,
                correct: newScore.correct,
                total: newScore.total,
                level: level, // Add level to history
            });
            // Fetch history again to update the view
            const userHistory = await fetchHistoryForUser(currentUser.id);
            setHistory(userHistory);
        } catch (error) {
            console.error("Failed to log history:", error);
        }
    }, [currentUser, currentLessonTitle, currentSentence, level]);

    const performCheck = useCallback(async (isAutocomplete: boolean = false) => {
        setIsChecking(true);
        const newCorrectIndices = new Set<number>();
        let correctCount = 0;

        userWords.forEach((word, i) => {
            if (sentenceWords[i] && normalizeText(word) === normalizeText(sentenceWords[i])) {
                correctCount++;
                newCorrectIndices.add(i);
            }
        });
        
        const newScore = { correct: correctCount, total: sentenceWords.length };
        setScore(newScore);
        setCorrectIndices(newCorrectIndices);
        await logHistory(newScore);

        const isFullyCorrect = correctCount === sentenceWords.length;

        if (isAutocomplete) {
             const completedWords = sentenceWords.map((correctWord, i) => {
                return newCorrectIndices.has(i) ? userWords[i] : correctWord;
            });
            setUserWords(completedWords);
            setFeedback(FeedbackStatus.CORRECT);
             if (wantsAnalysis) {
                await fetchAnalysis();
            }
        } else {
            if (isFullyCorrect) {
                setFeedback(FeedbackStatus.CORRECT);
                stopAudio();
                if (wantsAnalysis) {
                    await fetchAnalysis();
                }
            } else {
                setFeedback(FeedbackStatus.INCORRECT);
            }
        }

        setIsChecking(false);
    }, [userWords, sentenceWords, stopAudio, fetchAnalysis, logHistory, wantsAnalysis, level]);


    const handleGetHint = () => {
        if (activeWordIndex < 0 || activeWordIndex >= sentenceWords.length) return;
        const correctWord = sentenceWords[activeWordIndex];
        const currentUserWord = userWords[activeWordIndex] || '';
        if (currentUserWord.length < correctWord.length) {
            const nextChar = correctWord[currentUserWord.length];
            setUserWords(userWords.map((w, i) => i === activeWordIndex ? w + nextChar : w));
        }
    };
    
    const isAnswerShown = useMemo(() => feedback === FeedbackStatus.CORRECT, [feedback]);

    const handleGoHome = () => {
        setScript([]);
        setCurrentSentenceIndex(0);
        setAudioCache({});
        setError(null);
        setFeedback(FeedbackStatus.IDLE);
        setAnalysis(null);
        setScore(null);
        setCurrentLessonTitle('');
    };

    const renderAppBody = () => {
        if (isFetchingUsers || isFetchingOptions) { // Add isFetchingOptions here
             return (
                 <div className="flex justify-center items-center h-48">
                    <LoadingSpinner text="Đang tải dữ liệu..." />
                </div>
            )
        }
        
        if (isGenerating) {
            return (
                <div className="flex justify-center items-center h-48">
                    <LoadingSpinner text={generationProgress} />
                </div>
            );
        }

        if (script.length > 0) {
            return (
                <>
                    <Controls 
                        onListenAgain={handlePlayCurrentSentence}
                        onPrevSentence={() => goToSentence(currentSentenceIndex - 1)}
                        onNextSentence={() => goToSentence(currentSentenceIndex + 1)}
                        onGetHint={handleGetHint}
                        onShowScript={() => setIsModalOpen(true)}
                        isLoading={isFetchingAudio}
                        playbackState={playbackState}
                        isCorrect={isAnswerShown}
                        isFirstSentence={currentSentenceIndex === 0}
                        isLastSentence={currentSentenceIndex === script.length - 1}
                        currentSentenceNum={currentSentenceIndex + 1}
                        totalSentences={script.length}
                    />
                     <div className="mt-6">
                        <WordInput
                            sentenceWords={sentenceWords}
                            userWords={userWords}
                            setUserWords={setUserWords}
                            activeWordIndex={activeWordIndex}
                            setActiveWordIndex={setActiveWordIndex}
                            feedbackStatus={feedback}
                            disabled={isAnswerShown}
                            correctIndices={correctIndices}
                        />
                        <div className="flex flex-col sm:flex-row justify-between items-center mt-4 gap-4">
                            {/* Left Aligned Group */}
                             <div className="flex items-center gap-4">
                                 <div className="flex items-center gap-2 text-slate-400">
                                    <input
                                        type="checkbox"
                                        id="advanced-analysis-checkbox"
                                        checked={wantsAnalysis}
                                        onChange={(e) => setWantsAnalysis(e.target.checked)}
                                        disabled={isAnswerShown || isChecking}
                                        className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-sky-500 focus:ring-sky-500 disabled:opacity-50 cursor-pointer"
                                    />
                                    <label htmlFor="advanced-analysis-checkbox" className="font-medium cursor-pointer">
                                        Phân tích nâng cao
                                    </label>
                                </div>
                                 <button
                                    onClick={() => performCheck(true)}
                                    disabled={isAnswerShown || isChecking}
                                    className="px-4 py-2 bg-teal-600 text-white font-semibold rounded-lg hover:bg-teal-500 transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                                >
                                    <i className="fa-solid fa-magic-wand-sparkles"></i>
                                    Tự động hoàn thành
                                </button>
                            </div>

                             {/* Right Aligned Group */}
                             <div className="flex items-center gap-4">
                                {score && <ScoreDisplay score={score} />}
                                <button
                                    onClick={() => performCheck(false)}
                                    disabled={isAnswerShown || isChecking}
                                    className="px-8 py-3 bg-sky-600 text-white font-bold rounded-lg hover:bg-sky-500 transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed transform hover:scale-105"
                                >
                                    {isChecking ? 'Đang chấm...' : 'Kiểm Tra'}
                                </button>
                             </div>
                        </div>
                       
                        {isAnswerShown && analysis && (
                            <>
                                <AnalysisDisplay analysisResult={analysis} />
                                <PronunciationPractice sentence={currentSentence} />
                            </>
                        )}
                    </div>
                </>
            );
        }

        const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }> = ({ active, onClick, children, disabled }) => (
            <button
                onClick={onClick}
                disabled={disabled}
                className={`px-4 py-2 text-md font-semibold rounded-t-lg transition-colors border-b-2 ${
                    active
                        ? 'border-sky-400 text-sky-400'
                        : 'border-transparent text-slate-400 hover:text-sky-400 hover:border-slate-600'
                } disabled:text-slate-600 disabled:cursor-not-allowed`}
            >
                {children}
            </button>
        );

        return (
            <>
                <div className="flex justify-center border-b border-slate-700">
                    <TabButton active={viewMode === 'custom'} onClick={() => setViewMode('custom')} disabled={isFetchingLessons}>
                        <i className="fa-solid fa-wand-magic-sparkles mr-2"></i>
                        Tạo bài học
                    </TabButton>
                    <TabButton active={viewMode === 'lessons'} onClick={() => setViewMode('lessons')} disabled={isFetchingLessons}>
                        <i className="fa-solid fa-list-check mr-2"></i>
                        Bài Học Có Sẵn
                    </TabButton>
                     <TabButton active={viewMode === 'history'} onClick={() => setViewMode('history')} disabled={!currentUser}>
                        <i className="fa-solid fa-chart-line mr-2"></i>
                        Thống kê
                    </TabButton>
                </div>
                <div className="mt-6">
                    {viewMode === 'custom' && (
                        <CustomizationControls 
                            level={level} setLevel={setLevel}
                            listeningType={listeningType} setListeningType={setListeningType}
                            topic={topic} setTopic={setTopic}
                            duration={duration} setDuration={setDuration}
                            voice={voice} setVoice={setVoice}
                            options={customizationOptions}
                            onGenerate={handleGenerateScript}
                            disabled={isGenerating || isFetchingLessons || isFetchingOptions}
                        />
                    )}
                    {viewMode === 'lessons' && (
                        <LessonPicker 
                            lessons={lessons}
                            onSelectLesson={handleSelectLesson}
                            isLoading={isFetchingLessons}
                            error={lessonFetchError}
                            filters={lessonFilters}
                            setFilters={setLessonFilters}
                        />
                    )}
                    {viewMode === 'history' && (
                        currentUser ? (
                            <HistoryDisplay
                                history={history}
                                isLoading={isFetchingHistory}
                                userName={currentUser.name}
                            />
                        ) : (
                            <div className="text-center py-10 text-slate-500 bg-slate-800/50 rounded-lg">
                                <i className="fa-solid fa-user-secret text-4xl mb-4"></i>
                                <p>Bạn cần đăng nhập để xem lịch sử học tập.</p>
                                <p className="mb-4">Kết quả học tập sẽ không được lưu lại khi là khách.</p>
                                <button
                                    onClick={() => setIsUserProfileModalOpen(true)}
                                    className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-500 transition-colors"
                                >
                                    Chọn hoặc Tạo Hồ Sơ
                                </button>
                            </div>
                        )
                    )}
                </div>
            </>
        )
    }

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center p-4 sm:p-6 md:p-8 font-sans">
            <div className="w-full max-w-4xl mx-auto">
                <Header 
                    onGoHome={script.length > 0 ? handleGoHome : undefined} 
                    currentUser={currentUser}
                    onOpenUserProfile={() => setIsUserProfileModalOpen(true)}
                    onOpenSettings={() => setIsSettingsModalOpen(true)}
                    isFullscreen={isFullscreen}
                    onToggleFullscreen={handleToggleFullscreen}
                />
                <main className="mt-8 bg-slate-800 rounded-xl shadow-2xl p-6 md:p-8">
                    {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mb-4 text-center">{error}</div>}
                    {renderAppBody()}
                </main>
                <footer className="text-center mt-8 text-slate-500 text-sm">
                    <p>Cung cấp bởi Google Gemini API</p>
                </footer>
            </div>
            {isModalOpen && <ScriptModal content={script.join('\n\n')} onClose={() => setIsModalOpen(false)} />}
            {isUserProfileModalOpen && (
                 <UserProfileModal
                    users={users}
                    currentUser={currentUser}
                    onSelectUser={handleSelectUser}
                    onCreateUser={handleCreateUser}
                    onUseAnonymous={handleUseAnonymous}
                    onClose={() => setIsUserProfileModalOpen(false)}
                />
            )}
            <SettingsModal 
                isOpen={isSettingsModalOpen}
                onClose={() => setIsSettingsModalOpen(false)}
                settings={settings}
                onSave={handleSaveSettings}
            />
        </div>
    );
};

export default App;