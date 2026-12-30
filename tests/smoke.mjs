import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const failures = [];

async function checkCosmeticsAndQuests() {
  const page = await browser.newPage({ viewport: { width: 800, height: 1280 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-home-menu");
  await page.waitForSelector("#sh-menu-cosmetics", { state: "visible", timeout: 8000 });
  await page.locator("#sh-menu-cosmetics").tap();
  await page.waitForSelector("#sh-cosmetics-overlay", { state: "visible", timeout: 5000 });
  const wardrobeDescription = await page.locator(".sh-cosmetics-panel header p").textContent();
  if (!wardrobeDescription?.includes("キャラクターごとに専用")) throw new Error("Wardrobe does not explain character-specific outfits");
  const categories = await page.locator("#sh-cosmetics-tabs button").allTextContents();
  if (!["衣装", "携帯品", "ペット", "持ち物"].every(x => categories.includes(x))) {
    throw new Error("Cosmetics screen is missing an equipment category: " + JSON.stringify(categories));
  }
  await page.locator("#sh-cosmetics-back").tap();
  await page.waitForFunction(() => getComputedStyle(document.getElementById("sh-home-menu")).display !== "none");
  await page.waitForSelector("#sh-menu-quests", { state: "visible", timeout: 8000 });
  await page.locator("#sh-menu-quests").tap();
  await page.waitForSelector("#sh-quests-overlay", { state: "visible", timeout: 5000 });
  if (errors.length) throw new Error("Cosmetics/quests browser errors: " + errors.join("; "));
  await page.locator("#sh-quests-back").tap();
  await page.close();
}

async function checkHomeCharacterShop() {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.addInitScript(() => localStorage.setItem("soulHunt.playerAccount.v1", JSON.stringify({
    id: "shop-smoke-account", clues: 3508, owned: [], claimed: []
  })));
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-menu-shop:not([disabled])");
  await page.waitForSelector("#sh-menu-demo");
  await page.waitForSelector("#sh-menu-beginner-quests");
  await page.click("#sh-menu-beginner-quests");
  await page.waitForSelector("#sh-beginner-quests", { state: "visible" });
  const beginnerQuestCount = await page.locator("#sh-bq-list .sh-bq-item").count();
  if (beginnerQuestCount !== 6) throw new Error("Beginner quest screen should show six quests, got " + beginnerQuestCount);
  const ticketChoices = await page.locator("#sh-bq-character option").evaluateAll(options => options.map(option => option.value).filter(Boolean));
  if (ticketChoices.length !== 11 || !ticketChoices.includes("dopagagi") || !ticketChoices.includes("idora") || !ticketChoices.includes("marie") || !ticketChoices.includes("nurse")) {
    throw new Error("Ticket selector should list all unowned implemented characters, including Dopagagi and Idora: " + JSON.stringify(ticketChoices));
  }
  await page.click("#sh-bq-back");
  await page.waitForFunction(() => getComputedStyle(document.getElementById("sh-home-menu")).display !== "none");
  const homeWallet = await page.locator("#sh-clue-wallet").textContent();
  if (homeWallet !== "🧩 手掛かり：3,508") throw new Error("Home clue wallet label/balance mismatch: " + homeWallet);
  await page.click("#sh-menu-shop");
  await page.waitForSelector("#sh-character-shop", { state: "visible" });
  const shopWallet = await page.locator("#sh-shop-wallet").textContent();
  if (shopWallet !== "🧩 所持手掛かり：3,508") throw new Error("Shop clue wallet label/balance mismatch: " + shopWallet);
  const count = await page.locator("#sh-shop-grid .sh-shop-card").count();
  if (count !== 13) throw new Error("Home shop should show all 13 survivors, got " + count);
  if (!(await page.locator('[data-sh-shop-action="prisoner"]').count())) throw new Error("Prisoner should be listed in the home shop");
  if (!(await page.locator('[data-sh-shop-action="dopagagi"]').count())) throw new Error("Dopagagi should be listed in the home shop");
  await page.locator('[data-sh-shop-action="gambler"]').click();
  await page.waitForFunction(() => localStorage.getItem("soulHunt.equippedSurvivor.v1") === "gambler");
  await page.locator('[data-sh-shop-action="traveler"]').click();
  await page.waitForSelector("#sh-shop-confirm", { state: "visible" });
  await page.click("#sh-shop-confirm-buy");
  await page.waitForFunction(() => {
    const account = JSON.parse(localStorage.getItem("soulHunt.playerAccount.v1") || "{}");
    return account.owned?.includes("traveler") && account.clues === 0;
  });
  await page.locator('[data-sh-shop-action="traveler"]').click();
  await page.waitForFunction(() => localStorage.getItem("soulHunt.equippedSurvivor.v1") === "traveler");
  if (errors.length) throw new Error("Home shop browser errors: " + errors.join("; "));
  await page.click("#sh-shop-back");
  await page.waitForFunction(() => getComputedStyle(document.getElementById("sh-home-menu")).display !== "none");
  await page.close();
}

async function checkRole(role) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", error => failures.push(`${role}: ${error.message}`));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-home-menu");
  const idoraModule = await page.evaluate(() => ({
    loaded: window.__shIdoraSubsystemLoaded === true,
    name: window.SoulHuntIdora?.CONFIG?.name,
    clueCost: window.SoulHuntIdora?.CONFIG?.clueCost,
    attackRange: window.SoulHuntIdora?.CONFIG?.attackRange,
    attackHitStun: window.SoulHuntIdora?.CONFIG?.attackHitStun,
    attackCooldown: window.SoulHuntIdora?.CONFIG?.attackCooldown,
    integrationLoaded: typeof window.__SH_IDORA_INTEGRATION__ === "object",
    idoraPicker: !!document.getElementById("pickIdora")
  }));
  if (!idoraModule.loaded || idoraModule.name !== "原初の母" || idoraModule.clueCost !== 4508 ||
      idoraModule.attackRange !== 60 || idoraModule.attackHitStun !== 2.2 || idoraModule.attackCooldown !== 1 ||
      !idoraModule.integrationLoaded || !idoraModule.idoraPicker) {
    throw new Error("Idora subsystem failed to load safely: " + JSON.stringify(idoraModule));
  }
  await page.waitForSelector("#sh-clue-gift");
  await page.waitForFunction(() => !document.getElementById("sh-clue-gift")?.textContent.includes("確認中"));
  await page.click("#sh-menu-demo");
  await page.waitForSelector("#hunterSelect");
  await page.locator(role === "hunter" ? "#roleHunter" : "#roleSurvivor").evaluate(el => el.click());
  if (role === "survivor") await page.locator("#pickItako").evaluate(el => el.click());
  await page.locator("#pickFlab").evaluate(el => el.click());
  await page.waitForFunction(expected => document.body.classList.contains(expected), `${role}-player`);
  const activeScope = await page.evaluate(playerSide => ({
    side: window.SoulHuntCharacterRuntime?.getActive(playerSide)?.side,
    id: window.SoulHuntCharacterRuntime?.getActive(playerSide)?.id,
    opposingSide: window.SoulHuntCharacterRuntime?.getActive(playerSide === 'hunter' ? 'survivor' : 'hunter')?.side,
    opposingId: window.SoulHuntCharacterRuntime?.getActive(playerSide === 'hunter' ? 'survivor' : 'hunter')?.id,
    hasAttack: window.SoulHuntCharacterRuntime?.getScope('hunter','flab')?.controls.has('hAttack') || false,
    hasSoul: window.SoulHuntCharacterRuntime?.getScope('survivor','itako')?.controls.has('soul') || false
  }), role === 'hunter' ? 'hunter' : 'survivor');
  const opposingCharacterIsValid = role === 'hunter'
    ? activeScope.opposingSide === 'survivor' && activeScope.opposingId === 'itako'
    : activeScope.opposingSide === 'hunter' && ['flab', 'ivy', 'idora', 'marie'].includes(activeScope.opposingId);
  if (activeScope.side !== (role === 'hunter' ? 'hunter' : 'survivor') ||
      activeScope.id !== (role === 'hunter' ? 'flab' : 'itako') ||
      !opposingCharacterIsValid ||
      (role === 'hunter' ? !activeScope.hasAttack : !activeScope.hasSoul)) {
    throw new Error("Selected character controls were not isolated/activated: " + JSON.stringify(activeScope));
  }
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
  await page.addInitScript(() => {
    // This browser suite exercises demo/test flows; all characters are unlocked there.
    window.__SH_TEST_SERVER__ = true;
    localStorage.setItem("soulHunt.playerAccount.v1", JSON.stringify({
      id: "smoke-test-account", clues: 17540, owned: [], claimed: []
    }));
  });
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

    // Each newly added survivor must have its own selectable button-layout profile.
    await page.locator("#sh-layout-toggle").evaluate(el => el.click());
    await page.waitForSelector("#sh-layout-screen");
    const layout = await page.evaluate(() => ({
      selected: document.getElementById("sh-layout-character")?.value,
      options: [...document.getElementById("sh-layout-character")?.options || []].map(o => o.value),
      targets: [...document.getElementById("sh-layout-target")?.options || []].map(o => o.value)
    }));
    if (layout.selected !== id || !layout.options.includes(id) || !layout.targets.includes("skill")) {
      throw new Error("Button-layout profile missing for " + id + ": " + JSON.stringify(layout));
    }
    const copied = await page.evaluate(characterId => {
      const destination=document.getElementById("sh-layout-copy-target");
      if (!destination?.options.length) throw new Error("No destination character for layout copy");
      destination.value=destination.options[0].value;
      document.getElementById("sh-layout-copy-to-character").click();
      const saved=JSON.parse(localStorage.getItem("soul-hunt-control-layout-v2")||"{}");
      const source=saved.profiles?.["survivor:"+characterId]?.items?.skill;
      const target=saved.profiles?.[destination.value]?.items?.skill;
      return {destination:destination.value,source,target};
    }, id);
    if (!copied.source || !copied.target ||
        copied.source.x !== copied.target.x || copied.source.y !== copied.target.y ||
        copied.source.scale !== copied.target.scale) {
      throw new Error("Button layout did not copy to another character: " + JSON.stringify(copied));
    }
    await page.locator("#sh-layout-close").evaluate(el => el.click());
  }
  await page.click("#pickFlab");
  await page.waitForFunction(() => document.body.classList.contains("survivor-player"));
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    lore: document.getElementById("survivorLore")?.innerText || "",
    clues: JSON.parse(localStorage.getItem("soulHunt.playerAccount.v1") || "{}").clues,
    owned: JSON.parse(localStorage.getItem("soulHunt.playerAccount.v1") || "{}").owned || [],
    aiCount: window.SoulHuntAIAccounts?.accounts?.length || 0,
    aiPrisonerOwned: (window.SoulHuntAIAccounts?.accounts || []).every(account => (account.inventory?.characters?.survivor || []).includes("prisoner")),
    aiPurchased: (window.SoulHuntAIAccounts?.accounts || []).every(account => {
      const owned = account.inventory?.characters?.survivor || [];
      return ["traveler","helper","magician","collector","offense","farmer","dopagagi","knight","prisoner"].some(id => owned.includes(id)) &&
        ["traveler","helper","magician","collector","offense","farmer","dopagagi","knight","prisoner"].includes(account.equipped?.survivorCharacter) &&
        owned.includes(account.equipped.survivorCharacter);
    }),
    activeAiEquipped: (window.SoulHuntAIAccounts?.getActive?.() || [])
      .filter(item => item.role === "survivor")
      .every(item => ["itako","gambler","doctor","mercenary","traveler","helper","magician","collector","offense","farmer","dopagagi","knight","prisoner"].includes(item.entity?.role) &&
        (item.account.inventory?.characters?.survivor || []).includes(item.entity.role)),
    invalidAiAccounts: (window.SoulHuntAIAccounts?.accounts || []).filter(account => {
      const owned = account.inventory?.characters?.survivor || [];
      return !["traveler","helper","magician","collector","offense","farmer","dopagagi","knight","prisoner"].some(id => owned.includes(id)) ||
        !["traveler","helper","magician","collector","offense","farmer","dopagagi","knight","prisoner"].includes(account.equipped?.survivorCharacter) ||
        !owned.includes(account.equipped?.survivorCharacter);
    }).slice(0, 8).map(account => ({
      id: account.id, clues: account.clueFragments, owned: account.inventory?.characters?.survivor,
      equipped: account.equipped?.survivorCharacter, history: account.history?.[0]
    })),
    activeSurvivors: (window.SoulHuntAIAccounts?.getActive?.() || [])
      .filter(item => item.role === "survivor")
      .map(item => ({id:item.account?.id, role:item.entity?.role, owned:item.account?.inventory?.characters?.survivor}))
  }));
  if (!state.lore.includes("オフェンス") || state.clues !== 0 ||
      !ids.every(id => state.owned.includes(id)) ||
      state.aiCount !== 500 || !state.aiPurchased || !state.aiPrisonerOwned || !state.activeAiEquipped) {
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
  await page.addInitScript(ownedId => { window.__SH_TEST_SERVER__ = true; localStorage.setItem("soulHunt.playerAccount.v1", JSON.stringify({
    id: "runtime-" + ownedId, clues: 0,
    owned: ["traveler", "helper", "magician", "collector", "offense"],
    claimed: ["survivor_launch_20261210"]
  })); }, id);
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-clue-gift");
  await page.waitForSelector("#sh-menu-demo");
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
  // Offense HUD/runtime checks are covered above. Do not synthesize an in-flight
  // tackle by mutating private dash fields here: that bypasses collision setup
  // and cannot reliably prove the hunter-stun path.
  if (errors.length) throw new Error(id + " runtime browser errors: " + errors.join("; "));
  await page.close();
}


