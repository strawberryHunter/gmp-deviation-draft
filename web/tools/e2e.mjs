// Do each job the way a QA author would: real clicks and typing in a headless browser, counting clicks.
// node tools/e2e.mjs   (headless only: it never touches the real mouse or keyboard)
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CHROME } from "./browser.mjs";

const url = new URL("../dist/local.html", import.meta.url).href;
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const results = [];
const bad = [];

async function open({ downloads = true, storage, phone } = {}) {
  const ctx = await browser.newContext(phone ? { viewport: phone, isMobile: true, hasTouch: true, locale: "ko-KR" } : { viewport: { width: 1280, height: 900 }, locale: "ko-KR" });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await ctx.newPage();
  page.on("console", m => { if (m.type() === "error") bad.push("console error: " + m.text()); });
  page.on("pageerror", e => bad.push("page error: " + e.message));
  page.on("request", r => { if (!/^(file|data|blob):/.test(r.url())) bad.push("outside request: " + r.url()); });
  // The claude.ai viewer gives the page a save function; here a stand-in records what would be saved.
  // It follows the save call's contract (the platform's type definitions, contract 0.2.99): the extension list, the filename and
  // data rules, and refusals as {code, message}. window.__refuse = "<code>" makes the next save refuse the way the viewer would.
  if (downloads) await page.addInitScript(() => {
    window.__saved = []; window.__refuse = null;
    const allowed = "gif png jpg jpeg webp mp4 webm mov txt json md docx pptx epub csv ttf html svg pdf xlsx zip fig".split(" ");
    window.claude = { use: async name => name === "downloads" ? { save: async ({ filename, data }) => {
      const refuse = code => { throw { code, message: "stand-in: " + code }; };
      if (typeof filename !== "string" || filename.length > 512) refuse("bad_request");
      const ext = (filename.match(/\.([A-Za-z0-9]+)$/) || [])[1];
      if (!ext || !allowed.includes(ext.toLowerCase())) refuse("rejected_extension");
      if (!(typeof data === "string" ? data.length : data && data.size)) refuse("bad_request");
      if (window.__refuse) { const code = window.__refuse; window.__refuse = null; refuse(code); }
      const size = typeof data === "string" ? data.length : data.size;
      const head = typeof data === "string" ? data.slice(0, 80) : new TextDecoder("latin1").decode(new Uint8Array(await data.slice(0, 2).arrayBuffer()));
      const bytes = typeof data !== "string" && size <= 2e6 ? Array.from(new Uint8Array(await data.arrayBuffer())) : null;   // small files whole, for the tests that open them
      window.__saved.push({ filename, size, head, text: typeof data === "string" ? data : null, bytes }); return { status: "saved" };
    } } : null };
  });
  if (storage) await page.addInitScript(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, storage);
  await page.goto(url, { waitUntil: "load" });
  let clicks = 0;
  const click = async sel => { await page.click(sel); clicks++; };
  return { ctx, page, click, clicks: () => clicks, reset: () => { clicks = 0; } };
}
const text = (page, sel) => page.locator(sel).first().innerText();
async function job(name, fn) {
  try { const note = await fn(); results.push(["ok", name, note || ""]); }
  catch (e) { results.push(["FAIL", name, e.message.split("\n").slice(0, 6).join(" | ") + " @ " + ((e.stack || "").match(/e2e\.mjs:(\d+)/) || [])[1]]); }
}

await job("1 새 초안을 처음부터 써서 Word로 받기", async () => {
  const { page, click, clicks, ctx } = await open();
  await click("#side .new");                                   // 1: the cursor is already in the first field
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-id");
  const kb = page.keyboard;
  await kb.type("DEV-2026-9001"); await kb.press("Tab");
  await page.selectOption("#f-category", "equipment"); await kb.press("Tab");
  await kb.type("HPLC 시스템 적합성 분해능 기준 미달"); await kb.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-synthetic"); await kb.press("Tab");   // the practice checkbox is one Tab stop
  for (const v of ["Plant A", "QC Lab", "SYN-mAb-07 drug substance", "DS-26-0500", "HPLC-07", "Release testing"]) { await kb.type(v); await kb.press("Tab"); }
  await kb.type("2026-11-25 9:15"); await kb.press("Tab");   // typed as written in a log; one Tab stop (the browser's date-time box took seven)
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-detected_by");
  assert.equal(await page.inputValue("#f-detected_at"), "2026-11-25 09:15");
  await kb.type("QC 분석원"); await kb.press("Tab");
  await kb.type("시스템 적합성 분해능 1.8 (기준 2.0 이상). 분석 중단."); await kb.press("Tab");
  await kb.type("결과 보류, QA 통보 (09:40)");
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-immediate_actions");
  // Risk questions with the keyboard only: Tab past 측정값 추가 into each group, Space = 예, ArrowRight = 아니오.
  await kb.press("Tab"); await kb.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "cpp_excursion-true");
  const answers = [false, true, false, false, false, false, false, false];
  for (let n = 0; n < answers.length; n++) { await kb.press(answers[n] ? "Space" : "ArrowRight"); if (n < answers.length - 1) await kb.press("Tab"); }
  assert.equal(await text(page, "#e-prog .txt"), "필수 11/11 · 질문 8/8");
  assert.equal(await text(page, "#e-aside .acard:nth-child(2) .chip"), "MAJOR (제안)");
  await click(".ebar .btn.primary");                           // 2: 내보내기
  await click('.menu button:has-text("Word")');                // 3: Word (.docx)
  await page.waitForFunction(() => window.__saved.length === 1);
  const saved = await page.evaluate(() => window.__saved[0]);
  assert.equal(saved.filename, "DEV-2026-9001_draft.docx"); assert.equal(saved.head, "PK"); assert.ok(saved.size > 8000);
  assert.equal(await text(page, "#e-chips .chip"), "검토 대기");
  assert.equal(clicks(), 3);
  await ctx.close();
  return "클릭 3번 (새 초안 → 내보내기 → Word) + 타이핑";
});

await job("1b 파일 저장이 없는 화면에서는 본문 복사", async () => {
  const { page, click, ctx } = await open({ downloads: false });
  await click("#loadExamples"); await page.waitForSelector(".card");
  await click('.card:has-text("DEV-2026-2301") .open');
  await click(".ebar .btn.primary");
  assert.equal(await page.locator('.menu button:has-text("Word")').count(), 0);
  await click('.menu button:has-text("본문 복사")');
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("복사함"));
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(clip.startsWith("# Deviation 보고서 초안 — DEV-2026-2301")); assert.ok(clip.includes("☐ **작성 필요**"));
  await ctx.close();
});

