#!/usr/bin/env bash
# 링크(웹) 버전 만들기 → docs/ 폴더 (GitHub Pages가 여기서 보여 줌)
set -e
cd "$(dirname "$0")/.."
# docs/data (일정·할 일 파일)는 앱이 열 때마다 읽어 가는 원본이라 지우지 않음
# → 다른 폴더(web-build)에 만든 다음, docs/data만 남기고 나머지를 바꿔 넣음
rm -rf web-build
npx expo export --platform web --output-dir web-build
find docs -mindepth 1 -maxdepth 1 ! -name data -exec rm -rf {} +
cp -R web-build/. docs/
rm -rf web-build
# GitHub Pages는 node_modules라는 이름의 폴더를 보여 주지 않음 → 아이콘 글꼴이 안 뜸
# 그래서 assets/node_modules → assets/nm 으로 옮기고 코드 안 주소도 같이 바꿈
if [ -d docs/assets/node_modules ]; then
  mv docs/assets/node_modules docs/assets/nm
  grep -rl "assets/node_modules" docs/_expo | xargs sed -i.bak "s#assets/node_modules#assets/nm#g"
  find docs/_expo -name "*.bak" -delete
fi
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
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
    # 맨 위 시계 줄 자리까지 네이비로 (사파리 위쪽 흰 안개 방지)
    '<style>html,body{background-color:#2E4368;}'
    # 홈 화면 앱으로 열면 아이폰이 화면 높이를 시계 줄 높이만큼 짧게 잡아서 아래가 비는 문제
    # → 앱 전체를 화면 네 모서리에 직접 붙임 (높이 계산에 기대지 않음)
    '@media (display-mode: standalone){#root{position:fixed;top:0;left:0;right:0;bottom:0;height:auto;}}</style>'
    '<meta name="theme-color" content="#2E4368">'
    '<link rel="apple-touch-icon" href="/schedule-app/apple-touch-icon.png">'
)
s = s.replace('</head>', head + '</head>', 1)
# 화면을 시계 줄 밑까지 쓰고, 그 높이만큼은 앱이 알아서 비워 둠 (safe-area)
s = s.replace('initial-scale=1, shrink-to-fit=no', 'initial-scale=1, shrink-to-fit=no, viewport-fit=cover', 1)
import re
s = re.sub(r'<title>.*?</title>', '<title>일정</title>', s, count=1, flags=re.S)
open(p, 'w', encoding='utf-8').write(s)
open('docs/404.html', 'w', encoding='utf-8').write(s)
PY
echo "web build done"
