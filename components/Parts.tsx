import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, CATEGORY, CATEGORY_ORDER } from '@/constants/theme';
import type { ScheduleEvent, Todo } from '@/data/types';

// 일정 추가/수정 화면 열기
export function openEvent(params: { id?: string; date?: string; start?: string; end?: string }) {
  router.push({ pathname: '/event', params });
}

// 시계 줄과 제목 사이 간격. 링크(웹) 버전은 아이폰이 시계 줄 아래를 살짝 흐리게 덮어서 더 띄움
const TITLE_GAP = Platform.OS === 'web' ? 34 : 14;

// 화면 맨 위 제목 (네이비 영역)
export function ScreenTitle({ small, title, right }: { small?: string; title: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.titleWrap, { paddingTop: insets.top + TITLE_GAP }]}>
      <View style={s.titleRow}>
        <View style={{ flex: 1 }}>
          {small ? <Text style={s.titleSmall}>{small}</Text> : null}
          <Text style={s.title}>{title}</Text>
        </View>
        {right}
      </View>
    </View>
  );
}

// 제목 영역 오른쪽 이전 / 오늘 / 다음 버튼
export function HeaderNav({ onPrev, onToday, onNext }: { onPrev: () => void; onToday: () => void; onNext: () => void }) {
  return (
    <View style={s.hNav}>
      <Pressable style={s.hBtn} onPress={onPrev}>
        <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
      </Pressable>
      <Pressable style={s.hBtn} onPress={onToday}>
        <Text style={s.hToday}>오늘</Text>
      </Pressable>
      <Pressable style={s.hBtn} onPress={onNext}>
        <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

// 수업 / 공연 / 그 외 색 설명
export function Legend() {
  return (
    <View style={s.legend}>
      {CATEGORY_ORDER.map((c) => (
        <View key={c} style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: CATEGORY[c].color }]} />
          <Text style={s.legendText}>{CATEGORY[c].label}</Text>
        </View>
      ))}
    </View>
  );
}

// 일정 카드 한 줄
export function EventCard({
  ev,
  state,
  onPress,
}: {
  ev: ScheduleEvent;
  state?: 'past' | 'now' | 'next';
  onPress?: () => void;
}) {
  const cat = CATEGORY[ev.category];
  const strong = ev.category === 'show'; // 공연만 네이비 카드
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.card,
        strong ? s.cardStrong : s.cardPlain,
        state === 'past' && { opacity: 0.55 },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={s.cardBody}>
        <View style={s.cardTop}>
          <View style={[s.badge, s.badgeRow, { backgroundColor: strong ? 'rgba(255,255,255,0.16)' : '#F1F2F4' }]}>
            <View style={[s.dot, { backgroundColor: strong ? '#F4B9C7' : cat.color }]} />
            <Text style={[s.badgeText, { color: strong ? '#FFFFFF' : C.text }]}>{cat.label}</Text>
          </View>
          {ev.fromFile ? (
            <View style={[s.badge, { backgroundColor: strong ? 'rgba(255,255,255,0.16)' : '#EEF1F6' }]}>
              <Text style={[s.badgeText, { color: strong ? '#FFFFFF' : C.navy }]}>
                {ev.fromFile === 'etsy' ? '엣시 목록' : '내 목록'}
              </Text>
            </View>
          ) : null}
          {state === 'now' ? (
            <View style={[s.badge, { backgroundColor: strong ? '#FFFFFF' : C.navy }]}>
              <Text style={[s.badgeText, { color: strong ? C.navy : C.onNavy }]}>진행 중</Text>
            </View>
          ) : null}
        </View>
        <Text style={[s.cardTitle, strong && { color: '#FFFFFF' }]} numberOfLines={1}>
          {ev.title}
        </Text>
        <Text style={[s.cardMeta, strong && { color: '#DCE3EF' }]}>
          {ev.start} – {ev.end}
          {ev.place ? `  ·  ${ev.place}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

// 할 일 한 줄 (누르면 체크)
export function TodoRow({
  todo,
  onPress,
  showDate,
  tag,
}: {
  todo: Pick<Todo, 'title' | 'done'>;
  onPress: () => void;
  showDate?: string;
  tag?: string;
}) {
  return (
    <Pressable onPress={onPress} style={s.todoRow}>
      <Ionicons
        name={todo.done ? 'checkmark-circle' : 'ellipse-outline'}
        size={24}
        color={todo.done ? C.navy : '#B6BAC3'}
      />
      <View style={{ flex: 1 }}>
        <Text style={[s.todoText, todo.done && s.todoDone]}>{todo.title}</Text>
        {showDate || tag ? (
          <View style={s.todoMeta}>
            {tag ? (
              <View style={s.todoTag}>
                <Text style={s.todoTagText}>{tag}</Text>
              </View>
            ) : null}
            {showDate ? <Text style={s.todoDate}>{showDate}</Text> : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export function SectionTitle({ title, right }: { title: string; right?: string }) {
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionTitle}>{title}</Text>
      {right ? <Text style={s.sectionRight}>{right}</Text> : null}
    </View>
  );
}

// 공휴일 표시
export function HolidayBanner({ name }: { name: string }) {
  return (
    <View style={s.holiday}>
      <Ionicons name="flag-outline" size={16} color="#C0475E" />
      <Text style={s.holidayText}>공휴일 · {name}</Text>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <View style={s.empty}>
      <Text style={s.emptyText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  titleWrap: {
    backgroundColor: C.navy,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  hNav: { flexDirection: 'row', gap: 6, paddingBottom: 4 },
  hBtn: {
    height: 32,
    minWidth: 32,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hToday: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  titleSmall: { fontSize: 14, fontWeight: '600', color: '#DCE3EF', marginBottom: 2 },
  title: { fontSize: 28, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },

  legend: { flexDirection: 'row', gap: 14, paddingHorizontal: 20, paddingBottom: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 12, fontWeight: '600', color: C.sub },

  card: {
    flexDirection: 'row',
    borderRadius: 14,
    overflow: 'hidden',
  },
  cardPlain: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  cardStrong: { backgroundColor: C.navy },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  cardBody: { flex: 1, paddingVertical: 12, paddingHorizontal: 14, gap: 4 },
  cardTop: { flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.text },
  cardMeta: { fontSize: 13, color: C.sub },

  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  todoText: { fontSize: 15, color: C.text, fontWeight: '500' },
  todoDone: { color: '#A3A8B2', textDecorationLine: 'line-through' },
  todoDate: { fontSize: 12, color: C.sub },
  todoMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  todoTag: { backgroundColor: '#EEF1F6', borderRadius: 5, paddingHorizontal: 6, paddingVertical: 1 },
  todoTagText: { fontSize: 11, fontWeight: '700', color: C.navy },

  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: C.text },
  sectionRight: { fontSize: 13, color: C.sub, fontWeight: '600' },

  holiday: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FBEAED',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  holidayText: { fontSize: 14, fontWeight: '700', color: '#C0475E' },

  empty: { paddingVertical: 18, alignItems: 'center' },
  emptyText: { fontSize: 14, color: C.sub },
});