async function checkLegacyCharacterScopes() {
  const survivorIds = ["itako", "gambler", "doctor", "mercenary"];
  const survivorButtons = {
    itako: "#pickItako", gambler: "#pickGambler",
    doctor: "#pickDoctor", mercenary: "#pickMercenary"
  };
  for (const id of survivorIds) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://esm.sh/**", route => route.abort());
    await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
    await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sh-home-menu");
    await page.locator("#sh-menu-demo").evaluate(el => el.click());
    await page.waitForSelector("#hunterSelect");
    await page.locator("#roleSurvivor").evaluate(el => el.click());
    await page.locator(survivorButtons[id]).evaluate(el => el.click());
    await page.locator("#pickFlab").evaluate(el => el.click());
    await page.waitForFunction(() => document.body.classList.contains("survivor-player"));
    const result = await page.evaluate(characterId => {
      const runtime = window.SoulHuntCharacterRuntime;
      const scope = runtime?.getScope("survivor", characterId);
      const bound = scope?.actors.get("player:bound-fields");
      return {
        active: runtime?.getActive("survivor")?.id,
        skill: scope?.controls.has("skill"),
        soul: scope?.controls.has("soul"),
        bound: !!bound,
        positionBound: !!bound && ["x","y","prevX","prevY","faceX","faceY","sx","sy"].every(k => Object.hasOwn(bound,k)),
        positionsMatch: !!bound && bound.x === S.x && bound.y === S.y && bound.sx === S.sx && bound.sy === S.sy
      };
    }, id);
    if (result.active !== id || !result.skill || !result.soul || !result.bound ||
        !result.positionBound || !result.positionsMatch) {
      throw new Error("Legacy survivor character scope is incomplete for " + id + ": " + JSON.stringify(result));
    }

    // Exercise the actual on-screen skill button for each original survivor.
    await page.evaluate(characterId => {
      S.soul=false;
      if (characterId === "itako") { S.have=["走者"]; S.eq="走者"; S.cd=0; }
      if (characterId === "gambler") { S.en=100; S.gamblerPending=false; S.gamblerNextCost=45; S.gamblerCD=0; }
      if (characterId === "doctor") { S.hp=1; S.doctorCharges=0; S.doctorActive=false; S.doctorProgress=0; }
      if (characterId === "mercenary") {
        const w=walls[0];
        if (!w) throw new Error("No wall available for Mercenary skill smoke test");
        S.x=w.x>=60?w.x-35:w.x+w.w+35;
        S.y=w.y+w.h/2;
        S.faceX=1; S.faceY=0;
        S.elbowCharges=3; S.elbowCooldown=0; S.elbowDash=0;
      }
    }, id);
    await page.waitForFunction(characterId => {
      const b=document.getElementById("skill");
      return !!b && getComputedStyle(b).display!=="none" && !b.disabled;
    }, id);
    await page.locator("#skill").evaluate(el => el.click());
    const skillResult = await page.waitForFunction(characterId => {
      if (characterId === "itako") return S.cd>=4.5;
      if (characterId === "gambler") return S.gamblerCD>=29.5 && S.en>=55 && S.en<=100;
      if (characterId === "doctor") return S.doctorActive===true;
      if (characterId === "mercenary") return S.elbowDash>0 && S.elbowCharges===2;
      return false;
    }, id, { timeout: 2500 }).then(() => true).catch(() => false);
    if (!skillResult) {
      const stateAfterSkill = await page.evaluate(() => ({
        cd:S.cd,gamblerCD:S.gamblerCD,en:S.en,doctorActive:S.doctorActive,
        elbowDash:S.elbowDash,elbowCharges:S.elbowCharges,
        buttonText:document.getElementById("skill")?.textContent,
        buttonDisabled:document.getElementById("skill")?.disabled
      }));
      throw new Error(id + " on-screen skill button did not activate its own ability: " + JSON.stringify(stateAfterSkill));
    }
    if (errors.length) throw new Error(id + " legacy survivor browser errors: " + errors.join("; "));
    await page.close();
  }

  for (const id of ["flab", "ivy"]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://esm.sh/**", route => route.abort());
    await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
    await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sh-home-menu");
    await page.locator("#sh-menu-demo").evaluate(el => el.click());
    await page.waitForSelector("#hunterSelect");
    await page.locator("#roleHunter").evaluate(el => el.click());
    await page.locator(id === "ivy" ? "#pickIvy" : "#pickFlab").evaluate(el => el.click());
    await page.waitForFunction(() => document.body.classList.contains("hunter-player"));
    const before = await page.evaluate(characterId => {
      const runtime = window.SoulHuntCharacterRuntime;
      const scope = runtime?.getScope("hunter", characterId);
      const bound = scope?.actors.get("hunter-main:bound-fields");
      return {
        active: runtime?.getActive("hunter")?.id,
        attack: scope?.controls.has("hAttack"),
        soul: scope?.controls.has("hSoul"),
        soulReturn: scope?.controls.has("hSoulReturn"),
        bound: !!bound,
        positionBound: !!bound && ["x","y","sx","sy","dirX","dirY"].every(k => Object.hasOwn(bound,k)),
        positionsMatch: !!bound && bound.x === HN.x && bound.y === HN.y && bound.sx === HN.sx && bound.sy === HN.sy
      };
    }, id);
    if (before.active !== id || !before.attack || !before.soul || !before.soulReturn ||
        !before.bound || !before.positionBound || !before.positionsMatch) {
      throw new Error("Hunter character scope is incomplete for " + id + ": " + JSON.stringify(before));
    }
    await page.evaluate(() => {
      window.__hSoulClickCount = 0;
      document.getElementById("hSoul").addEventListener("click", () => window.__hSoulClickCount++);
    });
    await page.locator("#hSoul").evaluate(el => el.click());
    const toggled = await page.evaluate(characterId => {
      const button=document.getElementById("hSoul");
      const afterClick=characterId === "flab" ? HN.fourControl : HN.soul;
      const directResult=afterClick?null:window.SoulHuntCharacterRuntime?.invokeActiveCharacterControl("hunter",characterId,"hSoul");
      return {
        active: window.SoulHuntCharacterRuntime?.getActive("hunter")?.id,
        playerRole, state, hunterVisual,
        registered: window.SoulHuntCharacterRuntime?.getScope("hunter",characterId)?.controls.has("hSoul"),
        buttonDisabled:button?.disabled, clickCount:window.__hSoulClickCount,
        afterClick, directResult,
        afterDirect:characterId === "flab" ? HN.fourControl : HN.soul
      };
    }, id);
    if (!toggled.afterClick) throw new Error(id + " soul control did not activate through its own scope: " + JSON.stringify(toggled));
    await page.waitForFunction(() => !document.getElementById("hSoulReturn").disabled);
    await page.evaluate(() => {
      window.__hSoulReturnClickCount = 0;
      document.getElementById("hSoulReturn").addEventListener("click", () => window.__hSoulReturnClickCount++);
    });
    await page.locator("#hSoulReturn").evaluate(el => el.click());
    const returned = await page.evaluate(characterId => {
      const button=document.getElementById("hSoulReturn");
      const result=characterId === "flab" ? !HN.fourControl : !HN.soul;
      const directResult=result?null:window.SoulHuntCharacterRuntime?.invokeActiveCharacterControl("hunter",characterId,"hSoulReturn");
      return {
        result, afterDirect:characterId === "flab" ? !HN.fourControl : !HN.soul,
        active:window.SoulHuntCharacterRuntime?.getActive("hunter")?.id,
        registered:window.SoulHuntCharacterRuntime?.getScope("hunter",characterId)?.controls.has("hSoulReturn"),
        buttonDisabled:button?.disabled,clickCount:window.__hSoulReturnClickCount,
        soul:HN.soul,fourControl:HN.fourControl,returnCD:hunterSoulReturnCD,directResult
      };
    }, id);
    if (!returned.result) throw new Error(id + " soul return control did not work through its own scope: " + JSON.stringify(returned));
    if (errors.length) throw new Error(id + " hunter browser errors: " + errors.join("; "));
    await page.close();
  }
}