await job("2 빠진 항목 찾기", async () => {
  const { page, click, clicks, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  assert.equal(await text(page, '.stat:has-text("필수 항목 빠짐") b'), "1");
  const before = clicks();
  await click('.stat:has-text("필수 항목 빠짐")');              // 1: the list shows only drafts with something missing
  assert.equal(await page.locator(".card").count(), 1);
  await click(".card .open");                                  // 2: opens with the cursor in the missing field
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-detected_by");
  assert.equal(await page.locator("#e-steps .nav-item:nth-child(3) .cnt").textContent(), "1개 빠짐");
  await page.keyboard.type("유틸리티 담당");
  assert.equal(await page.locator("#e-steps .cnt").count(), 0);
  assert.equal(clicks() - before, 2);
  // An export attempt on an incomplete draft makes nothing and points at what is missing.
  await page.fill("#f-detected_by", "");
  const n = clicks();
  await click(".ebar .btn.primary");                           // straight to what is missing: no format menu first
  assert.ok((await text(page, ".drawer .alert b")).startsWith("초안 안 만듦 · 빠진 항목 1개"));
  assert.equal(await page.locator(".menu").count(), 0); assert.equal(clicks() - n, 1);
  await click('.drawer .panel button:has-text("발견자")');
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-detected_by");
  assert.equal(await page.getAttribute("#f-detected_by", "aria-invalid"), "true");
  await ctx.close();
  return "클릭 2번 (숫자 → 카드), 커서가 빠진 칸에 놓임 · 덜 채운 초안의 내보내기는 클릭 1번에 빠진 항목 표시";
});

await job("3 등급 따져 보기 (제안과 근거만, 판단 칸은 빈칸)", async () => {
  const { page, click, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  const chips = await page.locator(".card .foot .chip").allInnerTexts();
  assert.deepEqual(chips.sort(), ["CRITICAL 제안", "CRITICAL 제안", "CRITICAL 제안", "MAJOR 제안", "MAJOR 제안", "MAJOR 제안", "MINOR 제안", "빠짐 · 발견자"]);
  // The counts in the sidebar are the CLI's results for the 8 forms: 3 / 3 / 1 and one form it rejects.
  assert.deepEqual(await page.locator('#side nav[aria-label="도구 제안 등급"] .n').allInnerTexts(), ["3", "3", "1", "1"]);
  await click('.card:has-text("DEV-2026-2204") .open');
  assert.equal(await text(page, "#e-aside .acard:nth-child(2) .chip"), "MAJOR · 입력 완료 전");
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  await click('.card:has-text("DEV-2026-2201") .open');         // 1
  assert.equal(await text(page, "#e-aside .acard:nth-child(2) .chip"), "MAJOR (제안)");
  assert.equal(await page.locator("#e-aside .acard:nth-child(2) li").count(), 3);
  assert.deepEqual(await page.locator("#e-aside .jrow .chip").allInnerTexts(), ["담당자 작성", "담당자 작성", "담당자 작성", "담당자 작성"]);
  await click('.ebar button:has-text("미리보기")');             // 2
  await page.waitForSelector(".doc");
  const doc = (await text(page, ".doc")).replace(/\n+/g, "\n");
  for (const h of ["6. 근본원인\n☐ 작성 필요", "7. 제품 품질 영향 평가\n☐ 작성 필요", "QA 검토자 확정 등급: ☐ 작성 필요"]) assert.ok(doc.includes(h), h);
  assert.equal(await page.locator(".doc .blank").count(), 14);
  // The preview is a dialog: Tab goes round inside it and never lands on the form behind.
  const inside = () => page.evaluate(() => !!document.activeElement.closest(".drawer"));
  const stops = await page.evaluate(() => document.querySelectorAll(".drawer button").length);
  assert.ok(stops >= 2, "controls in the preview: " + stops);
  for (let n = 0; n < stops + 2; n++) { await page.keyboard.press("Tab"); assert.equal(await inside(), true, "Tab " + (n + 1) + " left the preview"); }
  for (let n = 0; n < stops + 2; n++) { await page.keyboard.press("Shift+Tab"); assert.equal(await inside(), true, "Shift+Tab " + (n + 1) + " left the preview"); }
  await ctx.close();
  return "카드에 바로 표시 (클릭 0번), 근거는 클릭 1번";
});

await job("4 같은 설비의 과거 건 찾기", async () => {
  const { page, click, clicks, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  const before = clicks();
  await click('.stat:has-text("반복 건 있음")');                 // 1
  assert.deepEqual((await page.locator(".card .saved .id").allInnerTexts()).sort(), ["DEV-2026-2201", "DEV-2026-2204"]);
  assert.equal(clicks() - before, 1);
  // A real (not synthetic) draft never uses the bundled synthetic history.
  await click("#side .new");
  await page.fill("#f-site", "Plant A"); await page.fill("#f-equipment_id", "CHR-03"); await page.selectOption("#f-category", "process_parameter");
  assert.equal(await text(page, "#step-s7 dd:nth-of-type(3)"), "조회 안 함 · 이력 파일 없음");
  // Loading a history file: a real one (synthetic column removed) gives 5 matches for the same keys.
  const csv = (await page.evaluate(() => window.__desk.E && document.querySelector("body") && null)) || null; void csv;
  const real = await page.evaluate(() => { const t = window.__desk; return t.S.sampleHistory.text.split("\n").map(l => l.split(",").slice(0, 7).join(",")).join("\n"); });
  await page.setInputFiles('#step-s7 input[type=file]', { name: "qms_history.csv", mimeType: "text/csv", buffer: Buffer.from("﻿" + real, "utf8") });
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("이력 51건"));
  assert.equal(await text(page, "#step-s7 dd:nth-of-type(3)"), "반복 건 5건");
  // A broken file says what is wrong and what to do next.
  await page.setInputFiles('#step-s7 input[type=file]', { name: "bad.csv", mimeType: "text/csv", buffer: Buffer.from("dev_id,opened\nA,2026-01-01\n") });
  await click('#step-s7 button:has-text("이력 관리")');
  assert.ok((await text(page, ".alert")).includes("필수 열 없음: site"));
  assert.ok((await text(page, ".alert .next")).startsWith("다음:"));
  await ctx.close();
  return "클릭 1번 (숫자), 이력 파일은 한 번만 선택";
});

await job("반복성: 설비를 이력과 다르게 적으면(chr-03) 세지 않은 이력 건과 이력의 표기를 보여 주고, 버튼 하나로 이력 표기로 바꿈", async () => {
  const { page, click, clicks, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  await click('.card:has-text("DEV-2026-2201") .open');
  await click('label:has(#cpp_excursion-false)'); await click('label:has(#other_batches_possibly_affected-false)');   // the 5 repeats are now the only MAJOR reason
  const chip = () => text(page, "#e-aside .acard:nth-child(2) .chip"), result = () => text(page, "#step-s7 dd:nth-of-type(3)");
  assert.equal(await chip(), "MAJOR (제안)");
  assert.equal(await result(), "반복 건 5건");
  // Typed as people type it: lower case. Before, the page said "같은 건 없음" and proposed MINOR without a word.
  await page.fill("#f-equipment_id", ""); await page.focus("#f-equipment_id"); await page.keyboard.type("chr-03");
  assert.equal(await result(), "표기까지 같은 건 없음");
  const box = await text(page, "#f-near");
  assert.ok(box.includes("표기만 다른 이력 5건은 반복 건으로 세지 않았습니다") && box.includes("양식 값(설비 'chr-03')"), box);
  assert.deepEqual(await page.locator("#f-near tbody td:nth-child(3)").allInnerTexts(), Array(5).fill("'CHR-03'"));
  assert.equal(await chip(), "MINOR (제안)", "the count stays exact");
  const aside = await text(page, "#e-aside .acard:nth-child(2)");
  assert.ok(aside.includes("같은 설비이면 반복 건 5건"), aside);
  await click('.ebar button:has-text("미리보기")'); await page.waitForSelector(".doc");
  const doc = await text(page, ".doc");
  assert.ok(doc.includes("표기만 다른 이력 5건은 반복 건으로 세지 않았습니다") && doc.includes("반복 기준 확인 필요"), "draft");
  assert.ok(!doc.includes("동일 사업장·설비·유형 건 없음"), "the draft must not say there is none");
  await page.keyboard.press("Escape");
  // The recurrence list says it too.
  await click('#step-s7 button:has-text("이력 관리")');
  const row = await text(page, 'tr:has-text("DEV-2026-2201")');
  assert.ok(row.includes("표기만 다른 5건 · 세지 않음"), row);
  await click('tr:has-text("DEV-2026-2201")');
  // One click writes the history's spelling; the user decides it is the same unit.
  const before = clicks();
  await click('#f-near button:has-text("설비를 \'CHR-03\'(으)로 바꾸기")');
  assert.equal(clicks() - before, 1);
  assert.equal(await page.inputValue("#f-equipment_id"), "CHR-03");
  assert.equal(await result(), "반복 건 5건");
  assert.equal(await page.locator("#f-near").count(), 0);
  assert.equal(await chip(), "MAJOR (제안)");
  assert.ok((await text(page, "#toast")).includes("설비를 이력 표기 CHR-03(으)로 바꿈"));
  // Another unit stays another unit: no box, nothing offered.
  await page.fill("#f-equipment_id", "CHR-04");
  assert.equal(await result(), "같은 건 없음");
  assert.equal(await page.locator("#f-near").count(), 0);
  // The site too, with a double space typed by accident.
  await page.fill("#f-equipment_id", "CHR-03"); await page.fill("#f-site", "Plant  A");
  assert.ok((await text(page, "#f-near")).includes("양식 값(사업장 'Plant  A')"), "two spaces stay visible: " + await text(page, "#f-near"));
  await click('#f-near button:has-text("사업장을 \'Plant A\'(으)로 바꾸기")');
  assert.equal(await result(), "반복 건 5건");
  await ctx.close();
  return "다르게 적은 값은 세지 않고 표시 · 이력 표기로 바꾸기 클릭 1번";
});

await job("실제 양식에 합성 이력을 불러와도 가짜 반복 건을 붙이지 않음", async () => {
  // The CLI refuses this pair. The screen refused it too, but still listed the five made-up matches under the warning.
  const { page, click, ctx } = await open();
  const data = p => readFileSync(new URL("../../data/synthetic/" + p, import.meta.url), "utf8");
  await page.setInputFiles("#yamlFile", { name: "DEV-2026-2201.yaml", mimeType: "text/yaml", buffer: Buffer.from(data("intake/DEV-2026-2201.yaml").replace(/^synthetic: *true *$/m, "synthetic: false")) });
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("YAML 1건 가져옴"));
  await click('#side .nav-item:has-text("반복성 조회")');
  await page.setInputFiles(".panel input[type=file]", { name: "history.csv", mimeType: "text/csv", buffer: Buffer.from(data("history.csv")) });
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("이력 51건"));
  assert.equal(await text(page, "table.stack tbody tr td:last-child"), "조회 안 함 · 합성 이력");
  assert.equal(await text(page, ".title-row .count"), "반복 건 있음 0건");
  await click("table.stack tbody tr");
  assert.ok((await text(page, "#step-s7 .alert")).includes("실제 양식에 합성 이력 사용 불가"));
  assert.equal(await text(page, "#step-s7 dd:nth-of-type(3)"), "조회 안 함 · 합성 이력");
  assert.equal(await page.locator("#step-s7 table").count(), 0, "no list of made-up matches");
  const why = await page.locator("#e-aside .acard:nth-child(2) li").allInnerTexts();
  assert.ok(why.some(r => r.startsWith("반복성 조회를 하지 않음(합성 이력)")), why.join(" / ")); assert.ok(!why.some(r => r.includes("유사 건")));
  await click('.ebar button:has-text("미리보기")');
  assert.equal(await text(page, ".drawer .alert b"), "초안 안 만듦 · 고칠 곳 1개"); assert.equal(await text(page, ".drawer .alert .next"), "다음: 아래 항목을 눌러 고치기");
  await page.keyboard.press("Escape");
  // Marked as practice, the same file is allowed and the matches are back.
  await page.check("#f-synthetic");
  assert.equal(await text(page, "#step-s7 dd:nth-of-type(3)"), "반복 건 5건");
  assert.equal(await page.locator("#step-s7 tbody tr").count(), 5); assert.equal(await page.locator("#step-s7 .alert").count(), 0);
  await ctx.close();
});

await job("발견 일시: 로그에서 복사한 시각을 붙여넣거나 적힌 대로 입력", async () => {
  const { page, click, ctx } = await open();
  await click("#side .new");
  const today = await page.evaluate(() => window.__desk.E.todayISO());
  await page.evaluate(() => navigator.clipboard.writeText("2026. 11. 25. 오후 2:20"));   // as Korean Windows and Excel show a time
  await page.focus("#f-detected_at"); await page.keyboard.press("ControlOrMeta+V"); await page.keyboard.press("Tab");
  assert.equal(await page.inputValue("#f-detected_at"), "2026-11-25 14:20");
  assert.equal(await page.evaluate(() => window.__desk.S.drafts[0].form.detected_at), "2026-11-25T14:20");   // the form keeps the CLI's format
  assert.equal(await page.isVisible("#f-detected_at-msg"), false);
  await click("#f-detected_at"); await page.fill("#f-detected_at", ""); await page.keyboard.type("2026-02-30 10:00"); await page.keyboard.press("Tab");
  assert.equal(await text(page, "#f-detected_at-msg"), "날짜·시각으로 읽을 수 없음 · 예: 2026-11-25 14:20 (24시간) 또는 오후 2:20");
  assert.equal(await page.getAttribute("#f-detected_at", "aria-invalid"), "true");
  await click("#f-detected_at"); await page.fill("#f-detected_at", ""); await page.keyboard.type("2099-01-01 08:00"); await page.keyboard.press("Tab");
  assert.equal(await text(page, "#f-detected_at-msg"), "초안 생성일(" + today + ")보다 뒤의 일시 · 확인 필요");
  await click("#f-detected_at"); await page.fill("#f-detected_at", ""); await page.keyboard.type("20261125 0705"); await page.keyboard.press("Tab");
  assert.equal(await page.inputValue("#f-detected_at"), "2026-11-25 07:05"); assert.equal(await page.isVisible("#f-detected_at-msg"), false);
  assert.equal(await page.getAttribute("#f-detected_at", "aria-invalid"), null);
  await ctx.close();
  return "붙여넣기 1번 + Tab 1번 (전에는 붙여넣기·직접 입력 모두 빈칸으로 남음)";
});

await job("5 보고 기한", async () => {
  const { page, click, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  const today = await page.evaluate(() => window.__desk.E.todayISO());
  const want = await page.evaluate(() => { const D = window.__desk, E = D.E; const due = D.items().map(i => i.due).sort()[0]; return [E.ddayLabel(E.dday(due, E.todayISO())), E.shortDate(due)]; });
  assert.equal(await text(page, ".hero .dday"), want[0]);
  assert.ok((await text(page, ".hero .why")).startsWith("보고 기한 " + want[1]));
  // Changing the rule (days after detection) updates every card.
  await click("#moreBtn"); await page.fill('.menu input[type=number]', "3"); await page.keyboard.press("Tab"); await page.keyboard.press("Escape");
  const dd = await page.evaluate(() => window.__desk.items().map(i => i.dd));
  assert.ok(dd.every(n => n <= 3), "all due within 3 days of detection: " + dd.join(","));
  assert.ok(Number(await text(page, '.stat:has-text("7일 안 기한") b')) + Number(await page.locator('.stat:has-text("기한 지남") b').count() ? await text(page, '.stat:has-text("기한 지남") b') : 0) >= 1, today);
  await ctx.close();
  return "입력 즉시 D-day 표시 (클릭 0번)";
});

await job("6 비슷한 건 복제해서 시작 + 자동완성", async () => {
  const { page, click, clicks, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  const before = clicks();
  await click('.card:has-text("DEV-2026-2201") .more');         // 1
  await click('.menu button:has-text("복제해서 새 초안")');      // 2
  assert.equal(clicks() - before, 2);
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-id");
  const v = id => page.inputValue("#f-" + id);
  assert.deepEqual([await v("site"), await v("equipment_id"), await v("category"), await v("detected_by")], ["Plant A", "CHR-03", "process_parameter", "공정 운전원 (2교대)"]);
  assert.deepEqual([await v("id"), await v("title"), await v("batch"), await v("description")], ["", "", "", ""]);
  assert.equal(await page.locator("#f-flags input:checked").count(), 0, "risk answers are never carried over");
  assert.ok((await page.locator("#dl-equipment_id option").evaluateAll(o => o.map(x => x.value))).includes("HPLC-07"));
  await ctx.close();
  return "클릭 2번, 위치·설비·발견자 유지, 사건 내용·위험 질문은 비움";
});

await job("새 초안의 생성일은 오늘 날짜를 따라감 (직접 바꾸면 고정)", async () => {
  const { page, click, ctx } = await open();
  await click("#side .new");
  const r = await page.evaluate(() => { const D = window.__desk, d = D.S.drafts[0]; d.form.today = "2026-01-01"; D.render(); const auto = d.form.today; return [auto, D.E.todayISO()]; });
  assert.equal(r[0], r[1]);
  await page.fill("#f-today", "2026-11-20");
  assert.equal(await page.evaluate(() => { const D = window.__desk; D.render(); return D.S.drafts[0].form.today; }), "2026-11-20");
  await ctx.close();
});

await job("측정값: Excel 범위를 한 번에 붙여넣기", async () => {
  const { page, click, ctx } = await open();
  await click("#side .new");
  await click('#step-s5 button:has-text("측정값 추가")');
  // As Excel copies it: rows end in CR LF, and a cell with a line break in it (Alt+Enter) comes in quotes.
  await page.evaluate(() => navigator.clipboard.writeText('항목\t기준\t실측\t비고\r\nElution pH\t3.40-3.60\t3.62\t"6 min\n(14:20-14:26)"\r\nTOC\t≤ 500 ppb\t412 ppb\t\r\n'));
  await page.keyboard.press("ControlOrMeta+V");
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("측정값"));
  assert.equal(await page.locator("#f-parameters .prow").count(), 2);
  assert.deepEqual(await page.evaluate(() => window.__desk.S.drafts[0].form.parameters),
    [{ name: "Elution pH", spec: "3.40-3.60", actual: "3.62", duration: "6 min (14:20-14:26)" }, { name: "TOC", spec: "≤ 500 ppb", actual: "412 ppb", duration: "" }]);
  assert.equal(await page.inputValue("#f-parameters .prow:first-child input[data-k=duration]"), "6 min (14:20-14:26)");
  await ctx.close();
  return "행마다 클릭 1번 + 4칸 입력 → 붙여넣기 1번";
});

await job("YAML 가져오기: CLI 양식을 그대로, CLI가 거부하는 파일은 이유와 함께 거부", async () => {
  const { page, click, ctx } = await open();
  const { readFileSync } = await import("node:fs");
  const data = name => readFileSync(new URL("../../data/synthetic/" + name, import.meta.url), "utf8");
  const forms = { "DEV-2026-2201.yaml": data("intake/DEV-2026-2201.yaml"), "DEV-2026-2202.yaml": data("intake/DEV-2026-2202.yaml"),
    "DEV-2026-2203.yaml": data("intake/DEV-2026-2203.yaml"), "DEV-2026-2301.yaml": data("showcase/DEV-2026-2301.yaml") };
  const file = (name, text) => ({ name, mimeType: "application/x-yaml", buffer: Buffer.from(text, "utf8") });
  await click("#moreBtn");
  await page.locator('.menu button:has-text("YAML 양식 가져오기")').waitFor();
  await page.keyboard.press("Escape");
  await page.setInputFiles("#yamlFile", [
    file("DEV-2026-2201.yaml", forms["DEV-2026-2201.yaml"]), file("DEV-2026-2203.yaml", forms["DEV-2026-2203.yaml"]),
    file("with_root_cause.yaml", forms["DEV-2026-2202.yaml"] + "root_cause: 장갑 노후\n"),
    file("odd.yaml", forms["DEV-2026-2301.yaml"].replace("spec_oos: false", "spec_oos: no").replace("batch: DS-26-0418", "batch: 0412")),
    file("broken.yaml", "id: X\ntitle: a: b\n")]);
  await page.waitForSelector(".drawer");
  const result = (await text(page, ".drawer .scroll")).replace(/\n+/g, " | ");
  assert.ok(result.includes("가져옴 3건") && result.includes("거부 2건"), result);
  assert.ok(result.includes("알 수 없는 항목: root_cause"), result);
  assert.ok(result.includes("YAML 문법 오류 (2행)"), result);
  assert.ok(result.includes("규격 이탈(OOS): 'no' → 미응답으로 가져옴"), result);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".card").count(), 3);
  // Same proposals as the CLI for the two clean files (the synthetic history comes with synthetic forms, as in the CLI).
  assert.equal(await text(page, '.card:has-text("DEV-2026-2201") .foot .chip'), "MAJOR 제안");
  assert.equal(await text(page, '.card:has-text("DEV-2026-2203") .foot .chip'), "MINOR 제안");
  assert.equal(await text(page, '.card:has-text("DEV-2026-2301") .foot .chip'), "빠짐 · 규격 이탈(OOS)");
  assert.equal(await page.evaluate(() => window.__desk.S.drafts.find(d => d.form.id === "DEV-2026-2301").form.batch), "0412");
  await ctx.close();
  return "클릭 2번 + 파일 선택, 여러 파일 한 번에";
});

