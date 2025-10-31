import React from 'react';
import { PlaybackState } from '../hooks/useAudioPlayer';

interface ControlsProps {
    onListenAgain: () => void;
    onPrevSentence: () => void;
    onNextSentence: () => void;
    onGetHint: () => void;
    onShowScript: () => void;
    isLoading: boolean; // Now represents isFetchingAudio
    playbackState: PlaybackState;
    isCorrect: boolean;
    isFirstSentence: boolean;
    isLastSentence: boolean;
    currentSentenceNum: number;
    totalSentences: number;
}

const Controls: React.FC<ControlsProps> = ({ 
    onListenAgain, 
    onPrevSentence,
    onNextSentence, 
    onGetHint,
    onShowScript,
    isLoading, // isFetchingAudio
    playbackState,
    isCorrect,
    isFirstSentence,
    isLastSentence,
    currentSentenceNum,
    totalSentences
}) => {
    const getListenIcon = () => {
        if (isLoading) {
            return 'fa-spinner fa-spin';
        }
        switch (playbackState) {
            case PlaybackState.PLAYING:
                return 'fa-pause';
            case PlaybackState.PAUSED:
                return 'fa-play';
            default:
                return 'fa-volume-high';
        }
    };

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 border-t border-slate-700 pt-6">
            <div className="flex items-center gap-2 sm:gap-3">
                 <button 
                    onClick={onListenAgain}
                    disabled={isLoading}
                    className="flex items-center justify-center w-12 h-12 bg-sky-600 hover:bg-sky-500 rounded-full text-white font-bold transition-all duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed transform hover:scale-105"
                    aria-label="Nghe hoặc tạm dừng"
                >
                    <i className={`fa-solid ${getListenIcon()} text-xl`}></i>
                </button>
                 <button
                    onClick={onGetHint}
                    disabled={isLoading || isCorrect}
                    className="flex items-center gap-2 px-3 py-2 bg-yellow-600 hover:bg-yellow-500 rounded-lg text-white font-semibold transition-all duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed"
                    aria-label="Gợi ý"
                >
                    <i className="fa-solid fa-lightbulb"></i>
                    <span className="hidden sm:inline">Gợi ý</span>
                </button>
                 <button
                    onClick={onShowScript}
                    disabled={isLoading}
                    className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-semibold transition-all duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed"
                    aria-label="Xem toàn bộ nội dung"
                >
                    <i className="fa-solid fa-file-alt"></i>
                    <span className="hidden sm:inline">Toàn Văn</span>
                </button>
            </div>
            
            <div className="flex items-center gap-2">
                 <button
                    onClick={onPrevSentence}
                    disabled={isLoading || isFirstSentence}
                    className="w-10 h-10 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                    aria-label="Câu trước"
                >
                    <i className="fa-solid fa-arrow-left"></i>
                </button>

                <span className="font-semibold text-slate-400 text-sm w-20 text-center">
                    Câu {currentSentenceNum} / {totalSentences}
                </span>

                <button
                    onClick={onNextSentence}
                    disabled={isLoading || isLastSentence}
                    className={`w-10 h-10 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors ${
                        isCorrect && !isLastSentence ? 'animate-pulse' : ''
                    }`}
                    aria-label="Câu tiếp theo"
                >
                    <i className="fa-solid fa-arrow-right"></i>
                </button>
            </div>
        </div>
    );
};

export default Controls;
