
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseConfig, AppState, Student, Site, Account, Teacher } from '../types';

let supabase: SupabaseClient | null = null;

export const SupabaseService = {
  init(config: SupabaseConfig) {
    if (!config.url || !config.anonKey) return null;
    supabase = createClient(config.url, config.anonKey);
    return supabase;
  },

  getClient() {
    return supabase;
  },

  /**
   * 교사 등록: 입력받은 accountId와 authCode를 DB에 저장
   */
  async registerTeacher(accountId: string, authCode: string): Promise<{ success: boolean; message?: string }> {
    if (!supabase) return { success: false, message: "DB 연결이 설정되지 않았습니다." };
    
    const cleanAuthCode = authCode.trim();
    const upperCode = cleanAuthCode.toUpperCase();
    const UNIFIED_ERROR = "이 인증코드는 이미 사용 중이거나 다른 학생/교사의 코드와 중복됩니다.";

    try {
      // 1. 중복 확인 (인증코드 기준)
      const { data: existingTeacher } = await supabase.from('teachers').select('id').eq('id', cleanAuthCode).maybeSingle();
      if (existingTeacher) return { success: false, message: UNIFIED_ERROR };

      const { data: existingStudent } = await supabase.from('students').select('id').eq('entranceCode', upperCode).maybeSingle();
      if (existingStudent) return { success: false, message: UNIFIED_ERROR };

      // 2. 교사 계정 생성
      const { error: insertError } = await supabase.from('teachers').insert([
        { 
          id: cleanAuthCode, 
          account_id: accountId.trim(),
          created_at: new Date().toISOString()
        }
      ]);
      
      if (insertError) {
        if (insertError.message.includes('account_id')) {
          return { success: false, message: "DB 설정 오류: 'account_id' 컬럼이 없습니다. 관리자에게 SQL 실행을 요청하세요." };
        }
        return { success: false, message: `등록 실패: ${insertError.message}` };
      }

      return { true: true } as any || { success: true };
    } catch (err: any) {
      return { success: false, message: `서버 통신 오류: ${err.message}` };
    }
  },

  async getMasterPassword(): Promise<string> {
    if (!supabase) return "2026hazel";
    try {
      const { data } = await supabase.from('system_settings').select('value').eq('key', 'master_password').maybeSingle();
      return data?.value || "2026hazel";
    } catch (e) {
      return "2026hazel";
    }
  },

  async updateMasterPassword(newPass: string): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase.from('system_settings').upsert({ key: 'master_password', value: newPass });
      return !error;
    } catch (e) {
      return false;
    }
  },

  async fetchAllTeachers(): Promise<Teacher[]> {
    if (!supabase) return [];
    try {
      const { data } = await supabase.from('teachers').select('*').order('created_at', { ascending: false });
      return data || [];
    } catch (e) {
      return [];
    }
  },

  /**
   * 교사 코드 변경 및 모든 연관 데이터 마이그레이션
   */
  async updateTeacherCodeWithData(oldCode: string, newCode: string): Promise<boolean> {
    if (!supabase) return false;
    try {
      // 1. 먼저 새로운 교사 레코드를 생성 (PK 변경을 위해 복사 후 삭제 전략)
      const { data: oldTeacher } = await supabase.from('teachers').select('*').eq('id', oldCode).maybeSingle();
      if (!oldTeacher) return false;

      const { error: insertError } = await supabase.from('teachers').insert([{
        ...oldTeacher,
        id: newCode
      }]);
      if (insertError) return false;

      // 2. 연관된 모든 테이블의 teacher_id를 새 코드로 업데이트
      await Promise.all([
        supabase.from('students').update({ teacher_id: newCode }).eq('teacher_id', oldCode),
        supabase.from('sites').update({ teacher_id: newCode }).eq('teacher_id', oldCode),
        supabase.from('accounts').update({ teacher_id: newCode }).eq('teacher_id', oldCode)
      ]);

      // 3. 이전 교사 레코드 삭제
      await supabase.from('teachers').delete().eq('id', oldCode);
      
      return true;
    } catch (e) {
      console.error("Migration error:", e);
      return false;
    }
  },

  async resetTeacherCode(oldCode: string, newCode: string): Promise<boolean> {
    return this.updateTeacherCodeWithData(oldCode, newCode);
  },

  async checkTeacherExists(code: string): Promise<boolean> {
    if (!supabase) return false;
    const { data } = await supabase.from('teachers').select('id').eq('id', code).maybeSingle();
    return !!data;
  },

  async deleteTeacherAccount(teacherCode: string): Promise<boolean> {
    if (!supabase) return false;
    try {
      await Promise.all([
        this.deleteAllAccounts(teacherCode),
        this.deleteAllStudents(teacherCode),
        this.deleteAllSites(teacherCode)
      ]);
      const { error } = await supabase.from('teachers').delete().eq('id', teacherCode);
      return !error;
    } catch (e) {
      return false;
    }
  },

  async deleteTeacher(code: string) {
    if (!supabase) return;
    return await supabase.from('teachers').delete().eq('id', code);
  },

  async fetchAllData(teacherCode: string): Promise<Partial<AppState> | null> {
    if (!supabase) return null;
    const [students, sites, accounts] = await Promise.all([
      supabase.from('students').select('*').eq('teacher_id', teacherCode),
      supabase.from('sites').select('*').eq('teacher_id', teacherCode),
      supabase.from('accounts').select('*').eq('teacher_id', teacherCode)
    ]);
    return {
      students: students.data || [],
      sites: sites.data || [],
      accounts: accounts.data || []
    };
  },

  async upsertStudent(student: Student, teacherCode: string) {
    if (!supabase) return;
    return await supabase.from('students').upsert({ ...student, teacher_id: teacherCode });
  },

  async deleteStudent(id: string) {
    if (!supabase) return;
    return await supabase.from('students').delete().eq('id', id);
  },

  async isEntranceCodeInUse(code: string, currentStudentId?: string): Promise<{ inUse: boolean }> {
    if (!supabase) return { inUse: false };
    const upperCode = code.toUpperCase();
    const { data: teacher } = await supabase.from('teachers').select('id').eq('id', code).maybeSingle();
    if (teacher) return { inUse: true };
    const { data: students } = await supabase.from('students').select('id').eq('entranceCode', upperCode);
    if (students && students.length > 0) {
      if (currentStudentId && students.length === 1 && students[0].id === currentStudentId) return { inUse: false };
      return { inUse: true };
    }
    return { inUse: false };
  },

  async isTeacherIdInUse(code: string): Promise<{ inUse: boolean }> {
    if (!supabase) return { inUse: false };
    const { data: teacher } = await supabase.from('teachers').select('id').eq('id', code).maybeSingle();
    if (teacher) return { inUse: true };
    const { data: student } = await supabase.from('students').select('id').eq('entranceCode', code.toUpperCase()).maybeSingle();
    if (student) return { inUse: true };
    return { inUse: false };
  },

  async deleteAllStudents(teacherCode: string) {
    if (!supabase) return;
    return await supabase.from('students').delete().eq('teacher_id', teacherCode);
  },

  async upsertSite(site: Site, teacherCode: string) {
    if (!supabase) return;
    return await supabase.from('sites').upsert({ ...site, teacher_id: teacherCode });
  },

  async deleteSite(id: string) {
    if (!supabase) return;
    return await supabase.from('sites').delete().eq('id', id);
  },

  async deleteAllSites(teacherCode: string) {
    if (!supabase) return;
    return await supabase.from('sites').delete().eq('teacher_id', teacherCode);
  },

  async upsertAccount(account: Account, teacherCode: string) {
    if (!supabase) return;
    return await supabase.from('accounts').upsert({ ...account, teacher_id: teacherCode });
  },

  async deleteAccount(id: string) {
    if (!supabase) return;
    return await supabase.from('accounts').delete().eq('id', id);
  },

  async deleteAccountsByStudent(studentId: string) {
    if (!supabase) return;
    return await supabase.from('accounts').delete().eq('studentId', studentId);
  },

  async deleteAccountsBySite(siteId: string) {
    if (!supabase) return;
    return await supabase.from('accounts').delete().eq('siteId', siteId);
  },

  async deleteAllAccounts(teacherCode: string) {
    if (!supabase) return;
    return await supabase.from('accounts').delete().eq('teacher_id', teacherCode);
  }
};
