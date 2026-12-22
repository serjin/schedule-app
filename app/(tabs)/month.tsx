import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, CATEGORY } from '@/constants/theme';
import { Empty, EventCard, HolidayBanner, Legend, openEvent, ScreenTitle, SectionTitle, TodoRow } from '@/components/Parts';
import { eventsOn, useSchedule } from '@/store/ScheduleContext';
import { addDays, DAY_NAMES, formatKoreanDate, fromKey, startOfWeek, toKey } from '@/utils/date';
import { doneKey, inboxOn, inboxTag } from '@/utils/inbox';

// 월간 탭: 달력 + 누른 날짜의 일정
export default function MonthScreen() {
  const { allEvents: events, todos, holidays, toggleTodo, inbox, inboxDone, toggleInbox } = useSchedule();
  const today = new Date();
  const todayKey = toKey(today);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(todayKey);

  // 달력 칸: 그 달 1일이 있는 주의 일요일부터 6주
  const gridStart = startOfWeek(month);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const visibleWeeks = weeks.filter((w) => w.some((d) => d.getMonth() === month.getMonth()));

  const moveMonth = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  const dayEvents = eventsOn(events, selected);
  const dayTodos = todos.filter((t) => t.date === selected);
  const dayInbox = inboxOn(inbox, selected);

  return (
    <View style={s.screen}>
      <ScreenTitle small={`${month.getFullYear()}년`} title={`${month.getMonth() + 1}월`} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>

        <View style={s.nav}>
          <Legend />
          <View style={s.navBtns}>
            <Pressable style={s.navBtn} onPress={() => moveMonth(-1)}>
              <Ionicons name="chevron-back" size={18} color={C.navy} />
            </Pressable>
            <Pressable
              style={s.navBtn}
              onPress={() => {
                setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelected(todayKey);
              }}
            >
              <Text style={s.navToday}>오늘</Text>
            </Pressable>
            <Pressable style={s.navBtn} onPress={() => moveMonth(1)}>
              <Ionicons name="chevron-forward" size={18} color={C.navy} />
            </Pressable>
          </View>
        </View>

        <View style={s.calendar}>
          <View style={s.weekRow}>
            {DAY_NAMES.map((n, i) => (
              <Text key={n} style={[s.dayName, i === 0 && { color: '#C0475E' }]}>
                {n}
              </Text>
            ))}
          </View>

          {visibleWeeks.map((week, wi) => (
            <View key={wi} style={s.weekRow}>
              {week.map((d) => {
                const key = toKey(d);
                const inMonth = d.getMonth() === month.getMonth();
                const isToday = key === todayKey;
                const isSel = key === selected;
                const evs = eventsOn(events, key);
                const holiday = holidays[key];
                return (
                  <Pressable key={key} style={[s.cell, isSel && s.cellSel]} onPress={() => setSelected(key)}>
                    <View style={[s.numWrap, isToday && { backgroundColor: C.navy }]}>
                      <Text
                        style={[
                          s.num,
                          !inMonth && { color: '#C4C7CE' },
                          (d.getDay() === 0 || holiday) && inMonth && { color: '#C0475E' },
                          isToday && { color: C.onNavy },
                        ]}
                      >
                        {d.getDate()}
                      </Text>
                    </View>
                    {holiday && inMonth ? <Text style={s.holidayMark}>공휴일</Text> : null}
                    <View style={s.bars}>
                      {evs.slice(0, 3).map((ev) => (
                        <View
                          key={ev.id}
                          style={[s.bar, { backgroundColor: CATEGORY[ev.category].color }, !inMonth && { opacity: 0.35 }]}
                        />
                      ))}
                      {evs.length > 3 ? <Text style={s.more}>+{evs.length - 3}</Text> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View style={{ paddingHorizontal: 20 }}>
          <SectionTitle title={formatKoreanDate(fromKey(selected))} right={`일정 ${dayEvents.length}개`} />
          {holidays[selected] ? <HolidayBanner name={holidays[selected]} /> : null}
          {dayEvents.length === 0 && dayTodos.length === 0 && dayInbox.length === 0 ? (
            <Empty text="이 날은 일정이 없어요" />
          ) : (
            <View style={{ gap: 10 }}>
              {dayEvents.map((ev) => (
                <EventCard key={ev.id} ev={ev} onPress={ev.fromFile ? undefined : () => openEvent({ id: ev.id })} />
              ))}
              {dayTodos.map((t) => (
                <TodoRow key={t.id} todo={t} onPress={() => toggleTodo(t.id)} />
              ))}
              {dayInbox.map((it) => (
                <TodoRow
                  key={it.key}
                  todo={{ title: it.text, done: !!inboxDone[doneKey(it, selected)] }}
                  onPress={() => toggleInbox(doneKey(it, selected))}
                  tag={inboxTag(it)}
                />
              ))}
            </View>
          )}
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

  calendar: {
    marginHorizontal: 12,
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  weekRow: { flexDirection: 'row' },
  dayName: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: C.sub, paddingVertical: 6 },
  cell: { flex: 1, height: 66, alignItems: 'center', paddingTop: 4, borderRadius: 10 },
  cellSel: { backgroundColor: '#EEF1F6' },
  numWrap: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 14, fontWeight: '700', color: C.text },
  bars: { marginTop: 4, gap: 2, alignItems: 'center' },
  bar: { width: 22, height: 4, borderRadius: 2 },
  holidayMark: { fontSize: 9, fontWeight: '700', color: '#C0475E', marginTop: 1 },
  more: { fontSize: 9, fontWeight: '700', color: C.sub },
});
