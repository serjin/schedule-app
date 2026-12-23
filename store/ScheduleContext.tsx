import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import inboxFile from '@/docs/data/inbox.json';
import myFile from '@/docs/data/mytodo.json';
import scheduleFile from '@/docs/data/schedule.json';
import type { ScheduleEvent, Todo } from '@/data/types';
import { type InboxItem, parseInbox } from '@/utils/inbox';

// 일정 파일 (docs/data/schedule.json): 수업·공연·업무 일정 + 공휴일
type ScheduleFile = { events: ScheduleEvent[]; holidays: Record<string, string> };

// 폰에만 저장되는 것: 앱에서 직접 한 일
type Saved = {
  version: 2;
  added: ScheduleEvent[]; // 앱에서 새로 추가한 일정
  edited: Record<string, ScheduleEvent>; // 파일 일정을 앱에서 고친 것 (id별)
  deleted: Record<string, true>; // 파일 일정을 앱에서 지운 것 (id별)
  todos: Todo[];
  inboxDone: Record<string, boolean>; // 파일에서 온 할 일 체크 기록
};

type Store = {
  ready: boolean;
  events: ScheduleEvent[]; // 파일 일정 + 앱에서 고친 것·추가한 것 (지운 건 빠짐)
  allEvents: ScheduleEvent[]; // 위 + 할 일 파일의 시간 있는 일정
  holidays: Record<string, string>;
  todos: Todo[];
  inbox: InboxItem[]; // 할 일 파일 (내 할 일 + 엣시)
  inboxDone: Record<string, boolean>;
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
const EMPTY: Saved = { version: 2, added: [], edited: {}, deleted: {}, todos: [], inboxDone: {} };

const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const sameEvent = (a: ScheduleEvent, b: ScheduleEvent) =>
  a.title === b.title &&
  a.category === b.category &&
  a.date === b.date &&
  a.start === b.start &&
  a.end === b.end &&
  (a.place ?? '') === (b.place ?? '');

// 예전 방식(일정 전체를 폰에 저장)으로 저장된 걸 새 방식으로 옮기기
// → 파일과 비교해서 앱에서 고친 것·지운 것·추가한 것만 남김
function migrate(
  old: { events?: ScheduleEvent[]; todos?: Todo[]; inboxDone?: Record<string, boolean> },
  file: ScheduleFile,
): Saved {
  const fileById = new Map(file.events.map((e) => [e.id, e]));
  const savedIds = new Set((old.events ?? []).map((e) => e.id));
  const out: Saved = { ...EMPTY, added: [], edited: {}, deleted: {}, todos: old.todos ?? [], inboxDone: old.inboxDone ?? {} };
  for (const ev of old.events ?? []) {
    const f = fileById.get(ev.id);
    if (!f) out.added.push(ev);
    else if (!sameEvent(f, ev)) out.edited[ev.id] = ev;
  }
  if (old.events) for (const f of file.events) if (!savedIds.has(f.id)) out.deleted[f.id] = true;
  return out;
}

const ScheduleContext = createContext<Store | null>(null);

// 모든 탭이 같은 데이터를 씀
export function ScheduleProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  // 파일 내용 (일정, 내 할 일, 엣시 할 일)
  // - Expo Go: 맥북 폴더 파일이 바뀌면 자동으로 다시 읽힘
  // - 링크(웹) 버전: 열 때마다, 그리고 다시 화면에 돌아올 때마다 깃허브의 최신 파일을 받아 옴
  const [schedule, setSchedule] = useState<ScheduleFile>(scheduleFile as ScheduleFile);
  const [myText, setMyText] = useState<string>(myFile.text);
  const [etsyText, setEtsyText] = useState<string>(inboxFile.text);
  useEffect(() => setSchedule(scheduleFile as ScheduleFile), [scheduleFile]);
  useEffect(() => setMyText(myFile.text), [myFile.text]);
  useEffect(() => setEtsyText(inboxFile.text), [inboxFile.text]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const base = (Constants.expoConfig?.experiments as { baseUrl?: string } | undefined)?.baseUrl ?? '';
    const get = async (name: string) => {
      try {
        const res = await fetch(`${base}/data/${name}.json?t=${Date.now()}`, { cache: 'no-store' });
        return res.ok ? await res.json() : null;
      } catch {
        return null; // 인터넷이 안 되면 들고 있던 내용 그대로 씀
      }
    };
    const load = async () => {
      const [s, m, e] = await Promise.all([get('schedule'), get('mytodo'), get('inbox')]);
      if (Array.isArray(s?.events)) setSchedule({ events: s.events, holidays: s.holidays ?? {} });
      if (typeof m?.text === 'string') setMyText(m.text);
      if (typeof e?.text === 'string') setEtsyText(e.text);
    };
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // 폰에 저장된 내용 불러오기 (예전 방식이면 새 방식으로 옮김)
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setSaved(parsed?.version === 2 ? { ...EMPTY, ...parsed } : migrate(parsed, scheduleFile as ScheduleFile));
        }
      } catch {
        setSaved(EMPTY);
      } finally {
        loaded.current = true;
        setReady(true);
      }
    })();
  }, []);

  // 앱에서 한 일이 바뀌면 저장
  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved)).catch(() => {});
  }, [saved]);

  const fileIds = useMemo(() => new Set(schedule.events.map((e) => e.id)), [schedule]);

  const events = useMemo(
    () => [
      ...schedule.events.filter((e) => !saved.deleted[e.id]).map((e) => saved.edited[e.id] ?? e),
      ...saved.added,
    ],
    [schedule, saved.deleted, saved.edited, saved.added],
  );

  const inbox = useMemo(
    () => [...parseInbox(myText, 'mine'), ...parseInbox(etsyText, 'etsy')],
    [myText, etsyText],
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
    return [...events, ...fileEvents];
  }, [events, inbox]);

  const store: Store = {
    ready,
    events,
    allEvents,
    holidays: schedule.holidays ?? {},
    todos: saved.todos,
    inbox,
    inboxDone: saved.inboxDone,
    toggleInbox: (key) =>
      setSaved((d) => {
        const next = { ...d.inboxDone };
        if (next[key]) delete next[key];
        else next[key] = true;
        return { ...d, inboxDone: next };
      }),
    toggleTodo: (id) =>
      setSaved((d) => ({ ...d, todos: d.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
    addEvent: (ev) => setSaved((d) => ({ ...d, added: [...d.added, { ...ev, id: newId('a') }] })),
    updateEvent: (ev) =>
      setSaved((d) =>
        fileIds.has(ev.id)
          ? { ...d, edited: { ...d.edited, [ev.id]: ev } }
          : { ...d, added: d.added.map((e) => (e.id === ev.id ? ev : e)) },
      ),
    deleteEvent: (id) =>
      setSaved((d) => {
        if (!fileIds.has(id)) return { ...d, added: d.added.filter((e) => e.id !== id) };
        const edited = { ...d.edited };
        delete edited[id];
        return { ...d, edited, deleted: { ...d.deleted, [id]: true } };
      }),
    addTodo: (todo) => setSaved((d) => ({ ...d, todos: [...d.todos, { ...todo, id: newId('t'), done: false }] })),
    updateTodo: (todo) => setSaved((d) => ({ ...d, todos: d.todos.map((t) => (t.id === todo.id ? todo : t)) })),
    deleteTodo: (id) => setSaved((d) => ({ ...d, todos: d.todos.filter((t) => t.id !== id) })),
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
