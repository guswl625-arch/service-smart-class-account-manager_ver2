
export interface Student {
  id: string;
  name: string;
  entranceCode: string;
  teacher_id?: string;
}

export interface Teacher {
  id: string; // 인증코드 (로그인 키 / PK)
  account_id?: string; // 교사 식별 아이디 (선택적 컬럼)
  created_at?: string;
}

export interface Site {
  id: string;
  name: string;
  url: string;
  description: string;
  teacher_id?: string;
}

export interface Account {
  id: string;
  siteId: string;
  studentId: string;
  username: string;
  password: string; 
  teacher_id?: string;
}

export type AuthRole = 'master' | 'teacher' | 'student' | null;

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface AppState {
  students: Student[];
  sites: Site[];
  accounts: Account[];
  teacherCode: string;
  supabaseConfig?: SupabaseConfig;
}
