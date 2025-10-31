import React from 'react';

interface ScoreDisplayProps {
    score: {
        correct: number;
        total: number;
    } | null;
}

const ScoreDisplay: React.FC<ScoreDisplayProps> = ({ score }) => {
    if (!score || score.total === 0) {
        return null;
    }

    const percentage = Math.round((score.correct / score.total) * 100);
    const isPerfect = score.correct === score.total;

    const colorClass = isPerfect ? 'text-green-400' : 'text-yellow-400';

    return (
        <div className={`text-center sm:text-right font-semibold p-2 rounded-lg bg-slate-700/50 ${colorClass}`}>
            <span>
                Đúng: {score.correct}/{score.total} ({percentage}%)
            </span>
            {isPerfect && <i className="fa-solid fa-check-circle ml-2"></i>}
        </div>
    );
};

export default ScoreDisplay;
