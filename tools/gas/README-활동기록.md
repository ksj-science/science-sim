# 시뮬레이터 활동(미션) 수행 기록 — 수업용 웹앱에 설치하기

지금까지 수업용 웹앱은 **확인문제 제출**만 `[응답로그]`에 남기고, 시뮬레이터 조작은 기록하지 않았습니다.
(시뮬레이터는 `SimBridge`로 조작 상태를 웹앱 창에 계속 보내지만, 웹앱이 받아서 저장하지 않음)
아래를 한 번 설치하면 학생이 시뮬레이터 미션을 할 때마다 `[활동기록]` 탭에 학생·단원별 한 줄로 남고,
교사는 `…/exec?page=progress` 에서 반별로 봅니다.

## 설치(학교 계정, Apps Script 편집기 — 약 5분)
프로젝트: https://script.google.com/home/projects/14u6o9s9exj6Qn531kyeeDXYevoZ34mSBx-zlIqnpakt5iN13rv2HbVt0/edit

1. **파일 2개 추가**
   - `+` → 스크립트 → 이름 `sim_progress` → [`sim_progress.gs`](sim_progress.gs) 내용 붙여 넣기
   - `+` → HTML → 이름 `SimProgress` → [`SimProgress.html`](SimProgress.html) 내용 붙여 넣기
2. **Code.gs 의 `doGet(e)` 맨 첫 줄에 한 줄 추가**
   ```js
   if (e && e.parameter && e.parameter.page === 'progress') return ccProgressPage_(e);
   ```
3. **학생 화면 HTML에 조각 붙여 넣기** — 시뮬레이터 창(iframe)을 띄우는 HTML 파일(학생이 `?unit=`으로 여는 화면)의
   `</body>` 바로 앞에 [`sim_progress_client.html`](sim_progress_client.html) 내용을 붙여 넣기
4. **학생명렬 정리(한 번)** — 함수 목록에서 `ccCleanupRoster` 실행 → 25학번 줄이 `[학생명렬_이전]` 탭으로 옮겨짐
5. 저장 → **배포 관리 → 기존 배포 수정(연필) → 버전: 새 버전 → 배포** (웹앱 주소는 그대로)

## 확인
- 학생 계정(또는 교사 계정 일반 모드, `demo=1` 없이)으로 `…/exec?unit=22-1-7-2-05` → 부품 미션 완료
  → 시트에 `[활동기록]` 탭이 생기고 한 줄이 보이면 성공
- 교사: `…/exec?page=progress&unit=22-1-7-2-05` — 반별 표(번호·이름·진행률·미션별 ✓·완료 시각·처음/마지막 시각·핵심값),
  위쪽에 완료 / 진행 중 / 안 열어 봄 인원

## 기록 규칙
- (이메일, 단원ID)당 한 줄. 한 번 완료한 미션은 새로고침·초기화해도 ✓ 유지.
- 미션 완료가 바뀔 때 바로, 핵심값(사진 수·안전 위반 등)만 바뀌면 1분에 한 번 보냄.
- 교사 시연(`&demo=1`)은 기록 안 함. 학생 계정(학번 6자리)은 `?page=progress`를 못 봄.
- 학생명렬은 `CC_ROSTER_PREFIX`(올해 `26`)로 시작하는 계정만 씀. 새 학년도에는 이 값을 `27`로 바꾸고 `ccCleanupRoster` 실행.

## 시뮬레이터 쪽 규칙
시뮬레이터는 `SimBridge.progress(steps, labels, extra)`로 미션 완료를 보냅니다(`lib/sim-bridge.js`).
`units.json`의 `"progress": true`가 이 기록을 보내는 시뮬레이터입니다. 하나씩 고쳐 가며 표시합니다.
