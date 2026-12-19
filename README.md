# kw.lee 기술 블로그

[운영 블로그](https://kwlee-tech-blog.vercel.app/)

실무 경험과 학습 기록을 위한 Next.js App Router 프로젝트다. 현재는 한국어 기본 페이지까지 구현했다. Supabase 계정이나 환경 변수 없이 실행할 수 있다.

## 로컬 실행

Node.js 24와 pnpm 10.15.0을 사용한다.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

[로컬 홈](http://127.0.0.1:3000)에서 확인한다. 첫 화면은 `src/app/page.tsx`, 공통 문서 구조와 메타데이터는 `src/app/layout.tsx`에서 관리한다.

## 검증

- `pnpm check`로 ESLint, TypeScript, 프로덕션 빌드를 순서대로 실행한다.
- `pnpm start`로 빌드한 앱을 실행한다.
- `pnpm audit`으로 알려진 의존성 취약점을 조회한다. 레지스트리 연결이 필요하다.

## 프로젝트 문서

- [작업 규칙과 완료 기준](AGENTS.md)
- [구현 순서와 에디터 제안](PLAN.md)
- [데이터 모델과 권한 검증](docs/database-security.md)