await job("저장된 데이터가 깨졌으면 알리고 나머지만 불러옴", async () => {
  const { page, ctx } = await open({ storage: { "deviation-desk-data-v1": JSON.stringify({ v: 1, drafts: [{ uid: "x", form: { id: "broken" } }], sample: false, history: null }) } });
  await page.waitForFunction(() => !document.querySelector("#toast").hidden);
  assert.ok((await text(page, "#toast")).includes("1건은 형식이 달라"));
  assert.equal(await page.locator(".card").count(), 0);
  await ctx.close();
});

await job("저장: 기본은 탭에만 보관, 켜면 새로고침 뒤에도 남음", async () => {
  const { page, click, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  assert.equal(await page.evaluate(() => localStorage.getItem("deviation-desk-data-v1")), null);
  await click("#moreBtn");
  // The settings rows must read as rows: label on one line, a real switch beside it (this once collapsed to one letter per line).
  const row = await page.evaluate(() => { const r = document.querySelector(".menu .mrow"), s = r.querySelector(".switch"), l = r.querySelector("span");
    return { label: l.textContent, labelH: l.getBoundingClientRect().height, switchW: s.getBoundingClientRect().width, switchH: s.getBoundingClientRect().height }; });
  assert.deepEqual([row.label, row.switchW, row.switchH], ["브라우저 저장", 40, 24]); assert.ok(row.labelH < 30, "label height " + row.labelH);
  await click('.menu .switch'); await page.keyboard.press("Escape");
  await page.evaluate(() => { const D = window.__desk; D.S.ui.filter.level = "critical"; D.render(); });
  await click('.seg button:has-text("MAJOR")');
  await page.reload({ waitUntil: "load" }); await page.waitForSelector(".card");
  assert.equal(await page.locator(".card").count(), 3, "drafts and the MAJOR filter survive a reload");
  assert.equal(await page.getAttribute('.seg button:has-text("MAJOR")', "aria-pressed"), "true");
  await click("#moreBtn"); await click('.menu .switch'); await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => localStorage.getItem("deviation-desk-data-v1")), null, "turning it off removes what was stored");
  await ctx.close();
});

