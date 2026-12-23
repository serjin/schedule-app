import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { createElement, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, CATEGORY, CATEGORY_ORDER, type Category } from '@/constants/theme';
import { useSchedule } from '@/store/ScheduleContext';
import { formatKoreanDate, fromKey, toKey, toMinutes } from '@/utils/date';

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const timeToDate = (t: string) => {
  const d = new Date();
  const [h, m] = t.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
};

// 일정 추가 / 수정 화면 (그날 일정 하나만 바뀜)
export default function EventScreen() {
  const params = useLocalSearchParams<{ id?: string; date?: string; start?: string; end?: string }>();
  const { events, addEvent, updateEvent, deleteEvent } = useSchedule();
  const insets = useSafeAreaInsets();
  const editing = params.id ? events.find((e) => e.id === params.id) : undefined;

  const [title, setTitle] = useState(editing?.title ?? '');
  const [category, setCategory] = useState<Category>(editing?.category ?? 'etc');
  const [date, setDate] = useState(editing?.date ?? params.date ?? toKey(new Date()));
  const [start, setStart] = useState(editing?.start ?? params.start ?? '09:00');
  const [end, setEnd] = useState(editing?.end ?? params.end ?? '10:00');
  const [place, setPlace] = useState(editing?.place ?? '');
  const [error, setError] = useState('');

  const save = () => {
    if (!title.trim()) return setError('일정 이름을 적어 주세요');
    if (toMinutes(end) <= toMinutes(start)) return setError('끝나는 시간이 시작 시간보다 늦어야 해요');
    const ev = { title: title.trim(), category, date, start, end, place: place.trim() || undefined };
    if (editing) updateEvent({ ...ev, id: editing.id });
    else addEvent(ev);
    router.back();
  };

  const remove = () => {
    if (!editing) return;
    const doDelete = () => {
      deleteEvent(editing.id);
      router.back();
    };
    if (Platform.OS === 'web') {
      doDelete();
      return;
    }
    Alert.alert('일정 삭제', `${formatKoreanDate(fromKey(editing.date))} "${editing.title}"을(를) 지울까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: doDelete },
    ]);
  };

  return (
    <View style={s.screen}>
      {/* 위 네이비 영역 */}
      <View style={[s.head, { paddingTop: (Platform.OS === 'ios' ? 14 : Platform.OS === 'web' ? insets.top + 34 : insets.top + 14) }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={s.headBtn}>취소</Text>
        </Pressable>
        <Text style={s.headTitle}>{editing ? '일정 수정' : '일정 추가'}</Text>
        <Pressable onPress={save} hitSlop={10}>
          <Text style={[s.headBtn, { fontWeight: '800' }]}>저장</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 22 }} keyboardShouldPersistTaps="handled">
        <Field label="이름">
          <TextInput
            value={title}
            onChangeText={(t) => {
              setTitle(t);
              setError('');
            }}
            placeholder="예: 피그마, 풍월주"
            placeholderTextColor="#A3A8B2"
            style={s.input}
          />
        </Field>

        <Field label="종류">
          <View style={s.chips}>
            {CATEGORY_ORDER.map((c) => {
              const on = c === category;
              return (
                <Pressable key={c} onPress={() => setCategory(c)} style={[s.chip, on && s.chipOn]}>
                  <View style={[s.dot, { backgroundColor: on ? '#FFFFFF' : CATEGORY[c].color }]} />
                  <Text style={[s.chipText, on && { color: '#FFFFFF' }]}>{CATEGORY[c].label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Field>

        <Field label="날짜">
          <DateRow value={date} onChange={setDate} />
        </Field>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="시작">
              <TimeRow
                value={start}
                onChange={(t) => {
                  setStart(t);
                  setError('');
                }}
              />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="끝">
              <TimeRow
                value={end}
                onChange={(t) => {
                  setEnd(t);
                  setError('');
                }}
              />
            </Field>
          </View>
        </View>

        <Field label="장소 (없어도 돼요)">
          <TextInput
            value={place}
            onChangeText={setPlace}
            placeholder="예: 강의실 1"
            placeholderTextColor="#A3A8B2"
            style={s.input}
          />
        </Field>

        {error ? <Text style={s.error}>{error}</Text> : null}

        <Pressable style={s.saveBtn} onPress={save}>
          <Text style={s.saveText}>저장</Text>
        </Pressable>

        {editing ? (
          <Pressable style={s.deleteBtn} onPress={remove}>
            <Text style={s.deleteText}>이 날 일정 삭제</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      {children}
    </View>
  );
}

// 링크(웹) 버전: 브라우저 기본 날짜·시간 선택기 (아이폰 사파리에서는 휠 선택기가 뜸)
function WebInput({ type, value, onChange }: { type: 'date' | 'time'; value: string; onChange: (v: string) => void }) {
  return createElement('input', {
    type,
    value,
    step: type === 'time' ? 600 : undefined,
    onChange: (e: { target: { value: string } }) => e.target.value && onChange(e.target.value),
    style: {
      backgroundColor: C.card,
      border: `1px solid ${C.line}`,
      borderRadius: 12,
      padding: '12px 14px',
      fontSize: 16,
      color: C.text,
      fontFamily: 'inherit',
      width: '100%',
      boxSizing: 'border-box',
      minHeight: 50,
    },
  });
}

// 날짜 고르기: 폰에서는 iOS 날짜 선택, 웹 미리보기에서는 글자 입력
function DateRow({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  if (Platform.OS === 'web') {
    return <WebInput type="date" value={value} onChange={onChange} />;
  }
  return (
    <View style={s.pickerBox}>
      <Text style={s.pickerText}>{formatKoreanDate(fromKey(value))}</Text>
      <DateTimePicker
        value={fromKey(value)}
        mode="date"
        display="compact"
        locale="ko-KR"
        onChange={(_, d) => d && onChange(toKey(d))}
      />
    </View>
  );
}

// 시간 고르기
function TimeRow({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  if (Platform.OS === 'web') {
    return <WebInput type="time" value={value} onChange={onChange} />;
  }
  return (
    <View style={[s.pickerBox, { justifyContent: 'center' }]}>
      <DateTimePicker
        value={timeToDate(value)}
        mode="time"
        display="compact"
        locale="ko-KR"
        minuteInterval={10}
        onChange={(_, d) => d && onChange(hhmm(d))}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  head: {
    backgroundColor: C.navy,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headTitle: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  headBtn: { fontSize: 16, color: '#FFFFFF', fontWeight: '600' },

  label: { fontSize: 13, fontWeight: '700', color: C.sub },
  input: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: C.text,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
  },
  chipOn: { backgroundColor: C.navy, borderColor: C.navy },
  chipText: { fontSize: 14, fontWeight: '700', color: C.text },
  dot: { width: 8, height: 8, borderRadius: 4 },

  pickerBox: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
  },
  pickerText: { fontSize: 15, fontWeight: '600', color: C.text, paddingLeft: 4 },

  error: { fontSize: 14, fontWeight: '700', color: '#C0475E' },
  saveBtn: { backgroundColor: C.navy, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  saveText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  deleteBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E4B3BE' },
  deleteText: { fontSize: 15, fontWeight: '700', color: '#C0475E' },
});
