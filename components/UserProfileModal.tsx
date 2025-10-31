import React, { useState } from 'react';
import { User } from '../types';

interface UserProfileModalProps {
    users: User[];
    currentUser: User | null;
    onSelectUser: (user: User) => void;
    onCreateUser: (name: string) => Promise<boolean>;
    onUseAnonymous: () => void;
    onClose: () => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({
    users,
    currentUser,
    onSelectUser,
    onCreateUser,
    onUseAnonymous,
    onClose,
}) => {
    const [newUserName, setNewUserName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');

    const handleCreate = async () => {
        if (!newUserName.trim()) {
            setError('Tên người dùng không được để trống.');
            return;
        }
        setError('');
        setIsCreating(true);
        const success = await onCreateUser(newUserName.trim());
        if (success) {
            setNewUserName('');
        } else {
            setError('Tạo người dùng thất bại. Vui lòng thử lại.');
        }
        setIsCreating(false);
    };

    const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedUserIdString = e.target.value;
        if (!selectedUserIdString) {
            return;
        }
        const selectedUserId = Number(selectedUserIdString);
        const user = users.find(u => u.id === selectedUserId);
        if (user) {
            onSelectUser(user);
        }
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
                    <h2 className="text-2xl font-bold text-sky-400">Quản lý Hồ sơ</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                        <i className="fa-solid fa-times text-2xl"></i>
                    </button>
                </div>

                <div className="space-y-6">
                    <div>
                        <label htmlFor="user-select" className="block text-sm font-medium text-slate-300 mb-2">Chọn hồ sơ</label>
                        <select
                            id="user-select"
                            value={currentUser?.id || ''}
                            onChange={handleSelectChange}
                            className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                            <option value="">-- Chọn hồ sơ có sẵn --</option>
                            {users.map(user => (
                                <option key={user.id} value={user.id}>{user.name}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-slate-700" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-slate-800 text-slate-500">HOẶC</span>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="new-user-name" className="block text-sm font-medium text-slate-300 mb-2">Tạo hồ sơ mới</label>
                        <div className="flex gap-2">
                            <input
                                id="new-user-name"
                                type="text"
                                value={newUserName}
                                onChange={(e) => setNewUserName(e.target.value)}
                                placeholder="Nhập tên của bạn"
                                disabled={isCreating}
                                className="flex-grow bg-slate-700 border border-slate-600 rounded-md shadow-sm py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50"
                            />
                            <button onClick={handleCreate} disabled={isCreating || !newUserName.trim()} className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed">
                                {isCreating ? 'Đang tạo...' : 'Tạo'}
                            </button>
                        </div>
                        {error && <p className="text-red-400 text-sm mt-1">{error}</p>}
                    </div>

                    {currentUser && (
                        <div className="pt-6 border-t border-slate-700">
                            <button 
                                onClick={onUseAnonymous} 
                                className="w-full px-4 py-2 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-500 transition-colors"
                            >
                                Dùng với tư cách khách
                            </button>
                             <p className="text-xs text-slate-500 text-center mt-2">Tiến trình của bạn sẽ không được lưu lại.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserProfileModal;