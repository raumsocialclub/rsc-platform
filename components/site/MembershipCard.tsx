import type { CSSProperties } from "react";

/**
 * 멤버십 카드(실물 카드 느낌) — 멤버십 등급 섹션용.
 * tone="light": 흰 카드 + 버건디(사이트 포인트색) 글씨 · tone="dark": 버건디 카드 + 흰 글씨.
 * 카드 안 글자는 영문만(MEMBERSHIP · 등급 · PRIVATE SOCIAL CLUB) — 한글 이름은 카드 아래 본문이 설명한다. `name` 은 접근성 라벨에만 쓴다.
 * 로고 PNG 는 흰색 단색이라 CSS mask 로 원하는 색을 입힌다(파일 추가 없음).
 * 움직임(globals.css .mcard-*): 스크롤에 따라 기울어지며 떠오르고(animation-timeline: view), 가만히 있어도 살짝 떠다니며, PC 호버 시 기울어진다.
 */
type Props = { label: string; name: string; tone: "light" | "dark"; className?: string };

const mask = (src: string): CSSProperties => ({
  WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`,
  WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat",
  WebkitMaskSize: "contain", maskSize: "contain",
  WebkitMaskPosition: "center", maskPosition: "center",
});

export function MembershipCard({ label, name, tone, className = "" }: Props) {
  const dark = tone === "dark";
  const ink = dark ? "bg-white" : "bg-primary";
  const text = dark ? "text-white" : "text-primary";
  return (
    <div className={`mcard-scene ${className}`} aria-label={`${name} 멤버십 카드`} role="img">
      <div className="mcard-scroll">
        <div
          className={`mcard relative aspect-[1.586/1] w-full rounded-[18px] overflow-hidden select-none ${dark ? "mcard-dark text-white" : "mcard-light text-primary"}`}
        >
          {/* 큰 엠블럼 워터마크 (오른쪽, 연하게) */}
          <div aria-hidden className={`absolute -right-[6%] -bottom-[18%] h-[112%] w-[48%] opacity-[.10] ${ink}`} style={mask("/images/logo-emblem.png")} />
          {/* 빛줄기 */}
          <div aria-hidden className="mcard-sheen absolute inset-0 pointer-events-none" />
          {/* 상단: 텍스트 로고 · 엠블럼 */}
          <div className="absolute left-[7%] right-[7%] top-[9%] flex items-start justify-between">
            <div aria-hidden className={`h-[9%] w-[52%] min-h-[11px] ${ink} opacity-90`} style={{ ...mask("/images/logo-text.png"), maskPosition: "left center", WebkitMaskPosition: "left center" }} />
            <div aria-hidden className={`h-[14%] min-h-[22px] aspect-[529/638] ${ink}`} style={mask("/images/logo-emblem.png")} />
          </div>
          {/* 하단: 등급 (영문만 — 한글 설명은 카드 아래 본문에 있음) */}
          <div className="absolute left-[7%] right-[7%] bottom-[10%] flex items-end justify-between gap-[12px]">
            <div className="min-w-0">
              <div className={`text-[8.5px] md:text-[9.5px] font-medium tracking-[.3em] ${text} opacity-70`}>MEMBERSHIP</div>
              <div className={`mt-[5px] font-serif text-[22px] md:text-[26px] font-semibold uppercase tracking-[.2em] leading-none ${text}`}>{label}</div>
            </div>
            <div className={`text-[8.5px] md:text-[9.5px] font-medium tracking-[.24em] ${text} opacity-60 whitespace-nowrap`}>PRIVATE SOCIAL CLUB</div>
          </div>
        </div>
      </div>
    </div>
  );
}
