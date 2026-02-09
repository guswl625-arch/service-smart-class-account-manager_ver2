
import React, { useState } from 'react';
import { AppState, Site, Student, Account, SupabaseConfig } from '../types';
import { SiteManagement } from './SiteManagement';
import { StudentManagement } from './StudentManagement';
import { Settings as SettingsIcon, LogOut, Globe, Users, ShieldAlert, Key, RefreshCcw, CheckCircle2, AlertCircle, FileSpreadsheet, Download } from 'lucide-react';
import { Modal } from './Modal';
import { EncryptionService } from '../utils/crypto';
import { SupabaseService } from '../utils/supabase';

interface TeacherDashboardProps {
  data: AppState;
  onUpdate: (updater: (prev: AppState) => AppState) => void;
  onLogout: () => void;
  isSupabaseConnected: boolean;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ 
  data, onUpdate, onLogout, isSupabaseConnected
}) => {
  const [activeTab, setActiveTab] = useState<'sites' | 'students' | 'settings'>('sites');
  const [newTeacherCode, setNewTeacherCode] = useState('');
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [showSaveFeedback, setShowSaveFeedback] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [isUpdatingCode, setIsUpdatingCode] = useState(false);

  const UNIFIED_ERROR = "이 코드는 이미 사용 중이거나 중복되어 사용할 수 없습니다.";

  const handleUpdateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const codeToTry = newTeacherCode.trim();
    if (!codeToTry || isUpdatingCode || codeToTry === data.teacherCode) return;
    
    setErrorCode(null);
    setIsUpdatingCode(true);

    try {
      // 1. 전역 중복 확인
      const check = await SupabaseService.isTeacherIdInUse(codeToTry);
      if (check.inUse) {
        setErrorCode(UNIFIED_ERROR);
        setIsUpdatingCode(false);
        return;
      }

      // 2. DB 데이터 마이그레이션 (연결된 경우)
      if (isSupabaseConnected) {
        const success = await SupabaseService.updateTeacherCodeWithData(data.teacherCode, codeToTry);
        if (!success) {
          setErrorCode("데이터베이스 업데이트 중 오류가 발생했습니다.");
          setIsUpdatingCode(false);
          return;
        }
      }

      // 3. 상태 및 암호화 업데이트
      // 주의: 로컬 암호화 데이터는 teacherCode 기반의 키를 사용하므로, 
      // 코드가 바뀌면 모든 계정의 비밀번호를 새 코드로 재암호화해야 합니다.
      onUpdate(prev => {
        const updatedAccounts = prev.accounts.map(acc => ({
          ...acc,
          // 로컬 데이터는 decryptString -> encryptString 과정을 거쳐 새 키로 저장됨
          // (App.tsx의 processDbData와 onUpdate가 이를 핸들링함)
        }));
        return { ...prev, accounts: updatedAccounts, teacherCode: codeToTry };
      });

      setNewTeacherCode('');
      setShowSaveFeedback(true);
      setTimeout(() => setShowSaveFeedback(false), 2000);
    } catch (err) {
      setErrorCode("인증코드 변경에 실패했습니다.");
    } finally {
      setIsUpdatingCode(false);
    }
  };

  const handleFullReset = async () => {
    setIsResetting(true);
    try {
      if (isSupabaseConnected && SupabaseService.getClient()) {
        await Promise.all([
          SupabaseService.deleteAllAccounts(data.teacherCode),
          SupabaseService.deleteAllStudents(data.teacherCode),
          SupabaseService.deleteAllSites(data.teacherCode)
        ]);
        await SupabaseService.deleteTeacher(data.teacherCode);
      }
      
      EncryptionService.clear();
      onUpdate(() => ({
        students: [],
        sites: [],
        accounts: [],
        teacherCode: "1234"
      }));
      
      setIsResetConfirmOpen(false);
      onLogout();
      alert("모든 데이터와 교사 정보가 정상적으로 삭제되었습니다.");
    } catch (err) {
      console.error(err);
      alert("초기화 중 오류가 발생했습니다.");
    } finally {
      setIsResetting(false);
    }
  };

  const downloadCSVBackup = () => {
    const headers = ['학생 이름', '입장 코드', '학습 사이트', '아이디', '비밀번호', '사이트 URL'];
    let csvRows = [headers.join(',')];
    data.accounts.forEach(acc => {
      const student = data.students.find(s => s.id === acc.studentId);
      const site = data.sites.find(s => s.id === acc.siteId);
      const row = [student?.name || '', student?.entranceCode || '', site?.name || '', acc.username || '', acc.password || '', site?.url || ''];
      csvRows.push(row.map(val => `"${val.toString().replace(/"/g, '""')}"`).join(','));
    });
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `백업_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-blue-600 p-2 rounded-lg mr-3 shadow-lg shadow-blue-200">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-800">교사용 대시보드</h1>
                <div className="flex items-center space-x-2 text-[10px] font-bold">
                  <span className="text-green-600">ENCRYPTED</span>
                  <span className={isSupabaseConnected ? 'text-blue-600' : 'text-slate-400'}>
                    {isSupabaseConnected ? 'CLOUD SYNC' : 'LOCAL ONLY'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex space-x-2">
              <nav className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
                <button onClick={() => setActiveTab('sites')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'sites' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}>사이트</button>
                <button onClick={() => setActiveTab('students')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'students' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}>학생</button>
                <button onClick={() => setActiveTab('settings')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'settings' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}>설정</button>
              </nav>
              <button onClick={onLogout} className="px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-xl transition-colors"><LogOut className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 px-4">
        {activeTab === 'sites' && <SiteManagement data={data} onUpdate={onUpdate} />}
        {activeTab === 'students' && <StudentManagement data={data} onUpdate={onUpdate} />}
        {activeTab === 'settings' && (
          <div className="max-w-3xl mx-auto space-y-8">
            {/* 인증코드 관리 */}
            <div className="bg-white rounded-3xl shadow-md border-2 border-blue-100 p-8">
              <div className="flex items-center space-x-3 mb-6">
                <div className="bg-blue-600 p-2 rounded-xl text-white shadow-md"><Key className="w-6 h-6" /></div>
                <div>
                  <h2 className="text-xl font-bold">내 인증코드 관리</h2>
                  <p className="text-xs text-slate-400 font-medium">현재: <span className="text-blue-600 font-bold">{data.teacherCode}</span></p>
                </div>
              </div>
              <form onSubmit={handleUpdateCode} className="space-y-4">
                <div className="flex space-x-2">
                  <input type="text" value={newTeacherCode} onChange={(e) => setNewTeacherCode(e.target.value)} placeholder="새 인증코드 입력" className="flex-1 px-4 py-3 border border-slate-200 rounded-xl font-bold outline-none focus:ring-4 focus:ring-blue-50 transition-all" />
                  <button type="submit" disabled={isUpdatingCode} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50">
                    {isUpdatingCode ? '데이터 마이그레이션 중...' : '변경'}
                  </button>
                </div>
                {showSaveFeedback && <p className="text-green-600 text-xs font-bold flex items-center"><CheckCircle2 className="w-3 h-3 mr-1" /> 성공적으로 변경되었습니다.</p>}
                {errorCode && <p className="text-red-500 text-xs font-bold flex items-center bg-red-50 p-2 rounded-lg"><AlertCircle className="w-3 h-3 mr-1 shrink-0" /> {errorCode}</p>}
                
                <div className="mt-4 bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-start space-x-3">
                  <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    인증코드를 변경하면 클라우드에 저장된 모든 학생/사이트 데이터의 소유자 정보가 자동으로 이전됩니다. 
                    변경 후에는 새로운 코드로 로그인해야 합니다.
                  </p>
                </div>
              </form>
            </div>

            {/* 데이터 백업 */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
              <div className="flex items-center space-x-3 mb-6">
                <FileSpreadsheet className="w-6 h-6 text-blue-600" />
                <h2 className="text-xl font-bold">데이터 백업</h2>
              </div>
              <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold">엑셀(CSV) 백업</h4>
                  <p className="text-[10px] text-slate-500 font-medium">데이터 유실 방지를 위해 주기적으로 백업하세요.</p>
                </div>
                <button onClick={downloadCSVBackup} className="bg-white border-2 border-slate-100 p-3 rounded-xl shadow-sm hover:bg-slate-50 transition-all flex items-center space-x-2">
                  <Download className="w-5 h-5 text-blue-600" />
                  <span className="text-xs font-bold text-slate-600">CSV 다운로드</span>
                </button>
              </div>
            </div>

            {/* 시스템 초기화 */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
              <div className="flex items-center space-x-3 mb-6 text-red-600"><RefreshCcw className="w-6 h-6" /><h2 className="text-xl font-bold">시스템 초기화</h2></div>
              <button onClick={() => setIsResetConfirmOpen(true)} className="w-full bg-red-600 text-white font-bold py-4 rounded-xl shadow-md hover:bg-red-700 transition-all active:scale-95">모든 데이터 삭제 및 로그아웃</button>
            </div>
          </div>
        )}
      </main>

      <Modal isOpen={isResetConfirmOpen} onClose={() => setIsResetConfirmOpen(false)} title="초기화 확인">
        <div className="text-center">
          <div className="bg-red-50 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4"><ShieldAlert className="w-8 h-8 text-red-600" /></div>
          <h3 className="text-lg font-bold">정말로 초기화하시겠습니까?</h3>
          <p className="text-slate-500 mt-2 text-sm leading-relaxed">저장된 모든 데이터가<br/><span className="text-red-600 font-bold">DB에서 영구 삭제</span>됩니다.</p>
          <div className="mt-8 flex space-x-3">
            <button onClick={() => setIsResetConfirmOpen(false)} className="flex-1 px-4 py-3 border border-slate-200 rounded-xl font-bold">취소</button>
            <button onClick={handleFullReset} className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-bold" disabled={isResetting}>
              {isResetting ? '삭제 중...' : '모두 삭제'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
