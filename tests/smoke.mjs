import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const failures = [];

async function checkRole(role) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", error => failures.push(`${role}: ${error.message}`));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-home-menu");
  await page.waitForSelector("#sh-clue-gift");
  await page.waitForFunction(() => !document.getElementById("sh-clue-gift")?.textContent.includes("確認中"));
  await page.click("#sh-menu-demo");
  await page.waitForSelector("#hunterSelect");
  await page.locator(role === "hunter" ? "#roleHunter" : "#roleSurvivor").evaluate(el => el.click());
  if (role === "survivor") await page.locator("#pickItako").evaluate(el => el.click());
  await page.locator("#pickFlab").evaluate(el => el.click());
  await page.waitForFunction(expected => document.body.classList.contains(expected), `${role}-player`);
  await page.waitForFunction(() => typeof window.__shOpenPersonality === "function");
  await page.waitForFunction(() => typeof window.updateSecondSurvivorAI === "function");
  await page.waitForFunction(() => typeof window.__shUpdateSecondSurvivorAIImpl === "function");
  const aiTalentCheck = await page.evaluate(() => {
    const active = window.SoulHuntAIAccounts?.getActive?.() || [];
    const details = active.map(({ account, role, entity }) => {
      const build = entity?.aiPersonalityBuild || entity?.profile?.personalityBuild;
      const points = build?.points || {};
      const branches = ["up", "ur", "right", "dr", "down", "dl", "left", "ul"]
        .filter(dir => [0, 1, 2].every(n => Number(points[dir + "_" + n]) === 3));
      const used = Object.entries(points).reduce((sum, [key, value]) =>
        sum + (key.endsWith("_f") ? (value ? 30 : 0) :
          (/_([0-2])$/.test(key) ? Math.max(0, Math.min(3, Number(value) || 0)) * 5 : 0)), 0);
      const sample = branches[0];
      return {
        id: account?.id,
        role,
        hasBuild: !!build,
        branchCount: branches.length,
        rankResolves: !!sample && window.__shGetPersonalityRank(role, sample + "_0", entity) === 3,
        finalCount: Object.keys(points).filter(key => key.endsWith("_f") && points[key]).length,
        pointsUsed: used,
        hasFinalResolver: typeof window.__shHasPersonalityFinal === "function"
      };
    });
    return { count: active.length, details };
  });
  if (aiTalentCheck.count !== 4 ||
      aiTalentCheck.details.some(x => !x.hasBuild || x.branchCount !== 4 ||
        !x.rankResolves || x.finalCount < 1 || x.finalCount > 4 ||
        x.pointsUsed > 300 || !x.hasFinalResolver)) {
    throw new Error(`AI personality loadout invalid: ${JSON.stringify(aiTalentCheck)}`);
  }
  for (const side of ["survivor", "hunter"]) {
    await page.evaluate(value => window.__shOpenPersonality(value), side);
    await page.waitForSelector("#sh-persona-overlay");
    const result = await page.evaluate(() => ({
      visible: getComputedStyle(document.querySelector("#sh-persona-overlay")).display !== "none",
      nodes: document.querySelectorAll("#sp-wheel .sp-node").length,
      renderError: !!document.querySelector("#sp-render-error")
    }));
    if (!result.visible || result.nodes !== 32 || result.renderError) {
      throw new Error(`${role} game: ${side} personality wheel invalid: ${JSON.stringify(result)}`);
    }
  }
  await page.waitForTimeout(5000);
  await page.close();
}


