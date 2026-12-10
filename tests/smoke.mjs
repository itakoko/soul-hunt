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
    await page.evaluate(() => {
      // Isolate the duration/cancel check from the randomly generated map.
      // The separate wall-impact test below restores and exercises real obstacles.
      window.__offenseTestWalls=walls.slice();
      window.__offenseTestBoards=boards.slice();
      window.__offenseTestCircleBlocked=circleBlocked;
      window.__offenseTestMapWidth=M.w;
      window.__offenseTestPlayerPosition={x:S.x,y:S.y};
      walls.length=0; boards.length=0;
      // Isolate the timer/cancel behavior from every generated collision shape
      // and the map boundary. The real wall/boundary collision checks run below.
      window.circleBlocked=()=>false;
      M.w=10000;
      // Keep the hunter far away so this duration-only test cannot turn into
      // an accidental successful tackle when the test map dimensions change.
      HN.x=1000; HN.y=1000; HN.soul=false; HN.stun=0; HN.shOffenseKnockback=null;
      S.x=5000; S.y=M.h/2; S.faceX=1; S.faceY=0; input.x=1; input.y=0;
    });
    await page.locator("#skill").evaluate(el => el.click());
    // Wait for a meaningful amount of in-game ball drain instead of assuming
    // wall-clock time maps 1:1 to simulation time in the browser smoke runner.
    await page.waitForFunction(() => S.shBall <= 75 || S.shBallDash === 0, {timeout:12000});
    const dash = await page.evaluate(() => ({
      active:S.shBallDash>0,ball:S.shBall,x:S.x,y:S.y,distance:S.shBallDistance,
      cooldown:S.shBallCD,hitStun:S.hitStun,map:{w:M.w,h:M.h},
      hunter:{x:HN.x,y:HN.y,soul:HN.soul},
      blocked:circleBlocked(S.x,S.y,16,S)
    }));
    await page.evaluate(() => {
      walls.splice(0,walls.length,...window.__offenseTestWalls);
      boards.splice(0,boards.length,...window.__offenseTestBoards);
      window.circleBlocked=window.__offenseTestCircleBlocked;
      M.w=window.__offenseTestMapWidth;
      S.x=window.__offenseTestPlayerPosition.x;
      S.y=window.__offenseTestPlayerPosition.y;
    });
    if (!dash.active || dash.ball > 75 || dash.ball <= 0) {
      throw new Error("Offense tackle ended before expected ball drain: " + JSON.stringify(dash));
    }
    await page.evaluate(() => { input.x=0; input.y=0; });
    const cancelLabel = await page.locator("#skill").innerText();
    if (!cancelLabel.includes("中止")) throw new Error("Offense cancel control is not shown during tackle: " + cancelLabel);
    await page.locator("#skill").evaluate(el => el.click());
    await page.waitForFunction(() => S.shBallDash === 0);
    const canceled = await page.evaluate(() => ({active:S.shBallDash>0,cooldown:S.shBallCD}));
    if (canceled.active || canceled.cooldown < 4.9) {
      throw new Error("Offense tackle button did not cancel the dash: " + JSON.stringify(canceled));
    }

    const lane = await page.evaluate(() => {
      for (let y=100; y<M.h-100; y+=35) {
        for (let x0=100; x0<M.w-260; x0+=35) {
          let clear=true;
          for (let px=x0; px<=x0+240; px+=4) {
            if (circleBlocked(px,y,18)) { clear=false; break; }
          }
          if (clear) return {x:x0,y};
        }
      }
      return null;
    });
    if (!lane) throw new Error("Could not find a clear test lane for offense knockback.");
    await page.evaluate(p => {
      S.x=p.x; S.y=p.y; S.shBall=100; S.shBallCD=0; S.shBallDash=1; S.shBallDistance=0;
      S.shBallDir={x:1,y:0}; S.shBallSteer=null; S.faceX=1; S.faceY=0;
      HN.x=p.x+80; HN.y=p.y; HN.soul=false; HN.stun=0; HN.shOffenseKnockback=null;
      input.x=0; input.y=0;
    }, lane);
    await page.waitForFunction(() => !!HN.shOffenseKnockback, {timeout:5000});
    await page.waitForFunction(() => {
      const k=HN.shOffenseKnockback;
      if (!k) return false;
      const current=k.soul?HN.sx:HN.x;
      return Math.abs(current-k.startX)>1 && Math.abs(current-k.targetX)>2;
    }, {timeout:2000});
    const inMotion = await page.evaluate(() => {
      const k=HN.shOffenseKnockback;
      return {x:k.soul?HN.sx:HN.x,startX:k.startX,targetX:k.targetX};
    });
    if (!(inMotion.x > inMotion.startX+1 && inMotion.x < inMotion.targetX-1)) {
      throw new Error("Hunter knockback appears to teleport instead of moving continuously: " + JSON.stringify(inMotion));
    }
    await page.waitForFunction(() => !HN.shOffenseKnockback, {timeout:2500});
    const finalKnockback = await page.evaluate(() => ({x:HN.x,stun:HN.stun}));
    if (finalKnockback.x <= lane.x+80+10 || finalKnockback.x > lane.x+80+60) {
      throw new Error("Hunter did not finish at the expected pushed-back position: " + JSON.stringify({lane,finalKnockback}));
    }

    const wallStart = await page.evaluate(() => {
      for (const w of walls) {
        const y=w.y+w.h/2,x=w.x-27;
        if (x>20 && y>20 && y<M.h-20 && !circleBlocked(x,y,16) && circleBlocked(x+12,y,16)) return {x,y};
      }
      return null;
    });
    if (!wallStart) throw new Error("Could not find a wall edge for offense collision test.");
    await page.evaluate(p => {
      S.x=p.x; S.y=p.y; S.shBall=100; S.shBallCD=0; S.shBallDash=1; S.shBallDistance=0;
      S.shBallDir={x:1,y:0}; S.shBallSteer=null; S.hitStun=0;
    }, wallStart);
    await page.waitForTimeout(500);
    const wallStop = await page.evaluate(() => ({active:S.shBallDash>0,x:S.x,stun:S.hitStun}));
    if (wallStop.active || wallStop.stun<=0 || wallStop.x>wallStart.x+11) {
      throw new Error("Offense tackle did not stop and recoil at a wall: " + JSON.stringify({wallStart,wallStop}));
    }
  }
  if (errors.length) throw new Error(id + " runtime browser errors: " + errors.join("; "));
  await page.close();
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

async function checkAIMovementAndCarry() {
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

try {
  await checkRole("survivor");
  await checkRole("hunter");
  await checkNewSurvivors();
  await checkAIMovementAndCarry();
  for (const id of ["traveler", "helper", "magician", "collector", "offense"]) {
    await checkNewCharacterRuntime(id);
  }
  if (failures.length) throw new Error("Browser runtime errors:\\n" + failures.join("\\n"));
  console.log("PASS: survivor and hunter matches start in Chromium.");
  console.log("PASS: both 8-direction personality wheels render all 32 nodes.");
  console.log("PASS: no uncaught browser runtime exceptions.");
  console.log("PASS: five new survivors, 3,508-clue purchase, AI purchases, and match start.");
  console.log("PASS: each new survivor starts a match and activates its ability/status without browser errors.");
} finally {
  await browser.close();
}
