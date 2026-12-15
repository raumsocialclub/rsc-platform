import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { SiteFooter } from "@/components/site/SiteFooter";
import { UpButton } from "@/components/site/UpButton";
import { ImageBlock } from "@/components/site/ImageBlock";
import { TrackHero } from "@/components/site/TrackHero";
import { TrackSwitch } from "@/components/site/TrackSwitch";
import { FaqSection } from "@/components/site/FaqSection";
import { VerifySection } from "@/components/site/VerifySection";
import { MembershipCard } from "@/components/site/MembershipCard";
import { CtaBand } from "@/components/site/CtaBand";
import { Txt, lines, nowrap } from "@/components/cms/Txt";
import { getPageDocs, list, on, s } from "@/lib/cms/get";
import { pageMetadata } from "@/lib/seo/get";
import { hasPrice } from "@/lib/settings/leadMode";
import { getSettings } from "@/lib/settings/get";
import { mentionsMatching, scrubDoc } from "@/lib/settings/matchPreview";
import { matchVisibility } from "@/lib/settings/matchHidden";
import { ButtonLink, CARD, CARD_HOVER, Container, SectionHead, SWIPE, SWIPE_ITEM } from "@/components/ui/ds";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("social");
}

const SECTION = "py-[64px] md:py-[112px]";
const eyebrow = (v: string) => (v.includes("/") ? v.split("/").slice(1).join("/").trim() : v.trim());

/**
 * 멤버십(소셜클럽) 페이지 — 브랜드북(2026.11.26) PART 2 · 사업전략(2026.11.27) 기준 (2026-11-30 문구 초안).
 * 상단 소개 → 01 멤버십 구성(social.membership — 가입비 비공개, 상담 안내) → 01-1 두 가지 멤버십(social.tiers) → 02 관계의 순서(home.why) → 04 카테고리 6개(home.social)
 * → 04-1 정기 포맷 4가지(social.formats) → 06 행사 흐름(home.spaces) → 가입 심사 + 가입 기준표(social.verify) → 05-1 가입 절차(social.admission) → FAQ(home.faq) → CTA(social.cta).
 * 모든 상담 버튼은 /fit-check?track=social. 1:1 매칭 문구는 쓰지 않는다(사업전략: 1:1 매칭은 보류).
 * 1:1 매칭 전체 숨김(settings.site.matchHidden, 2026-11-23)이면 상단 전환 바(소셜클럽 | 1:1 매칭)도 뺀다.
 */
