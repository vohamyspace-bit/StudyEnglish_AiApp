import React, { useEffect } from 'react';

interface ScriptModalProps {
    content: string;
    onClose: () => void;
}

const ScriptModal: React.FC<ScriptModalProps> = ({ content, onClose }) => {
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [onClose]);

    return (
        <div 
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 animate-fade-in-fast"
            onClick={onClose}
        >
            <div 
                className="bg-slate-800 rounded-xl shadow-2xl p-6 md:p-8 w-full max-w-2xl max-h-[80vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
            >
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-sky-400">Nội Dung Bài Nghe</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                        <i className="fa-solid fa-times text-2xl"></i>
                    </button>
                </div>
                <div className="prose prose-invert prose-lg max-w-none text-slate-300 leading-relaxed">
                    <p>{content}</p>
                </div>
            </div>
        </div>
    );
};


const style = document.createElement('style');
style.innerHTML = `
    @keyframes fade-in-fast {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    .animate-fade-in-fast {
        animation: fade-in-fast 0.3s ease-out forwards;
    }
`;
document.head.appendChild(style);

export default ScriptModal;
