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
        "傷弓之鳥：近くのサバイバーを4秒間表示",
        "updateMutualSupport",
        "updateStreetSweeper",
        "finishAttachment",
        "一蓮托生：",
        "愛着効果：",
        "掃除屋：",
        "actor._shWellEarnedSpeedUntil=performance.now()+4000",
        "wellEarned=o&&Number(o._shWellEarnedSpeedUntil)>performance.now()?1.25:1",
        "Number(v.healProgress)*.50",
        "const r=rank('left_2'),meters=[0,32,56,80][r]||0",
        "now()-started<40000",
        "const reduction=[0,.04,.08,.12]",
        "toward&&!targetChased",
        "if(machines.length===3)",
        "soul-hunt-missing-identityv-talents-v1",
        "_shRevealedToSurvivorsUntil",
        "_shHerdBehaviorImmuneUntil=t+45000",
        "_shNostalgicMultiplier=[0,1.04,1.07,1.10]",
        "_shDistractionNextAt=t+15000",
        "const dropBonus=[0,.12,.09,.06]",
        "const manualStruggleRate=[1,.75,.50,.25]",
        "const passiveStruggleRate=[1,.95,.90,.85]",
        "const manualStruggleRate=[1,.75,.50,.25]",
        "const passiveStruggleRate=[1,.95,.90,.85]",
        "const eliminated=[S,ALLY2,ALLY3,ALLY4]",
        "巨大ペンチ",
        "懐旧癖",
        "ディストラクション",
        "群れの行動",
    ]
    absent = [item for item in required if item not in source]
    if absent:
        raise SystemExit("Missing personality systems: " + ", ".join(absent))
    print(f"PASS: {len(parser.blocks)} inline JavaScript blocks parsed successfully.")
    print("PASS: survivor/hunter eight-direction personality systems detected.")
    print("PASS: final-talent, rank lookup, direction HUD, and Arrogance systems detected.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
