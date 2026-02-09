
import React, { useState, useEffect } from 'react';
import { Teacher } from '../types';
import { SupabaseService } from '../utils/supabase';
import { LogOut, Users, Key, RefreshCcw, ShieldAlert, Search, Database, UserX, Lock, UserCheck, Settings2, Github, Globe, ExternalLink } from 'lucide-react';
import { Modal } from './Modal';

interface MasterDashboardProps {
  onLogout: () => void;
}

export const MasterDashboard: React.FC<MasterDashboardProps> = ({ onLogout }) => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [confirmType, setConfirmType] = useState<'reset' | 'delete_account' | 'system_settings' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [newMasterPw, setNewMasterPw] = useState('');

  const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '환경변수 미설정';
  const supabaseKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '환경변수 미설정';

  useEffect(() => {
    loadTeachers();
  }, []);

  const loadTeachers = async () => {
    setLoading(true);
    const data = await SupabaseService.fetchAllTeachers();
    setTeachers(data);
    setLoading(false);
  };

  const handleResetCode = async () => {
    if (!selectedTeacher) return;
    setIsProcessing(true);
    const defaultCode = "teacher1234";
    const success = await SupabaseService.resetTeacherCode(selectedTeacher.id, defaultCode);
    if (success) {
      alert(`[${selectedTeacher.account_id || '교사'}]의 코드가 '${defaultCode}'로 초기화되었습니다.`);
      await loadTeachers();
    } else {
      alert("초기화 중 오류가 발생했습니다.");
    }
    setConfirmType(null);
    setSelectedTeacher(null);
    setIsProcessing(false);
  };

  const handleDeleteAccount = async () => {
    if (!selectedTeacher) return;
    setIsProcessing(true);
    const success = await SupabaseService.deleteTeacherAccount(selectedTeacher.id);
    if (success) {
      alert(`[${selectedTeacher.account_id || '교사'}] 계정과 모든 데이터가 영구 삭제되었습니다.`);
      await loadTeachers();
    } else {
      alert("삭제 중 오류가 발생했습니다.");
    }
    setConfirmType(null);
    setSelectedTeacher(null);
    setIsProcessing(false);
  };

  const handleMasterPwChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMasterPw.trim()) return;
    setIsProcessing(true);
    const success = await SupabaseService.updateMasterPassword(newMasterPw.trim());
    if (success) {
      alert("마스터 비밀번호가 변경되었습니다.");
      setNewMasterPw('');
    } else {
      alert("비밀번호 변경 실패");
    }
    setIsProcessing(false);
  };

  const filteredTeachers = teachers.filter(t => {
    const searchLower = search.toLowerCase();
    return (t.account_id || '아이디 미지정 교사').toLowerCase().includes(searchLower) || t.id.toLowerCase().includes(searchLower);
  });

  return (
    <div className="min-h-screen bg-slate-900 text-white font-['Pretendard']">
      <header className="bg-slate-800 border-b border-slate-700 p-6 sticky top-0 z-30 shadow-2xl backdrop-blur-md bg-opacity-90">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-500 p-2.5 rounded-2xl text-white shadow-lg shadow-amber-500/20">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter">MASTER SYSTEM</h1>
              <p className="text-[10px] font-bold text-amber-500 tracking-widest uppercase">Admin Management</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => setConfirmType('system_settings')}
              className="p-3 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-2xl transition-all border border-slate-600 shadow-lg group"
              title="시스템 설정"
            >
              <Settings2 className="w-6 h-6 group-hover:rotate-45 transition-transform duration-300" />
            </button>
            <button onClick={onLogout} className="flex items-center space-x-2 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white px-5 py-2.5 rounded-2xl font-bold transition-all border border-red-500/20">
              <LogOut className="w-4 h-4" />
              <span>로그아웃</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-8 lg:p-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div>
            <h2 className="text-4xl font-black mb-3">교사 계정 관리자</h2>
            <p className="text-slate-400 font-medium">등록된 모든 선생님들을 아이디로 확인하고 관리하세요.</p>
          </div>
          <div className="relative w-full md:w-96">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input 
              type="text" 
              placeholder="교사 아이디 검색..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-14 pr-6 py-5 bg-slate-800 border-2 border-slate-700 rounded-[2rem] outline-none focus:border-amber-500 transition-all font-bold shadow-inner text-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {loading ? (
            <div className="py-32 text-center">
              <RefreshCcw className="w-12 h-12 animate-spin mx-auto text-slate-700 mb-4" />
              <p className="text-slate-500 font-bold">교사 목록을 불러오는 중...</p>
            </div>
          ) : filteredTeachers.map((teacher) => (
            <div 
              key={teacher.id} 
              className="bg-slate-800/50 rounded-[2.5rem] p-8 flex flex-col lg:flex-row items-center justify-between gap-8 border border-slate-700 hover:border-amber-500/40 transition-all shadow-xl group hover:bg-slate-800"
            >
              <div className="flex items-center space-x-6 w-full lg:w-auto">
                <div className="bg-slate-700 p-5 rounded-3xl group-hover:bg-amber-500 transition-all">
                  <UserCheck className="w-8 h-8 text-amber-500 group-hover:text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-white mb-1">
                    {teacher.account_id || '아이디 미지정 교사'}
                  </h3>
                  <div className="flex items-center space-x-3 bg-slate-900/30 px-3 py-1.5 rounded-xl border border-slate-700">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">인증코드</span>
                    <span className="text-sm font-black text-slate-600 tracking-[0.3em]">••••••</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full lg:w-auto">
                <button 
                  onClick={() => { setSelectedTeacher(teacher); setConfirmType('reset'); }}
                  className="flex-1 lg:flex-none flex items-center justify-center space-x-2 bg-slate-700 hover:bg-slate-600 px-6 py-4 rounded-2xl font-bold transition-all border border-slate-600"
                >
                  <Key className="w-4 h-4 text-amber-500" />
                  <span>코드 초기화</span>
                </button>
                <button 
                  onClick={() => { setSelectedTeacher(teacher); setConfirmType('delete_account'); }}
                  className="flex-1 lg:flex-none flex items-center justify-center space-x-2 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white px-6 py-4 rounded-2xl font-bold transition-all border border-red-500/20 shadow-md"
                >
                  <UserX className="w-4 h-4" />
                  <span>계정 삭제</span>
                </button>
              </div>
            </div>
          ))}
          
          {!loading && filteredTeachers.length === 0 && (
            <div className="py-32 text-center bg-slate-800/30 rounded-[3rem] border-2 border-dashed border-slate-700">
              <Users className="w-16 h-16 text-slate-700 mx-auto mb-6" />
              <p className="text-slate-500 font-black text-xl">검색 결과가 없습니다.</p>
            </div>
          )}
        </div>
      </main>

      {/* 시스템 설정 모달 (링크 및 마스터 비번 변경) */}
      <Modal isOpen={confirmType === 'system_settings'} onClose={() => setConfirmType(null)} title="시스템 인프라 및 보안 설정" maxWidth="max-w-2xl">
        <div className="space-y-8">
          {/* 주요 관리 링크 */}
          <div className="grid grid-cols-3 gap-3">
            <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-500 hover:bg-emerald-50 transition-all group shadow-sm">
              <Database className="w-6 h-6 text-emerald-500 mb-2" />
              <span className="text-[10px] font-black text-slate-600 uppercase">Supabase</span>
            </a>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-slate-900 hover:bg-slate-100 transition-all shadow-sm">
              <Github className="w-6 h-6 text-slate-900 mb-2" />
              <span className="text-[10px] font-black text-slate-600 uppercase">GitHub</span>
            </a>
            <a href="https://vercel.com" target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-600 hover:bg-blue-50 transition-all shadow-sm">
              <Globe className="w-6 h-6 text-blue-600 mb-2" />
              <span className="text-[10px] font-black text-slate-600 uppercase">Vercel</span>
            </a>
          </div>

          {/* 인프라 정보 섹션 */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4 shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Connect Info (Environment)</span>
              <ExternalLink className="w-3 h-3 text-emerald-500" />
            </div>
            <div className="space-y-3">
              <div>
                <span className="text-[9px] text-slate-500 font-bold mb-1 block">SUPABASE_URL</span>
                <code className="text-[10px] bg-slate-800 px-3 py-2 rounded-lg text-emerald-400 font-mono block break-all border border-slate-700">{supabaseUrl}</code>
              </div>
              <div>
                <span className="text-[9px] text-slate-500 font-bold mb-1 block">SUPABASE_ANON_KEY</span>
                <code className="text-[10px] bg-slate-800 px-3 py-2 rounded-lg text-emerald-400 font-mono block break-all border border-slate-700 line-clamp-1">{supabaseKey}</code>
              </div>
            </div>
          </div>

          {/* 마스터 비번 변경 섹션 */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-slate-800 font-black text-lg flex items-center mb-4">
              <Lock className="w-5 h-5 mr-2 text-amber-500" />
              마스터 계정 보안 관리
            </h4>
            
            {/* 안내 문구 개선: 명시성 강화 */}
            <div className="bg-slate-100 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start space-x-3 mb-6">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-800 font-bold leading-relaxed">
                마스터 비밀번호는 시스템 전체 권한을 보호합니다. <br/>
                <span className="text-amber-700">변경 시 즉시 적용되므로 반드시 기록해 두시기 바랍니다.</span>
              </p>
            </div>

            <form onSubmit={handleMasterPwChange} className="flex gap-2">
              <input 
                type="text"
                placeholder="새 마스터 비밀번호 입력"
                value={newMasterPw}
                onChange={(e) => setNewMasterPw(e.target.value)}
                className="flex-1 px-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-amber-500 transition-all font-bold text-slate-800 text-sm"
              />
              <button type="submit" disabled={isProcessing} className="px-8 py-4 bg-slate-900 text-white rounded-xl font-bold shadow-xl hover:bg-slate-800 transition-all active:scale-95">
                {isProcessing ? '처리 중' : '변경 완료'}
              </button>
            </form>
          </div>
        </div>
      </Modal>

      {/* 기타 확인 모달 */}
      <Modal 
        isOpen={!!confirmType && confirmType !== 'system_settings'} 
        onClose={() => { setConfirmType(null); setSelectedTeacher(null); }}
        title={confirmType === 'reset' ? '인증코드 초기화' : '계정 삭제'}
      >
        <div className="text-center">
          <div className={`p-6 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-8 shadow-2xl ${
            confirmType === 'reset' ? 'bg-amber-100 text-amber-600 shadow-amber-100' : 'bg-red-100 text-red-600 shadow-red-100'
          }`}>
            <ShieldAlert className="w-12 h-12" />
          </div>
          <h4 className="text-slate-900 text-2xl font-black mb-4">정말로 실행하시겠습니까?</h4>
          <p className="text-slate-500 font-medium mb-10 leading-relaxed px-4">
            {confirmType === 'reset' 
              ? `[${selectedTeacher?.account_id || '해당 교사'}]의 코드가 'teacher1234'로 초기화됩니다.`
              : `[${selectedTeacher?.account_id || '해당 교사'}] 계정과 모든 데이터가 DB에서 영구 삭제됩니다.`}
          </p>
          <div className="flex gap-3">
            <button onClick={() => { setConfirmType(null); setSelectedTeacher(null); }} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl font-bold">취소</button>
            <button 
              onClick={confirmType === 'reset' ? handleResetCode : handleDeleteAccount}
              disabled={isProcessing}
              className={`flex-1 py-5 text-white rounded-2xl font-bold shadow-xl ${
                confirmType === 'reset' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {isProcessing ? '처리 중...' : '확인 및 실행'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