await job("저장: 뷰어가 거절하거나 저장을 못 쓰는 화면", async () => {
  const { page, click, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  await click('.card:has-text("DEV-2026-2201") .open');
  const toastHas = t => page.waitForFunction(x => document.querySelector("#toast").textContent.includes(x), t);
  // The viewer says no: nothing is saved and the draft does not move to 검토 대기.
  await page.evaluate(() => { window.__refuse = "declined"; });
  await click(".ebar .btn.primary"); await click('.menu button:has-text("Word")'); await toastHas("저장 취소함");
  assert.equal(await page.evaluate(() => window.__saved.length), 0); assert.equal(await text(page, "#e-chips .chip"), "작성 중");
  // A format the view does not take: say so, keep the other ways.
  await page.evaluate(() => { window.__refuse = "extension_not_enabled"; });
  await click(".ebar .btn.primary"); await click('.menu button:has-text("Word")'); await toastHas("이 형식 저장 불가");
  await click(".ebar .btn.primary"); assert.equal(await page.locator('.menu button:has-text("Markdown")').count(), 1); await page.keyboard.press("Escape");
  // Saving stops working in this view: the save choices go away, copying stays, and a copy still counts as an export.
  await page.evaluate(() => { window.__refuse = "unavailable"; });
  await click(".ebar .btn.primary"); await click('.menu button:has-text("Markdown")'); await toastHas("파일 저장 불가 · 복사 사용");
  await click(".ebar .btn.primary");
  assert.deepEqual(await page.locator(".menu button").allInnerTexts(), ["본문 복사", "메일용 요약 복사"]);
  await click('.menu button:has-text("본문 복사")'); await toastHas("복사함");
  assert.equal(await text(page, "#e-chips .chip"), "검토 대기"); assert.equal(await page.evaluate(() => window.__saved.length), 0);
  await ctx.close();
});

await job("저장: 같은 화면을 탭 여러 개로 열어도 다른 탭에서 쓴 초안이 사라지지 않음", async () => {
  // Each tab used to write its whole list over the saved one: closing an old tab erased a draft written in a newer tab.
  const { page: t1, click, ctx } = await open();
  const tab = async () => { const p = await ctx.newPage(); p.on("pageerror", e => bad.push("page error: " + e.message));
    p.on("console", m => { if (m.type() === "error") bad.push("console error: " + m.text()); }); await p.goto(url, { waitUntil: "load" }); return p; };
  const saved = () => t1.context().pages().at(-1).evaluate(() => { const s = localStorage.getItem("deviation-desk-data-v1"); return s && JSON.parse(s).drafts.map(d => d.form.id); });
  const toastHas = (p, t) => p.waitForFunction(x => document.querySelector("#toast").textContent.includes(x), t);
  await click("#loadExamples"); await t1.waitForSelector(".card");
  await click("#moreBtn"); await click(".menu .switch"); await t1.keyboard.press("Escape");
  const t2 = await tab(); await t2.waitForSelector(".card");
  await t2.click('button:has-text("새 초안") >> visible=true'); await t2.keyboard.type("DEV-2026-9100");
  await t1.waitForSelector('.card:has-text("DEV-2026-9100")', { timeout: 3000 });   // the old tab shows it without a reload
  // A draft deleted in the old tab goes away in the other one, and the draft being typed there keeps its cursor.
  await click('.card:has-text("DEV-2026-2302") .more'); await click('.menu button:has-text("삭제")');
  await t2.waitForFunction(() => !window.__desk.S.drafts.some(d => d.form.id === "DEV-2026-2302"), null, { timeout: 3000 });
  assert.equal(await t2.evaluate(() => document.activeElement.id), "f-id", "the editor in the other tab is not rebuilt");
  await t2.keyboard.type("-B"); await t2.waitForTimeout(400);
  await t1.close({ runBeforeUnload: true });   // the old tab writes on its way out
  assert.deepEqual((await saved()).filter(id => /9100|2302/.test(id)), ["DEV-2026-9100-B"]);
  const t3 = await tab(); await t3.waitForSelector(".card");
  assert.equal(await t3.locator('.card:has-text("DEV-2026-9100-B")').count(), 1); assert.equal(await t3.locator('.card:has-text("DEV-2026-2302")').count(), 0);
  // The same draft changed in two tabs: the later change stands, and the other tab reopens it with that change.
  await t2.keyboard.press("Escape"); await t2.keyboard.press("Escape"); await t2.click('.card:has-text("DEV-2026-2201") .open');
  await t3.click('.card:has-text("DEV-2026-2201") .open'); await t3.fill("#f-detected_by", "QC 분석원 (탭 3)"); await t3.waitForTimeout(400);
  await toastHas(t2, "다른 탭에서 고친 내용으로 다시 엶");
  assert.equal(await t2.inputValue("#f-detected_by"), "QC 분석원 (탭 3)");
  // Deleted in one tab while open in another: that tab goes back to the list and says why.
  await t3.keyboard.press("Escape"); await t3.keyboard.press("Escape");
  await t3.click('.card:has-text("DEV-2026-2201") .more'); await t3.click('.menu button:has-text("삭제")');
  await toastHas(t2, "다른 탭에서 이 초안을 지움");
  assert.equal(await t2.locator("#editor").isVisible(), false);
  // A history file loaded in one tab is used in the other, and the other tab's next write keeps it (it used to write "no history").
  const real = await t3.evaluate(() => window.__desk.S.sampleHistory.text.split("\n").map(l => l.split(",").slice(0, 7).join(",")).join("\n"));
  await t3.click('button:has-text("새 초안") >> visible=true');
  await t3.setInputFiles('#step-s7 input[type=file]', { name: "qms_history.csv", mimeType: "text/csv", buffer: Buffer.from(real, "utf8") });
  await toastHas(t3, "이력 51건");
  await t2.waitForFunction(() => (window.__desk.S.history || { rows: [] }).rows.length === 51, null, { timeout: 3000 });
  await t2.click('.card:has-text("DEV-2026-2203") .more'); await t2.click('.menu button:has-text("삭제")'); await t2.waitForTimeout(400);
  assert.equal(await t2.evaluate(() => JSON.parse(localStorage.getItem("deviation-desk-data-v1")).history.name), "qms_history.csv");
  // 전체 지움 in one tab empties the other too (it does not come back from the other tab's next write).
  await t3.keyboard.press("Escape"); await t3.keyboard.press("Escape");
  await t3.click("#moreBtn"); await t3.click('.menu button:has-text("전체 지움")'); await t3.click('.menu button:has-text("전체 지움")');
  await t2.waitForFunction(() => !window.__desk.S.drafts.length && !window.__desk.S.history, null, { timeout: 3000 });
  assert.deepEqual(await saved(), []);
  // Saving turned off in one tab: the other stops writing (it would put back what was just removed) and offers to turn it on.
  await t3.click("#moreBtn"); await t3.click(".menu .switch"); await t3.keyboard.press("Escape");
  await toastHas(t2, "다른 탭에서 브라우저 저장을 끔");
  await t2.click('button:has-text("새 초안") >> visible=true'); await t2.keyboard.type("DEV-2026-9300"); await t2.waitForTimeout(400);
  assert.equal(await saved(), null);
  await ctx.close();
});

await job("저장: 탭에만 보관하던 탭이 나중에 저장을 켜면 두 탭의 초안을 합치고, 그 뒤로는 아무도 쓰지 않음", async () => {
  const { page: y, click, ctx } = await open();
  await click('button:has-text("새 초안") >> visible=true'); await y.keyboard.type("DEV-2026-9400");
  await y.keyboard.press("Escape"); await y.keyboard.press("Escape");
  const x = await ctx.newPage(); x.on("pageerror", e => bad.push("page error: " + e.message)); await x.goto(url, { waitUntil: "load" });
  await x.click("#loadExamples"); await x.waitForSelector(".card");
  await x.click("#moreBtn"); await x.click(".menu .switch"); await x.keyboard.press("Escape");
  await click("#moreBtn"); await click(".menu .switch"); await y.keyboard.press("Escape");
  await x.waitForSelector('.card:has-text("DEV-2026-9400")', { timeout: 3000 });
  assert.equal(await y.locator(".card").count(), 9); assert.equal(await x.locator(".card").count(), 9);
  // The two tabs list the drafts in different orders. That alone once made them write back and forth, three times a second.
  const count = p => p.evaluate(() => { window.__writes = 0; const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === "deviation-desk-data-v1") window.__writes++; return set.call(this, k, v); }; });
  await count(x); await count(y); await y.waitForTimeout(1500);
  assert.deepEqual([await x.evaluate(() => window.__writes), await y.evaluate(() => window.__writes)], [0, 0], "writes while nobody does anything");
  await ctx.close();
});

