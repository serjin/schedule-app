#!/usr/bin/env bash
# 링크(웹) 버전 만들기 → docs/ 폴더 (GitHub Pages가 여기서 보여 줌)
set -e
cd "$(dirname "$0")/.."
rm -rf docs
npx expo export --platform web --output-dir docs
# 할 일 파일: 앱이 열 때마다 여기서 최신 내용을 읽어 감
mkdir -p docs/data
cp data/inbox.json data/mytodo.json docs/data/
# _expo 폴더가 보이도록 (GitHub Pages 기본 설정이 _로 시작하는 폴더를 숨김)
touch docs/.nojekyll
# 홈 화면 추가용 설정
python3 - <<'PY'
p = 'docs/index.html'
s = open(p, encoding='utf-8').read()
head = (
    '<meta name="apple-mobile-web-app-capable" content="yes">'
    '<meta name="mobile-web-app-capable" content="yes">'
    '<meta name="apple-mobile-web-app-title" content="일정">'
    '<meta name="apple-mobile-web-app-status-bar-style" content="default">'
    '<meta name="theme-color" content="#2E4368">'
    '<link rel="apple-touch-icon" href="/schedule-app/apple-touch-icon.png">'
)
s = s.replace('</head>', head + '</head>', 1)
import re
s = re.sub(r'<title>.*?</title>', '<title>일정</title>', s, count=1, flags=re.S)
open(p, 'w', encoding='utf-8').write(s)
open('docs/404.html', 'w', encoding='utf-8').write(s)
PY
echo "web build done"