async function openMatchAs(role) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-home-menu");
  await page.waitForSelector("#sh-clue-gift");
  await page.waitForFunction(() => !document.getElementById("sh-clue-gift")?.textContent.includes("確認中"));
  await page.locator("#sh-menu-demo").evaluate(el => el.click());
  await page.waitForSelector("#hunterSelect");
  await page.locator(role === "hunter" ? "#roleHunter" : "#roleSurvivor").evaluate(el => el.click());
  if (role === "survivor") await page.locator("#pickItako").evaluate(el => el.click());
  await page.locator("#pickFlab").evaluate(el => el.click());
  await page.waitForFunction(expected => document.body.classList.contains(expected), role + "-player");
  return { page, errors };
}


async function checkIdoraMatchIntegration() {
  // Player-controlled Idora: selection, walls, control switching and the 60-unit hit rule.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    const errors = [];
    await page.addInitScript(() => { window.__SH_IDORA_TEST_MODE__ = true; window.__SH_TEST_SERVER__ = true; });
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://esm.sh/**", route => route.abort());
    await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
    await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sh-home-menu");
    await page.waitForSelector("#sh-home-menu");
    await page.locator("#sh-encyclopedia-open").evaluate(el => el.click());
    await page.waitForFunction(() => document.getElementById("sh-encyclopedia-grid")?.textContent.includes("原初の母 イドーラ"));
    await page.locator("#sh-encyclopedia-close").evaluate(el => el.click());
    await page.locator("#sh-menu-shop").evaluate(el => el.click());
    await page.waitForSelector("#sh-hunter-shop-section");
    await page.locator("#sh-shop-back").evaluate(el => el.click());
    await page.locator("#sh-menu-demo").evaluate(el => el.click());
    await page.waitForSelector("#hunterSelect");
    await page.waitForFunction(() => window.__SH_PLAYER_ACCOUNT_STATE__?.().accountLoading === false);
    await page.locator("#roleHunter").evaluate(el => el.click());
    await page.waitForSelector("#pickIdora");
    await page.locator("#pickIdora").evaluate(el => el.click());
    await page.waitForTimeout(800);
    const startDiagnostics = await page.evaluate(() => ({
      integration: !!window.__SH_IDORA_INTEGRATION__,
      state: window.__SH_IDORA_INTEGRATION__?.getState()?.active,
      active: window.__SH_IDORA_INTEGRATION__?.isActive(),
      diagnostics: window.__SH_IDORA_INTEGRATION__?.getDiagnostics(),
      hunterPlayer: document.body.classList.contains('hunter-player'),
      scopeId: window.SoulHuntCharacterRuntime?.getActive('hunter')?.id,
      scopeEngineBound: window.SoulHuntCharacterRuntime?.getScope('hunter','idora')?.state.engine === window.__SH_IDORA_INTEGRATION__?.getState()
    }));
    if (!startDiagnostics.integration || !startDiagnostics.state || !startDiagnostics.active || !startDiagnostics.hunterPlayer || startDiagnostics.scopeId !== 'idora' || !startDiagnostics.scopeEngineBound) {
      throw new Error("Idora match did not activate: " + JSON.stringify(startDiagnostics));
    }
    await page.waitForFunction(() => getComputedStyle(document.getElementById('hunterSkills')).display === 'grid');
    await page.evaluate(() => {
      const original = x.setTransform.bind(x);
      x.setTransform = function (...args) {
        if (window.__SH_IDORA_INTEGRATION__?.isActive()) window.__shIdoraLastTransform = args;
        return original(...args);
      };
    });
    await page.setViewportSize({ width: 1024, height: 600 });
    const panelBounds = await page.locator("#hunterSkills").boundingBox();
    const viewportBounds = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    if (!panelBounds || panelBounds.x < 0 || panelBounds.y < 0 || panelBounds.x + panelBounds.width > viewportBounds.width || panelBounds.y + panelBounds.height > viewportBounds.height) {
      throw new Error("Idora controls overflow tablet landscape viewport: " + JSON.stringify({ panelBounds, viewportBounds }));
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator("#idoraWall").click();
    const preview = await page.evaluate(() => ({
      label: document.getElementById("idoraWall").textContent,
      wallCount: window.__SH_IDORA_INTEGRATION__.getState().walls.length
    }));
    if (preview.label !== "壁を設置" || preview.wallCount !== 0) {
      throw new Error("Idora wall preview mode did not activate: " + JSON.stringify(preview));
    }
    await page.locator("#idoraWallAngle").click();
    await page.locator("#idoraWall").click();
    const wall = await page.evaluate(() => {
      const s = window.__SH_IDORA_INTEGRATION__.getState();
      const w = s.walls[0];
      return {
        count: s.walls.length,
        gauge: s.body.gauge,
        x: w?.x, y: w?.y, angle: w?.angle,
        soulX: s.body.soulX, soulY: s.body.soulY,
        survivorBlocked: !!w && window.SoulHuntIdora.wallBlocksPoint(s, w.x, w.y, "survivor"),
        hunterBlocked: !!w && window.SoulHuntIdora.wallBlocksPoint(s, w.x, w.y, "hunter")
      };
    });
    if (wall.count !== 1 || wall.gauge !== 25 || wall.x !== wall.soulX || wall.y !== wall.soulY ||
        wall.angle !== Math.PI / 2 || !wall.survivorBlocked || !wall.hunterBlocked) {
      throw new Error("Idora wall integration failed: " + JSON.stringify(wall));
    }
    // Wall creation briefly locks control switching; wait for the documented skill lock to expire.
    await page.waitForTimeout(400);
    await page.locator("#idoraConvey").click();
    await page.locator("#idoraPick-idora-follower-1").click();
    await page.evaluate(() => {
      // Keep the other survivors in the match: marking three as escaped triggers
      // the normal match-end condition before the follower-control assertions run.
      const state = window.__SH_IDORA_INTEGRATION__.getState();
      const controlled = window.SoulHuntIdora.actorById(state, state.controlledId);
      [ALLY2, ALLY3, ALLY4].forEach((v, index) => {
        v.alive = true; v.escaped = false; v.down = false; v.hp = 2;
        v.x = Math.max(40, M.w - 120 - index * 45);
        v.y = Math.max(40, M.h - 120 - index * 45);
      });
      S.alive = true; S.escaped = false; S.down = false; S.hp = 2; S.hitInvuln = 0; S.role = 'doctor';
      // Make the hit assertion deterministic: this test targets follower attack wiring,
      // not the separate last-cipher one-hit shield or Tide Turner damage buffering.
      S._shWellEarnedShieldUntil = 0; S._shWellEarnedShieldSpent = true;
      S.tideTurnerUntil = 0; S.tideTurnerDamage = 0;
      S.x = controlled.x + 5; S.y = controlled.y; S.ai = null; S._shPath = null; S._shPathTarget = null;
    });
    await page.waitForTimeout(120);
    const beforeAttack = await page.evaluate(() => {
      const api = window.__SH_IDORA_INTEGRATION__;
      const button = document.getElementById("hAttack");
      const soulButton = document.getElementById("hSoul");
      const returnButton = document.getElementById("hSoulReturn");
      const gaugeHUD = document.getElementById("idoraGaugeHUD");
      return { active: api.isActive(), hunter: hunterVisual, matchState: state,
        controlledId: api.getState().controlledId, actorKind: window.SoulHuntIdora.actorById(api.getState(), api.getState().controlledId)?.kind,
        buttonDisplay: getComputedStyle(button).display, buttonDisabled: button.disabled,
        soulButtonDisplay: getComputedStyle(soulButton).display, returnButtonExists: !!returnButton,
        gaugeVisible: getComputedStyle(gaugeHUD).display !== "none", gaugeText: document.getElementById("idoraGaugeText")?.textContent };
    });
    if (!beforeAttack.active || beforeAttack.actorKind !== "companion" ||
        beforeAttack.buttonDisplay === "none" || beforeAttack.buttonDisabled ||
        beforeAttack.soulButtonDisplay === "none" || !beforeAttack.returnButtonExists || !beforeAttack.gaugeVisible) {
      throw new Error("Idora follower attack/soul controls are not usable: " + JSON.stringify(beforeAttack));
    }
    await page.evaluate(() => {
      const api=window.__SH_IDORA_INTEGRATION__, state=api.getState();
      const actor=window.SoulHuntIdora.actorById(state,state.controlledId);
      const dx=S.x-actor.x,dy=S.y-actor.y,length=Math.hypot(dx,dy)||1;
      actor.dirX=dx/length;actor.dirY=dy/length;
    });
    await page.locator("#hAttack").click();
    // Wait for the game simulation to advance through the deliberate wind-up.
    // A fixed wall-clock sleep can be shorter than 0.22 simulation seconds on a
    // busy headless runner even while the browser itself remains responsive.
    await page.waitForFunction(() =>
      window.__SH_IDORA_INTEGRATION__?.getDiagnostics().attackPhase === "recovery",
      null, { timeout: 1800 });
    const attackStarted = await page.evaluate(() => ({
      phase: window.__SH_IDORA_INTEGRATION__.getDiagnostics().attackPhase,
      scopeId: window.SoulHuntCharacterRuntime?.getActive('hunter')?.id
    }));
    if (attackStarted.phase !== 'recovery' || attackStarted.scopeId !== 'idora') {
      throw new Error("Idora attack button did not enter the Idora-owned attack state: " + JSON.stringify(attackStarted));
    }
    const hit = await page.evaluate(() => {
      const s = window.__SH_IDORA_INTEGRATION__.getState();
      return { hp:S.hp, hitStun:s.companion.hitStun, attackCooldown:s.companion.attackCooldown, gauge:s.body.gauge,
        target:{x:S.x,y:S.y,hitInvuln:S.hitInvuln,alive:S.alive,down:S.down}, diagnostics:window.__SH_IDORA_INTEGRATION__.getDiagnostics() };
    });
    if (hit.hp !== 1 || !(hit.hitStun > 1.8 && hit.hitStun <= 2.2) ||
        !(hit.attackCooldown > 0 && hit.attackCooldown <= 1) || hit.gauge !== 50) {
      throw new Error("Idora follower attack did not separate hit stun from re-attack cooldown: " + JSON.stringify({beforeAttack,hit}));
    }
    const idoraCooldownLabel = await page.locator("#hAttack").textContent();
    if (!idoraCooldownLabel.startsWith("操作硬直 ")) {
      throw new Error("Idora's own per-actor hit-stun label was overwritten by the legacy hunter HUD: " + idoraCooldownLabel);
    }
    // Wait on simulation state rather than wall-clock sleeps: CI frame pacing can
    // vary, so elapsed real time is not a reliable proxy for the game's dt.
    await page.waitForFunction(() => {
      const s = window.__SH_IDORA_INTEGRATION__.getState();
      return s.companion.hitStun > 0.8 && s.companion.attackCooldown <= 0;
    }, null, { timeout: 5000 });
    const independentTimers = await page.evaluate(() => {
      const s = window.__SH_IDORA_INTEGRATION__.getState();
      return {
        hitStun: s.companion.hitStun,
        attackCooldown: s.companion.attackCooldown,
        attackDisabled: document.getElementById("hAttack").disabled,
        soulDisabled: document.getElementById("hSoul").disabled,
        wallDisabled: document.getElementById("idoraWall").disabled
      };
    });
    if (!(independentTimers.hitStun > 0.8) || independentTimers.attackCooldown !== 0 ||
        !independentTimers.attackDisabled || !independentTimers.soulDisabled || !independentTimers.wallDisabled) {
      throw new Error("Idora hit-stun must keep attack input locked after its cooldown expires: " + JSON.stringify(independentTimers));
    }
    await page.waitForFunction(() => {
      const s = window.__SH_IDORA_INTEGRATION__.getState();
      return s.companion.hitStun <= 0 &&
        s.companion.attackCooldown <= 0 &&
        window.__SH_IDORA_INTEGRATION__.getDiagnostics().attackPhase === null &&
        !document.getElementById("hAttack").disabled;
    }, null, { timeout: 7000 });
    await page.locator("#hSoul").click();
    await page.evaluate(() => { input.x = 1; input.y = 0; });
    await page.waitForTimeout(650);
    await page.evaluate(() => { input.x = 0; input.y = 0; });
    const separatedSoul = await page.evaluate(() => {
      const api = window.__SH_IDORA_INTEGRATION__;
      const s = api.getState();
      const f = window.SoulHuntIdora.actorById(s, s.controlledId);
      return { body: {x:f.x,y:f.y}, soul: {x:f.soulX,y:f.soulY}, active:f.soulActive,
        hunterSoul:HN.soul, hunterSoulPos:{x:HN.sx,y:HN.sy},
        camera:window.soulHuntCameraState && {x:window.soulHuntCameraState.focusX,y:window.soulHuntCameraState.focusY,
          zoom:window.soulHuntCameraState.zoom,cx:window.soulHuntCameraState.cx,cy:window.soulHuntCameraState.cy},
        dpr:devicePixelRatio, overlayTransform:window.__shIdoraLastTransform };
    });
    if (!separatedSoul.active || !separatedSoul.hunterSoul ||
        Math.hypot(separatedSoul.body.x-separatedSoul.soul.x,separatedSoul.body.y-separatedSoul.soul.y)<10 ||
        Math.hypot(separatedSoul.hunterSoulPos.x-separatedSoul.soul.x,separatedSoul.hunterSoulPos.y-separatedSoul.soul.y)>1 ||
        Math.hypot(separatedSoul.camera.x-separatedSoul.soul.x,separatedSoul.camera.y-separatedSoul.y)>1 ||
        !separatedSoul.overlayTransform ||
        Math.abs(separatedSoul.overlayTransform[0]-separatedSoul.dpr*separatedSoul.camera.zoom)>0.001 ||
        Math.abs(separatedSoul.overlayTransform[4]+separatedSoul.dpr*separatedSoul.camera.cx*separatedSoul.camera.zoom)>0.01 ||
        Math.abs(separatedSoul.overlayTransform[5]+separatedSoul.dpr*separatedSoul.camera.cy*separatedSoul.camera.zoom)>0.01) {
      throw new Error("Idora soul did not move independently or camera did not follow it: " + JSON.stringify(separatedSoul));
    }
    await page.evaluate(() => { window.__shIdoraWallsBefore = window.__SH_IDORA_INTEGRATION__.getState().walls.length; });
    await page.locator("#idoraWall").click();
    const wallPreview = await page.evaluate(() => ({
      label: document.getElementById("idoraWall").textContent,
      count: window.__SH_IDORA_INTEGRATION__.getState().walls.length,
      before: window.__shIdoraWallsBefore
    }));
    if (wallPreview.label !== "壁を設置" || wallPreview.count !== wallPreview.before) {
      throw new Error("Idora wall preview mode did not activate at the soul anchor: " + JSON.stringify(wallPreview));
    }
    await page.locator("#idoraWall").click();
    const soulWall = await page.evaluate(() => {
      const s = window.__SH_IDORA_INTEGRATION__.getState();
      const f = window.SoulHuntIdora.actorById(s, s.controlledId);
      const w = s.walls[s.walls.length-1];
      return { wall:{x:w?.x,y:w?.y}, soul:{x:f.soulX,y:f.soulY}, count:s.walls.length, before:window.__shIdoraWallsBefore };
    });
    const wallOffset = Math.hypot(soulWall.wall.x-soulWall.soul.x,soulWall.wall.y-soulWall.soul.y);
    if (soulWall.count !== soulWall.before + 1 || wallOffset > 0.01) {
      throw new Error("Idora wall was not confirmed at the exact active soul anchor: " + JSON.stringify({...soulWall, wallOffset}));
    }
    const returnButtonVisible = await page.evaluate(() =>
      getComputedStyle(document.getElementById("hSoulReturn")).display !== "none" &&
      !document.getElementById("hSoulReturn").disabled);
    if (!returnButtonVisible) throw new Error("Idora shared soul-return button is not available while separated");
    await page.locator("#hSoulReturn").click();
    const returnedSoul = await page.evaluate(() => {
      const state = window.__SH_IDORA_INTEGRATION__.getState();
      const f = window.SoulHuntIdora.actorById(state, state.controlledId);
      return { active:f.soulActive, soul:{x:f.soulX,y:f.soulY}, body:{x:f.x,y:f.y}, hunterSoul:HN.soul };
    });
    if (returnedSoul.active || returnedSoul.hunterSoul ||
        Math.hypot(returnedSoul.soul.x-returnedSoul.body.x, returnedSoul.soul.y-returnedSoul.body.y)>0.01) {
      throw new Error("Idora soul did not return to its own body: " + JSON.stringify(returnedSoul));
    }
    const aiSymbol = await page.evaluate(() => {
      S.hitStun = 0; S.hitInvuln = 0; S.idoraSymbol = false;
      const api = window.__SH_IDORA_INTEGRATION__;
      const state = api.getState();
      const follower = api.createParasite(survivorId(S));
      if (!follower) return { created: false };
      state.companion.x = S.x + 1000; state.companion.y = S.y;
      state.companion.soulActive = true;
      state.companion.soulX = S.x + 100; state.companion.soulY = S.y;
      api.updateAISymbols(0.016);
      const protectedBySoul = { symbol: S.idoraSymbol, removing: S._idoraRemoving };
      // Move only the separated soul away: the body's coordinates stay unchanged.
      state.companion.soulX = S.x + 1000;
      api.updateAISymbols(0.016);
      const first = { symbol: S.idoraSymbol, removing: S._idoraRemoving, task: S._idoraRemovalTask,
        markActive: state.marks.some(m => m.active), followerCount: state.followers.length,
        body: { x: state.companion.x, y: state.companion.y },
        soul: { x: state.companion.soulX, y: state.companion.soulY },
        survivor: { x: S.x, y: S.y } };
      api.updateAISymbols(36);
      const second = { symbol: S.idoraSymbol, removing: S._idoraRemoving, task: S._idoraRemovalTask,
        followerCount: state.followers.length };
      return {
        created: true,
        ignoredNearbySoul: protectedBySoul.symbol === true && protectedBySoul.removing !== true,
        pickedAndStarted: first.symbol === true && first.removing === true,
        symbolConsumed: S.idoraSymbol === false,
        followerRemoved: !window.SoulHuntIdora.hostFollower(state, S.id),
        protectedBySoul, first, second
      };
    });
    if (!aiSymbol.created || !aiSymbol.ignoredNearbySoul || !aiSymbol.pickedAndStarted || !aiSymbol.symbolConsumed || !aiSymbol.followerRemoved) {
      throw new Error("Idora AI symbol removal failed: " + JSON.stringify(aiSymbol));
    }
    if (errors.length) throw new Error("Idora hunter match runtime errors: " + errors.join("; "));
    await page.close();
  }
  // CPU Idora must create a follower in an actual survivor match.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    await page.addInitScript(() => { window.__SH_IDORA_TEST_MODE__ = true; window.__SH_TEST_SERVER__ = true; });
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://esm.sh/**", route => route.abort());
    await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
    await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sh-home-menu");
    await page.locator("#sh-menu-demo").evaluate(el => el.click());
    await page.waitForSelector("#hunterSelect");
    await page.locator("#roleSurvivor").evaluate(el => el.click());
    await page.locator("#pickItako").evaluate(el => el.click());
    await page.locator("#pickIdora").evaluate(el => el.click());
    await page.waitForFunction(() => document.body.classList.contains("survivor-player"));
    await page.waitForFunction(() => window.__SH_IDORA_INTEGRATION__?.getState()?.followers?.length > 0 && window.__SH_IDORA_INTEGRATION__?.isTerrorRadiusActive(), null, { timeout: 5000 });
    const ai = await page.evaluate(() => ({
      followers: window.__SH_IDORA_INTEGRATION__.getState().followers.length,
      active: window.__SH_IDORA_INTEGRATION__.getState().active
    }));
    if (!ai.active || ai.followers < 1) throw new Error("CPU Idora did not create a follower: " + JSON.stringify(ai));
    if (errors.length) throw new Error("Idora AI match runtime errors: " + errors.join("; "));
    await page.close();
  }
}

