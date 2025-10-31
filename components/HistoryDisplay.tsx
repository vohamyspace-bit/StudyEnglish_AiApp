import React, { useMemo, useState, useEffect } from 'react';
import { HistoryEntry } from '../types';
import LoadingSpinner from './LoadingSpinner';
import { assessUserLevel } from '../services/geminiService';

interface HistoryDisplayProps {
    history: HistoryEntry[];
    isLoading: boolean;
    userName: string;
}

const StatCard: React.FC<{ title: string; value: string; icon: string; }> = ({ title, value, icon }) => (
    <div className="bg-slate-700/50 p-4 rounded-lg flex items-center gap-4">
        <div className="bg-slate-800 p-3 rounded-full">
            <i className={`fa-solid ${icon} text-sky-400 text-xl`}></i>
        </div>
        <div>
            <p className="text-sm text-slate-400">{title}</p>
            <p className="text-2xl font-bold text-white">{value}</p>
        </div>
    </div>
);

const LevelProgressBar: React.FC<{ level: string; percentage: number }> = ({ level, percentage }) => {
    const getColor = () => {
        if (percentage >= 85) return 'bg-green-500';
        if (percentage >= 60) return 'bg-yellow-500';
        return 'bg-red-500';
    };
    return (
        <div>
            <div className="flex justify-between mb-1">
                <span className="text-base font-medium text-slate-300">{level}</span>
                <span className="text-sm font-medium text-slate-300">{percentage.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-2.5">
                <div className={`h-2.5 rounded-full ${getColor()}`} style={{ width: `${percentage}%` }}></div>
            </div>
        </div>
    );
};

const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    const htmlContent = content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/(\d+\.\s.*)/g, '<p class="mb-2">$1</p>')
        .replace(/\n/g, '<br />');

    return <div className="prose prose-invert text-slate-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: htmlContent }} />;
};

interface ChartData {
    date: string;
    accuracy: number;
}
const HistoryChart: React.FC<{data: ChartData[]}> = ({data}) => {
    if (data.length === 0) return null;
    const maxAccuracy = 100;
    
    return (
        <div className="w-full h-48 bg-slate-900/50 p-4 rounded-lg flex items-end gap-2">
            {data.map(({date, accuracy}, index) => (
                 <div key={index} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                     <div 
                         className="w-full bg-sky-500 rounded-t-sm hover:bg-sky-400 transition-colors"
                         style={{ height: `${(accuracy / maxAccuracy) * 100}%` }}
                     ></div>
                     <span className="text-xs text-slate-500 mt-1">{date.split('/')[0]}/{date.split('/')[1]}</span>
                     <div className="absolute bottom-full mb-2 hidden group-hover:block px-2 py-1 bg-slate-600 text-white text-xs rounded-md whitespace-nowrap">
                         {date}: {accuracy.toFixed(1)}%
                     </div>
                 </div>
            ))}
        </div>
    )
}

