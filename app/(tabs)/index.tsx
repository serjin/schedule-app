import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { Empty, EventCard, HeaderNav, HolidayBanner, openEvent, ScreenTitle, SectionTitle, TodoRow } from '@/components/Parts';
import type { ScheduleEvent } from '@/data/types';
import { eventsOn, useSchedule } from '@/store/ScheduleContext';
import { addDays, formatKoreanDate, toKey, toMinutes } from '@/utils/date';
import { doneKey, inboxOn, inboxTag } from '@/utils/inbox';

const DAY_START = 0; // 하루 시작 00:00
const DAY_END = 24 * 60; // 하루 끝 24:00
const MIN_GAP = 30; // 30분보다 짧은 빈 시간은 안 보여 줌

type Item = { type: 'event'; ev: ScheduleEvent } | { type: 'free'; start: number; end: number };

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function durationText(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h}시간 ${m}분`;
  if (h) return `${h}시간`;
  return `${m}분`;
}

// 일정 사이사이 빈 시간을 끼워 넣은 목록 만들기
function buildTimeline(evs: ScheduleEvent[]): Item[] {
  const items: Item[] = [];
  let cursor = DAY_START;
  for (const ev of evs) {
    const s = toMinutes(ev.start);
    const e = toMinutes(ev.end);
    if (s - cursor >= MIN_GAP) items.push({ type: 'free', start: cursor, end: s });
    items.push({ type: 'event', ev });
    cursor = Math.max(cursor, e);
  }
  if (DAY_END - cursor >= MIN_GAP) items.push({ type: 'free', start: cursor, end: DAY_END });
  return items;
}

// 오늘 탭: 하루 일정(빈 시간 포함, 시간순) + 그날 할 일. 화살표로 다른 날 보기
export default function TodayScreen() {
  const { allEvents: events, todos, holidays, toggleTodo, inbox, inboxDone, toggleInbox } = useSchedule();
  const [offset, setOffset] = useState(0); // 0 = 오늘, 1 = 내일, -1 = 어제
  const now = new Date();
  const day = addDays(now, offset);
  const todayKey = toKey(day);
  // 지난 날은 전부 지난 일정, 앞으로의 날은 전부 다가올 일정으로 표시
  const nowMin = offset === 0 ? now.getHours() * 60 + now.getMinutes() : offset < 0 ? 24 * 60 : -1;
  const label = offset === 0 ? '오늘' : offset === 1 ? '내일' : offset === -1 ? '어제' : `${day.getMonth() + 1}월 ${day.getDate()}일`;

  const todayEvents = eventsOn(events, todayKey);
  const timeline = buildTimeline(todayEvents);
  const freeTotal = timeline.reduce((sum, it) => (it.type === 'free' ? sum + (it.end - it.start) : sum), 0);
  const todayTodos = todos
    .filter((t) => t.date === todayKey)
    .sort((a, b) => Number(a.done) - Number(b.done));
  const dayInbox = inboxOn(inbox, todayKey)
    .map((it) => ({ it, done: !!inboxDone[doneKey(it, todayKey)] }))
    .sort((a, b) => Number(a.done) - Number(b.done));
  const mineList = dayInbox.filter((x) => x.it.source === 'mine');
  const etsyList = dayInbox.filter((x) => x.it.source === 'etsy');
  const mineDone = todayTodos.filter((t) => t.done).length + mineList.filter((x) => x.done).length;
  const etsyDone = etsyList.filter((x) => x.done).length;

  const stateOf = (start: number, end: number) => {
    if (end <= nowMin) return 'past' as const;
    if (start <= nowMin) return 'now' as const;
    return 'next' as const;
  };

  return (
    <View style={s.screen}>
      <ScreenTitle
        small={formatKoreanDate(day)}
        title={label}
        right={<HeaderNav onPrev={() => setOffset(offset - 1)} onToday={() => setOffset(0)} onNext={() => setOffset(offset + 1)} />}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.body}>
          <SectionTitle title={`${label} 일정`} right={`일정 ${todayEvents.length}개 · 빈 시간 ${durationText(freeTotal)}`} />
          {holidays[todayKey] ? <HolidayBanner name={holidays[todayKey]} /> : null}
          <View style={{ gap: 8 }}>
            {timeline.map((it) => {
              if (it.type === 'event') {
                const st = stateOf(toMinutes(it.ev.start), toMinutes(it.ev.end));
                return (
                  <View key={it.ev.id} style={s.timeRow}>
                    <Text style={s.timeText}>{it.ev.start}</Text>
                    <View style={{ flex: 1 }}>
                      <EventCard ev={it.ev} state={st} onPress={it.ev.fromFile ? undefined : () => openEvent({ id: it.ev.id })} />
                    </View>
                  </View>
                );
              }
              const st = stateOf(it.start, it.end);
              return (
                <View key={`free-${todayKey}-${it.start}`} style={s.timeRow}>
                  <Text style={[s.timeText, s.freeTimeText]}>{hhmm(it.start)}</Text>
                  <Pressable
                    onPress={() =>
                      openEvent({
                        date: todayKey,
                        start: hhmm(it.start),
                        end: hhmm(Math.min(it.start + 60, it.end, 23 * 60 + 50)),
                      })
                    }
                    style={[s.free, st === 'now' && s.freeNow, st === 'past' && { opacity: 0.5 }]}
                  >
                    <Text style={[s.freeText, st === 'now' && { color: C.navy }]}>
                      {st === 'now' ? '지금 비어 있음' : '비어 있음'} · {hhmm(it.start)} – {hhmm(it.end)} ({durationText(it.end - it.start)})
                    </Text>
                    <Ionicons name="add-circle-outline" size={20} color={C.navy} />
                  </Pressable>
                </View>
              );
            })}
          </View>

          {/* 할 일: 엣시 먼저, 그 아래 내 할 일 */}
          <SectionTitle title="엣시" right={`${etsyDone} / ${etsyList.length}`} />
          {etsyList.length === 0 ? (
            <Empty text="엣시 할 일이 없어요" />
          ) : (
            <View style={{ gap: 8 }}>
              {etsyList.map(({ it, done }) => (
                <TodoRow
                  key={it.key}
                  todo={{ title: it.text, done }}
                  onPress={() => toggleInbox(doneKey(it, todayKey))}
                  tag={inboxTag(it, false)}
                />
              ))}
            </View>
          )}

          <SectionTitle title={`${label} 할 일`} right={`${mineDone} / ${mineList.length + todayTodos.length}`} />
          {todayTodos.length + mineList.length === 0 ? (
            <Empty text="할 일이 없어요" />
          ) : (
            <View style={{ gap: 8 }}>
              {todayTodos.map((t) => (
                <TodoRow key={t.id} todo={t} onPress={() => toggleTodo(t.id)} />
              ))}
              {mineList.map(({ it, done }) => (
                <TodoRow
                  key={it.key}
                  todo={{ title: it.text, done }}
                  onPress={() => toggleInbox(doneKey(it, todayKey))}
                  tag={inboxTag(it, false)}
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
  body: { paddingHorizontal: 20, paddingTop: 4 },
  timeRow: { flexDirection: 'row', gap: 10 },
  timeText: { width: 44, paddingTop: 14, fontSize: 13, fontWeight: '700', color: C.sub },
  freeTimeText: { paddingTop: 11, fontWeight: '600' },
  free: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C3C8D2',
  },
  freeNow: { borderColor: C.navy, borderStyle: 'solid', backgroundColor: '#EEF1F6' },
  freeText: { fontSize: 13, fontWeight: '600', color: C.sub },
});