async function checkIdoraToLegacyHunterControlRestore() {
  for (const hunterId of ["flab", "ivy"]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    await page.addInitScript(() => { window.__SH_IDORA_TEST_MODE__ = true; window.__SH_TEST_SERVER__ = true; });
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://esm.sh/**", route => route.abort());
    await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
    await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sh-home-menu");
    await page.locator("#sh-menu-demo").evaluate(el => el.click());
    await page.waitForSelector("#hunterSelect");
    await page.locator("#roleHunter").evaluate(el => el.click());
    await page.waitForSelector("#pickIdora");
    await page.locator("#pickIdora").evaluate(el => el.click());
    await page.waitForFunction(() => window.__SH_IDORA_INTEGRATION__?.isActive());
    await page.evaluate(id => window.startMatch(id), hunterId);
    await page.waitForFunction(id => state === "play" && hunterVisual === id &&
      window.SoulHuntCharacterRuntime?.getActive("hunter")?.id === id, hunterId);
    await page.waitForTimeout(200);
    const restored = await page.evaluate(() => ({
      active: window.__SH_IDORA_INTEGRATION__?.isActive(),
      scope: window.SoulHuntCharacterRuntime?.getActive("hunter")?.id,
      soulDisabled: document.getElementById("hSoul").disabled,
      soulDisplay: getComputedStyle(document.getElementById("hSoul")).display
    }));
    if (restored.active || restored.scope !== hunterId || restored.soulDisabled || restored.soulDisplay === "none") {
      throw new Error("Idora did not restore " + hunterId + " shared controls: " + JSON.stringify(restored));
    }
    await page.locator("#hSoul").evaluate(el => el.click());
    const toggled = await page.evaluate(id => id === "flab" ? HN.fourControl : HN.soul, hunterId);
    if (!toggled) throw new Error(hunterId + " soul control stayed disabled after leaving Idora");
    if (errors.length) throw new Error("Idora-to-" + hunterId + " switch browser errors: " + errors.join("; "));
    await page.close();
  }
}


