"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 홈 「라움소셜클럽이란」: 아이폰 화면 속 AI 채팅 연출.
 * 화면에 들어오면 질문이 타이핑되고 → 전송 → 답변(본문 1 → 잠깐 쉬고 본문 2)이 글자 단위로 흘러나온 뒤 인용문 카드로 마무리.
 * 모두 CSS·JS 로 그리므로 GIF 보다 가볍고 글자가 선명하며, 본문은 CMS(home.about) 값을 그대로 쓴다.
 * prefers-reduced-motion 이면 애니메이션 없이 완성 화면을 보여 준다. 「다시 보기」로 반복.
 */
export type AboutChatProps = { q1: string; a1: string; a2: string; quote: string; placeholder?: string };

type Msg = { role: "user" | "ai"; text: string; done: boolean };
type Phase = "idle" | "typing" | "chat" | "done";

const BRAND = "RAUM SOCIAL CLUB";
const sleep = (ms: number, c: { dead: boolean }) => new Promise<void>((r) => setTimeout(() => (c.dead ? undefined : r()), ms));

function Bold({ text }: { text: string }) {
  const parts = text.split(BRAND);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && <strong className="font-bold text-primary">{BRAND}</strong>}
          {p}
        </span>
      ))}
    </>
  );
}

export function AboutPhoneChat({ q1, a1, a2, quote, placeholder = "무엇이든 물어보세요" }: AboutChatProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [draft, setDraft] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [thinking, setThinking] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [run, setRun] = useState(0);
  const started = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    setPhase("done");
    setDraft("");
    setThinking(false);
    setMsgs([{ role: "user", text: q1, done: true }, { role: "ai", text: a1, done: true }, { role: "ai", text: a2, done: true }]);
    setShowQuote(true);
  }, [q1, a1, a2]);

  // 화면에 들어오면 한 번 시작 (다시 보기 = run 증가)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (run === 0 && started.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = { dead: false };
    const play = async () => {
      started.current = true;
      if (reduce) { await sleep(0, c); if (!c.dead) finish(); return; }
      setPhase("idle"); setMsgs([]); setDraft(""); setThinking(false); setShowQuote(false);
      await sleep(700, c); if (c.dead) return;
      setPhase("typing");
      for (let i = 1; i <= q1.length; i++) { setDraft(q1.slice(0, i)); await sleep(48, c); if (c.dead) return; }
      await sleep(420, c); if (c.dead) return;
      setDraft("");
      setPhase("chat");
      setMsgs((m) => [...m, { role: "user", text: q1, done: true }]);
      setThinking(true);
      await sleep(900, c); if (c.dead) return;
      setThinking(false);
      // 답변은 본문 1 → 짧게 쉬고 → 본문 2 가 같은 답변처럼 이어진다
      for (const a of [a1, a2]) {
        if (!a) continue;
        setMsgs((m) => [...m, { role: "ai", text: "", done: false }]);
        for (let i = 1; i <= a.length; i++) {
          setMsgs((m) => { const n = m.slice(); n[n.length - 1] = { role: "ai", text: a.slice(0, i), done: i === a.length }; return n; });
          await sleep(a[i - 1] === "\n" ? 160 : 22, c); if (c.dead) return;
        }
        await sleep(700, c); if (c.dead) return;
      }
      await sleep(500, c); if (c.dead) return;
      setShowQuote(true);
      setPhase("done");
    };
    let io: IntersectionObserver | null = null;
    if (run > 0) void play();
    else {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io?.disconnect(); void play(); } }, { threshold: 0.35 });
      io.observe(el);
    }
    return () => { c.dead = true; io?.disconnect(); };
  }, [run, q1, a1, a2, finish]);

  // 내용이 늘면 채팅 영역을 아래로
  useEffect(() => {
    const sc = scrollRef.current;
    if (sc) sc.scrollTop = sc.scrollHeight;
  }, [msgs, thinking, showQuote]);

  const empty = phase === "idle" || phase === "typing";

  return (
    <div ref={rootRef} className="flex flex-col items-center gap-[16px]" data-testid="about-phone">
      {/* 아이폰 프레임 */}
      <div className="relative w-[270px] md:w-[300px] aspect-[9/19.3] rounded-[46px] bg-[#1c1c1e] p-[10px] shadow-[0_24px_60px_rgba(0,0,0,.22)] ring-1 ring-[rgba(255,255,255,.08)]" aria-hidden="false">
        <div className="absolute left-[-2px] top-[110px] h-[26px] w-[3px] rounded-l bg-[#2c2c2e]" />
        <div className="absolute left-[-2px] top-[150px] h-[48px] w-[3px] rounded-l bg-[#2c2c2e]" />
        <div className="absolute left-[-2px] top-[206px] h-[48px] w-[3px] rounded-l bg-[#2c2c2e]" />
        <div className="absolute right-[-2px] top-[170px] h-[70px] w-[3px] rounded-r bg-[#2c2c2e]" />
        <div className="relative h-full w-full overflow-hidden rounded-[37px] bg-[#f9f8f5] text-[#1b1b1b] flex flex-col">
          {/* 다이내믹 아일랜드 */}
          <div className="absolute left-1/2 top-[10px] z-10 h-[24px] w-[84px] -translate-x-1/2 rounded-full bg-[#111]" />
          {/* 앱 헤더 */}
          <div className="flex items-center justify-between px-[16px] pt-[44px] pb-[8px]">
            <span className="flex h-[24px] w-[24px] items-center justify-center rounded-full bg-[#ecebe6] text-[11px] text-[#555]">≡</span>
            <span className="text-[12px] font-semibold tracking-tight">AI에게 물어보기</span>
            <span className="rounded-full bg-primary px-[9px] py-[3px] text-[9px] font-semibold text-white">로그인</span>
          </div>
          {/* 본문 */}
          <div ref={scrollRef} className="relative flex-1 overflow-hidden px-[14px] pb-[8px] scroll-smooth" style={{ overflowY: "hidden" }}>
            {empty ? (
              <div className="flex h-full flex-col items-center justify-center pb-[40px]">
                <div className="text-[17px] font-bold tracking-tight">무엇을 도와드릴까요?</div>
              </div>
            ) : (
              <div className="flex flex-col gap-[10px] pt-[6px]">
                {msgs.map((m, i) =>
                  m.role === "user" ? (
                    <div key={i} className="self-end max-w-[86%] rounded-[16px] rounded-br-[6px] bg-[rgba(var(--ds-primary-rgb),.08)] px-[12px] py-[8px] text-[11.5px] leading-[1.45] text-[#1b1b1b] animate-[rsc-pop_.35s_ease-out]">{m.text}</div>
                  ) : (
                    <div key={i} className="whitespace-pre-line text-[11.5px] leading-[1.6] text-[#333] pr-[4px]">
                      <Bold text={m.text} />
                      {!m.done && <span className="ml-[2px] inline-block h-[9px] w-[9px] translate-y-[1px] rounded-full bg-[#9a9a9a] align-middle" />}
                    </div>
                  ),
                )}
                {thinking && (
                  <div className="flex items-center gap-[6px] text-[10.5px] text-[#8a8a8a]">
                    <span className="inline-flex gap-[3px]">
                      <i className="h-[5px] w-[5px] rounded-full bg-[#b5b5b5] animate-bounce [animation-delay:-.2s]" />
                      <i className="h-[5px] w-[5px] rounded-full bg-[#b5b5b5] animate-bounce [animation-delay:-.1s]" />
                      <i className="h-[5px] w-[5px] rounded-full bg-[#b5b5b5] animate-bounce" />
                    </span>
                    답변 준비 중
                  </div>
                )}
                {showQuote && (
                  <div className="mt-[4px] rounded-[14px] bg-white border-l-[3px] border-primary px-[14px] py-[14px] shadow-[0_6px_18px_rgba(0,0,0,.06)] animate-[rsc-pop_.5s_ease-out]">
                    <div className="text-[9.5px] font-semibold tracking-wide text-primary">RAUM SOCIAL CLUB</div>
                    <div className="mt-[6px] whitespace-pre-line text-[13px] font-bold leading-[1.45] tracking-tight text-[#1b1b1b]">{quote}</div>
                  </div>
                )}
              </div>
            )}
          </div>
          {/* 입력창 */}
          <div className="px-[12px] pb-[14px] pt-[6px]">
            <div className={`flex items-center gap-[8px] rounded-full bg-white px-[12px] py-[8px] shadow-[0_2px_10px_rgba(0,0,0,.08)] ${empty ? "" : "opacity-70"}`}>
              <span className="text-[14px] leading-none text-[#666]">+</span>
              <span className="flex-1 truncate text-[11px] leading-[1.3]">
                {draft ? <span className="text-[#1b1b1b]">{draft}<span className="ml-[1px] inline-block h-[12px] w-[1.5px] translate-y-[2px] bg-primary animate-pulse" /></span> : <span className="text-[#9a9a9a]">{placeholder}</span>}
              </span>
              <span className={`flex h-[22px] w-[22px] items-center justify-center rounded-full text-[11px] text-white transition-colors ${draft ? "bg-primary" : "bg-[#cfcfcf]"}`}>↑</span>
            </div>
          </div>
        </div>
      </div>
      <button type="button" onClick={() => setRun((r) => r + 1)} className={`t-caption-1 text-labelAlt underline-offset-4 hover:text-label hover:underline transition-opacity ${phase === "done" ? "opacity-100" : "opacity-0 pointer-events-none"}`} aria-hidden={phase !== "done"}>
        다시 보기
      </button>
    </div>
  );
}