await job("화면 초안을 CLI 양식으로 내보내고 다시 가져오기", async () => {
  const { page, click, clicks, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  // An unfinished draft too: 2204 has no 발견자.
  const n = clicks();
  await click('.card:has-text("DEV-2026-2204") .more'); await click('.menu button:has-text("YAML 양식 저장")');   // 2 clicks
  await page.waitForFunction(() => window.__saved.length === 1);
  assert.equal(clicks() - n, 2);
  const saved = await page.evaluate(() => window.__saved[0]);
  assert.equal(saved.filename, "DEV-2026-2204.yaml.txt");
  assert.ok(saved.text.includes('\nid: "DEV-2026-2204"\n') && saved.text.includes('\ndetected_by: ""\n') && saved.text.includes("\nsynthetic: true\n"), saved.text);
  assert.ok((await text(page, '.card:has-text("DEV-2026-2204") .saved')).includes("작성 중"), "saving the form is not an export for review");
  // The copy is the same text.
  await click('.card:has-text("DEV-2026-2204") .more'); await click('.menu button:has-text("YAML 양식 복사")');
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("YAML 양식 복사함"));
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), saved.text);
  // While the draft is still here, the same number is not taken twice.
  const file = { name: saved.filename, mimeType: "text/plain", buffer: Buffer.from(saved.text) };
  await page.setInputFiles("#yamlFile", file);
  assert.ok((await text(page, ".drawer .alert")).includes("같은 번호의 초안이 이미 있음: DEV-2026-2204")); await page.keyboard.press("Escape");
  // The draft is gone (another computer, a cleared browser): the saved file, name and all, brings it back as it was.
  const form = () => page.evaluate(() => { const d = window.__desk.S.drafts.find(d => d.form.id === "DEV-2026-2204"); return d ? window.__desk.E.canonical(Object.assign({}, d.form, { today: "" })) : null; });   // canonical: the same values whatever the key order
  const before = await form();
  await click('.card:has-text("DEV-2026-2204") .more'); await click('.menu button:has-text("삭제")');
  assert.equal(await form(), null);
  await page.setInputFiles("#yamlFile", file);
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("YAML 1건 가져옴"));
  assert.equal(await form(), before, "the form that came back is the form that went out");
  assert.equal(await text(page, '.card:has-text("DEV-2026-2204") .chip.none'), "빠짐 · 발견자");
  await ctx.close();
  return "클릭 2번 (카드 ⋯ → YAML 양식 저장), 덜 쓴 초안도 가능";
});

