import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, CATEGORY } from '@/constants/theme';
import { Legend, openEvent, ScreenTitle } from '@/components/Parts';
import type { ScheduleEvent } from '@/data/types';
import { eventsOn, useSchedule } from '@/store/ScheduleContext';
import { addDays, DAY_NAMES, startOfWeek, toKey, toMinutes } from '@/utils/date';

const START_HOUR = 9; // 시간표 시작
const END_HOUR = 23; // 시간표 끝
const HOUR_H = 46; // 1시간 높이
const TIME_COL = 34; // 왼쪽 시간 칸 너비

// 시간이 겹치는 일정은 칸을 나눠서 나란히 보여 주기
function layoutLanes(evs: ScheduleEvent[]) {
  const out: { ev: ScheduleEvent; lane: number; lanes: number }[] = [];
  let cluster: { ev: ScheduleEvent; lane: number }[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    cluster.forEach((c) => out.push({ ...c, lanes }));
    cluster = [];
  };
  for (const ev of evs) {
    const s = toMinutes(ev.start);
    const e = toMinutes(ev.end);
    if (cluster.length && s >= clusterEnd) flush();
    const laneEnds: number[] = [];
    cluster.forEach((c) => {
      laneEnds[c.lane] = Math.max(laneEnds[c.lane] ?? 0, toMinutes(c.ev.end));
    });
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) lane = laneEnds.length;
    cluster.push({ ev, lane });
    clusterEnd = Math.max(clusterEnd, e);
  }
  if (cluster.length) flush();
  return out;
}

// 주간 탭: 일~토 시간표
export default function WeekScreen() {
  const { allEvents: events, holidays } = useSchedule();
  const [offset, setOffset] = useState(0); // 0 = 이번 주
  const today = new Date();
  const todayKey = toKey(today);
  const sun = addDays(startOfWeek(today), offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(sun, i));
  const sat = days[6];

  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  const label = offset === 0 ? '이번 주' : offset === -1 ? '지난주' : offset === 1 ? '다음 주' : `${offset > 0 ? '+' : ''}${offset}주`;

  return (
    <View style={s.screen}>
      <ScreenTitle
        small={`${sun.getMonth() + 1}월 ${sun.getDate()}일 – ${sat.getMonth() + 1}월 ${sat.getDate()}일`}
        title={label}
      />

      <View style={s.nav}>
        <Legend />
        <View style={s.navBtns}>
          <Pressable style={s.navBtn} onPress={() => setOffset(offset - 1)}>
            <Ionicons name="chevron-back" size={18} color={C.navy} />
          </Pressable>
          <Pressable style={s.navBtn} onPress={() => setOffset(0)}>
            <Text style={s.navToday}>오늘</Text>
          </Pressable>
          <Pressable style={s.navBtn} onPress={() => setOffset(offset + 1)}>
            <Ionicons name="chevron-forward" size={18} color={C.navy} />
          </Pressable>
        </View>
      </View>

      {/* 요일 머리줄 */}
      <View style={s.headRow}>
        <View style={{ width: TIME_COL }} />
        {days.map((d) => {
          const isToday = toKey(d) === todayKey;
          const holiday = holidays[toKey(d)];
          return (
            <View key={toKey(d)} style={s.headCell}>
              <Text style={[s.headDay, (d.getDay() === 0 || holiday) && { color: '#C0475E' }]}>{DAY_NAMES[d.getDay()]}</Text>
              <View style={[s.headNumWrap, isToday && { backgroundColor: C.navy }]}>
                <Text style={[s.headNum, holiday && { color: '#C0475E' }, isToday && { color: C.onNavy }]}>{d.getDate()}</Text>
              </View>
              <Text style={s.headHoliday}>{holiday ? '공휴일' : ' '}</Text>
            </View>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={s.grid}>
          {/* 왼쪽 시간 */}
          <View style={{ width: TIME_COL }}>
            {hours.map((h) => (
              <View key={h} style={{ height: HOUR_H }}>
                <Text style={s.hourText}>{h}</Text>
              </View>
            ))}
          </View>

          {/* 요일 칸 */}
          {days.map((d) => {
            const key = toKey(d);
            const isToday = key === todayKey;
            return (
              <View key={key} style={[s.dayCol, isToday && { backgroundColor: '#EEF1F6' }]}>
                {hours.map((h) => (
                  <View key={h} style={s.hourLine} />
                ))}
                {layoutLanes(eventsOn(events, key)).map(({ ev, lane, lanes }) => {
                  const cat = CATEGORY[ev.category];
                  const top = ((toMinutes(ev.start) - START_HOUR * 60) / 60) * HOUR_H;
                  const height = Math.max(((toMinutes(ev.end) - toMinutes(ev.start)) / 60) * HOUR_H - 2, 18);
                  return (
                    <Pressable
                      key={ev.id}
                      onPress={ev.fromFile ? undefined : () => openEvent({ id: ev.id })}
                      style={[
                        s.block,
                        { top, height, backgroundColor: cat.color, left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%` },
                      ]}
                    >
                      {lanes === 1 ? <Text style={s.blockTime}>{ev.start}</Text> : null}
                      <Text style={[s.blockTitle, lanes > 1 && s.blockTitleNarrow]} numberOfLines={lanes > 1 ? 2 : 3}>
                        {lanes > 1 ? ev.title.slice(0, 2) : ev.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 16, paddingTop: 18 },
  navBtns: { flexDirection: 'row', gap: 6, paddingBottom: 10 },
  navBtn: {
    height: 30,
    minWidth: 30,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navToday: { fontSize: 12, fontWeight: '700', color: C.navy },

  headRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  headCell: { flex: 1, alignItems: 'center', gap: 3 },
  headDay: { fontSize: 11, fontWeight: '700', color: C.sub },
  headNumWrap: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  headNum: { fontSize: 14, fontWeight: '800', color: C.text },
  headHoliday: { fontSize: 9, fontWeight: '700', color: '#C0475E' },

  grid: { flexDirection: 'row', paddingHorizontal: 8, paddingTop: 6 },
  hourText: { fontSize: 10, fontWeight: '600', color: C.sub, marginTop: -6 },
  dayCol: { flex: 1, position: 'relative' },
  hourLine: { height: HOUR_H, borderTopWidth: 1, borderTopColor: C.line, borderLeftWidth: 1, borderLeftColor: C.line },
  block: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    borderRadius: 6,
    paddingHorizontal: 3,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  blockTime: { fontSize: 9, fontWeight: '700', color: '#FFFFFF' },
  blockTitle: { fontSize: 10, fontWeight: '700', color: '#FFFFFF', lineHeight: 12 },
  blockTitleNarrow: { fontSize: 9, lineHeight: 11 },
});
