// 할 일 파일(엣시 쪽 Claude가 쓰는 inbox.json, 내 할 일 mytodo.json)을 읽어서 목록으로 바꾸기
//
// 한 줄에 하나:
//   - [매일] 할 일                        → 매일 뜸 (체크는 날마다 새로)
//   - [매일 오전] / [매일 07:00] 할 일     → 매일 뜸, '오전' / '07:00' 표시
//   - [2026-12-17] 할 일                  → 그 날짜에 뜸
//   - [12/17] 할 일                       → 그 날짜에 뜸 (연도는 가까운 쪽으로)
//   - [2026-12-18 17:00-18:00] 일정       → 그 날짜 일정 칸에 시간 맞춰 뜸
//   - 할 일                               → 날짜 없음
// '#'로 시작하는 줄과 빈 줄은 무시

export type InboxSource = 'etsy' | 'mine';

export type InboxItem = {
  key: string;
  source: InboxSource;
  text: string;
  kind: 'daily' | 'date' | 'timed' | 'none';
  date?: string; // 'YYYY-MM-DD'
  start?: string; // 'HH:MM' (timed)
  end?: string; // 'HH:MM' (timed)
  note?: string; // 예: '오전', '07:00'
};

const pad = (n: number) => String(n).padStart(2, '0');
const normTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${pad(h)}:${pad(m || 0)}`;
};

function guessYear(month: number, today: Date) {
  const y = today.getFullYear();
  const diff = month - (today.getMonth() + 1);
  if (diff < -6) return y + 1; // 12월에 1월 일정 → 내년
  if (diff > 6) return y - 1;
  return y;
}

// '2026-12-18' 또는 '12/18' → 'YYYY-MM-DD'
function parseDate(s: string, today: Date): string | null {
  const full = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (full) return `${full[1]}-${pad(+full[2])}-${pad(+full[3])}`;
  const short = s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (short) return `${guessYear(+short[1], today)}-${pad(+short[1])}-${pad(+short[2])}`;
  return null;
}

export function parseInbox(text: string, source: InboxSource, today = new Date()): InboxItem[] {
  const items: InboxItem[] = [];
  const seen = new Set<string>();
  for (const raw of (text ?? '').split(/\r?\n/)) {
    let line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    line = line.replace(/^[-*]\s*(\[[ xX]\]\s*)?/, '').trim();
    if (!line) continue;

    let item: Omit<InboxItem, 'key' | 'source'> = { text: line, kind: 'none' };
    const m = line.match(/^\[([^\]]+)\]\s*(.+)$/);
    if (m) {
      const tag = m[1].trim();
      const body = m[2].trim();
      const timed = tag.match(/^(\S+)\s+(\d{1,2}:\d{2})\s*[-~]\s*(\d{1,2}:\d{2})$/);
      if (tag.startsWith('매일')) {
        const note = tag.replace('매일', '').trim();
        item = { text: body, kind: 'daily', note: note || undefined };
      } else if (timed && parseDate(timed[1], today)) {
        item = {
          text: body,
          kind: 'timed',
          date: parseDate(timed[1], today)!,
          start: normTime(timed[2]),
          end: normTime(timed[3]),
        };
      } else if (parseDate(tag, today)) {
        item = { text: body, kind: 'date', date: parseDate(tag, today)! };
      }
    }
    const key = `${source}|${item.kind}|${item.date ?? ''}|${item.start ?? ''}|${item.note ?? ''}|${item.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ ...item, key, source });
  }
  return items;
}

// 그 날짜 할 일 칸에 보여 줄 항목 (시간 있는 건 일정 칸으로 가서 제외)
export function inboxOn(items: InboxItem[], date: string) {
  return items.filter((it) => it.kind === 'daily' || (it.kind === 'date' && it.date === date));
}

// 체크 기록용 키: 매일 하는 일은 날짜별로 따로 체크
export function doneKey(it: InboxItem, date: string) {
  return it.kind === 'daily' ? `${it.key}@${date}` : it.key;
}

// 할 일에 붙는 작은 표시
export function inboxTag(it: InboxItem, withSource = true) {
  const parts: string[] = [];
  if (withSource && it.source === 'etsy') parts.push('엣시');
  if (it.kind === 'daily') parts.push(`매일${it.note ? ' ' + it.note : ''}`);
  return parts.length ? parts.join(' · ') : undefined;
}
