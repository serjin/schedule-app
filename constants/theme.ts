// 앱 전체에서 쓰는 색
export const C = {
  bg: '#F7F7F5',
  card: '#FFFFFF',
  navy: '#2E4368',
  text: '#1F2433',
  sub: '#6B7180',
  line: '#E6E7EA',
  todayBg: '#2E4368',
  onNavy: '#FFFFFF',
};

export type Category = 'class' | 'show' | 'work' | 'etc';

// 일정 종류별 색: 수업 / 공연 / 업무 / 그 외
export const CATEGORY: Record<Category, { label: string; color: string; soft: string; icon: string }> = {
  class: { label: '수업', color: '#2E4368', soft: '#E3E8F1', icon: 'school-outline' },
  show: { label: '공연', color: '#A2445A', soft: '#F6E5E9', icon: 'ticket-outline' },
  work: { label: '업무', color: '#8A6A3B', soft: '#F3ECDF', icon: 'briefcase-outline' },
  etc: { label: '그 외', color: '#3F7D6E', soft: '#E2EFEB', icon: 'ellipse-outline' },
};

export const CATEGORY_ORDER: Category[] = ['class', 'show', 'work', 'etc'];
