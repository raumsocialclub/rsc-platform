import type { Metadata } from "next";
import { pretendard } from "@/lib/fonts";
import { PageTracker } from "@/components/site/PageTracker";
import { EnvBanner } from "@/components/site/EnvBanner";
import { MetaPixel } from "@/components/site/MetaPixel";
import { ChannelTalk } from "@/components/site/ChannelTalk";
import { MatchCta } from "@/components/site/MatchCta";
import { RevealObserver } from "@/components/site/RevealObserver";
import { getSettings } from "@/lib/settings/get";
import { JsonLd } from "@/components/seo/JsonLd";
import { getBrand, getDoc, getTheme, hexToRgb, list, on, s as str } from "@/lib/cms/get";
import { getSeo, robotsFor, siteUrl, absUrl } from "@/lib/seo/get";
import { organizationJsonLd } from "@/lib/seo/jsonld";
import "./globals.css";

/**
 * 전역 메타데이터 (M11 SEO). 제목 틀·기본 설명·대표 이미지·검색 노출·소유 확인은 어드민 "SEO 설정" 값.
 * 페이지별 값은 lib/seo/get.ts pageMetadata() 가 덮어쓴다.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [b, seo] = await Promise.all([getBrand(), getSeo()]);
  const siteName = b.siteName || "RAUM SOCIAL CLUB";
  const suffix = seo.titleSuffix || siteName;
  const image = absUrl(seo.ogImage);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: siteName, template: `%s · ${suffix}` },
    description: seo.defaultDescription,
    keywords: seo.keywords ? seo.keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    applicationName: siteName,
    // 파비콘 (2026-12-08, public/ 에 둔 RSC 엠블럼): 브라우저 탭 · 북마크 · 홈 화면 추가(iOS) · 안드로이드/PWA 용 크기별 아이콘
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
        { url: "/favicon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/favicon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
      shortcut: ["/favicon.ico"],
    },
    robots: robotsFor(seo.indexing),
    verification: {
      google: seo.google || undefined,
      other: { ...(seo.naver ? { "naver-site-verification": seo.naver } : {}), ...(seo.facebook ? { "facebook-domain-verification": seo.facebook } : {}) },
    },
    openGraph: { type: "website", locale: "ko_KR", siteName, title: siteName, description: seo.defaultDescription, images: image ? [{ url: image, width: 1200, height: 630, alt: siteName }] : undefined },
    twitter: { card: "summary_large_image", title: siteName, description: seo.defaultDescription, images: image ? [image] : undefined },
    formatDetection: { telephone: false },
  };
}

/**
 * 루트 레이아웃. 어드민 "색상 테마" 값을 :root CSS 변수로 주입한다(tailwind 토큰이 이 변수를 쓴다).
 * 옛 변수(--c-*)와 함께 새 디자인 토큰(--ds-primary 등)도 덮어써야 버튼·링크·배지 색이 바뀐다 (2026-11-09 수정 — 그 전엔 --c-* 만 바뀌어 공개 사이트 포인트 색이 그대로였다).
 * 어드민은 app/admin/layout.tsx 에서 기본 파랑으로 되돌려 운영 화면은 테마와 무관하게 유지한다.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [t, org, settings, cta] = await Promise.all([getTheme(), organizationJsonLd(), getSettings(), getDoc("match.cta")]);
  const css = `:root{--c-cream:${t.cream};--c-ink:${t.ink};--c-brown:${t.brown};--c-brownHover:${t.brownHover};--c-gold:${t.gold};--c-goldHover:${t.goldHover};--c-sand:${t.sand};--c-sandDeep:${t.sandDeep};--ds-primary:${t.brown};--ds-primary-strong:${t.brownHover};--ds-primary-heavy:${t.brownHover};--ds-primary-rgb:${hexToRgb(t.brown)};--ds-inverse-primary:${t.gold};--ds-label:${t.ink}}`;
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body className="min-h-full flex flex-col bg-white text-label font-sans">
        <EnvBanner />
        {children}
        <JsonLd data={org} />
        <PageTracker />
        <RevealObserver />
        <MetaPixel pixelId={settings.metaPixelId} />
        <ChannelTalk pluginKey={settings.channelTalkPluginKey} />
        {/* 프로필 진단 플로팅 버튼 (CMS match.cta, 2026-11-16) — 공개 페이지에서만 그려진다. 1:1 매칭 전체 숨김에서도 소셜클럽 사전등록 창구로 그대로 보인다(2026-11-23 사용자 결정) */}
        <MatchCta visible={on(cta, "visible")} label={str(cta, "label")} href={str(cta, "href")} hint={str(cta, "hint")} hooks={list<{ label?: string; title: string; body: string; href?: string }>(cta, "hooks")} />
      </body>
    </html>
  );
}
