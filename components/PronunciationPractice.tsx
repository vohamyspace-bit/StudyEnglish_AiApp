import React, { useState } from 'react';
import { useRecorder, RecorderState } from '../hooks/useRecorder';
import { analyzePronunciation } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

// A simple markdown renderer
const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    const htmlContent = content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/(\d+\.\s.*)/g, '<p>$1</p>')
        .replace(/\n/g, '<br />');

    return <div className="prose prose-invert prose-lg max-w-none text-slate-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: htmlContent }} />;
};

interface PronunciationPracticeProps {
    sentence: string;
}

const PronunciationPractice: React.FC<PronunciationPracticeProps> = ({ sentence }) => {
    const [isPanelOpen, setIsPanelOpen] = useState(false);
    const { recorderState, startRecording, stopRecording, resetRecorder } = useRecorder();
    const [feedback, setFeedback] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleToggleRecording = async () => {
        setError(null);
        setFeedback(null);

        if (recorderState !== RecorderState.RECORDING) {
            const success = await startRecording();
            if (!success) {
                setError("Không thể truy cập micro. Vui lòng cấp quyền trong trình duyệt.");
            }
        } else {
            setIsLoading(true);
            const audioBase64 = await stopRecording();
            if (audioBase64) {
                try {
                    const analysisFeedback = await analyzePronunciation(sentence, audioBase64);
                    setFeedback(analysisFeedback);
                } catch (err: any) {
                    setError(err.message || "Đã xảy ra lỗi khi phân tích phát âm.");
                    setFeedback(null);
                }
            } else {
                 setError("Không ghi được âm thanh. Vui lòng thử lại.");
            }
            setIsLoading(false);
        }
    };
    
    const getButtonContent = () => {
        switch (recorderState) {
            case RecorderState.RECORDING:
                return (
                    <>
                        <span className="relative flex h-3 w-3 mr-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                        </span>
                        Dừng ghi âm
                    </>
                );
            case RecorderState.REQUESTING_PERMISSION:
                return 'Đang yêu cầu quyền...';
            default:
                return (
                    <>
                        <i className="fa-solid fa-microphone mr-2"></i>
                        Bắt đầu ghi âm
                    </>
                );
        }
    }

    if (!isPanelOpen) {
         return (
             <div className="text-center mt-4">
                 <button
                    onClick={() => setIsPanelOpen(true)}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-lg transition-colors"
                >
                    <i className="fa-solid fa-microphone-alt mr-2"></i>
                    Luyện Phát Âm
                </button>
            </div>
        );
    }

    return (
        <div className="mt-6 p-4 border-t-2 border-teal-500 rounded-lg bg-slate-800/50 animate-fade-in space-y-4">
            <h2 className="text-2xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-300 mb-4">
                Luyện Phát Âm
            </h2>
            <div className="flex flex-col items-center gap-4">
                <button
                    onClick={handleToggleRecording}
                    disabled={isLoading || recorderState === RecorderState.REQUESTING_PERMISSION}
                    className="flex items-center justify-center w-48 px-6 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-500 transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed"
                >
                    {isLoading ? 'Đang phân tích...' : getButtonContent()}
                </button>
                {recorderState === RecorderState.PERMISSION_DENIED && (
                    <p className="text-red-400 text-sm text-center">
                        Quyền truy cập micro đã bị từ chối. Vui lòng thay đổi cài đặt trình duyệt của bạn để sử dụng tính năng này.
                    </p>
                )}
            </div>

            {isLoading && <div className="mt-4"><LoadingSpinner text="Đang phân tích phát âm của bạn..." /></div>}
            {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mt-4 text-center">{error}</div>}
            
            {feedback && (
                <div className="mt-6 p-4 bg-slate-900/50 rounded-lg animate-fade-in">
                     <h3 className="text-xl font-semibold text-teal-300 mb-3">Nhận xét từ AI Coach</h3>
                     <MarkdownRenderer content={feedback} />
                     <button
                        onClick={() => {
                            setFeedback(null);
                            setError(null);
                            resetRecorder();
                        }}
                        className="mt-4 px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white font-semibold rounded-lg transition-colors"
                    >
                        Thử Lại
                    </button>
                </div>
            )}
        </div>
    );
};

export default PronunciationPractice;