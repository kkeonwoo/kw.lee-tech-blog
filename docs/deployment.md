# 첫 배포와 공개 운영 계획

현재는 검토 단계다. 개인 비상업 블로그와 국내 독자를 가정한다.

## 디자인 방향 확정 직후

1. 개인 GitHub 비공개 저장소를 제안한다. 로컬 Git은 초기화돼 있다. 첫 푸시 전 환경 파일과 키가 제외됐는지, 잠금 파일 기반 설치와 pnpm check 및 pnpm audit 결과를 확인한다.
2. [Vercel Git 연동](https://vercel.com/docs/git)으로 해당 저장소만 연결한다. main은 Production, 작업 브랜치는 Preview로 구분한다. 첫 배포에는 소개만 있는 정적 홈을 사용하고 noindex를 적용한다. 예시 글과 비교 도구는 공개 경로에 넣지 않는다.
3. Supabase 계정에 프로젝트를 만들고 [DB 서울 리전](https://supabase.com/docs/guides/platform/regions)과 [Functions 서울 리전](https://vercel.com/docs/regions) icn1을 맞춘다. 개발은 로컬 또는 별도 프로젝트를 쓴다. Preview에 운영 키와 DB 접근 권한을 주지 않는다.
4. 환경별 URL과 publishable key만 필요한 범위에 등록한다. 관리자 키는 초기 연결에 필요 없다. 비공개 테스트에서 읽기 권한이 없는 테이블 접근 거절과 허용한 테스트 조회를 확인하고 공개 진단 경로를 남기지 않는다. Google 로그인과 글 테이블은 다음 단계로 둔다.
5. HTTPS, 응답 상태, 헤더, 오류 로그, Preview 접근 보호와 이전 배포 복구를 확인한다. 운영 DB 마이그레이션은 앱 롤백과 별도로 복구 계획을 마련한다.

## 실제 글을 공개할 때

- 개인 도메인 하나를 대표 주소로 정하고 나머지 운영 주소는 대표 주소로 영구 리디렉션한다. 배포별 임시 주소와 커스텀 Preview 주소의 [색인 제한 헤더](https://vercel.com/docs/headers/response-headers)를 점검한다. noindex는 접근 권한을 제한하지 않는다.
- 홈과 발행 글에만 색인을 허용한다. 첫 배포의 noindex가 HTML과 응답 헤더에서 모두 사라졌는지 검사한다. 관리자와 미리보기는 인증으로 보호하고 검색 결과는 noindex 처리한다.
- 발행 글은 서버에서 본문과 실제 링크를 렌더링한다. 슬라이드 조작 없이도 목록에서 모든 글을 찾을 수 있게 한다. 글별 제목, 요약, canonical, OG 이미지와 BlogPosting 구조화 데이터를 제공한다. 이미지가 없는 글은 제목 기반 공유 이미지를 사용한다.
- robots.txt와 sitemap.xml을 확인하고 [Google Search Console](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)과 [네이버 서치어드바이저](https://searchadvisor.naver.com/)에서 소유권 확인 및 사이트맵 제출 후 실제 색인을 확인한다. 회수한 글은 사이트맵과 캐시에서 제거한다.
- 공개 읽기는 캐시하고 발행·수정·회수 시 갱신한다. 초안과 세션 응답은 공유 캐시에서 제외한다. AI 호출에 횟수·비용 상한을 두고 초과 시 기본 검색을 유지한다.

## 운영 판단 기준

- [Vercel](https://vercel.com/pricing) Hobby는 개인 비상업 용도다. 수익화 전 약관과 Pro 전환 필요성을 재검토한다. Pro는 월 20달러부터이며 사용량에 따른 추가 요금이 있다. [예산 알림과 차단](https://vercel.com/docs/spend-management)을 설정할 때 차단에 따른 서비스 중단을 고려한다.
- [Supabase](https://supabase.com/pricing) Free는 1주 비활성 시 일시정지된다. 캐시된 글 조회만으로 DB 활동이 유지된다고 가정하지 않는다. 상시 가동이 중요해지면 월 25달러부터인 Pro를 우선 검토한다. 기본료 외 도메인, 추가 프로젝트, 트래픽, AI 비용은 별도다.
- 월별 전송량, 이미지 처리, 함수와 DB 사용량을 점검한다. DB와 업로드 원본은 별개로 백업하고 복원 연습을 한다. 도메인과 글 주소를 유지하고 PostgreSQL 마이그레이션 및 본문 내보내기를 관리해 호스팅 이전에 대비한다.
