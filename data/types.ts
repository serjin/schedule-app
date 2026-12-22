import type { Category } from '@/constants/theme';

export type ScheduleEvent = {
  id: string;
  title: string;
  category: Category;
  date: string; // 'YYYY-MM-DD'
  start: string; // 'HH:MM'
  end: string; // 'HH:MM'
  place?: string;
  fromFile?: 'etsy' | 'mine'; // 할 일 파일에서 온 일정 (앱에서 수정 안 됨)
};

export type Todo = {
  id: string;
  title: string;
  date?: string; // 날짜가 없으면 '할 일' 탭에만 보임
  done: boolean;
};