const HistoryDisplay: React.FC<HistoryDisplayProps> = ({ history, isLoading, userName }) => {
    
    const [assessment, setAssessment] = useState('');
    const [isAssessing, setIsAssessing] = useState(false);
    const [assessmentError, setAssessmentError] = useState('');

    const { stats, chartData } = useMemo(() => {
        if (!history || history.length === 0) {
            return {
                stats: { totalCorrect: 0, totalWords: 0, overallAccuracy: 0, levels: {} },
                chartData: []
            };
        }

        // Calculate overall stats
        const levelStats: { [key: string]: { correct: number, total: number } } = {};
        let totalCorrect = 0;
        let totalWords = 0;
        const performanceByDate: { [date: string]: { correct: number, total: number } } = {};

        history.forEach(item => {
            const level = item.level;
            if (!levelStats[level]) levelStats[level] = { correct: 0, total: 0 };
            levelStats[level].correct += item.correct;
            levelStats[level].total += item.total;
            totalCorrect += item.correct;
            totalWords += item.total;
            
            const date = new Date(item.date).toLocaleDateString('vi-VN');
            if (!performanceByDate[date]) performanceByDate[date] = { correct: 0, total: 0 };
            performanceByDate[date].correct += item.correct;
            performanceByDate[date].total += item.total;
        });
        
        const levelsWithAccuracy = Object.fromEntries(
            Object.entries(levelStats).map(([level, data]) => [
                level,
                { ...data, accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0 }
            ])
        );

        // Prepare chart data
        const calculatedChartData = Object.entries(performanceByDate)
            .map(([date, data]) => ({
                date,
                accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0
            }))
            // A bit of a hack to sort dd/mm/yyyy dates
            .sort((a, b) => new Date(a.date.split('/').reverse().join('-')).getTime() - new Date(b.date.split('/').reverse().join('-')).getTime())
            .slice(-15); // Show last 15 days

        return {
            stats: {
                totalCorrect,
                totalWords,
                overallAccuracy: totalWords > 0 ? (totalCorrect / totalWords) * 100 : 0,
                levels: levelsWithAccuracy
            },
            chartData: calculatedChartData
        };

    }, [history]);

    const sortedLevels = useMemo(() => {
        return Object.entries(stats.levels).sort((a, b) => {
            const order = ['Sơ cấp', 'Trung cấp', 'Nâng cao'];
            const indexA = order.indexOf(a[0]);
            const indexB = order.indexOf(b[0]);
            if (indexA === -1 && indexB === -1) return a[0].localeCompare(b[0]); // Sort unknown levels alphabetically
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            return indexA - indexB;
        });
    }, [stats.levels]);

    // Auto-assess on first load
    useEffect(() => {
        const handleAssess = async () => {
            if (history.length > 5 && !assessment && !isAssessing) {
                setIsAssessing(true);
                setAssessmentError('');
                try {
                    const result = await assessUserLevel(history);
                    setAssessment(result);
                } catch (error) {
                    setAssessmentError('Không thể tạo đánh giá. Vui lòng thử lại.');
                } finally {
                    setIsAssessing(false);
                }
            }
        };
        handleAssess();
    }, [history, assessment, isAssessing]);


    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    if (isLoading) {
        return <div className="flex justify-center py-8"><LoadingSpinner text="Đang tải lịch sử..." /></div>;
    }

    if (history.length === 0) {
        return (
            <div className="text-center py-10 text-slate-500 bg-slate-800/50 rounded-lg">
                <i className="fa-solid fa-history text-4xl mb-4"></i>
                <p>Chưa có lịch sử nào được ghi lại.</p>
                <p>Hãy bắt đầu một bài học để theo dõi tiến độ của bạn!</p>
            </div>
        );
    }

    return (
        <div className="animate-fade-in-fast space-y-6">
            <h2 className="text-2xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300">
                Bảng điều khiển của {userName}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StatCard title="Tổng điểm" value={`${stats.totalCorrect} / ${stats.totalWords}`} icon="fa-bullseye" />
                <StatCard title="Tỷ lệ chính xác" value={`${stats.overallAccuracy.toFixed(1)}%`} icon="fa-chart-pie" />
            </div>

            <div className="bg-slate-800/50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-slate-200 mb-4">Tiến độ theo thời gian (15 ngày gần nhất)</h3>
                <HistoryChart data={chartData} />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <div className="bg-slate-800/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-slate-200 mb-4">Hiệu suất theo trình độ</h3>
                    <div className="space-y-4">
                        {sortedLevels.length > 0 ? sortedLevels.map(([level, data]) => (
                            data.total > 0 && <LevelProgressBar key={level} level={level} percentage={data.accuracy} />
                        )) : <p className="text-slate-400 text-sm">Chưa có dữ liệu.</p>}
                    </div>
                </div>
                <div className="bg-slate-800/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-slate-200 mb-2">AI Coach</h3>
                     {isAssessing && <LoadingSpinner text="AI đang phân tích..." />}
                     {assessmentError && <p className="text-red-400">{assessmentError}</p>}
                     {assessment && (
                        <div className="bg-slate-900/50 p-3 rounded-md animate-fade-in max-h-40 overflow-y-auto">
                            <MarkdownRenderer content={assessment} />
                        </div>
                    )}
                     {!assessment && !isAssessing && <p className="text-sm text-slate-400">Hoàn thành thêm bài tập để nhận phân tích từ AI.</p>}
                </div>
            </div>

            <div>
                 <h3 className="text-lg font-semibold text-slate-200 mb-4">Lịch sử chi tiết</h3>
                 <div className="space-y-3 max-h-60 overflow-y-auto pr-2 bg-slate-800/50 p-4 rounded-lg">
                    {history.map(item => (
                        <div key={item.historyId} className="bg-slate-700/50 p-3 rounded-lg">
                            <div className="flex justify-between items-start gap-3">
                                <div className="flex-1">
                                    <p className="font-semibold text-slate-300">"{item.sentence}"</p>
                                    <p className="text-xs text-slate-400 mt-1">
                                        <span className="font-semibold">{item.lessonTitle}</span> - {formatDate(item.date)}
                                    </p>
                                </div>
                                 <div className="flex-shrink-0 text-right">
                                     <p className={`font-bold text-lg ${item.correct === item.total ? 'text-green-400' : 'text-yellow-400'}`}>
                                        {item.correct}/{item.total}
                                    </p>
                                    <span className="text-xs px-2 py-0.5 bg-slate-600 text-slate-300 rounded-full">{item.level}</span>
                                 </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default HistoryDisplay;