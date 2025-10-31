import React from 'react';
import { User } from '../types';

interface HeaderProps {
    onGoHome?: () => void;
    currentUser: User | null;
    onOpenUserProfile: () => void;
    onOpenSettings: () => void;
    isFullscreen: boolean;
    onToggleFullscreen: () => void;
}

const Header: React.FC<HeaderProps> = ({ onGoHome, currentUser, onOpenUserProfile, onOpenSettings, isFullscreen, onToggleFullscreen }) => {
    return (
        <header className="text-center relative flex justify-between items-center">
             <div className="flex-1 text-left">
                {onGoHome && (
                    <button
                        onClick={onGoHome}
                        className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 font-semibold transition-all duration-300"
                        aria-label="Quay về trang chủ"
                    >
                        <i className="fa-solid fa-home"></i>
                        <span className="hidden sm:inline">Trang Chủ</span>
                    </button>
                )}
            </div>
            
            <div className="flex-1 text-center">
                 <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300">
                    Luyện Nghe Dictation
                </h1>
                <p className="mt-3 text-lg text-slate-400">
                    Nghe, gõ và cải thiện kỹ năng tiếng Anh của bạn.
                </p>
            </div>

            <div className="flex-1 text-right flex items-center justify-end gap-2">
                 <button 
                    onClick={onToggleFullscreen}
                    className="flex items-center justify-center w-10 h-10 bg-slate-700 hover:bg-slate-600 rounded-full text-slate-300 transition-all duration-300"
                    aria-label={isFullscreen ? "Thoát chế độ toàn màn hình" : "Bật chế độ toàn màn hình"}
                >
                    <i className={`fa-solid ${isFullscreen ? 'fa-compress' : 'fa-expand'} text-lg`}></i>
                </button>
                 <button 
                    onClick={onOpenSettings}
                    className="flex items-center justify-center w-10 h-10 bg-slate-700 hover:bg-slate-600 rounded-full text-slate-300 transition-all duration-300"
                    aria-label="Mở cài đặt"
                >
                    <i className="fa-solid fa-cog text-lg"></i>
                </button>
                <button 
                    onClick={onOpenUserProfile}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 font-semibold transition-all duration-300"
                    aria-label="Hồ sơ người dùng"
                >
                    <i className="fa-solid fa-user"></i>
                    <span className="hidden sm:inline">{currentUser ? currentUser.name : 'Khách'}</span>
                </button>
            </div>
        </header>
    );
};

export default Header;