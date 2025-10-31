import React from 'react';
import { AnalysisResult } from '../types';

interface AnalysisDisplayProps {
    analysisResult: AnalysisResult | null;
}

const AnalysisSection: React.FC<{ title: string; icon: string; children: React.ReactNode }> = ({ title, icon, children }) => (
    <div>
        <h3 className="text-lg font-semibold text-sky-300 mb-2 flex items-center gap-2">
            <i className={`fa-solid ${icon}`}></i>
            {title}
        </h3>
        <div className="text-slate-300 bg-slate-900/50 p-3 rounded-md">
            {children}
        </div>
    </div>
);

const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ analysisResult }) => {
    if (!analysisResult) return null;

    const { analysis, ipa, translation } = analysisResult;

    return (
        <div className="mt-6 p-4 border-t-2 border-sky-500 rounded-lg bg-slate-800/50 animate-fade-in space-y-4">
            <div className="flex justify-between items-center mb-4">
                 <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300">
                    Phân Tích Câu
                </h2>
            </div>
            <AnalysisSection title="Phân Tích Ngữ Pháp" icon="fa-sitemap">
                <p>{analysis}</p>
            </AnalysisSection>
            <AnalysisSection title="Phiên Âm (IPA)" icon="fa-microphone-alt">
                <p className="font-mono text-lg">{ipa}</p>
            </AnalysisSection>
            <AnalysisSection title="Dịch Nghĩa" icon="fa-language">
                <p className="italic">{translation}</p>
            </AnalysisSection>
        </div>
    );
};

// Add fade-in animation to tailwind config
const style = document.createElement('style');
style.innerHTML = `
    @keyframes fade-in {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }
    .animate-fade-in {
        animation: fade-in 0.5s ease-out forwards;
    }
`;
document.head.appendChild(style);


export default AnalysisDisplay;