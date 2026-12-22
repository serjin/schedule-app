import { ScrollView, StyleSheet, View } from 'react-native';
import { C } from '@/constants/theme';
import { Empty, ScreenTitle, SectionTitle, TodoRow } from '@/components/Parts';
import { useSchedule } from '@/store/ScheduleContext';
import { formatKoreanDate, fromKey, toKey } from '@/utils/date';
import { doneKey, type InboxItem, inboxTag } from '@/utils/inbox';

// 할 일 탭: 엣시에서 온 할 일 + 직접 넣은 할 일 (날짜 정한 일 / 날짜 안 정한 일 / 끝낸 일)
export default function TodoScreen() {
  const { todos, toggleTodo, inbox, inboxDone, toggleInbox } = useSchedule();
  const todayKey = toKey(new Date());

  const open = todos.filter((t) => !t.done);
  const dated = open.filter((t) => t.date).sort((a, b) => (a.date! < b.date! ? -1 : 1));
  const undated = open.filter((t) => !t.date);
  const done = todos.filter((t) => t.done);

  const dateLabel = (key: string) => (key === todayKey ? '오늘' : formatKoreanDate(fromKey(key)));

  // 파일에서 온 할 일: 매일 → 날짜순(시간 있는 일정 포함) → 날짜 없음
  const order = (items: InboxItem[]) => [
    ...items.filter((it) => it.kind === 'daily'),
    ...items
      .filter((it) => it.kind === 'date' || it.kind === 'timed')
      .sort((a, b) => `${a.date}${a.start ?? ''}`.localeCompare(`${b.date}${b.start ?? ''}`)),
    ...items.filter((it) => it.kind === 'none'),
  ];
  const mine = order(inbox.filter((it) => it.source === 'mine'));
  const etsy = order(inbox.filter((it) => it.source === 'etsy'));
  const isDone = (it: InboxItem) => !!inboxDone[doneKey(it, todayKey)];
  const fileOpen = [...mine, ...etsy].filter((it) => !isDone(it)).length;

  const renderFileList = (items: InboxItem[], emptyText: string) =>
    items.length === 0 ? (
      <Empty text={emptyText} />
    ) : (
      <View style={{ gap: 8 }}>
        {items.map((it) => (
          <TodoRow
            key={it.key}
            todo={{ title: it.text, done: isDone(it) }}
            onPress={() => toggleInbox(doneKey(it, todayKey))}
            tag={inboxTag(it, false)}
            showDate={
              it.kind === 'timed'
                ? `${dateLabel(it.date!)} ${it.start}–${it.end}`
                : it.kind === 'date'
                  ? dateLabel(it.date!)
                  : undefined
            }
          />
        ))}
      </View>
    );

  return (
    <View style={s.screen}>
      <ScreenTitle small={`남은 일 ${open.length + fileOpen}개`} title="할 일" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ paddingHorizontal: 20 }}>
          <SectionTitle title="내 할 일" right={`${mine.length}개`} />
          {renderFileList(mine, '정리한 할 일이 없어요')}

          <SectionTitle title="엣시에서 온 할 일" right={`${etsy.length}개`} />
          {renderFileList(etsy, '받은 할 일이 없어요')}

          {todos.length > 0 ? (
            <>
          <SectionTitle title="날짜 정한 일" right={`${dated.length}개`} />
          {dated.length === 0 ? (
            <Empty text="날짜 정한 일이 없어요" />
          ) : (
            <View style={{ gap: 8 }}>
              {dated.map((t) => (
                <TodoRow key={t.id} todo={t} onPress={() => toggleTodo(t.id)} showDate={dateLabel(t.date!)} />
              ))}
            </View>
          )}

          <SectionTitle title="날짜 안 정한 일" right={`${undated.length}개`} />
          {undated.length === 0 ? (
            <Empty text="모아 둔 일이 없어요" />
          ) : (
            <View style={{ gap: 8 }}>
              {undated.map((t) => (
                <TodoRow key={t.id} todo={t} onPress={() => toggleTodo(t.id)} />
              ))}
            </View>
          )}

          <SectionTitle title="끝낸 일" right={`${done.length}개`} />
          {done.length === 0 ? (
            <Empty text="아직 끝낸 일이 없어요" />
          ) : (
            <View style={{ gap: 8 }}>
              {done.map((t) => (
                <TodoRow
                  key={t.id}
                  todo={t}
                  onPress={() => toggleTodo(t.id)}
                  showDate={t.date ? dateLabel(t.date) : undefined}
                />
              ))}
            </View>
          )}
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
});
