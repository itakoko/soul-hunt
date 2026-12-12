#!/usr/bin/env python3
"""Validate every inline JavaScript block in SOUL HUNT's single-page app."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import sys

class ScriptCollector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.current = None
        self.blocks = []
    def handle_starttag(self, tag, attrs):
        if tag.lower() != "script":
            return
        attrs = dict(attrs)
        script_type = (attrs.get("type") or "text/javascript").lower()
        if "src" in attrs or script_type in {
            "application/json", "application/ld+json", "importmap",
            "speculationrules"
        }:
            self.current = None
            return
        self.current = []
    def handle_data(self, data):
        if self.current is not None:
            self.current.append(data)
    def handle_endtag(self, tag):
        if tag.lower() == "script" and self.current is not None:
            body = "".join(self.current)
            if body.strip():
                self.blocks.append(body)
            self.current = None

def main():
    source = Path("index.html").read_text(encoding="utf-8")
    parser = ScriptCollector()
    parser.feed(source)
    if len(parser.blocks) < 10:
        raise SystemExit(f"Expected many inline scripts; found only {len(parser.blocks)}")
    with tempfile.TemporaryDirectory() as tmp:
        for i, body in enumerate(parser.blocks, 1):
            path = Path(tmp) / f"inline-{i:02d}.js"
            path.write_text(body, encoding="utf-8")
            result = subprocess.run(
                ["node", "--check", str(path)],
                text=True, capture_output=True
            )
            if result.returncode:
                print(f"JavaScript syntax error in inline script #{i}:")
                print(result.stdout)
                print(result.stderr)
                return result.returncode
    external = Path("survivor-characters-v1.js")
    if not external.is_file():
        raise SystemExit("Missing survivor-characters-v1.js")
    external_check = subprocess.run(
        ["node", "--check", str(external)],
        text=True, capture_output=True
    )
    if external_check.returncode:
        print("JavaScript syntax error in survivor-characters-v1.js:")
        print(external_check.stdout)
        print(external_check.stderr)
        return external_check.returncode
    hunter_module = Path("hunter-characters-v1.js")
    if not hunter_module.is_file():
        raise SystemExit("Missing hunter-characters-v1.js")
    hunter_check = subprocess.run(
        ["node", "--check", str(hunter_module)],
        text=True, capture_output=True
    )
    if hunter_check.returncode:
        print("JavaScript syntax error in hunter-characters-v1.js:")
        print(hunter_check.stdout)
        print(hunter_check.stderr)
        return hunter_check.returncode
    hunter_source = hunter_module.read_text(encoding="utf-8")
    hunter_contracts = [
        "buy_soul_hunt_hunter_character",
        "equip_soul_hunt_hunter_character",
        "owned_hunter_characters",
        "PRICE=4508",
        "sh-hunter-shop-section",
    ]
    missing_hunter = [item for item in hunter_contracts if item not in hunter_source]
    if missing_hunter:
        raise SystemExit("Missing hunter ownership contracts: " + ", ".join(missing_hunter))
    idora_migration = Path("supabase/migrations/20261213000000_soul_hunt_hunter_character_ownership.sql")
    if not idora_migration.is_file():
        raise SystemExit("Missing Idora hunter ownership migration")
    migration_source = idora_migration.read_text(encoding="utf-8")
    for item in ("owned_hunter_characters", "buy_soul_hunt_hunter_character", "4508", "auth.uid()"):
        if item not in migration_source:
            raise SystemExit("Missing Idora database migration contract: " + item)
    idora = Path("idora.js")
    if not idora.is_file():
        raise SystemExit("Missing idora.js")
    idora_check = subprocess.run(
        ["node", "--check", str(idora)],
        text=True, capture_output=True
    )
    if idora_check.returncode:
        print("JavaScript syntax error in idora.js:")
        print(idora_check.stdout)
        print(idora_check.stderr)
        return idora_check.returncode
    idora_integration = Path("idora-integration.js")
    if not idora_integration.is_file():
        raise SystemExit("Missing idora-integration.js")
    integration_check = subprocess.run(
        ["node", "--check", str(idora_integration)],
        text=True, capture_output=True
    )
    if integration_check.returncode:
        print("JavaScript syntax error in idora-integration.js:")
        print(integration_check.stdout)
        print(integration_check.stderr)
        return integration_check.returncode
    integration_source = idora_integration.read_text(encoding="utf-8")
    idora_layout_contracts = ["hunter:idora", "idoraIds", "idoraAttack", "idoraConvey", "idoraParasite", "idoraSymbolAction"]
    missing_layout = [item for item in idora_layout_contracts if item not in source]
    if missing_layout:
        raise SystemExit("Missing Idora control-layout contracts: " + ", ".join(missing_layout))
    integration_contracts = [
        "function beginMatch",
        "function aiDecision",
        "function attackControlled",
        "function showFollowers",
        "function showHosts",
        "function updateHostAnchors",
        "function followActors",
        "function symbolAction",
        "wallBlocksPoint",
        "root.__SH_IDORA_INTEGRATION__",
    ]
    missing_integration = [item for item in integration_contracts if item not in integration_source]
    if missing_integration:
        raise SystemExit("Missing Idora integration contracts: " + ", ".join(missing_integration))
    idora_source = idora.read_text(encoding="utf-8")
    idora_contracts = [
        "clueCost: 4508",
        "attackRange: 60",
        "attackRecovery: 2.2",
        "function createParasite",
        "function switchControl",
        "function canControl",
        "function updateFollowerModes",
        "function wallBlocksPoint",
        "function removalSeconds",
    ]
    missing_idora = [item for item in idora_contracts if item not in idora_source]
    if missing_idora:
        raise SystemExit("Missing Idora subsystem contracts: " + ", ".join(missing_idora))

    new_character_contracts = [
        "traveler:{name:'旅人'",
        "helper:{name:'灯守",
        "magician:{name:'マジシャン'",
        "collector:{name:'集め人'",
        "offense:{name:'オフェンス'",
        "PRICE=3508",
        "award_soul_hunt_clues",
        "buy_soul_hunt_survivor_character",
        "rescueCarriedByTackle",
        "updateAIPassives",
        "survivor_launch_20261210",
        "drawNewCharacter",
        "playerRole==='survivor'?survivorVisual:(v&&IDS.includes(v.role)?v.role:null)",
        "救助恐怖を無効化！",
    ]
    missing_new = [item for item in new_character_contracts if item not in external.read_text(encoding="utf-8")]
    if missing_new:
        raise SystemExit("Missing survivor character contracts: " + ", ".join(missing_new))
    migrations = [
        "supabase/migrations/20261210053555_soul_hunt_survivor_clue_accounts_and_launch_grant.sql",
        "supabase/migrations/20261210053814_soul_hunt_clue_reward_rpc.sql",
        "supabase/migrations/20261210060646_soul_hunt_clue_reward_limits_and_idempotency.sql",
        "supabase/migrations/20261210061718_soul_hunt_ai_equip_purchased_survivor_characters.sql",
    ]
    missing_migrations = [path for path in migrations if not Path(path).is_file()]
    if missing_migrations:
        raise SystemExit("Missing tracked Supabase migrations: " + ", ".join(missing_migrations))
    directions = ["up", "ur", "right", "dr", "down", "dl", "left", "ul"]
    for side in ("survivor", "hunter"):
        if f"{side}:[" not in source:
            raise SystemExit(f"Missing {side} personality definition")
    missing = [direction for direction in directions if f"['{direction}'" not in source]
    if missing:
        raise SystemExit("Missing cardinal/diagonal direction definitions: " + ", ".join(missing))
    required = [
        "soul-hunt-cardinal-final-talents-v2",
        "soul-hunt-personality-direction-markers-v1",
        "__shGetPersonalityRank",
        "__shHasPersonalityFinal",
        "soul-hunt-arrogance-presence-v1",
        "soul-hunt-ai-updater-bridge-v1",
        "window.__shUpdateSecondSurvivorAIImpl=updateSecondSurvivorAI",
        "AI.hunter",
        "aiHunter.aiPersonalityBuild||aiHunter.profile?.personalityBuild",
        "soul-hunt-current-identityv-talents-v1",
        "_shTippingPointNextAt",
        "_shAftereffectMultiplier",
        "say('傷弓之鳥：近くのサバイバーを'+Math.round(revealMs/1000)+'秒間表示')",
        "survivor:left_2",
        "survivor:left_1",
        "updateMutualSupport",
        "updateStreetSweeper",
        "finishAttachment",
        "一蓮托生：",
        "愛着効果：",
        "掃除屋：",
        "actor._shWellEarnedShieldUntil=performance.now()+shieldMs",
        "const shieldMs=[0,4000,5000,6000][rank]||4000",
        "Number(v.healProgress)*.50",
        "const r=rank('left_2'),meters=[0,32,56,80][r]||0",
        "now()-started<40000",
        "const reduction=[0,.04,.08,.12]",
        "toward&&!targetChased",
        "if(machines.length===3)",
        "soul-hunt-missing-identityv-talents-v1",
        "_shRevealedToSurvivorsUntil",
        "const immunityMs=[0,60000,50000,40000][herdRank]||60000",
        "const revealMs=[0,3000,4000,5000][herdRank]||3000",
        "const activeMs=[0,60000,90000,120000][r]||60000",
        "const cooldownMs=[0,45000,37500,30000][r]||45000",
        "_shNostalgicMultiplier=[0,1.04,1.07,1.10]",
        "_shDistractionNextAt=t+15000",
        "const dropBonus=[0,.12,.09,.06]",
        "const manualStruggleRate=([1,.75,.50,.25][giantClawRank]||1)*offenseResistance",
        "const passiveStruggleRate=([1,.95,.90,.85][giantClawRank]||1)*offenseResistance",
        "const eliminated=[S,ALLY2,ALLY3,ALLY4]",
        "巨大ペンチ",
        "懐旧癖",
        "ディストラクション",
        "群れの行動",
    ]
    # Prevent duplicate survivor talent keys from silently overwriting descriptions.
    details_start = source.find("function talentDetails(side,id){")
    hunter_details = source.find("const H={", details_start)
    if details_start < 0 or hunter_details < 0:
        raise SystemExit("Missing survivor talent detail table")
    survivor_details = source[details_start:hunter_details]
    for key in ("down_1", "down_2"):
        if survivor_details.count(key + ":") != 1:
            raise SystemExit(f"Duplicate or missing survivor talent detail key: {key}")

    absent = [item for item in required if item not in source]
    if absent:
        raise SystemExit("Missing personality systems: " + ", ".join(absent))
    print(f"PASS: {len(parser.blocks)} inline JavaScript blocks parsed successfully.")
    print("PASS: Idora integration, hunter ownership, button layout, and database migration contracts detected.")
    print("PASS: survivor/hunter eight-direction personality systems detected.")
    print("PASS: final-talent, rank lookup, direction HUD, and Arrogance systems detected.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
