import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import inboxFile from '@/data/inbox.json';
import myFile from '@/data/mytodo.json';
import initialData from '@/data/initial.json';
import { type InboxItem, parseInbox } from '@/utils/inbox';
import type { ScheduleEvent, Todo } from '@/data/types';

// 폰에 저장되는 데이터 전체
type Data = {
  events: ScheduleEvent[];
  todos: Todo[];
  holidays: Record<string, string>; // 'YYYY-MM-DD' → 공휴일 이름
  inboxDone: Record<string, boolean>; // 엣시에서 온 할 일 체크 기록
};

type Store = Data & {
  ready: boolean;
  inbox: InboxItem[]; // 파일에서 온 할 일 (엣시 data/inbox.json + 내 할 일 data/mytodo.json)
  allEvents: ScheduleEvent[]; // 직접 넣은 일정 + 파일에서 온 시간 있는 일정
  toggleInbox: (key: string) => void;
  toggleTodo: (id: string) => void;
  addEvent: (ev: Omit<ScheduleEvent, 'id'>) => void;
  updateEvent: (ev: ScheduleEvent) => void;
  deleteEvent: (id: string) => void;
  addTodo: (todo: Omit<Todo, 'id' | 'done'>) => void;
  updateTodo: (todo: Todo) => void;
  deleteTodo: (id: string) => void;
};

const STORAGE_KEY = 'schedule-data-v1';
const EMPTY: Data = { events: [], todos: [], holidays: {}, inboxDone: {} };

const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const ScheduleContext = createContext<Store | null>(null);

// 모든 탭이 같은 데이터를 쓰고, 바뀔 때마다 폰에 저장
export function ScheduleProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  // 앱을 열 때 폰에 저장된 데이터 불러오기.
  // 처음 한 번만 initial.json(받은 시간표·공연)으로 채우고, 그 뒤로는 폰에 저장된 것만 씀
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          setData({ ...EMPTY, ...JSON.parse(saved) });
        } else {
          setData({ ...EMPTY, ...(initialData as Partial<Data>) });
        }
      } catch {
        setData(EMPTY);
      } finally {
        loaded.current = true;
        setReady(true);
      }
    })();
  }, []);

  // 데이터가 바뀌면 저장
  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data]);

  // 파일 내용이 바뀌면 (Claude가 새로 써 주면) 자동으로 다시 읽힘
  const inbox = useMemo(
    () => [...parseInbox(myFile.text, 'mine'), ...parseInbox(inboxFile.text, 'etsy')],
    [myFile.text, inboxFile.text],
  );
  const allEvents = useMemo(() => {
    const fileEvents: ScheduleEvent[] = inbox
      .filter((it) => it.kind === 'timed')
      .map((it) => ({
        id: `file:${it.key}`,
        title: it.text,
        category: 'etc',
        date: it.date!,
        start: it.start!,
        end: it.end!,
        fromFile: it.source,
      }));
    return [...data.events, ...fileEvents];
  }, [data.events, inbox]);

  const store: Store = {
    ...data,
    ready,
    inbox,
    allEvents,
    toggleInbox: (key) =>
      setData((d) => {
        const next = { ...d.inboxDone };
        if (next[key]) delete next[key];
        else next[key] = true;
        return { ...d, inboxDone: next };
      }),
    toggleTodo: (id) =>
      setData((d) => ({ ...d, todos: d.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
    addEvent: (ev) => setData((d) => ({ ...d, events: [...d.events, { ...ev, id: newId('e') }] })),
    updateEvent: (ev) => setData((d) => ({ ...d, events: d.events.map((e) => (e.id === ev.id ? ev : e)) })),
    deleteEvent: (id) => setData((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) })),
    addTodo: (todo) => setData((d) => ({ ...d, todos: [...d.todos, { ...todo, id: newId('t'), done: false }] })),
    updateTodo: (todo) => setData((d) => ({ ...d, todos: d.todos.map((t) => (t.id === todo.id ? todo : t)) })),
    deleteTodo: (id) => setData((d) => ({ ...d, todos: d.todos.filter((t) => t.id !== id) })),
  };

  return <ScheduleContext.Provider value={store}>{children}</ScheduleContext.Provider>;
}

export function useSchedule(): Store {
  const ctx = useContext(ScheduleContext);
  if (!ctx) throw new Error('useSchedule must be used inside ScheduleProvider');
  return ctx;
}

export function eventsOn(events: ScheduleEvent[], date: string): ScheduleEvent[] {
  return events.filter((e) => e.date === date).sort((a, b) => a.start.localeCompare(b.start));
}
