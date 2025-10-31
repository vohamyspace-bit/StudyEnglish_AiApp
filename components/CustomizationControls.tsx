import React from 'react';
import { Level, Duration, Option } from '../types';

interface CustomizationControlsProps {
    level: Level;
    setLevel: (level: Level) => void;
    listeningType: string;
    setListeningType: (type: string) => void;
    topic: string;
    setTopic: (topic: string) => void;
    duration: Duration;
    setDuration: (duration: Duration) => void;
    voice: string;
    setVoice: (voice: string) => void;
    options: {
        levels: Option[];
        durations: Option[];
        voices: Option[];
        types: Option[];
        topics: Option[];
    };
    onGenerate: () => void;
    disabled: boolean;
}

const CustomizationControls: React.FC<CustomizationControlsProps> = ({
    level, setLevel, listeningType, setListeningType, topic, setTopic, 
    duration, setDuration, voice, setVoice, options, onGenerate, disabled
}) => {
    return (
        <div className="mb-6 pb-6 border-b border-slate-700">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Level Select */}
                <div>
                    <label htmlFor="level-select" className="block text-sm font-medium text-slate-400 mb-1">Trình độ</label>
                    <select
                        id="level-select"
                        value={level}
                        onChange={(e) => setLevel(e.target.value as Level)}
                        disabled={disabled}
                        className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:opacity-50"
                    >
                        {options.levels.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                </div>

                {/* Duration Select */}
                <div>
                    <label htmlFor="duration-select" className="block text-sm font-medium text-slate-400 mb-1">Thời gian</label>
                    <select
                        id="duration-select"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value as Duration)}
                        disabled={disabled}
                        className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:opacity-50"
                    >
                        {options.durations.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                </div>
                
                 {/* Voice Select */}
                <div>
                    <label htmlFor="voice-select" className="block text-sm font-medium text-slate-400 mb-1">Giọng Đọc</label>
                    <select
                        id="voice-select"
                        value={voice}
                        onChange={(e) => setVoice(e.target.value)}
                        disabled={disabled}
                        className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:opacity-50"
                    >
                        {options.voices.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                </div>


                {/* Listening Type Select */}
                <div className="md:col-span-2 lg:col-span-1">
                     <label htmlFor="type-select" className="block text-sm font-medium text-slate-400 mb-1">Loại bài nghe</label>
                    <select
                        id="type-select"
                        value={listeningType}
                        onChange={(e) => setListeningType(e.target.value)}
                        disabled={disabled}
                        className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:opacity-50"
                    >
                        {options.types.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                </div>

                {/* Topic Select */}
                 <div className="md:col-span-2 lg:col-span-2">
                     <label htmlFor="topic-select" className="block text-sm font-medium text-slate-400 mb-1">Chủ đề</label>
                     <select
                        id="topic-select"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        disabled={disabled}
                        className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition disabled:opacity-50"
                    >
                        {options.topics.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                </div>
            </div>
            <div className="mt-6 text-center">
                 <button
                    onClick={onGenerate}
                    disabled={disabled}
                    className="w-full sm:w-auto px-8 py-3 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-500 transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed transform hover:scale-105"
                >
                    {disabled ? 'Đang xử lý...' : 'Tạo Nội Dung'}
                </button>
            </div>
        </div>
    );
};

export default CustomizationControls;