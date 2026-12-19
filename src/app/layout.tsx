import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  // 첫 글을 공개할 때 홈과 발행 글의 색인을 허용한다.
  robots: { index: false, follow: false },
  title: "kw.lee 기술 블로그",
  description: "실무에서 겪은 문제와 공부하며 배운 내용을 기록합니다.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
