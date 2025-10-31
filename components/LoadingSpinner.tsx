import React from 'react';

interface LoadingSpinnerProps {
    text?: string | null;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ text }) => {
    return (
        <div className="flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 border-4 border-slate-500 border-t-sky-400 rounded-full animate-spin"></div>
            <p className="text-slate-400">{text || 'Đang xử lý...'}</p>
        </div>
    );
};

export default LoadingSpinner;