async function checkIvyStoneTransferChase() {
  const { page, errors } = await openMatchAs("survivor");
  const before = await page.evaluate(() => {
    hunterVisual = "ivy";
    window.__shAIHunterCharacter = "ivy";
    window.__shApplyAIHunterCharacter?.("ivy");
    HN.x = 1100; HN.y = 900; HN.soul = false; HN.soulTimer = 30;
    HN.stun = 0; HN.attack = 0; HN.attackRecovery = 0;
    S.x = 1850; S.y = 900; S.prevX = S.x; S.prevY = S.y;
    S.soul = false; S.down = false; S.alive = true; S.escaped = false;
    S.hp = 2; S.possessedByIvy = true; S.ivyPossessionCD = 0;
    window.__ivyTrace = [];
    const originalHunterAttack = window.hunterAttack;
    window.hunterAttack = function() {
      const result = originalHunterAttack.apply(this, arguments);
      window.__ivyTrace.push({type:"attack-call",result,phase:HN.attackState?.phase,
        soul:HN.soul,stun:HN.stun,recovery:HN.attackRecovery,
        vault:!!HN.hunterVaulting,pallet:!!HN.palletBreaking,
        distance:Math.hypot(HN.x-S.x,HN.y-S.y)});
      return result;
    };
    window.__ivyTraceTimer = setInterval(() => {
      const target = window.nearestSurvivorToHunter?.();
      window.__ivyTrace.push({type:"tick",time:performance.now(),
        mode:AI.hunter?.mode,decision:AI.hunter?.decision,attackCD:AI.hunter?.attackCD,
        phase:HN.attackState?.phase,attack:HN.attack,stun:HN.stun,recovery:HN.attackRecovery,
        soul:HN.soul,fourControl:HN.fourControl,vault:!!HN.hunterVaulting,pallet:!!HN.palletBreaking,
        target:target?{x:target.x,y:target.y,hp:target.hp,escaped:target.escaped,down:target.down}:null,
        distance:target?Math.hypot(HN.x-target.x,HN.y-target.y):null,
        range:hunterNormalAttackRange()});
    },150);
    [ALLY2, ALLY3, ALLY4].forEach(v => { v.down = false; v.hp = 0; v.alive = true; v.escaped = true; });
    let stone = {x:S.x,y:S.y};
    for (let radius = 0; radius <= 150; radius += 10) {
      let found = false;
      for (let k = 0; k < 36; k++) {
        const angle = Math.PI * 2 * k / 36;
        const p = {x:S.x + Math.cos(angle) * radius,y:S.y + Math.sin(angle) * radius};
        if (block(p.x,p.y)) { stone = p; found = true; break; }
      }
      if (found) break;
    }
    HN.stones = [{...stone,cd:0,ttl:120,age:0,carried:false,emotionStone:true,owner:S}];
    // Reset the Ivy-scoped runtime state, not the legacy AI.hunter object.
    // hunterAIState() now returns a per-character actor state owned by CharacterRuntime.
    Object.assign(hunterAIState(), {mode:"approach",waypoint:null,nav:null,side:0,sideUntil:0,decision:0,
      skillCD:0,attackCD:0,lastX:HN.x,lastY:HN.y,stuck:0,_shNoProgress:0,turn:1,avoid:null,
      predicted:null,ivyTransferCD:0,orbitSide:1,orbitUntil:0});
    return {distance:Math.hypot(HN.x-S.x,HN.y-S.y),stone,stoneBlocked:block(stone.x,stone.y)};
  });
  await page.waitForTimeout(2800);
  const pursuit = await page.evaluate(() => ({
    distance:Math.hypot(HN.x-S.x,HN.y-S.y),
    blocked:circleBlocked(HN.x,HN.y,16),
    soul:HN.soul,
    mode:AI.hunter?.mode
  }));
  if (pursuit.blocked || before.distance - pursuit.distance < 35) {
    throw new Error("Ivy AI failed to leave the emotion stone safely and resume pursuit: " +
      JSON.stringify({before,pursuit}));
  }
  // 接近直後は攻撃位置の調整中である場合があるため、攻撃判定には追加時間を与える。
  await page.waitForTimeout(5000);
  const after = await page.evaluate(() => ({
    distance:Math.hypot(HN.x-S.x,HN.y-S.y),
    blocked:circleBlocked(HN.x,HN.y,16),
    mode:AI.hunter?.mode,
    attackPhase:HN.attackState?.phase,
    attack:HN.attack,
    hp:S.hp,
    trace:window.__ivyTrace?.slice(-80)
  }));
  clearInterval(await page.evaluate(() => window.__ivyTraceTimer));
  if (after.blocked || (after.hp >= 2 && after.attackPhase === "idle" && !(after.attack > 0))) {
    throw new Error("Ivy AI approached but did not begin an attack: " +
      JSON.stringify({before,pursuit,after}));
  }
  if (errors.length) throw new Error("Ivy stone transfer browser errors: " + errors.join("; "));
  await page.close();
}

