import React, { useState, useEffect } from 'react';

export interface AppSettings {
    autoplayOnStart: boolean;
    repeatCount: number;
    repeatDelay: number;
}

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    settings: AppSettings;
    onSave: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
    const [currentSettings, setCurrentSettings] = useState<AppSettings>(settings);

    useEffect(() => {
        setCurrentSettings(settings);
    }, [settings, isOpen]);
    
    if (!isOpen) {
        return null;
    }

    const handleSave = () => {
        onSave(currentSettings);
        onClose();
    };
    
    const handleReset = () => {
         const defaultSettings = {
            autoplayOnStart: true,
            repeatCount: 5,
            repeatDelay: 1,
        };
        setCurrentSettings(defaultSettings);
    };

    return (
        <div 
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 animate-fade-in-fast"
            onClick={onClose}
        >
            <div 
                className="bg-slate-800 rounded-xl shadow-2xl p-6 md:p-8 w-full max-w-md"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-sky-400">Cài đặt</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                        <i className="fa-solid fa-times text-2xl"></i>
                    </button>
                </div>

                <div className="space-y-6">
                    {/* Autoplay Toggle */}
                    <div className="flex items-center justify-between">
                        <label htmlFor="autoplay-toggle" className="font-medium text-slate-300">
                            Tự động phát khi vào bài học
                        </label>
                        <button
                            role="switch"
                            aria-checked={currentSettings.autoplayOnStart}
                            onClick={() => setCurrentSettings(s => ({ ...s, autoplayOnStart: !s.autoplayOnStart }))}
                            className={`${
                                currentSettings.autoplayOnStart ? 'bg-sky-500' : 'bg-slate-600'
                            } relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-800`}
                        >
                            <span
                                className={`${
                                    currentSettings.autoplayOnStart ? 'translate-x-6' : 'translate-x-1'
                                } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                            />
                        </button>
                    </div>

                    {/* Repeat Count */}
                    <div>
                        <label htmlFor="repeat-count" className="block text-sm font-medium text-slate-300 mb-2">Số lần lặp lại âm thanh</label>
                        <input
                            id="repeat-count"
                            type="number"
                            min="1"
                            max="10"
                            value={currentSettings.repeatCount}
                            onChange={(e) => setCurrentSettings(s => ({ ...s, repeatCount: parseInt(e.target.value, 10) || 1 }))}
                            className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                    </div>

                    {/* Repeat Delay */}
                    <div>
                        <label htmlFor="repeat-delay" className="block text-sm font-medium text-slate-300 mb-2">Thời gian chờ giữa các lần lặp (giây)</label>
                        <input
                            id="repeat-delay"
                            type="number"
                            min="0"
                            max="5"
                            step="0.5"
                            value={currentSettings.repeatDelay}
                            onChange={(e) => setCurrentSettings(s => ({ ...s, repeatDelay: parseFloat(e.target.value) || 0 }))}
                            className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-6 border-t border-slate-700 flex flex-col sm:flex-row gap-3">
                         <button 
                            onClick={handleSave} 
                            className="flex-1 px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-500 transition-colors"
                        >
                            Lưu Cài Đặt
                        </button>
                        <button 
                            onClick={handleReset} 
                            className="flex-1 px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 transition-colors"
                        >
                            Khôi phục mặc định
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsModal;
