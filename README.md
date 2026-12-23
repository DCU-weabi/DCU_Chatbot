# Weabi — DCU 다국어 캠퍼스 안내 AI 챗봇

대구가톨릭대학교 재학생과 외부 방문자가 학사 공지, 학과 정보, 자주 묻는 질문을 **한국어 · English · 日本語 · 简体中文 · 繁體中文** 다섯 개 언어로 물어볼 수 있는 RAG 기반 챗봇입니다.

- 기간: 2025.09 ~ 2026.06 (캡스톤디자인)
- 수상: RISE AI.DX 부문 최우수상
- 팀 구성: 프론트엔드·백엔드 2명 / AI(RAG 엔진)

## 화면

| 채팅 · FAQ | 다국어 (English) |
| --- | --- |
| ![채팅 화면](docs/screenshots/01-chat.png) | ![영어 화면](docs/screenshots/02-multilingual.png) |
| **마이페이지** | **관리자** |
| ![마이페이지](docs/screenshots/03-mypage.png) | ![관리자 페이지](docs/screenshots/04-admin.png) |

<p align="center">
  <img src="docs/screenshots/05-mobile.png" alt="모바일 화면" width="260" />
  <br />
  <sub>모바일 (반응형)</sub>
</p>

## 주요 기능

| 구분 | 기능 |
| --- | --- |
| 게스트 | 로그인 없이 바로 질문, 대화 기록은 브라우저에 보관 |
| 학생 | 학교 이메일 인증 회원가입, 대화 기록 서버 저장, 게스트로 나눈 대화를 로그인 후 계정으로 이전, 마이페이지(이수 학점·봉사 시간) |
| 공통 | 5개 언어 UI 전환, FAQ 카테고리 탐색, 답변 근거 문서 링크 표시, 파일 첨부(최대 5개, 10MB) |
| 관리자 | FAQ·카테고리 CRUD, 사용자 관리, 대화 현황 조회 |

## 아키텍처

```mermaid
flowchart LR
  U[Browser] --> F["front<br/>React · Vite · Zustand · i18next"]
  F -->|REST + httpOnly cookie| B["back<br/>Next.js Route Handlers"]
  B -->|Prisma| D[(MySQL)]
  B -->|POST /answer| A["AI server (학교 GPU 서버)<br/>Qwen2.5 · Qdrant · Reranking"]
```

- **front**: 화면, 상태 관리, 다국어 처리
- **back**: 인증, 채팅방·메시지 저장, FAQ, 관리자 API, AI 서버 연동
- **AI server**: 학교 GPU 서버에서 동작하는 검색·답변 생성 엔진 (AI 팀 담당, 이 저장소에는 연동 코드만 포함)

## 기술 스택

- **Frontend**: React 19, TypeScript, Vite, Zustand, React Router, i18next, CSS Modules
- **Backend**: Next.js 16 (Route Handlers), TypeScript, Prisma 7, MySQL, Zod, jose(JWT), bcryptjs, Resend
- **AI**: Qwen2.5-14B-Instruct, llama-embed-nemotron-8b, Qdrant
- **Tooling**: ESLint, Prettier, Husky + lint-staged

## 구현 포인트

### 1. FAQ 우선 응답과 AI 서버 장애 대응
질문이 들어오면 먼저 등록된 FAQ와 비교하고, 일치하는 질문이 있으면 AI 서버를 거치지 않고 FAQ 답변을 돌려줍니다. 자주 묻는 질문은 항상 같은 공식 답변을 받고, GPU 서버 부하도 줄어듭니다.

FAQ에 없는 질문만 AI 서버로 보냅니다. 학교 서버는 터널을 통해 연결되어 끊길 때가 있었기 때문에 다음 장치를 두었습니다.
- 연결 거부·리셋·타임아웃이면 한 번 재시도
- 재시도도 실패하면 일정 시간(기본 30초) 동안 AI 서버 호출을 멈추고 바로 대체 응답으로 전환
- 대체 응답은 비슷한 FAQ가 있으면 그 답변, 없으면 안내 문구를 저장하고 `aiFailed` 플래그로 화면에 알림

### 2. 게스트 / 학생 / 관리자 권한 분리
- Access Token 15분, Refresh Token 30일, 둘 다 httpOnly 쿠키로 전달
- Refresh Token은 해시해서 DB에 저장하고 폐기 여부를 관리
- 서버의 `requireUser`, `requireAdmin`에서 역할을 다시 확인하고, 채팅방 조회 시 세션과 사용자 ID를 함께 조건으로 걸어 다른 사람의 대화에 접근하지 못하게 함
- 화면에서는 `ProtectedRoute`로 역할별 접근 경로를 나눔

### 3. 게스트 대화를 로그인 후 계정으로 이전
게스트는 로그인 없이 바로 쓸 수 있어야 해서 대화를 브라우저에 저장합니다. 학생으로 로그인하면 `/api/chat/migrate`가 그 대화를 하나의 트랜잭션으로 계정에 옮겨, 로그인 전후 대화가 끊기지 않습니다.

### 4. FAQ 다국어 저장 구조
FAQ와 카테고리는 원문(한국어)과 언어별 번역 테이블을 분리했습니다. 요청 언어(`zh-TW`, `zh-HK` 등 지역 코드 포함)를 5개 언어로 정규화하고, 번역이 없으면 한국어 원문으로 대체합니다.

## 디렉터리 구조

```
DCU_Chatbot/
├─ front/            React 웹 화면
│  └─ src/
│     ├─ pages/      역할 선택, 로그인, 회원가입, 홈(채팅), 마이페이지, 관리자
│     ├─ components/ chat, faq, auth, layout, common
│     ├─ stores/     Zustand (채팅, 사용자)
│     └─ i18n/       ko, en, ja, zh-CN, zh-TW
├─ back/             Next.js API 서버
│  ├─ app/api/       auth, chat, faq, admin
│  ├─ lib/           JWT, 인증, DB, 메일, FAQ 다국어 처리
│  ├─ prisma/        스키마, 마이그레이션, 시드
│  └─ scripts/       FAQ CSV 가져오기, AI 서버 터널 스크립트
└─ ai/               AI 엔진 (학교 서버에서 별도 운영)
```

## 실행 방법

```bash
# 1. 백엔드
cd back
cp .env.example .env      # 값 채우기
npm install
npx prisma migrate deploy
npm run seed              # 관리자·테스트 학생 계정, FAQ 데이터
npm run dev               # http://localhost:3000

# 2. 프론트엔드
cd ../front
echo "VITE_BACKEND_URL=http://localhost:3000" > .env
npm install
npm run dev               # http://localhost:5173
```

AI 서버 없이 화면과 흐름만 확인하려면 `back/.env`에 `USE_FAKE_AI=1`을 설정합니다.

## 담당

| 이름 | 역할 |
| --- | --- |
| 은은솔 ([@euneunsol](https://github.com/euneunsol)) | 프로젝트 초기 구성, 프론트엔드 전반(역할 선택·로그인·채팅·FAQ·마이페이지·관리자 화면, 5개 언어 적용), 백엔드 기능 확장(FAQ·카테고리 CRUD, 관리자 API, 게스트 대화 이전, FAQ 다국어), AI 서버 연동과 장애 대응 |
| 이나경 ([@lnag123](https://github.com/lnag123)), 이슬비 | 백엔드 초기 구성, 인증(회원가입·이메일 인증·로그인·토큰 재발급), 채팅 API 초기 구현, DB 스키마 설계 |
| AI 팀 (김시은, 이도희) | RAG 검색·답변 엔진, 모델 학습 |