async function checkAIMovementAndCarry() {
  // Survivor 3 must spawn outside wall collision and navigate toward a cipher.
  {
    const { page, errors } = await openMatchAs("hunter");
    const spawn = await page.evaluate(() => {
      const A=ALLY3;
      return {x:A.x,y:A.y,blocked:circleBlocked(A.x,A.y,16)};
    });
    if(spawn.blocked) throw new Error("Survivor 3 spawned inside a wall: "+JSON.stringify(spawn));
    await page.evaluate(() => {
      const A=ALLY3;
      A.hp=2;A.down=false;A.alive=true;A.escaped=false;A.soul=false;A.vaulting=null;A.palletVaulting=null;
      A.ai={mode:"decode",waypoint:null,side:0,sideUntil:0,decision:0,skillCD:0,autoSkillCD:0,stuck:0,lastX:A.x,lastY:A.y,turn:1,avoid:null};
      HN.x=3000;HN.y=1800;HN.soul=false;HN.attack=0;HN.attackRecovery=0;HN.stun=0;
    });
    const beforeS3=await page.evaluate(()=>({x:ALLY3.x,y:ALLY3.y}));
    await page.waitForTimeout(3200);
    const afterS3=await page.evaluate(()=>({x:ALLY3.x,y:ALLY3.y,blocked:circleBlocked(ALLY3.x,ALLY3.y,16),mode:ALLY3.ai?.mode}));
    if(afterS3.blocked||Math.hypot(afterS3.x-beforeS3.x,afterS3.y-beforeS3.y)<35) {
      throw new Error("Survivor 3 did not navigate away from its spawn: "+JSON.stringify({spawn,beforeS3,afterS3}));
    }
    if(errors.length) throw new Error("Survivor 3 runtime errors: "+errors.join("; "));
    await page.close();
  }

  // Hunter player: AI survivors must either travel toward an objective or actively decode.
  {
    const { page, errors } = await openMatchAs("hunter");
    const before = await page.evaluate(() => {
      const A = ALLY2;
      const safe = (x,y) => {
        if (!circleBlocked(x,y,16)) return {x,y};
        for (let r=35;r<=420;r+=35) for (let k=0;k<24;k++) {
          const a=Math.PI*2*k/24,px=Math.max(35,Math.min(M.w-35,x+Math.cos(a)*r)),py=Math.max(35,Math.min(M.h-35,y+Math.sin(a)*r));
          if (!circleBlocked(px,py,16)) return {x:px,y:py};
        }
        return {x:760,y:980};
      };
      const candidates = [[300,300],[300,1500],[1500,300],[1500,1500],[2850,300],[2850,1500]]
        .map(([x,y]) => safe(x,y));
      const nearestTask = p => cps.filter(q => !q.done)
        .sort((a,b) => Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
      const p = candidates.sort((a,b) => Math.hypot(nearestTask(b).x-b.x,nearestTask(b).y-b.y)-
        Math.hypot(nearestTask(a).x-a.x,nearestTask(a).y-a.y))[0];
      A.x=p.x; A.y=p.y; A.sx=p.x; A.sy=p.y; A.hp=2; A.down=false; A.alive=true;
      A.escaped=false; A.carried=false; A.vaulting=null; A.palletVaulting=null; A.palletDropLock=0;
      A.soul=false; A.decodeTarget=null;
      A.ai={mode:"decode",waypoint:null,side:0,sideUntil:0,decision:0,skillCD:0,autoSkillCD:0,
        stuck:0,lastX:A.x,lastY:A.y,turn:1,avoid:null,escapeSide:1,soulTarget:null};
      HN.x=3000; HN.y=1700; HN.soul=false; HN.attack=0; HN.attackRecovery=0; HN.stun=0;
      const q=nearestTask(A);
      return {x:A.x,y:A.y,task:q?{x:q.x,y:q.y,p:q.p||0}:null};
    });
    await page.waitForTimeout(2800);
    const after = await page.evaluate(() => {
      const A=ALLY2,q=cps.filter(z=>!z.done).sort((a,b)=>
        Math.hypot(a.x- A.x,a.y-A.y)-Math.hypot(b.x-A.x,b.y-A.y))[0];
      return {x:A.x,y:A.y,taskProgress:q?.p||0,mode:A.ai?.mode};
    });
    const moved=Math.hypot(after.x-before.x,after.y-before.y);
    if(moved<18 && after.taskProgress<before.task.p+0.2) {
      throw new Error("AI survivor neither navigated nor decoded: "+JSON.stringify({before,after,moved}));
    }
    if(errors.length) throw new Error("AI survivor runtime errors: "+errors.join("; "));
    await page.close();
  }

  // AI survivors must rescue a chaired teammate and keep decoding separate ciphers.
  {
    const { page, errors } = await openMatchAs("survivor");
    await page.evaluate(() => {
      const victim=ALLY2;
      victim.down=true;victim.hp=0;victim.alive=true;victim.escaped=false;victim.carried=false;victim.selfHealing=false;victim.beingHealed=false;
      HN.soul=false;HN.x=victim.x;HN.y=victim.y;
      if(!window.soulHuntTeamState.tryHunterPickup()) throw new Error("Could not pick up AI test victim");
      HN.x=520;HN.y=1080;
      if(!window.soulHuntTeamState.tryHunterSeat()) throw new Error("Could not seat AI test victim");
      HN.x=3000;HN.y=1800;HN.attack=0;HN.attackRecovery=0;HN.stun=0;
      ALLY3.x=800;ALLY3.y=1080;ALLY3.soul=false;ALLY3.down=false;ALLY3.hp=2;ALLY3.alive=true;ALLY3.escaped=false;
      ALLY3.ai={mode:"decode",waypoint:null,side:0,sideUntil:0,decision:0,skillCD:0,autoSkillCD:0,stuck:0,lastX:800,lastY:1080,turn:1,avoid:null};
      ALLY4.x=2800;ALLY4.y=1800;ALLY4.soul=false;ALLY4.down=false;ALLY4.hp=2;ALLY4.alive=true;ALLY4.escaped=false;
      ALLY4.ai={mode:"decode",waypoint:null,side:0,sideUntil:0,decision:0,skillCD:0,autoSkillCD:0,stuck:0,lastX:2800,lastY:1800,turn:1,avoid:null};
      const q=cps.find(z=>z.x===1740&&z.y===900);q.done=false;q.p=0;
      ALLY4.x=q.x;ALLY4.y=q.y;ALLY4.ai.decodeTarget=q;ALLY4.ai.mode="decode";
    });
    await page.waitForTimeout(6200);
    const state=await page.evaluate(()=>{
      const status=window.soulHuntTeamState.getDownStatus(ALLY2);
      const q=cps.find(z=>z.x===1740&&z.y===900);
      return {rescued:!ALLY2.down&&ALLY2.hp===1&&!status,decodeProgress:q?.p||0,ally3Role:ALLY3.role,ally3Mode:ALLY3.ai?.mode};
    });
    if(!state.rescued) throw new Error("AI survivors failed to rescue a chaired teammate: "+JSON.stringify(state));
    if(state.decodeProgress<(state.ally3Role==="prisoner"?1.0:1.2)) throw new Error("AI survivor did not make cipher progress: "+JSON.stringify(state));
    if(errors.length) throw new Error("AI rescue/decode runtime errors: "+errors.join("; "));
    await page.close();
  }

  // Survivor player: CPU hunter must approach the living survivor instead of remaining idle.
  {
    const { page, errors } = await openMatchAs("survivor");
    const before = await page.evaluate(() => {
      [ALLY2,ALLY3,ALLY4].forEach((v,i) => {
        v.alive=true;v.escaped=false;v.down=false;v.hp=2;v.carried=false;
        const far=[[2850,1600],[2850,260],[300,1600]][i];v.x=far[0];v.y=far[1];v.sx=v.x;v.sy=v.y;
      });
      const hp={x:1600,y:900}, sp={x:760,y:980};
      HN.x=hp.x; HN.y=hp.y; HN.soul=false; HN.stun=0; HN.attack=0; HN.attackRecovery=0;
      HN.attackState={phase:"idle",targetId:null,elapsed:0,duration:0,recovery:0,originX:HN.x,originY:HN.y};
      S.x=sp.x; S.y=sp.y; S.sx=sp.x; S.sy=sp.y; S.hp=2; S.down=false; S.alive=true;
      S.escaped=false; S.carried=false; S.vaulting=null; S.palletVaulting=null; S.palletDropLock=0;
      AI.hunter={mode:"approach",waypoint:null,side:0,sideUntil:0,decision:0,skillCD:0,attackCD:0,
        lastX:HN.x,lastY:HN.y,stuck:0,_shNoProgress:0};
      const debug={calls:0,moved:0,resets:0,last:null};
      const originalDecision=window.aiHunterDecision,originalNearest=window.nearestSurvivorToHunter;
      debug.decisions=0;debug.nearestCalls=0;debug.lastVictim=null;
      if(typeof originalDecision==="function")window.aiHunterDecision=function(dt){debug.decisions++;return originalDecision.apply(this,arguments);};
      if(typeof originalNearest==="function")window.nearestSurvivorToHunter=function(){debug.nearestCalls++;const v=originalNearest.apply(this,arguments);debug.lastVictim=v?{id:v.id,alive:v.alive,down:v.down,hp:v.hp,escaped:v.escaped}:null;return v;};
      const originalMove=window.aiMoveSmart;
      window.aiMoveSmart=function(o,target,speed,dt,a){
        const x=o?.x,y=o?.y,result=originalMove.apply(this,arguments);
        if(o===HN){debug.calls++;debug.moved+=Math.hypot(o.x-x,o.y-y);debug.last={before:{x,y},after:{x:o.x,y:o.y},target,speed,dt};}
        return result;
      };
      const originalSanitize=window.sanitizeRuntimeState;
      if(typeof originalSanitize==="function")window.sanitizeRuntimeState=function(){
        const x=HN.x,y=HN.y,result=originalSanitize.apply(this,arguments);
        if(Math.hypot(HN.x-x,HN.y-y)>1)debug.resets++;
        return result;
      };
      window.__aiHunterDebug=debug;
      const live=[S,ALLY2,ALLY3,ALLY4].filter(v=>v&&v.alive!==false&&!v.escaped&&!v.down&&v.hp>0);
      const nearest=live.reduce((best,v)=>Math.hypot(HN.x-v.x,HN.y-v.y)<Math.hypot(HN.x-best.x,HN.y-best.y)?v:best,live[0]);
      return {distance:Math.hypot(HN.x-nearest.x,HN.y-nearest.y),targetId:nearest.id,x:HN.x,y:HN.y};
    });
    const frameCount=await page.evaluate(()=>new Promise(resolve=>{
      let count=0;const start=performance.now();
      const sample=now=>{count++;if(now-start>=2600)resolve(count);else requestAnimationFrame(sample);};
      requestAnimationFrame(sample);
    }));
    const after = await page.evaluate(() => {
      const live=[S,ALLY2,ALLY3,ALLY4].filter(v=>v&&v.alive!==false&&!v.escaped&&!v.down&&v.hp>0);
      const nearest=live.reduce((best,v)=>Math.hypot(HN.x-v.x,HN.y-v.y)<Math.hypot(HN.x-best.x,HN.y-best.y)?v:best,live[0]);
      return {distance:Math.hypot(HN.x-nearest.x,HN.y-nearest.y),targetId:nearest.id,x:HN.x,y:HN.y,mode:AI.hunter?.mode};
    });
    if(before.distance-after.distance<28) {
      const debug=await page.evaluate(()=>({
        hunter:{x:HN.x,y:HN.y,stun:HN.stun,attack:HN.attack,attackRecovery:HN.attackRecovery,
          soul:HN.soul,palletDropLock:HN.palletDropLock,palletVaulting:!!HN.palletVaulting,
          hunterVaulting:!!HN.hunterVaulting,vaulting:!!HN.vaulting,palletBreaking:!!HN.palletBreaking,
          dir:{x:HN.dirX,y:HN.dirY},blocked:circleBlocked(HN.x,HN.y,16),
          attackState:HN.attackState?{phase:HN.attackState.phase,elapsed:HN.attackState.elapsed,duration:HN.attackState.duration,recovery:HN.attackState.recovery,targetId:HN.attackState.targetId}:null,
          directMove:(()=>{const x=HN.x,y=HN.y;window.moveSolid(HN,-1,0,165,.016);return{x:HN.x-x,y:HN.y-y};})()},
        ai:{mode:AI.hunter?.mode,stuck:AI.hunter?.stuck,noProgress:AI.hunter?._shNoProgress,
          navPath:AI.hunter?.nav?.path?.length,navIndex:AI.hunter?.nav?.index,
          navPoint:AI.hunter?.nav?.path?.[AI.hunter?.nav?.index||0],
          navNext:AI.hunter?.nav?.path?.[(AI.hunter?.nav?.index||0)+1],
          navTarget:AI.hunter?.nav?.target,failedUntil:AI.hunter?.nav?.failedUntil},
        hunterExtra:{palletDropLock:HN.palletDropLock,palletVaulting:HN.palletVaulting,palletBreaking:HN.palletBreaking},
        pathProbe:(()=>{const p=AI.hunter?.nav?.path?.[AI.hunter?.nav?.index||0];if(!p)return null;const len=Math.hypot(p.x-HN.x,p.y-HN.y),steps=Math.max(1,Math.ceil(len/3));let clear=true;for(let i=1;i<=steps;i++){const q=i/steps;if(circleBlocked(HN.x+(p.x-HN.x)*q,HN.y+(p.y-HN.y)*q,16)){clear=false;break;}}const pointBlocked=circleBlocked(p.x,p.y,16);const x=HN.x,y=HN.y;window.moveSolid(HN,p.x-x,p.y-y,165,.016);return{point:p,clear,pointBlocked,moved:{x:HN.x-x,y:HN.y-y}};})(),
        loopError:window.__soulHuntLastError||null,drawError:window.__soulHuntLastDrawError||null,
        instrumentation:window.__aiHunterDebug||null,
        role:{playerRole:playerRole,state:state,fourControl:HN.fourControl,fourActive:HN.fourActive},
        target:{x:S.x,y:S.y}
      }));
      throw new Error("AI hunter failed to close distance: "+JSON.stringify({before,after,frameCount,debug}));
    }

    // Reproduce pickup, then require the CPU hunter to carry to a free chair and seat the survivor.
    const pickup = await page.evaluate(() => {
      const initialChair=window.soulHuntTeamState.getHunterChairTarget();
      if(!initialChair) return {picked:false,reason:"no free chair"};
      // Use the match's normal hunter spawn and place the downed survivor beside it.
      // This avoids making the test depend on a chair being surrounded by a walkable point.
      const p={x:1600,y:900};
      HN.x=p.x;HN.y=p.y;HN.soul=false;HN.stun=0;HN.attack=0;HN.attackRecovery=0;
      HN.dirX=1;HN.dirY=0;
      const A=ALLY2;A.alive=true;A.escaped=false;A.down=true;A.hp=0;A.carried=false;
      A.x=p.x+18;A.y=p.y;A.sx=A.x;A.sy=A.y;A.vaulting=null;A.palletVaulting=null;A.palletDropLock=0;
      A.selfHealing=false;A.beingHealed=false;A.healProgress=0;A.struggleProgress=0;
      AI.hunter={mode:"approach",waypoint:null,side:0,sideUntil:0,decision:0,skillCD:0,attackCD:0,
        lastX:HN.x,lastY:HN.y,stuck:0,_shNoProgress:0};
      return {picked:window.soulHuntTeamState.tryHunterPickup(),distance:Math.hypot(initialChair.x-p.x,initialChair.y-p.y)};
    });
    if(!pickup.picked) throw new Error("AI carry test could not pick up the downed survivor: "+JSON.stringify(pickup));
    await page.waitForTimeout(18000);
    const seated=await page.evaluate(()=>({
      carrying:window.soulHuntTeamState.isHunterCarrying(),
      survivors:window.soulHuntTeamState.survivors
    }));
    if(seated.carrying || !seated.survivors.some(v=>v.id==="s2"&&v.chair)) {
      throw new Error("AI hunter did not carry survivor to a chair: "+JSON.stringify({pickup,seated}));
    }
    if(errors.length) throw new Error("AI hunter/carry runtime errors: "+errors.join("; "));
    await page.close();
  }
}


async function checkTrialAIHunterCharacterSync() {
  const hunters = [
    ["flab", "#pickFlab"],
    ["ivy", "#pickIvy"],
    ["marie", "#pickMarie"],
    ["idora", "#pickIdora"]
  ];
  for (const [id, selector] of hunters) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://esm.sh/**", route => route.abort());
    await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
    await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sh-home-menu");
    await page.locator("#sh-menu-demo").evaluate(el => el.click());
    await page.waitForSelector("#hunterSelect");
    await page.locator("#roleSurvivor").evaluate(el => el.click());
    await page.locator("#pickItako").evaluate(el => el.click());
    await page.locator(selector).evaluate(el => el.click());
    await page.waitForFunction(() => state === "play" &&
      playerRole === "survivor" &&
      document.body.classList.contains("survivor-player"), null, { timeout: 8000 });
    // Check again after several game ticks, not only at the instant of launch.
    await page.waitForTimeout(700);
    const result = await page.evaluate(characterId => {
      const runtime = window.SoulHuntCharacterRuntime;
      const scope = runtime?.getScope("hunter", window.__shAIHunterCharacter);
      let aiAbilityTriggered = false;
      if (characterId === "flab") {
        HN.fourActive = false;
        const context = {a:{skillCD:0},target:S,near:500,skillUse:0,handled:false};
        runtime?.dispatchFor("hunter","flab","aiDecision",0.1,context);
        aiAbilityTriggered = context.handled === true && HN.fourActive === true &&
          Array.isArray(HN.fourMoveTargets) && HN.fourMoveTargets.length === 4;
      } else if (characterId === "ivy") {
        HN.soul = false; HN.soulTimer = 0; HN.stones = [];
        const context = {a:{skillCD:0,ivyTransferCD:0},target:S,near:400,skillUse:0,handled:false};
        runtime?.dispatchFor("hunter","ivy","aiDecision",0.1,context);
        aiAbilityTriggered = HN.soul === true && Number(HN.soulTimer) > 0;
      }
      return {
        playerRole,
        state,
        selected: window.__shAIHunterCharacter,
        visual: hunterVisual,
        type: HN.type,
        runtime: runtime?.getActive("hunter")?.id,
        accountCharacter: window.SoulHuntAIAccounts?.getActive()?.find(entry => entry.role === "hunter")?.account?.equipped?.hunterCharacter,
        aiDecisionHooks: scope?.hooks.aiDecision?.size || 0,
        aiCombatHooks: scope?.hooks.aiCombat?.size || 0,
        flabSoulCount: Array.isArray(HN.fourSouls) ? HN.fourSouls.length : 0,
        flabOffsetCount: Array.isArray(HN.fourOffsets) ? HN.fourOffsets.length : 0,
        ivyTrackingSpirit: !!HN.trackingSpirit,
        ivyStonesArray: Array.isArray(HN.stones),
        aiAbilityTriggered,
        aiScriptVersion: [...document.scripts].find(script => script.src.includes("ai-accounts.js"))?.src || ""
      };
    }, id);
    const abilitiesReady = id === "flab"
      ? result.aiDecisionHooks > 0 && result.aiCombatHooks > 0 &&
        result.flabSoulCount === 4 && result.flabOffsetCount === 4
      : id === "ivy"
        ? result.aiCombatHooks > 0 && result.ivyTrackingSpirit && result.ivyStonesArray
        : true;
    if (result.playerRole !== "survivor" || result.state !== "play" ||
        result.selected !== id || result.visual !== id || result.type !== id ||
        result.runtime !== id || result.accountCharacter !== id || !abilitiesReady ||
        ((id === "flab" || id === "ivy") && !result.aiAbilityTriggered) ||
        !result.aiScriptVersion.includes("v=20261230-character-learning-1")) {
      throw new Error("Trial AI hunter character/ability mismatch for " + id + ": " + JSON.stringify(result));
    }
    if (errors.length) throw new Error("Trial AI hunter browser errors for " + id + ": " + errors.join("; "));
    await page.close();
  }
}