await job("목록: 검색, 필터, 삭제 되돌리기, 완료 표시, 키보드", async () => {
  const { page, click, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  const urgent = await text(page, ".hero h2");
  await page.keyboard.press("/"); await page.keyboard.type("hplc-07");
  assert.equal(await page.locator(".card").count(), 1);
  // The card on top follows the search: the most urgent of what is listed, and nothing when nothing is listed.
  assert.equal(await text(page, ".hero h2"), "SEC-HPLC 순도 시험 수동 재적분 — 사유 미기재"); assert.notEqual(urgent, "SEC-HPLC 순도 시험 수동 재적분 — 사유 미기재");
  await page.keyboard.type("-없는값");
  assert.equal(await page.locator(".card").count(), 0); assert.equal(await page.locator(".hero").count(), 0);
  assert.equal(await page.locator('button:has-text("필터 지움")').count(), 1, "one way out of an empty result, not two");
  for (let n = 0; n < 4; n++) await page.keyboard.press("Backspace");
  assert.equal(await page.locator(".card").count(), 1);
  await page.keyboard.press("Escape"); await click('.filters button:has-text("필터 지움")');
  assert.equal(await text(page, ".hero h2"), urgent);
  await click('#side .nav-item:has-text("CRITICAL")'); assert.equal(await page.locator(".card").count(), 3);
  await click('#side .nav-item:has-text("전체")'); await click('#side .nav-item:has-text("CRITICAL")');
  assert.equal(await page.locator(".card").count(), 8);
  await click('.card:has-text("DEV-2026-2301") .more'); await click('.menu button:has-text("삭제")');
  assert.equal(await page.locator(".card").count(), 7);
  await click('#toast button'); assert.equal(await page.locator(".card").count(), 8);
  await click('.card:has-text("DEV-2026-2204") .more');
  assert.equal(await page.locator('.menu button:has-text("완료로 표시")').count(), 0, "a draft with something missing cannot be marked done");
  await page.keyboard.press("Escape");
  await click('.card:has-text("DEV-2026-2301") .more'); await click('.menu button:has-text("완료로 표시")');
  assert.equal(await text(page, '#side .nav-item:has-text("완료") .n'), "1");
  // A finished draft shows no countdown, even when its due date has passed.
  await page.evaluate(() => { const D = window.__desk; D.S.settings.dueDays = 0; D.render(); });
  assert.ok((await text(page, '.card:has-text("DEV-2026-2301") .line')).startsWith("완료 · 기한 11/24"));
  assert.equal(await page.locator('.card:has-text("DEV-2026-2301") .line b.late').count(), 0);
  assert.ok((await text(page, '.card:has-text("DEV-2026-2201") .line')).startsWith("D+"));
  await page.evaluate(() => { const D = window.__desk; D.S.settings.dueDays = 30; D.render(); });
  await click('.card:has-text("DEV-2026-2301") .open'); await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  assert.equal(await page.locator("#editor").isVisible(), false, "Esc leaves the editor");
  await ctx.close();
});

await job("폰: 메뉴 서랍이 화면 안에 들어오고 맨 아래 사용법까지 닿음", async () => {
  // A short phone (iPhone SE height). The drawer was once as tall as its content, so its last rows sat below the screen with no way to scroll.
  const { page, ctx } = await open({ phone: { width: 375, height: 667 } });
  await page.tap("#loadExamples"); await page.waitForSelector(".card");
  await page.tap("#menuBtn"); await page.waitForSelector(".shell.nav-open");
  const m = await page.evaluate(() => { const s = document.getElementById("side"), r = s.getBoundingClientRect();
    return { bottom: Math.round(r.bottom), vh: innerHeight, scrolls: s.scrollHeight > s.clientHeight }; });
  assert.equal(m.bottom, m.vh, "drawer ends at the screen's bottom edge"); assert.equal(m.scrolls, true, "content longer than the screen scrolls inside the drawer");
  await page.locator('#side .nav-item:has-text("사용법")').scrollIntoViewIfNeeded();
  const foot = await page.evaluate(() => { const r = document.querySelector("#side .foot p").getBoundingClientRect(); return { text: document.querySelector("#side .foot p").textContent, bottom: Math.round(r.bottom), vh: innerHeight }; });
  assert.equal(foot.text, "개인 프로젝트 · 셀트리온과 무관"); assert.ok(foot.bottom <= foot.vh, "last line on screen: " + foot.bottom + " > " + foot.vh);
  await page.tap('#side .nav-item:has-text("사용법")');
  assert.equal(await text(page, "#view h1"), "사용법");
  assert.equal(await page.evaluate(() => document.querySelector(".shell").classList.contains("nav-open")), false, "drawer closes after choosing");
  // Tables on a phone: one block per row with its names, nothing to scroll sideways, the row's button reachable.
  for (const [nav, sel] of [["반복성 조회", "table.stack"], ["내보내기", "table.summary"]]) {
    await page.tap("#menuBtn"); await page.tap(`#side .nav-item:has-text("${nav}")`); await page.waitForSelector(sel);
    const t = await page.evaluate(s => { const t = document.querySelector(s), w = t.parentElement, td = t.rows[1].cells[1];
      return { fits: w.scrollWidth <= w.clientWidth, headShown: t.tHead.offsetHeight > 0, label: getComputedStyle(td, "::before").content, key: t.rows[1].cells[0].innerText }; }, sel);
    assert.equal(t.fits, true, nav + " fits the phone"); assert.equal(t.headShown, false); assert.equal(t.key, "DEV-2026-2201");
    assert.equal(t.label, nav === "내보내기" ? '"제목"' : '"설비"');
  }
  await page.tap("table.summary tr:nth-child(1) button"); await page.waitForSelector('.menu button:has-text("Word")');
  await ctx.close();
});

await job("내보내기: 요약표 복사와 CSV, 메일용 요약", async () => {
  const { page, click, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  // One blank draft too: its row must still say what it is.
  await click("#side .new"); await page.keyboard.press("Escape"); await page.keyboard.press("Escape");   // Esc leaves the field, Esc again leaves the editor
  await click('#side .nav-item:has-text("내보내기")');
  // The whole table, with each row's button, is on screen at 1280: nothing to scroll sideways for.
  const sum = await page.evaluate(() => { const t = document.querySelector("table.summary"), w = t.parentElement, cells = n => [...t.rows[n].cells].map(c => c.innerText.replace(/\s*\n\s*/g, " | "));
    const btn = t.rows[1].querySelector("button").getBoundingClientRect();
    return { head: cells(0), r1: cells(1), r4: cells(4), blank: cells(t.rows.length - 1), fits: w.scrollWidth <= w.clientWidth, btnRight: Math.round(btn.right), vw: innerWidth }; });
  assert.deepEqual(sum.head, ["Deviation 번호", "제목 · 제안 근거", "제안 등급", "반복 건", "보고 기한 · 발견", "파일"]);
  assert.equal(sum.fits, true, "summary table fits its box"); assert.ok(sum.btnRight <= sum.vw, "row button on screen");
  assert.equal(sum.r1[0], "DEV-2026-2201"); assert.ok(sum.r1[1].startsWith("Protein A 크로마토그래피 용출 pH 상한 이탈 | 주요 공정 변수(CPP) 기준 이탈"));
  assert.deepEqual(sum.r1.slice(2, 4), ["MAJOR 제안", "5건"]); assert.ok(/^(D-\d+|D-DAY|D\+\d+) · 2026-12-21 \| 발견 2026-11-21 14:20$/.test(sum.r1[4]), sum.r1[4]);   // the sample is due 2026-12-21: before, on and after that day
  assert.deepEqual(sum.r4.slice(0, 4), ["DEV-2026-2204", "WFI 루프 TOC 경고 수준 초과 | 보완 필요 · 필수 항목 누락: 발견자", "빠짐 · 발견자", ""]); assert.equal(sum.r4[5], "보완");
  assert.equal(sum.blank[0], "번호 미입력"); assert.ok(sum.blank[1].startsWith("제목 없음 | 보완 필요 · 필수 항목 누락: Deviation 번호"));
  await click('button:has-text("표 복사")');
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("표 복사함"));
  const tsv = await page.evaluate(() => navigator.clipboard.readText());
  const rows = tsv.split("\n").slice(0, -1).map(r => r.split("\t"));
  assert.equal(rows.length, 10); assert.equal(rows[0].length, 8); assert.deepEqual(rows[9].slice(0, 2), ["", ""]);   // the copied table keeps the CLI's eight columns; a blank draft stays blank there
  assert.equal(rows[0][2], "제안 등급"); assert.equal(rows[1][2], "MAJOR (제안)"); assert.equal(rows[4][7], "필수 항목 누락: 발견자");
  await click('button:has-text("CSV 저장")');
  await page.waitForFunction(() => window.__saved.length === 1);
  assert.ok((await page.evaluate(() => window.__saved[0].filename)).endsWith(".csv"));
  await click('table.summary tr:nth-child(1) button:has-text("내보내기")'); await click('.menu button:has-text("메일용 요약 복사")');
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("메일용 요약"));
  assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes("도구 제안 등급: MAJOR (제안, QA 확정 전)"));
  await ctx.close();
});

