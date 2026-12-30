# 시뮬레이터 활동(미션) 수행 기록 (수업용 웹앱, 2026-12-01 설치)

수업용 웹앱이 확인문제 제출(`[응답로그]`)과 함께 **시뮬레이터 미션 수행 여부**를 `[활동기록]` 탭에 남기고,
결과 대시보드(`…/exec?page=dashboard`)에 보여 줍니다.

## 흐름
1. 시뮬레이터: `SimBridge.progress(steps, labels, extra)` (`lib/sim-bridge.js`) → 창(iframe) 메시지 `state.simProgress`
2. 웹앱 `Student.html` 끝 조각: 단계 완료가 바뀌면 바로, 핵심값만 바뀌면 1분에 한 번 `recordSimProgress(unit, p)` 호출. 교사 시연(`demo=1`)은 기록 안 함
3. 웹앱 `sim_progress.gs`(이 폴더 사본): `[활동기록]`에 (이메일, 단원ID)당 한 줄 갱신. 한 번 완료한 단계는 새로고침·초기화해도 유지
   열: 이메일·이름·학년·반·번호·단원ID·처음시각·마지막시각·진행률·완료·완료시각·단계·핵심값·진행JSON
4. `Code.gs` `getDashboardData()`가 `progress`(단계 이름·학생별 기록)를 함께 보냄 → `Dashboard.html`
   - 요약 카드 "시뮬레이터 활동 완료 n / 명렬"
   - "시뮬레이터 활동(미션) 현황" 접는 칸(처음에는 접힘, "학생 명렬 · 문항별 결과" 바로 위): 반·번호·이름·진행률·미션별 ✓·완료 시각·처음/마지막 시각·핵심값 (안 연 학생도 표시)
   - 학생 명렬 표 맨 오른쪽 "활동" 열, CSV에 활동진행률·활동완료·활동단계 열

## 학생명렬 학년도
`Code.gs` `getRosterMap_()`은 학번 형식(숫자 6자리@) 계정 중 **올해 학년도 앞자리**(`currentYearPrefix_()`, 3월~이듬해 2월, 2026학년도 = `26`)만 씁니다.
지난해 명렬(예: 25학번)이 시트에 남아 있어도 대시보드·학생 식별에 섞이지 않습니다. 시트의 행은 지우지 않습니다.

## 웹앱 코드 고치는 법(클라우드 세션)
- 세션 환경에 `script.googleapis.com` 토큰(학교 계정, Apps Script API)이 있으면 `GET/PUT /v1/projects/<scriptId>/content`로 읽고 고치고,
  `POST …/versions`로 새 버전을 만듭니다. scriptId는 CLAUDE.md의 프로젝트 주소에 있습니다.
- 기존 배포를 새 버전으로 바꾸려면(`PUT …/deployments/<배포ID>`) 토큰에 `script.deployments` 권한이 있어야 합니다. 없으면 선생님이
  편집기에서 배포 관리 → 기존 배포 수정 → 버전 선택 → 배포.
- 고치기 전 전체 내용을 스크래치패드에 백업. 웹앱 소스(문항 정답 시드 포함)는 저장소에 올리지 않습니다(이 폴더에는 정답 없는 파일만).

## 교사 시연 때 미션 건너뛰기 (2026-12-30, 웹앱 버전 20)
`Student.html`의 시뮬레이터 창 주소: `src="<?= simUrl + (demo ? '?demo=1' : '') ?>"` — `demo`는 `Code.gs`가 교사 계정(`isTeacher_`)일 때만 참. 시뮬레이터 쪽은 `SimBridge.demo`(`lib/sim-bridge.js`).