export default async function SocialPage() {
  const [d0, settings] = await Promise.all([getPageDocs(["home", "social"]), getSettings()]);
  const { hidden: matchHidden, scrub } = matchVisibility(settings);
  // 1:1 매칭 사전등록 모드면 「1:1 매칭으로 전환」 항목·플랜명이 든 문구·FAQ 를 숨기고, 본문의 1:1 매칭 문장을 뺀다 (끄면 복원). 전환 바 이름(home.gate)은 그대로
  const d = Object.fromEntries(Object.entries(d0).map(([k, v]) => [k, k === "home.gate" && !matchHidden ? v : scrubDoc(v, scrub)]));
  const hide = (text: string) => scrub && mentionsMatching(text);
  const hero = d["social.hero"], membership = d["social.membership"], tiers = d["social.tiers"], formats = d["social.formats"], admission = d["social.admission"], verify = d["social.verify"], why = d["home.why"], social = d["home.social"], spaces = d["home.spaces"], faq = d["home.faq"] /* 소셜클럽 전용 FAQ (CMS 소셜클럽 탭) */, cta = d["social.cta"], gate = d["home.gate"];
  type Tier = { label: string; name: string; desc: string; features: string; badge: string; dark?: boolean };
  type Format = { label: string; count: string; unit: string; title: string; body: string; tag: string; dark?: boolean };
  type Step = { title: string; body: string };
  const tierItems = list<Tier>(tiers, "items").filter((c) => c.name);
  const formatItems = list<Format>(formats, "items").filter((c) => c.title || c.label);
  const stepItems = list<Step>(admission, "steps").filter((c) => c.title);
  const whyItems = list(why, "items");
  const switchLabels = { socialLabel: s(gate, "tabSocial"), socialSub: s(gate, "tabSocialSub"), matchingLabel: s(gate, "tabMatching"), matchingSub: s(gate, "tabMatchingSub") };
  const memberItems = list<{ label: string; title: string; body: string }>(membership, "items").filter((c) => !hide(`${c.label} ${c.title} ${c.body}`));
  const memberNote = hide(s(membership, "note")) ? "" : s(membership, "note");
  // 금액은 비공개(대면 상담 안내). 전체 숨김이면 원문(정리 전)에 1:1 매칭이 든 질문·답변(「소개팅·매칭 서비스인가요? 두 가지 방식이 있습니다…」)은 통째로 뺀다
  const faqRaw = list<{ q: string; a: string }>(d0["home.faq"], "items");
  const faqItems = list<{ q: string; a: string }>(faq, "items").filter((x) => x.q && x.a).filter((x) => !hasPrice(x.q + x.a)).filter((x) => !hide(x.q + x.a)).filter((x) => !(matchHidden && faqRaw.some((r) => r.q === x.q && mentionsMatching(r.q + r.a))));

  return (
    <div className="pt-[56px] md:pt-[64px]">
      <Header />
      {!matchHidden && <TrackSwitch current="social" labels={switchLabels} />}
      <TrackHero doc={hero} />

      {/* 01 SOCIAL CLUB MEMBERSHIP */}
      {on(membership, "visible") && memberItems.length > 0 && (
        <section id="membership" data-fold className={`${SECTION} bg-sand`}>
          <Container>
            <SectionHead eyebrow={s(membership, "label")} title={<Txt v={s(membership, "title")} breaks="hard" />} lead={<Txt v={s(membership, "lead")} />} reveal />
            <div className="grid grid-cols-1 gap-[10px] md:grid-cols-4 md:gap-[16px] mt-[32px] md:mt-[40px]">
              {memberItems.map((c, i) => (
                <div key={i} data-reveal style={{ "--d": `${i * 90}ms` } as React.CSSProperties} className={`${CARD} ${CARD_HOVER} p-[20px] md:p-[28px]`}>
                  <div className="t-caption-1 font-semibold text-primary mb-[6px] md:mb-[8px]">{c.label}</div>
                  <div className="t-headline-1 md:t-heading-2 text-label mb-[8px] md:mb-[10px] text-pretty">{nowrap(c.title)}</div>
                  <div className="t-body-2-reading text-labelAlt text-pretty"><Txt v={c.body} /></div>
                </div>
              ))}
            </div>
            {memberNote && !hasPrice(memberNote) && <p data-reveal className="t-label-1-reading text-labelAlt mt-[20px] text-pretty max-w-[800px]"><Txt v={memberNote} /></p>}
          </Container>
        </section>
      )}

      {/* 01-1 TWO MEMBERSHIPS (라움 클래식 · 라움 프리베) — 금액 없음 */}
      {on(tiers, "visible") && tierItems.length > 0 && (
        <section id="tiers" data-fold className={SECTION}>
          <Container>
            <SectionHead eyebrow={s(tiers, "label")} title={<Txt v={s(tiers, "title")} breaks="hard" />} lead={<Txt v={s(tiers, "lead")} />} reveal />
            <div className={`grid grid-cols-1 gap-[12px] md:gap-[16px] mt-[32px] md:mt-[40px] ${tierItems.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
              {tierItems.map((c, i) => (
                <article key={i} data-reveal style={{ "--d": `${i * 90}ms` } as React.CSSProperties} className={`${c.dark ? "bg-inverseBg text-inverseLabel border border-transparent rounded-ds" : CARD} ${CARD_HOVER} p-[24px] md:p-[32px] flex flex-col relative`}>
                  {c.badge && <span className={`absolute top-[20px] right-[20px] md:top-[24px] md:right-[24px] t-caption-1 font-semibold px-[10px] py-[4px] rounded-pill ${c.dark ? "bg-white/15 text-inverseLabel" : "bg-[rgba(var(--ds-primary-rgb),.08)] text-primary"}`}>{c.badge}</span>}
                  <MembershipCard label={c.label} name={c.name} tone={c.dark ? "dark" : "light"} className="w-full max-w-[340px] md:max-w-[360px] mb-[24px] md:mb-[28px]" />
                  <div className={`t-caption-1 font-semibold mb-[8px] ${c.dark ? "text-inversePrimary" : "text-primary"}`}>{c.label}</div>
                  <h3 className={`t-title-3 md:t-title-2 mb-[8px] ${c.dark ? "text-inverseLabel" : "text-label"}`}>{nowrap(c.name)}</h3>
                  <p className={`t-body-2-reading text-pretty mb-[20px] md:mb-[24px] ${c.dark ? "text-[rgba(247,247,248,.7)]" : "text-labelAlt"}`}><Txt v={c.desc} /></p>
                  <ul className="grid gap-[10px] m-0 p-0 list-none">
                    {lines(c.features).map((f, k) => (
                      <li key={k} className={`flex gap-[10px] t-body-2-reading ${c.dark ? "text-[rgba(247,247,248,.86)]" : "text-labelNeutral"}`}>
                        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`flex-none mt-[3px] ${c.dark ? "text-inversePrimary" : "text-primary"}`}><path d="M5 12l5 5L20 7" /></svg>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            {s(tiers, "note") && !hasPrice(s(tiers, "note")) && <p data-reveal className="t-label-1-reading text-labelAlt mt-[20px] text-pretty max-w-[800px]"><Txt v={s(tiers, "note")} /></p>}
          </Container>
        </section>
      )}

      {/* 02 ONE CLUB, MANY RELATIONSHIPS (관계의 순서) */}
      {on(why, "visible") && (
        <section id="why" data-fold className={`${SECTION} bg-sand`}>
          <Container>
            <SectionHead eyebrow={eyebrow(s(why, "label"))} title={<Txt v={s(why, "title")} breaks="hard" />} lead={<Txt v={s(why, "lead")} />} reveal />
            <div className={`grid grid-cols-1 gap-[12px] md:gap-[16px] mt-[40px] ${whyItems.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
              {whyItems.map((c, i) => (
                <div key={i} data-reveal style={{ "--d": `${i * 90}ms` } as React.CSSProperties} className={`${CARD} ${CARD_HOVER} p-[24px] md:p-[28px]`}>
                  <div className="t-label-1 font-semibold text-primary mb-[12px]">{c.label}</div>
                  <div className="t-body-2-reading text-labelNeutral text-pretty"><Txt v={c.text} /></div>
                </div>
              ))}
            </div>
            <p data-reveal className="t-headline-1 text-label max-w-[720px] mt-[40px] text-pretty"><Txt v={s(why, "closing")} /></p>
          </Container>
        </section>
      )}

      {/* 04 6 PROGRAM CATEGORIES */}
      {on(social, "visible") && (
        <section id="social" data-fold className={SECTION}>
          <Container>
            <SectionHead eyebrow={eyebrow(s(social, "label"))} title={<Txt v={s(social, "title")} breaks="hard" />} lead={<Txt v={s(social, "lead")} />} reveal />
            {s(social, "swipeHint") && <div className="md:hidden mt-[24px] t-caption-1 text-labelAssist">{s(social, "swipeHint")}</div>}
            <div className={`${SWIPE} mt-[12px] md:grid-cols-3 md:gap-[20px] md:mt-[40px]`}>
              {list(social, "items").map((c, i) => (
                <article key={i} data-reveal style={{ "--d": `${(i % 3) * 90}ms` } as React.CSSProperties} className={`${SWIPE_ITEM} ${CARD} ${CARD_HOVER} overflow-hidden`}>
                  <ImageBlock src={c.image} alt={c.title} className="aspect-[4/3]" filter={c.filter || undefined} sizes="(min-width: 761px) 33vw, 82vw" zoom />
                  <div className="p-[20px] md:p-[24px]">
                    <div className="t-caption-1 font-semibold text-primary mb-[8px]">{c.cat}</div>
                    <h3 className="t-heading-2 text-label mb-[8px]">{c.title}</h3>
                    <p className="t-body-2-reading text-labelAlt text-pretty m-0"><Txt v={c.desc} /></p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* 04-1 4 SIGNATURE FORMATS (소셜모닝 · 소셜나잇 · 라움솔로 · 네트워킹 파티) */}
      {on(formats, "visible") && formatItems.length > 0 && (
        <section id="formats" data-fold className={`${SECTION} bg-sand`}>
          <Container>
            <SectionHead eyebrow={s(formats, "label")} title={<Txt v={s(formats, "title")} breaks="hard" />} lead={<Txt v={s(formats, "lead")} />} reveal />
            <div className="grid grid-cols-2 gap-[10px] md:grid-cols-4 md:gap-[16px] mt-[32px] md:mt-[40px]">
              {formatItems.map((c, i) => (
                <article key={i} data-reveal style={{ "--d": `${i * 90}ms` } as React.CSSProperties} className={`${c.dark ? "bg-inverseBg text-inverseLabel border border-transparent rounded-ds" : CARD} ${CARD_HOVER} p-[18px] md:p-[28px] flex flex-col`}>
                  <div className={`t-caption-1 font-semibold mb-[10px] md:mb-[14px] ${c.dark ? "text-inversePrimary" : "text-primary"}`}>{c.label}</div>
                  {c.count && <div className={`t-title-1 md:t-display-3 leading-none mb-[10px] ${c.dark ? "text-inverseLabel" : "text-label"}`}>{c.count}<span className="t-heading-2 ml-[2px]">{c.unit}</span></div>}
                  <h3 className={`t-headline-1 md:t-heading-2 mb-[8px] text-pretty ${c.dark ? "text-inverseLabel" : "text-label"}`}>{nowrap(c.title)}</h3>
                  <p className={`t-body-2-reading text-pretty m-0 ${c.dark ? "text-[rgba(247,247,248,.7)]" : "text-labelAlt"}`}><Txt v={c.body} /></p>
                  {c.tag && <span className={`mt-[14px] md:mt-[18px] self-start t-caption-1 font-semibold px-[10px] py-[4px] rounded-pill border ${c.dark ? "border-white/30 text-inverseLabel" : "border-lineNeutral text-labelNeutral"}`}>{c.tag}</span>}
                </article>
              ))}
            </div>
            {(s(formats, "summaryTitle") || s(formats, "summaryBody")) && (
              <div data-reveal className={`${CARD} mt-[12px] md:mt-[16px] px-[20px] py-[16px] md:px-[28px] md:py-[20px] flex flex-wrap items-baseline justify-between gap-x-[24px] gap-y-[6px]`}>
                <strong className="t-heading-2 text-label">{s(formats, "summaryTitle")}</strong>
                <span className="t-body-2 text-labelAlt">{s(formats, "summaryBody")}</span>
              </div>
            )}
          </Container>
        </section>
      )}

      {/* 06 HOW A RAUM EVENING WORKS (행사 흐름) */}
      {on(spaces, "visible") && (
        <section id="spaces" data-fold className={SECTION}>
          <Container>
            <SectionHead eyebrow={eyebrow(s(spaces, "label"))} title={s(spaces, "title")} lead={<Txt v={s(spaces, "lead")} breaks="hard" />} reveal />
            {s(spaces, "swipeHint") && <div className="md:hidden mt-[24px] t-caption-1 text-labelAssist">{s(spaces, "swipeHint")}</div>}
            <div className={`${SWIPE} mt-[12px] md:grid-cols-2 md:gap-[24px] md:mt-[40px]`}>
              {list(spaces, "items").map((c, i) => (
                <article key={i} data-reveal style={{ "--d": `${(i % 2) * 90}ms` } as React.CSSProperties} className={`${SWIPE_ITEM} group min-w-0`}>
                  {c.image ? (
                    <ImageBlock src={c.image} alt={c.alt || c.title} className="aspect-square rounded-ds" focus={c.position || undefined} sizes="(min-width: 761px) 50vw, 82vw" zoom />
                  ) : (
                    <div className="aspect-square rounded-ds bg-fill" aria-hidden />
                  )}
                  <div className="pt-[16px]">
                    <div className="t-caption-1 font-semibold text-labelAssist mb-[6px]">{c.n}</div>
                    <h3 className="t-heading-2 text-label mb-[6px] text-pretty">{c.title}</h3>
                    <p className="t-body-2-reading text-labelAlt text-pretty m-0"><Txt v={c.desc} /></p>
                    {c.note && <div className="t-caption-1 text-labelAssist mt-[8px]">{c.note}</div>}
                  </div>
                </article>
              ))}
            </div>
            {s(spaces, "ctaLabel") && s(spaces, "ctaHref") && (
              <div className="mt-[40px]" data-reveal><ButtonLink href={s(spaces, "ctaHref")} variant="outlined" size="lg">{s(spaces, "ctaLabel")}</ButtonLink></div>
            )}
          </Container>
        </section>
      )}

      {on(verify, "visible") && <VerifySection doc={verify} tone="sand" />}

      {/* 05-1 ADMISSION (가입 절차 5단계) */}
      {on(admission, "visible") && stepItems.length > 0 && (
        <section id="admission" data-fold className={SECTION}>
          <Container>
            <SectionHead eyebrow={s(admission, "label")} title={<Txt v={s(admission, "title")} breaks="hard" />} lead={<Txt v={s(admission, "lead")} />} reveal />
            <ol className="grid grid-cols-1 gap-[10px] md:grid-cols-5 md:gap-[12px] mt-[32px] md:mt-[40px] m-0 p-0 list-none">
              {stepItems.map((st, i) => {
                const last = i === stepItems.length - 1;
                return (
                  <li key={i} data-reveal style={{ "--d": `${i * 80}ms` } as React.CSSProperties} className={`${last ? "bg-inverseBg text-inverseLabel border border-transparent rounded-ds" : CARD} ${CARD_HOVER} p-[20px] md:p-[24px] flex gap-[14px] md:block`}>
                    <div className={`t-caption-1 font-semibold flex-none md:mb-[14px] ${last ? "text-inversePrimary" : "text-primary"}`}>STEP {i + 1}</div>
                    <div className="min-w-0">
                      <h3 className={`t-headline-1 md:t-heading-2 mb-[6px] text-pretty ${last ? "text-inverseLabel" : "text-label"}`}>{nowrap(st.title)}</h3>
                      <p className={`t-body-2-reading text-pretty m-0 ${last ? "text-[rgba(247,247,248,.7)]" : "text-labelAlt"}`}><Txt v={st.body} /></p>
                    </div>
                  </li>
                );
              })}
            </ol>
            {s(admission, "note") && <p data-reveal className="t-label-1-reading text-labelAlt mt-[16px] text-pretty max-w-[800px]"><Txt v={s(admission, "note")} /></p>}
          </Container>
        </section>
      )}

      {on(faq, "visible") && <FaqSection eyebrow={eyebrow(s(faq, "label"))} title={s(faq, "title")} lead={s(faq, "lead")} items={faqItems} tone="sand" />}

      <CtaBand track="social" title={s(cta, "title")} body={s(cta, "body")} ctaLabel={s(cta, "ctaLabel")} />

      <SiteFooter />
      <UpButton />
    </div>
  );
}
