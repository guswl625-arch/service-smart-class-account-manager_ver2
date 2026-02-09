
import React, { useState } from 'react';
import { ShieldCheck, Sparkles, ArrowRight, Info, ChevronLeft, User } from 'lucide-react';
import { SupabaseService } from '../utils/supabase';

interface TeacherRegistrationProps {
  onRegister: (code: string) => void;
  onCancel: () => void;
}

export const TeacherRegistration: React.FC<TeacherRegistrationProps> = ({ onRegister, onCancel }) => {
  const [accountId, setAccountId] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAccountId = accountId.trim();
    const cleanAuthCode = authCode.trim();

    if (cleanAccountId.length < 2) {
      alert("교사 아이디는 최소 2자 이상이어야 합니다.");
      return;
    }
    if (cleanAuthCode.length < 4) {
      alert("인증 코드는 최소 4자 이상이어야 합니다.");
      return;
    }

    setIsChecking(true);
    const result = await SupabaseService.registerTeacher(cleanAccountId, cleanAuthCode);
    if (!result.success) {
      alert(result.message);
      setIsChecking(false);
      return;
    }

    onRegister(cleanAuthCode);
    setIsChecking(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-blue-700 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl p-10 w-full max-w-lg relative overflow-hidden">
        <button onClick={onCancel} className="absolute top-8 left-8 text-slate-400 hover:text-indigo-600 transition-colors flex items-center space-x-1 font-bold text-sm z-20">
          <ChevronLeft className="w-4 h-4" />
          <span>뒤로가기</span>
        </button>

        <div className="relative z-10 pt-4">
          <div className="bg-indigo-100 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
            <ShieldCheck className="w-10 h-10 text-indigo-600" />
          </div>

          <h1 className="text-3xl font-black text-slate-800 mb-2 leading-tight">스마트 클래스<br/>교사 등록</h1>
          <p className="text-slate-500 font-medium mb-8">아이디와 입장 코드를 설정하세요.</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">교사 아이디 (식별용)</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input required type="text" value={accountId} onChange={(e) => setAccountId(e.target.value)} placeholder="예: 스마트초 김교사" disabled={isChecking} className="w-full pl-12 pr-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 transition-all font-bold text-lg" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">사용할 인증 코드 (로그인 비밀번호)</label>
              <input required type="text" value={authCode} onChange={(e) => setAuthCode(e.target.value)} placeholder="최소 4자 이상" disabled={isChecking} className="w-full px-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 transition-all font-bold text-lg text-center tracking-widest" />
            </div>

            <div className="bg-blue-50 p-4 rounded-xl flex items-start space-x-3 mb-2">
              <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-blue-800 leading-tight font-medium">로그인 시에는 오직 **인증 코드**만 입력하면 됩니다. 아이디는 관리자가 선생님을 확인하기 위한 용도입니다.</p>
            </div>

            <button type="submit" disabled={isChecking} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl shadow-xl flex items-center justify-center space-x-2 group transition-all active:scale-95 disabled:opacity-50">
              <span className="text-lg">{isChecking ? '등록 중...' : '등록하고 시작하기'}</span>
              {!isChecking && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
