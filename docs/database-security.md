# Supabase 데이터와 보안 설계안

2단계 구현 전 검토할 초안이다. 현재 연결된 DB나 발급된 키는 없다.

## 데이터 모델

하나의 글에 작업본 하나와 선택적인 발행본 하나를 둔다. 발행 여부는 발행본 존재로 판단한다. 시간은 모두 timestamptz로 저장한다.

| 테이블 | 키와 필드 | 제약과 수명 |
| --- | --- | --- |
| private.authors | id uuid PK, user_id uuid UNIQUE, display_name text NOT NULL, active boolean NOT NULL DEFAULT false | user_id는 auth.users.id 참조, 삭제 시 SET NULL. 검증한 계정만 수동 등록·활성화 |
| public.posts | id uuid PK, author_id uuid, slug text, title text, body jsonb, version bigint, created_at, updated_at | author_id는 NOT NULL, private.authors.id 참조, 삭제 RESTRICT. slug는 초안에서 NULL 허용, 값이 있으면 유일. 작성자와 ID 변경 금지 |
| public.published_posts | post_id uuid PK, author_name text, slug text UNIQUE, title text, body jsonb, plain_text text, source_version bigint, published_at, updated_at | posts.id 참조, 삭제 CASCADE. 전부 NOT NULL. 발행 시 작성자 표시명만 복사하고 계정 UUID와 이메일은 제외 |
| private.post_chunks (AI 단계) | post_id uuid, part_no int, source_version bigint, content text, embedding vector, model text | PK (post_id, part_no). published_posts.post_id 참조, 삭제 CASCADE. 모델 확정 후 차원 결정 |

- 초안은 제목·내용이 비어도 허용한다. 발행 시 공백뿐인 제목과 본문을 거절한다. 제목 200자, slug 100자, 본문 JSON 1MiB를 초기 상한으로 제안한다. slug는 소문자 영숫자와 단어 사이 하이픈만 허용하고 첫 발행 후 고정한다.
- DB가 ID와 시각을 부여한다. 저장 시 기존 version과 요청 버전이 같을 때만 갱신하고 1 증가시킨다. 불일치하면 충돌로 응답하고 로컬 입력을 보존한다.
- 발행은 단일 트랜잭션에서 대상 행을 잠그고 소유자와 버전을 재검사한다. 검증한 본문에서 공개 JSON과 검색용 일반 텍스트를 만들고 발행본을 갱신한다. 최초 발행 시각은 유지한다. 회수 시 발행본만 삭제한다. 글 삭제는 별도 확인 후 작업본까지 삭제한다.
- 홈은 (published_at DESC, post_id DESC) 인덱스로 커서 페이지네이션한다. 키워드는 한글 부분 일치와 짧은 기술어를 시험한 뒤 pg_trgm GIN 적용 여부를 정한다. 쿼리는 매개변수화하고 검색 패턴 특수문자를 처리한다.
- 재발행 시 이전 청크를 같은 트랜잭션에서 제거한다. 비동기 색인 작업은 발행본 버전이 일치할 때만 기록한다. 검색 시에도 현재 발행본과 버전을 조인한다. 회수·삭제·재발행 시 상세, 목록, 검색 캐시도 무효화한다.

## 접근 권한

| 대상 | 익명·일반 로그인 | 지정 작성자 |
| --- | --- | --- |
| 작업본 | 접근 불가 | 본인 글 조회·생성·수정·삭제 |
| 발행본 | 조회 | 전체 공개 글 조회, 본인 글만 발행·회수 |
| 작성자 등록, 검색 청크 | 직접 접근 불가 | 직접 접근 불가 |

- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)를 노출 테이블에 생성과 동시에 켜고 기본 권한을 회수한 뒤 필요한 권한만 부여한다. private 스키마는 API에 노출하지 않는다.
- 작업본 조회·변경과 발행·회수는 auth.uid()에 연결된 활성 작성자의 id가 글의 author_id와 일치할 때만 허용한다. 신규 글의 author_id는 서버에서 결정하고 DB에서도 검증한다. 비활성화하거나 계정을 삭제해도 기존 글과 발행 당시 표시명은 유지한다. 기존 행에 USING, 새 값에 WITH CHECK를 적용한다. 작성자 등록 여부는 현재 사용자만 판별하는 제한된 함수로 확인한다. 임의의 이메일, 사용자 수정 메타데이터, 첫 로그인에 권한을 부여하지 않는다.
- 발행본 직접 쓰기는 막는다. 권한 상승이 필요한 DB 함수는 최소 권한 소유자, 빈 search_path, 스키마 명시, PUBLIC 실행 권한 회수, 호출자 재검증을 적용한다. 공개 검색 함수는 공개 결과만 반환한다.
- [Next.js 인증 가이드](https://nextjs.org/docs/app/guides/authentication)에 따라 서버 액션과 라우트마다 세션과 권한을 확인한다. Google OAuth는 PKCE, 환경별 콜백 허용 목록, 고정된 내부 복귀 경로를 쓴다. 변경 요청은 GET을 피하고 출처를 검증한다. 개인 응답은 공유 캐시에서 제외한다.
- 브라우저에는 Supabase URL과 publishable key만 허용한다. 일반 요청에는 사용자 세션을 사용한다. 관리자 키, OAuth secret, AI 키는 서버 비밀 저장소에만 둔다.

## 출시 전 검증

1. 로컬에서 마이그레이션을 처음부터 적용한다. 권한표의 각 역할로 직접 조회, 타인 ID 삽입, 작성자 변경, RPC 우회 호출, 만료 세션을 시험한다.
   - 작성자 두 명으로 서로의 작업본 조회·수정·삭제·발행·회수가 거절되는지, 비활성화 직후 기존 세션에서도 쓰기가 차단되는지 확인한다.
2. 발행 후 초안을 변경해도 홈·상세·검색·메타데이터에 초안이 나오지 않는지 본다. 동시 저장, 중복 slug, 발행 중 실패, 회수 후 늦게 도착한 색인 작업을 검증한다.
3. 에디터 JSON의 노드, 속성, 링크 프로토콜, 크기와 깊이를 서버에서 제한한다. 허용된 요소만 렌더링하고 HTML 실행, 위험한 URL, 코드 블록의 스크립트 실행을 테스트한다. 현재 CSP는 프레임·기본 URL·플러그인만 제한하므로 스크립트 정책은 배포 전 별도 검증한다.
4. AI에는 공개 텍스트와 고지한 검색어만 전송한다. 검색어 원문 로그를 남기지 않는다. 요청 길이·빈도·결과 수·시간·비용을 제한하고 장애 시 키워드 검색으로 복귀한다.
5. 개발·운영 프로젝트와 키를 분리한다. 운영 변경 전 백업과 복원 연습, 실패 시 복구 절차, 키 노출 시 폐기·교체 절차를 확인한다.