await job("이미 있는 번호를 새 초안에 입력: 뒤의 초안을 막음 (CLI도 같은 번호의 두 번째 양식은 거부)", async () => {
  const { page, click, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  await click("#side .new");
  await page.keyboard.type("dev-2026-2201"); await page.keyboard.press("Tab");   // the same draft file as DEV-2026-2201 on macOS and Windows
  assert.equal(await text(page, "#f-id-msg"), "같은 번호의 초안이 이미 있음: DEV-2026-2201");   // under the field at once, before any export attempt
  assert.equal(await page.getAttribute("#f-id", "aria-invalid"), "true"); assert.equal(await page.getAttribute("#f-id", "aria-describedby"), "f-id-msg");
  await click(".ebar .btn.primary");
  assert.ok((await text(page, ".drawer .scroll")).includes("같은 번호의 초안이 이미 있음: DEV-2026-2201"));
  await click('.drawer .panel button:has-text("Deviation 번호")');
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-id");
  assert.equal(await page.getAttribute("#f-id", "aria-invalid"), "true");
  await page.keyboard.type("x"); await page.keyboard.press("Backspace");   // still the same number
  assert.equal(await page.isVisible("#f-id-msg"), true);
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  await click('#side .nav-item:has-text("내보내기")');
  const rows = await page.evaluate(() => [...document.querySelectorAll("table.summary tr")].map(r => [...r.cells].map(c => c.innerText.replace(/\s*\n\s*/g, " | "))));
  assert.deepEqual(rows[1].slice(0, 3), ["DEV-2026-2201", rows[1][1], "MAJOR 제안"]);   // the first draft with that number is untouched
  assert.ok(rows.at(-1)[1].includes("보완 필요 · 같은 번호의 초안이 이미 있음: DEV-2026-2201"), rows.at(-1)[1]);
  await ctx.close();
  return "번호 칸 옆에 바로 표시, 내보내기 막음, 앞 초안은 그대로";
});

await job("분류 규칙 바꾸기: 공개 SOP 예시(Duke)로 모든 초안을 다시 제안, 받은 초안이 CLI와 같음", async () => {
  const { page, click, clicks, reset, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  const grades = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".card")].map(c => { const chip = c.querySelector(".foot .chip");
    return [c.querySelector(".saved .id").textContent, chip.textContent + " / " + chip.className]; })));
  const levels = () => page.evaluate(() => [...document.querySelectorAll('#view .seg[aria-label="도구 제안 등급"] button')].map(b => b.innerText.replace(/\s+/g, " ").trim()));
  const before = await grades();
  assert.equal(before["DEV-2026-2201"], "MAJOR 제안 / chip major");
  assert.deepEqual(await levels(), ["전체 8", "CRITICAL 3", "MAJOR 3", "MINOR 1"]);
  // A grade filter of the usual rules is on. The other rules have no such grade: after the switch it must not leave an empty list.
  await click('#view .seg[aria-label="도구 제안 등급"] button:has-text("CRITICAL")');
  assert.equal(Object.keys(await grades()).length, 3);
  reset();
  await click("#moreBtn"); await page.selectOption('.menu select[aria-label="분류 규칙"]', "duke");
  const used = clicks() + 1;   // the menu button, then one choice in the list
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("분류 규칙 · 공개 SOP 예시 · Duke COMM-PAS-013"));
  const after = await grades();
  assert.equal(Object.keys(after).length, 8, "the old grade filter is dropped");
  assert.equal(after["DEV-2026-2201"], "Repeat Deviation (SOP 4.26) 제안 / chip major");
  assert.equal(after["DEV-2026-2202"], "Repeat Deviation (SOP 4.26) 제안 / chip major");
  assert.equal(after["DEV-2026-2301"], "Repeat Deviation 해당 없음 제안 / chip minor", "no red chip: these rules have no critical grade");
  assert.equal(after["DEV-2026-2204"], before["DEV-2026-2204"], "a form with something missing still gets no proposal");
  assert.deepEqual(await levels(), ["전체 8", "Repeat Deviation (SOP 4.26) 2", "Repeat Deviation 해당 없음 5"]);
  assert.equal((await text(page, "#side .ruleset")).replace(/\s+/g, " "), "공개 SOP 예시 Duke COMM-PAS-013");   // which rules give these grades, named above them
  // The draft a reviewer receives: the proposal, the six clauses left to the reviewer and the rules file, as the CLI writes them.
  await click('.card:has(.id:text-is("DEV-2026-2201")) .open');
  await click(".ebar .btn.primary"); await click('.menu button:has-text("Markdown")');
  await page.waitForFunction(() => window.__saved.length === 1);
  const md = await page.evaluate(() => window.__saved[0].text);
  const cli = JSON.parse(readFileSync(new URL("../tests/fixtures/cli_expected_duke.json", import.meta.url), "utf8"))["DEV-2026-2201.yaml"];
  const lines = t => t.split("\n").map(l => l.trimEnd()).filter(Boolean).join("\n");
  assert.equal(lines(md.slice(md.indexOf("## 3. 분류 (제안)"), md.indexOf("## 5. 조사 계획"))), lines(cli.sections));
  assert.equal(md.split("- ☐ SOP ").length - 1, 6);
  assert.ok(md.includes("| 분류 규칙 | rules_Duke_COMM-PAS-013.yaml (SHA-256 e80bad546c19e73189b9f7168ecf1d08592de6776d61293863739b0db5e94215) |"));
  for (const blank of ["## 6. 근본원인\n\n☐ **작성 필요**", "## 7. 제품 품질 영향 평가\n\n☐ **작성 필요**", "**QA 검토자 확정 등급:** ☐ **작성 필요**"]) assert.ok(md.includes(blank), blank);
  // The choice is a setting of this browser: it is still on after a reload, shown in the menu, and one choice puts the usual rules back.
  await page.reload(); await page.waitForSelector("#loadExamples");
  await click("#loadExamples"); await page.waitForSelector(".card");
  assert.equal((await grades())["DEV-2026-2201"], "Repeat Deviation (SOP 4.26) 제안 / chip major");
  await click("#moreBtn");
  assert.equal(await page.inputValue('.menu select[aria-label="분류 규칙"]'), "duke");
  await page.selectOption('.menu select[aria-label="분류 규칙"]', "default");
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("분류 규칙 · 기본 규칙"));
  assert.deepEqual(await grades(), before);
  assert.equal(await page.locator("#side .ruleset").count(), 0);
  await ctx.close();
  return "기본 규칙으로만 판정 → 클릭 " + used + "번 (더보기 → 분류 규칙)";
});