async function checkMarieSoldierFanAndDismantle() {
  const { page, errors } = await openMatchAs("survivor");
  await page.evaluate(() => {
    window.startMatch("marie");
    hunterVisual = "marie";
    HN.type = "marie";
    const api = window.__SH_MARIE_ANTOINETTE__;
    S.x = 900; S.y = 900; S.prevX = S.x; S.prevY = S.y;
    S.hp = 2; S.down = false; S.alive = true; S.escaped = false; S.soul = false;
    HN.marie = {
      soldiers: [{ _shMarieSoldier:true, id:901, x:930, y:900, dx:1, dy:0,
        windup:0, cooldown:0, charge:0, chargeLeft:0, chargeHit:false, removeProgress:0, age:0 }],
      placeStock:0, placeCd:999, marchCd:999, rookCd:0, haste:0, nextId:902, rookSelecting:false
    };
    window.SoulHuntCharacterRuntime?.activate("hunter", "marie");
    const probe = {x:700,y:700,dx:1,dy:0};
    const otherPositions = [ALLY2,ALLY3,ALLY4].map(v => ({v,x:v.x,y:v.y}));
    [ALLY2,ALLY3,ALLY4].forEach((v,i) => { v.x=12000+i*100; v.y=12000; });
    S.x=probe.x+60*Math.cos(141*Math.PI/180); S.y=probe.y+60*Math.sin(141*Math.PI/180);
    const outsideTarget = api?.targetFor(probe);
    const outsideDirectionUnchanged = probe.dx===1 && probe.dy===0;
    S.x=probe.x+60*Math.cos(139*Math.PI/180); S.y=probe.y+60*Math.sin(139*Math.PI/180);
    const insideTarget = api?.targetFor(probe)===S;
    const insideDirectionUnchanged = probe.dx===1 && probe.dy===0;
    S.x=900; S.y=900;
    otherPositions.forEach(({v,x,y})=>{v.x=x;v.y=y;});
    window.__shMarieFanChecks = {
      totalAngle: api?.attackSector?.totalAngleDegrees,
      center: api?.inFront({x:0,y:0,dx:1,dy:0},{x:60,y:0}),
      edgeInside: api?.inFront({x:0,y:0,dx:1,dy:0},{x:60*Math.cos(139*Math.PI/180),y:60*Math.sin(139*Math.PI/180)}),
      edgeOutside: api?.inFront({x:0,y:0,dx:1,dy:0},{x:60*Math.cos(141*Math.PI/180),y:60*Math.sin(141*Math.PI/180)}),
      outsideTarget:!!outsideTarget, insideTarget, outsideDirectionUnchanged, insideDirectionUnchanged
    };
  });
  await page.waitForFunction(() => {
    const b = document.getElementById("maDismantle");
    return b && getComputedStyle(b).display !== "none";
  }, null, { timeout: 5000 });
  const fan = await page.evaluate(() => window.__shMarieFanChecks);
  if (fan.totalAngle !== 280 || !fan.center || !fan.edgeInside || fan.edgeOutside ||
      fan.outsideTarget || !fan.insideTarget || !fan.outsideDirectionUnchanged || !fan.insideDirectionUnchanged) {
    throw new Error("Marie soldier fan is not a fixed 280-degree sector: " + JSON.stringify(fan));
  }
  const dismantleBox = await page.locator("#maDismantle").boundingBox();
  if (!dismantleBox) throw new Error("Marie dismantle button has no visible hit area");
  await page.mouse.move(dismantleBox.x + dismantleBox.width / 2, dismantleBox.y + dismantleBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(500);
  const progress = await page.locator("#maDismantleFill").evaluate(el => parseFloat(el.style.width) || 0);
  if (progress <= 0) throw new Error("Marie dismantle progress gauge did not advance while held");
  await page.waitForTimeout(900);
  await page.mouse.up();
  const removed = await page.evaluate(() => HN.marie?.soldiers?.some(s => s.id === 901) === false);
  if (!removed) throw new Error("Marie soldier could not be dismantled after holding the progress button");
  if (errors.length) throw new Error("Marie soldier browser errors: " + errors.join("; "));
  await page.close();
}

async function checkHunterTouchStart() {
  const hunters = [
    ["flab", "#pickFlab", "四魂師 フラバルー"],
    ["ivy", "#pickIvy", "魂葬師 アイヴィ"],
    ["marie", "#pickMarie", "マリー・アントワネット"],
    ["idora", "#pickIdora", "原初の母 イドーラ"]
  ];
  for (const [id, selector, label] of hunters) {
    const page = await browser.newPage({
      viewport: { width: 800, height: 1280 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://esm.sh/**", route => route.abort());
    await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
    await page.route("https://pbepbgnytxekfcldxbhz.supabase.co/**", route => route.abort());
    await page.addInitScript(() => { window.__SH_TEST_SERVER__ = true; });
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sh-home-menu");
    await page.locator("#sh-menu-demo").click();
    await page.waitForSelector("#hunterSelect", { state: "visible" });
    await page.locator("#roleHunter").tap();
    await page.waitForSelector(selector, { state: "visible" });
    const hitTest = await page.locator(selector).evaluate(el => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const target = document.elementFromPoint(x, y);
      const targetCard = target?.closest?.(".hunterChoice[data-hunter-id]");
      return {
        id: el.id, hunterId: el.dataset.hunterId,
        rect: { x: r.x, y: r.y, width: r.width, height: r.height },
        targetId: target?.id || null, targetText: target?.textContent?.trim()?.slice(0, 60) || null,
        targetCardId: targetCard?.id || null, targetHunterId: targetCard?.dataset.hunterId || null
      };
    });
    await page.evaluate(() => {
      window.__testHunterStartCalls = [];
      const original = window.startMatch;
      window.startMatch = function (hunterId) {
        window.__testHunterStartCalls.push(hunterId);
        return original.apply(this, arguments);
      };
    });
    await page.locator(selector).tap();
    await page.waitForFunction(() => {
      const panel = document.getElementById("hunterSelect");
      return document.body.classList.contains("soul-hunt-in-match") &&
        panel && getComputedStyle(panel).display === "none";
    }, null, { timeout: 8000 });
    const roleText = await page.locator("#role").textContent();
    if (!roleText.includes(label)) {
      const trace = await page.evaluate(() => ({
        calls: window.__testHunterStartCalls,
        runtimeHunter: window.SoulHuntCharacterRuntime?.getActive("hunter")?.id,
        role: document.getElementById("role")?.textContent
      }));
      throw new Error(`Touch hunter launch selected the wrong hunter for ${id}: ${JSON.stringify({ roleText, hitTest, trace })}`);
    }
    if (errors.length) throw new Error(`Touch hunter launch browser errors for ${id}: ${errors.join("; ")}`);
    await page.close();
  }
}

try {
  await checkCosmeticsAndQuests();
  await checkTrialAIHunterCharacterSync();
  await checkMarieSoldierFanAndDismantle();
  await checkHunterTouchStart();
  await checkRole("survivor");
  await checkRole("hunter");
  await checkHomeCharacterShop();
  await checkNewSurvivors();
  await checkLegacyCharacterScopes();
  await checkAIMovementAndCarry();
  await checkIdoraMatchIntegration();
  await checkIdoraToLegacyHunterControlRestore();
  await checkIvyStoneTransferChase();
  for (const id of ["traveler", "helper", "magician", "collector", "offense"]) {
    await checkNewCharacterRuntime(id);
  }
  if (failures.length) throw new Error("Browser runtime errors:\\n" + failures.join("\\n"));
  console.log("PASS: home character shop lists, purchases, and equips survivors.");
  console.log("PASS: trial survivor matches preserve all four selected AI hunter characters.");
  console.log("PASS: touch taps start matches for all four hunters.");
  console.log("PASS: survivor and hunter matches start in Chromium.");
  console.log("PASS: both 8-direction personality wheels render all 32 nodes.");
  console.log("PASS: no uncaught browser runtime exceptions.");
  console.log("PASS: five new survivors, 3,508-clue purchase, AI purchases, and match start.");
  console.log("PASS: Idora player/AI match integration, walls, control switching, and follower attack.");
  console.log("PASS: each new survivor starts a match and activates its ability/status without browser errors.");
} finally {
  await browser.close();
}