async function checkNewSurvivors() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const localErrors = [];
  page.on("pageerror", error => localErrors.push(error.message));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.addInitScript(() => localStorage.setItem("soulHunt.playerAccount.v1", JSON.stringify({
    id: "smoke-test-account", clues: 17540, owned: [], claimed: []
  })));
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-home-menu");
  await page.waitForSelector("#sh-clue-gift");
  await page.waitForFunction(() => !document.getElementById("sh-clue-gift")?.textContent.includes("確認中"));
  await page.click("#sh-menu-demo");
  await page.waitForSelector("#hunterSelect");
  await page.locator("#roleSurvivor").evaluate(el => el.click());
  const ids = ["traveler", "helper", "magician", "collector", "offense"];
  for (const id of ids) {
    await page.waitForSelector("#sh-pick-" + id);
    const label = await page.locator("#sh-pick-" + id).innerText();
    if (!label.includes("3,508")) throw new Error("Wrong price for " + id + ": " + label);
    await page.locator("#sh-pick-" + id).evaluate(el => el.click());
    await page.waitForFunction(characterId =>
      document.getElementById("sh-pick-" + characterId)?.innerText.includes("選択"), id);
    await page.click("#sh-pick-" + id);
    await page.waitForFunction(characterId =>
      document.getElementById("survivorLore")?.innerText.includes(
        ({traveler:"旅人",helper:"灯守",magician:"マジシャン",collector:"集め人",offense:"オフェンス"})[characterId]
      ), id);
  }
  await page.click("#pickFlab");
  await page.waitForFunction(() => document.body.classList.contains("survivor-player"));
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    lore: document.getElementById("survivorLore")?.innerText || "",
    clues: JSON.parse(localStorage.getItem("soulHunt.playerAccount.v1") || "{}").clues,
    owned: JSON.parse(localStorage.getItem("soulHunt.playerAccount.v1") || "{}").owned || [],
    aiCount: window.SoulHuntAIAccounts?.accounts?.length || 0,
    aiPurchased: (window.SoulHuntAIAccounts?.accounts || []).every(account => {
      const owned = account.inventory?.characters?.survivor || [];
      return ["traveler","helper","magician","collector","offense"].some(id => owned.includes(id)) &&
        ["traveler","helper","magician","collector","offense"].includes(account.equipped?.survivorCharacter) &&
        owned.includes(account.equipped.survivorCharacter);
    }),
    activeAiEquipped: (window.SoulHuntAIAccounts?.getActive?.() || [])
      .filter(item => item.role === "survivor")
      .every(item => ["traveler","helper","magician","collector","offense"].includes(item.entity?.role) &&
        (item.account.inventory?.characters?.survivor || []).includes(item.entity.role))
  }));
  if (!state.lore.includes("オフェンス") || state.clues !== 0 ||
      !ids.every(id => state.owned.includes(id)) ||
      state.aiCount !== 500 || !state.aiPurchased || !state.activeAiEquipped) {
    throw new Error("New survivor ownership/start integration failed: " + JSON.stringify(state));
  }
  if (localErrors.length) throw new Error("New survivor browser errors: " + localErrors.join("; "));
  await page.close();
}

async function checkNewCharacterRuntime(id) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.addInitScript(ownedId => localStorage.setItem("soulHunt.playerAccount.v1", JSON.stringify({
    id: "runtime-" + ownedId, clues: 0,
    owned: ["traveler", "helper", "magician", "collector", "offense"],
    claimed: ["survivor_launch_20261210"]
  })), id);
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-clue-gift");
  await page.waitForFunction(() => !document.getElementById("sh-clue-gift")?.textContent.includes("確認中"));
  await page.locator("#sh-menu-demo").evaluate(el => el.click());
  await page.waitForSelector("#hunterSelect");
  await page.locator("#roleSurvivor").evaluate(el => el.click());
  await page.locator("#sh-pick-" + id).evaluate(el => el.click());
  await page.locator("#pickFlab").evaluate(el => el.click());
  await page.waitForFunction(() => document.body.classList.contains("survivor-player"));
  if (id === "collector") {
    await page.locator("#soul").evaluate(el => el.click());
  } else {
    await page.locator("#skill").evaluate(el => el.click());
  }
  await page.waitForTimeout(1200);
  const status = await page.locator("#sh-new-status").innerText();
  const expected = {
    traveler: "位置交換",
    helper: "補助クールタイム",
    magician: "ステッキ",
    collector: "小さな魂",
    offense: "ボール耐久"
  }[id];
  if (!status.includes(expected)) {
    throw new Error(id + " runtime HUD missing expected status: " + status);
  }
  const spiritDisplay = await page.locator("#spirit").evaluate(el => getComputedStyle(el).display);
  if (spiritDisplay !== "none") throw new Error(id + " incorrectly shows the Itako-only spirit selector: " + spiritDisplay);
  if (id === "traveler") {
    await page.locator("#soul").evaluate(el => el.click());
    await page.evaluate(() => { input.x = 1; input.y = 0; });
    await page.waitForTimeout(700);
    await page.evaluate(() => { input.x = 0; input.y = 0; });
    const before = await page.evaluate(() => ({ body: {x:S.x,y:S.y}, soul: {x:S.sx,y:S.sy} }));
    await page.locator("#skill").evaluate(el => el.click());
    const after = await page.evaluate(() => ({ body: {x:S.x,y:S.y}, soul: {x:S.sx,y:S.sy}, active:S.soul, used:S.shSoulSwapUsed }));
    if (after.active || !after.used ||
        Math.hypot(after.body.x-before.soul.x, after.body.y-before.soul.y)>1 ||
        Math.hypot(after.soul.x-before.body.x, after.soul.y-before.body.y)>1) {
      throw new Error("Traveler skill did not exchange the moved soul and body: " + JSON.stringify({before,after}));
    }
  }
  if (id === "magician") {
    const mark = await page.evaluate(() => ({distance:Math.hypot(S.shMagicMark.x-S.x,S.shMagicMark.y-S.y), description:document.getElementById("survivorLore")?.innerText||""}));
    if (mark.distance > 160.5 || !mark.description.includes("160") || mark.description.includes("600")) {
      throw new Error("Magician range/description mismatch: " + JSON.stringify(mark));
    }
  }
  if (id === "offense") {
    await page.evaluate(() => { S.x=M.w/2; S.y=M.h/2; S.faceX=1; S.faceY=0; input.x=1; input.y=0; });
    await page.locator("#skill").evaluate(el => el.click());
    await page.waitForTimeout(3200);
    const dash = await page.evaluate(() => ({active:S.shBallDash>0,ball:S.shBall,x:S.x}));
    if (!dash.active || dash.ball > 75 || dash.ball <= 0) {
      throw new Error("Offense tackle ended before ball depletion (3.2s check): " + JSON.stringify(dash));
    }
    await page.evaluate(() => { input.x=0; input.y=0; });
  }
  if (errors.length) throw new Error(id + " runtime browser errors: " + errors.join("; "));
  await page.close();
}