await job("내보내기: 완성된 초안 전체를 Word로 한 번에 (.zip), 요약표 포함", async () => {
  const { page, click, clicks, reset, ctx } = await open();
  await click("#loadExamples"); await page.waitForSelector(".card");
  const toastHas = t => page.waitForFunction(x => document.querySelector("#toast").textContent.includes(x), t, { timeout: 20000 });
  const count = name => text(page, '#side .nav-item:has-text("' + name + '") .n');
  reset();
  await click('#side .nav-item:has-text("내보내기")');
  assert.equal(await text(page, "#exportAll + .muted"), "Word 7건 + 요약표 CSV · 보완 필요 1건 제외");
  // The viewer may refuse (the person cancels): nothing is saved and no draft changes its state.
  await page.evaluate(() => { window.__refuse = "declined"; });
  await click("#exportAll"); await toastHas("저장 취소함");
  assert.equal(await count("검토 대기"), "0"); assert.equal(await page.evaluate(() => window.__saved.length), 0);
  reset();
  await click("#exportAll"); await toastHas("Word 7건 + 요약표 저장함 · 보완 필요 1건 제외 · 검토 대기로 옮김");
  const used = clicks() + 1;   // the 내보내기 view, then the button
  const saved = await page.evaluate(() => window.__saved[0]);
  assert.ok(/^deviation_drafts_\d{4}-\d{2}-\d{2}\.zip$/.test(saved.filename), saved.filename); assert.equal(saved.head, "PK");
  // Open what was saved the way the receiver would: unzip it, then open one Word file and the table.
  const dir = mkdtempSync(join(tmpdir(), "dz-")), zip = join(dir, "all.zip");
  writeFileSync(zip, Buffer.from(saved.bytes));
  execFileSync("unzip", ["-tq", zip]);
  const names = execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).trim().split("\n");
  const day = saved.filename.slice(17, 27);
  assert.deepEqual(names.slice().sort(), ["2201", "2202", "2203", "2301", "2302", "2303", "2304"].map(n => "DEV-2026-" + n + "_draft.docx").concat(["deviation_summary_" + day + ".csv"]).sort(),
    "seven Word files and the table; the form with something missing (2204) gets no Word file");
  execFileSync("unzip", ["-q", zip, "-d", dir]);
  const part = (docx, name) => execFileSync("unzip", ["-p", join(dir, docx), name], { encoding: "utf8" });
  assert.ok(part("DEV-2026-2201_draft.docx", "word/header1.xml").includes("초안 — 승인 문서 아님"));
  const body = part("DEV-2026-2201_draft.docx", "word/document.xml");
  assert.ok(body.includes("Protein A 크로마토그래피 용출 pH 상한 이탈") && body.includes("제안 등급: MAJOR"));
  assert.ok(body.split('<w:highlight w:val="yellow"/>').length - 1 >= 10, "the judgement blanks are still blank and highlighted");
  const csv = readFileSync(join(dir, "deviation_summary_" + day + ".csv"), "utf8");
  assert.ok(csv.startsWith("﻿Deviation 번호,제목,제안 등급,"));
  assert.equal(csv.trim().split("\r\n").length, 9, "header + all 8 drafts, the incomplete one too");
  assert.ok(/DEV-2026-2204,.*필수 항목 누락: 발견자/.test(csv), "the table says what the left-out draft still needs");
  // The seven exported drafts wait for review; the incomplete one stays where it was.
  assert.equal(await count("검토 대기"), "7"); assert.equal(await count("작성 중"), "1");
  // Nothing that can be made: the button is off.
  await click("#moreBtn"); await click('.menu button:has-text("전체 지움")'); await click('.menu button:has-text("한 번 더 누르면 전체 지움")');
  await click("#side .new"); await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  await click('#side .nav-item:has-text("내보내기")');
  assert.equal(await page.locator("#exportAll").isDisabled(), true);
  await ctx.close();
  return "초안마다 내보내기 → Word (건당 클릭 3번, 7건 21번) → 클릭 " + used + "번";
});

await job("쓰는 동안 커서가 있는 칸이 위·아래 고정 막대에 가려지지 않음, 긴 사건 경위는 칸이 늘어남", async () => {
  // Measured 2026-12-01: on a 1280×860 screen Tab into 발견 일시 left the whole box behind the bottom bar, so the date went in unseen;
  // 6 of about 30 stops on that screen and on a phone, 11 on a phone with the keyboard open.
  const hidden = [];
  for (const [name, phone, size] of [["PC 1280×720", null, { width: 1280, height: 720 }], ["PC 1280×860", null, { width: 1280, height: 860 }],
    ["폰 390×844", { width: 390, height: 844 }], ["폰 키보드 열림 390×480", { width: 390, height: 480 }]]) {
    const { page, ctx } = await open({ phone });
    if (size) await page.setViewportSize(size);
    await page.locator('button:has-text("새 초안")').locator("visible=true").first().click(); await page.waitForSelector("#f-id");
    const check = way => page.evaluate(way => {
      const a = document.activeElement;
      if (!a || a === document.body || a.closest(".ebar, .etop, .steps")) return "";
      const r = a.getBoundingClientRect();
      const top = Math.max(0, ...[".etop", ".steps"].map(s => document.querySelector(s).getBoundingClientRect()).filter(x => x.left < r.right && x.right > r.left && x.top < 150).map(x => x.bottom));
      const bottom = document.querySelector(".ebar").getBoundingClientRect().top;
      const need = a.tagName === "TEXTAREA" ? Math.min(r.height, 40) : r.height;   // a tall text box: its first line, where the cursor is (padding + one line)
      const seen = Math.min(r.top + need, bottom) - Math.max(r.top, top);
      return seen < need - 1 ? (a.id || a.getAttribute("aria-label") || a.textContent.trim()) + " (" + way + ", " + Math.round(Math.max(0, seen)) + "/" + Math.round(need) + "px 보임)" : "";
    }, way);
    for (let n = 0; n < 32; n++) { const x = await check("Tab"); if (x) hidden.push(name + ": " + x); await page.keyboard.press("Tab"); }
    for (let n = 0; n < 32; n++) { await page.keyboard.press("Shift+Tab"); const x = await check("Shift+Tab"); if (x) hidden.push(name + ": " + x); }
    await ctx.close();
  }
  assert.deepEqual(hidden, [], "fields under the header or the bottom bar while the cursor is in them: " + hidden.join(" · "));
  // A long 사건 경위 typed line by line: the box grows, nothing scrolls inside it, and the line being typed stays above the bottom bar.
  const { page, click, ctx } = await open();
  await click("#side .new"); await page.focus("#f-description");
  for (let n = 1; n <= 14; n++) { await page.keyboard.type(n + ". 확인한 사실과 기록된 수치, 시각 " + n); if (n < 14) await page.keyboard.press("Enter"); }
  const box = () => page.evaluate(() => { const t = document.querySelector("#f-description"), r = t.getBoundingClientRect();
    return { inner: t.scrollHeight - t.clientHeight, lastLine: r.bottom - 10, bar: document.querySelector(".ebar").getBoundingClientRect().top, h: r.height }; });
  let b = await box();
  assert.ok(b.inner <= 1, "14 lines: " + b.inner + "px hidden inside the box");
  assert.ok(b.lastLine <= b.bar, "the typed line is behind the bottom bar: " + JSON.stringify(b));
  // Opened again later, the box fits the text from the start.
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  await click(".card .open"); b = await box();
  assert.ok(b.inner <= 1 && b.h > 300, "reopened: " + JSON.stringify(b));
  await ctx.close();
  return "PC 2개·폰 2개 크기에서 Tab·Shift+Tab 칸마다 확인 · 14줄 사건 경위가 칸 안에서 모두 보임";
});

await browser.close();
for (const [s, n, note] of results) console.log((s === "ok" ? "ok   " : "FAIL ") + n + (note ? "  — " + note : ""));
if (bad.length) console.log("PROBLEMS\n" + [...new Set(bad)].join("\n"));
const failed = results.filter(r => r[0] !== "ok").length;
console.log(`${results.length - failed}/${results.length} jobs ok · console errors and outside requests: ${bad.length}`);
process.exit(failed || bad.length ? 1 : 0);
