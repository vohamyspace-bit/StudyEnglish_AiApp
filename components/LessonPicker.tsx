import React, { useMemo } from 'react';
import { Lesson } from '../types';
import LoadingSpinner from './LoadingSpinner';

interface LessonPickerProps {
    lessons: Lesson[];
    onSelectLesson: (lesson: Lesson) => void;
    isLoading: boolean;
    error: string | null;
    filters: { level: string; type: string; topic: string; };
    setFilters: (filters: { level: string; type: string; topic: string; }) => void;
}

const getLevelBadgeColor = (level: string) => {
    switch (level.toLowerCase()) {
        case 'sơ cấp':
        case 'beginner':
            return 'bg-green-600 text-green-100';
        case 'trung cấp':
        case 'intermediate':
            return 'bg-yellow-600 text-yellow-100';
        case 'nâng cao':
        case 'advanced':
            return 'bg-red-600 text-red-100';
        default:
            return 'bg-slate-600 text-slate-100';
    }
};

const FilterSelect: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; options: string[] }> = ({ label, value, onChange, options }) => (
    <div>
        <label className="block text-sm font-medium text-slate-400 mb-1">{label}</label>
        <select
            value={value}
            onChange={onChange}
            className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
        >
            <option value="all">Tất cả</option>
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
);


const LessonPicker: React.FC<LessonPickerProps> = ({ lessons, onSelectLesson, isLoading, error, filters, setFilters }) => {
    
    const filterOptions = useMemo(() => {
        const levels = [...new Set(lessons.map(l => l.level))];
        
        const lessonsAfterLevel = filters.level === 'all' 
            ? lessons 
            : lessons.filter(l => l.level === filters.level);
        
        const types = [...new Set(lessonsAfterLevel.map(l => l.type))];

        const lessonsAfterType = filters.type === 'all'
            ? lessonsAfterLevel
            : lessonsAfterLevel.filter(l => l.type === filters.type);
            
        const topics = [...new Set(lessonsAfterType.map(l => l.topic))];

        return { levels, types, topics };
    }, [lessons, filters.level, filters.type]);


    const displayedLessons = useMemo(() => {
        return lessons.filter(lesson => {
            const levelMatch = filters.level === 'all' || lesson.level === filters.level;
            const typeMatch = filters.type === 'all' || lesson.type === filters.type;
            const topicMatch = filters.topic === 'all' || lesson.topic === filters.topic;
            return levelMatch && typeMatch && topicMatch;
        });
    }, [lessons, filters]);
    
    const handleFilterChange = (filterType: 'level' | 'type' | 'topic', value: string) => {
        const newFilters = { ...filters, [filterType]: value };
        if (filterType === 'level') {
            newFilters.type = 'all';
            newFilters.topic = 'all';
        }
        if (filterType === 'type') {
            newFilters.topic = 'all';
        }
        setFilters(newFilters);
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-48">
                <LoadingSpinner text="Đang tải danh sách bài học..." />
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-10 px-4 text-red-400 bg-red-900/20 rounded-lg">
                <i className="fa-solid fa-exclamation-triangle text-3xl mb-3"></i>
                <p className="font-semibold">Lỗi tải bài học</p>
                <p className="text-sm">{error}</p>
            </div>
        );
    }
    
    if (lessons.length === 0) {
        return (
             <div className="text-center py-10 text-slate-500">
                <i className="fa-solid fa-box-open text-4xl mb-4"></i>
                <p>Không tìm thấy bài học nào.</p>
                 <p className="text-sm">Vui lòng kiểm tra lại Google Sheet hoặc thêm bài học mới.</p>
            </div>
        );
    }

    return (
        <div>
            {/* Filter Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 pb-6 border-b border-slate-700">
                <FilterSelect 
                    label="Trình độ"
                    value={filters.level}
                    onChange={(e) => handleFilterChange('level', e.target.value)}
                    options={filterOptions.levels}
                />
                 <FilterSelect 
                    label="Loại bài nghe"
                    value={filters.type}
                    onChange={(e) => handleFilterChange('type', e.target.value)}
                    options={filterOptions.types}
                />
                 <FilterSelect 
                    label="Chủ đề"
                    value={filters.topic}
                    onChange={(e) => handleFilterChange('topic', e.target.value)}
                    options={filterOptions.topics}
                />
            </div>

            {/* Lesson List */}
            <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                {displayedLessons.length > 0 ? (
                    displayedLessons.map((lesson, index) => (
                        <button
                            key={index}
                            onClick={() => onSelectLesson(lesson)}
                            className="w-full text-left p-4 bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-all duration-200 transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                            <div className="flex justify-between items-start gap-4">
                                <div className="flex-1">
                                     <h3 className="text-lg font-semibold text-slate-100">{lesson.title}</h3>
                                     <p className="text-sm text-slate-400">{lesson.type} - {lesson.topic}</p>
                                </div>
                                <span className={`mt-1 px-3 py-1 text-xs font-bold rounded-full ${getLevelBadgeColor(lesson.level)}`}>
                                    {lesson.level}
                                </span>
                            </div>
                        </button>
                    ))
                ) : (
                     <div className="text-center py-10 text-slate-500">
                        <i className="fa-solid fa-filter-circle-xmark text-4xl mb-4"></i>
                        <p>Không có bài học nào phù hợp với lựa chọn của bạn.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LessonPicker;