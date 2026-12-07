# 제주 4.3 사건과 디아스포라 · 수업 웹앱

충암고등학교와 O.K.I.S 공동 수업용 웹앱입니다. 16:9 화면 40쪽, 한국어·일본어, 모든 화면 전환은 모핑입니다.

- `public/` 웹앱(정적 파일). `index.html` 한 파일에 화면·전환·활동이 모두 들어 있고, `assets/`에 그림이 있습니다.
- `src/worker.js` 정적 파일을 내보내고 학생 응답(생각 적기, O/X)을 모으는 API (Cloudflare Workers + D1).
- `wrangler.jsonc` Cloudflare Workers 설정과 D1 연결.
- `schema.sql` D1 테이블 정의.

## 배포

Cloudflare 대시보드에서 이 저장소를 Workers에 연결하면 푸시할 때마다 `npx wrangler deploy`로 배포됩니다.

## 모인 응답 지우기

수업 전에 이전 응답을 비우려면 D1 콘솔에서 `DELETE FROM kv;` 를 실행합니다.