async function checkAIHunterCarryRoute() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", error => failures.push("AI carry route: " + error.message));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-home-menu");
  await page.click("#sh-menu-demo");
  await page.waitForSelector("#hunterSelect");
  await page.locator("#roleSurvivor").evaluate(el => el.click());
  await page.locator("#pickFlab").evaluate(el => el.click());
  await page.waitForFunction(() => state === "play" && window.__shAICarryRouteReady);
  const pickedUp = await page.evaluate(() => {
    const team = window.soulHuntTeamState;
    const victim = ALLY2;
    if (!team || !victim || typeof HN==='undefined') return false;
    victim.x = HN.x;
    victim.y = HN.y;
    victim.down = true;
    victim.hp = 0;
    victim.carried = false;
    victim.alive = true;
    HN.stun = 0;
    HN.hunterVaulting = null;
    HN.palletBreaking = null;
    return team.tryHunterPickup();
  });
  if (!pickedUp) throw new Error("Could not establish the carried-survivor test state.");
  await page.waitForFunction(() => {
    const progress = window.soulHuntTeamState?.getChairProgress?.(window.ALLY2);
    return progress !== null && progress !== undefined;
  }, { timeout: 18000 });
  const result = await page.evaluate(() => ({
    chairProgress: window.soulHuntTeamState.getChairProgress(window.ALLY2),
    carrying: window.soulHuntTeamState.isHunterCarrying()
  }));
  if (result.carrying || !(result.chairProgress >= 0)) {
    throw new Error("AI hunter did not complete carry-to-chair flow: " + JSON.stringify(result));
  }
  await page.close();
}

try {
  await checkRole("survivor");
  await checkRole("hunter");
  await checkNewSurvivors();
  await checkAIHunterCarryRoute();
  for (const id of ["traveler", "helper", "magician", "collector", "offense"]) {
    await checkNewCharacterRuntime(id);
  }
  if (failures.length) throw new Error("Browser runtime errors:\\n" + failures.join("\\n"));
  console.log("PASS: survivor and hunter matches start in Chromium.");
  console.log("PASS: both 8-direction personality wheels render all 32 nodes.");
  console.log("PASS: no uncaught browser runtime exceptions.");
  console.log("PASS: five new survivors, 3,508-clue purchase, AI purchases, and match start.");
  console.log("PASS: AI hunter carries a downed survivor to a rocket chair.");
  console.log("PASS: each new survivor starts a match and activates its ability/status without browser errors.");
} finally {
  await browser.close();
}
