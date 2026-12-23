import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { Empty, ScreenTitle, SectionTitle, TodoRow } from '@/components/Parts';
import { useSchedule } from '@/store/ScheduleContext';
import { addDays, DAY_NAMES, fromKey, toKey } from '@/utils/date';
import { doneKey, type InboxItem, inboxTag } from '@/utils/inbox';

const dayLabel = (key: string) => {
  const d = fromKey(key);
  return `${d.getMonth() + 1}/${d.getDate()} (${DAY_NAMES[d.getDay()]})`;
};

// 엣시 탭: 엣시 할 일만 날짜순으로 (밀린 일 → 오늘 → 앞으로 → 날짜 없음)
export default function EtsyScreen() {
  const { inbox, inboxDone, toggleInbox } = useSchedule();
  const todayKey = toKey(new Date());
  const tomorrowKey = toKey(addDays(new Date(), 1));
  const etsy = inbox.filter((it) => it.source === 'etsy');
  const isDone = (it: InboxItem) => !!inboxDone[doneKey(it, todayKey)];
  const timeText = (it: InboxItem) => (it.kind === 'timed' ? `${it.start}–${it.end}` : undefined);

  const dated = etsy
    .filter((it) => it.kind === 'date' || it.kind === 'timed')
    .sort((a, b) => `${a.date}${a.start ?? ''}`.localeCompare(`${b.date}${b.start ?? ''}`));
  const overdue = dated.filter((it) => it.date! < todayKey && !isDone(it));
  const daily = etsy.filter((it) => it.kind === 'daily');
  const today = [...daily, ...dated.filter((it) => it.date === todayKey)];
  const upcoming = dated.filter((it) => it.date! > todayKey);
  const undated = etsy.filter((it) => it.kind === 'none');

  // 앞으로 할 일은 날짜별로 묶기
  const groups: { date: string; items: InboxItem[] }[] = [];
  for (const it of upcoming) {
    const last = groups[groups.length - 1];
    if (last && last.date === it.date) last.items.push(it);
    else groups.push({ date: it.date!, items: [it] });
  }

  const left = [...overdue, ...today, ...upcoming, ...undated].filter((it) => !isDone(it)).length;

  const row = (it: InboxItem, showDate?: string) => (
    <TodoRow
      key={it.key}
      todo={{ title: it.text, done: isDone(it) }}
      onPress={() => toggleInbox(doneKey(it, todayKey))}
      tag={inboxTag(it, false)}
      showDate={showDate ?? timeText(it)}
    />
  );

  return (
    <View style={s.screen}>
      <ScreenTitle small={`남은 일 ${left}개`} title="엣시" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ paddingHorizontal: 20 }}>
          {overdue.length > 0 ? (
            <>
              <SectionTitle title="밀린 일" right={`${overdue.length}개`} />
              <View style={{ gap: 8 }}>{overdue.map((it) => row(it, dayLabel(it.date!)))}</View>
            </>
          ) : null}

          <SectionTitle title={`오늘 ${dayLabel(todayKey)}`} right={`${today.filter(isDone).length} / ${today.length}`} />
          {today.length === 0 ? <Empty text="오늘 엣시 할 일이 없어요" /> : <View style={{ gap: 8 }}>{today.map((it) => row(it))}</View>}

          <SectionTitle title="앞으로" right={`${upcoming.length}개`} />
          {groups.length === 0 ? (
            <Empty text="잡혀 있는 일정이 없어요" />
          ) : (
            <View style={{ gap: 14 }}>
              {groups.map((g) => (
                <View key={g.date} style={{ gap: 8 }}>
                  <Text style={s.dateHead}>
                    {dayLabel(g.date)}
                    {g.date === tomorrowKey ? '  ·  내일' : ''}
                  </Text>
                  {g.items.map((it) => row(it))}
                </View>
              ))}
            </View>
          )}

          {undated.length > 0 ? (
            <>
              <SectionTitle title="날짜 없는 일" right={`${undated.length}개`} />
              <View style={{ gap: 8 }}>{undated.map((it) => row(it))}</View>
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  dateHead: { fontSize: 14, fontWeight: '800', color: C.navy, marginLeft: 2 },
});
