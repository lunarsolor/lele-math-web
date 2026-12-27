"""
Generate multi-character Edge TTS MP3 clips for Lesson 01:
《星光苹果园的十格木箱》 (Lele + young Gauss + narrator).

Reuses the Topic_boy_edu voice family:
- narrator: zh-CN-XiaoxiaoNeural (-4%, +0Hz)
- lele:     zh-CN-YunxiaNeural (+2%, +4Hz)
- gauss:    zh-CN-YunxiNeural (-2%, +6Hz)
"""
import asyncio
import subprocess
from pathlib import Path
from typing import Dict, List, Tuple

import edge_tts

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "audio" / "lesson01"
TMP_DIR = Path("/tmp/lele_math_tts_raw")

VOICE_MAP: Dict[str, Tuple[str, str, str]] = {
    "narrator": ("zh-CN-XiaoxiaoNeural", "-4%", "+0Hz"),
    "lele": ("zh-CN-YunxiaNeural", "+2%", "+4Hz"),
    "gauss": ("zh-CN-YunxiNeural", "-2%", "+6Hz"),
}
FALLBACK_VOICE = ("zh-CN-XiaoxiaoNeural", "-2%", "+0Hz")

CLIPS: List[Tuple[str, str, str]] = [
    # Story pages (5 pages x 2 lines)
    ("story_1a", "narrator", "乐乐穿过时光门，来到了德国的星光苹果园。"),
    ("story_1b", "lele", "哇，满树都是红通通的星光苹果！可是木箱空空的，要怎么装呀？"),
    ("story_2a", "gauss", "你好乐乐！我是九岁的高斯哥哥。快看，每个木箱刚好能装十个苹果！"),
    ("story_2b", "lele", "装满十个就发光啦！高斯哥哥，你怎么算得这么快呀？"),
    ("story_3a", "gauss", "上次在教室，老师让大家从一加到一百。别人都在一个一个慢慢加。"),
    ("story_3b", "gauss", "我让一和一百手拉手，二和九十九手拉手，每对都是一百零一，一下就算完啦！"),
    ("story_4a", "gauss", "装苹果也一样！不用一个一个数，把散开的苹果拉手凑成十！"),
    ("story_4b", "lele", "原来如此！九个苹果加上一个就是十个！多出来的放箱子旁边！"),
    ("story_5a", "narrator", "只要装满一个十格木箱，就会叮咚发光，自动绑上金色丝带！"),
    ("story_5b", "lele", "太棒啦！我想亲手试试凑十魔法，帮高斯哥哥装苹果！"),
    # Lab rounds
    ("lab_intro", "gauss", "点一点或拖动苹果，先把十格木箱装满吧！"),
    ("lab_9_4_prompt", "gauss", "箱子里有九个苹果，盘子里有四个。需要几个才能装满十格箱呢？"),
    ("lab_9_4_done", "lele", "叮咚！满十打包啦！把四拆成一和三，九加一等于十，十加三等于十三！"),
    ("lab_8_5_prompt", "gauss", "这回箱子里有八个苹果，盘子里有五个。快帮它们凑成十吧！"),
    ("lab_8_5_done", "gauss", "太厉害啦！把五拆成二和三，八加二等于十，十加三等于十三！"),
    # Quiz Q1-Q5 (prompt / hint / 10s explain)
    ("q1_prompt", "gauss", "数一数十格木箱里还空着几格？八的凑十好朋友是几呀？"),
    ("q1_hint", "gauss", "再数数右边空着的小格子哦，八和几手拉手凑成十呢？"),
    ("q1_explain", "gauss", "箱子里有八个苹果，还空着两格。所以二八手拉手，八加二等于十！"),
    ("q2_prompt", "gauss", "先装满十格木箱，再算一算，九加三等于几？"),
    ("q2_hint", "gauss", "把三拆成一和二，箱子外面还剩两个苹果哦！"),
    ("q2_explain", "gauss", "把三拆成一和二，九和一凑成一箱十，再加上剩下的二，等于十二！"),
    ("q3_prompt", "gauss", "算八加六的时候，八需要几个才能凑成十？要把六拆成哪两个数呢？"),
    ("q3_hint", "gauss", "想一想八的凑十好朋友是谁？先把它分给八吧！"),
    ("q3_explain", "gauss", "八的好朋友是二，所以把六拆成二和四。八加二等于十，十加四等于十四！"),
    ("q4_prompt", "gauss", "左边七个苹果，右边五个苹果，哪一张魔法算式卡片把它们凑成十啦？"),
    ("q4_hint", "gauss", "七需要三才能凑成十哦，找找先算七加三等于十的卡片吧！"),
    ("q4_explain", "gauss", "七的好朋友是三，把五拆成三和二。七加三等于十，十加二等于十二！"),
    ("q5_prompt", "gauss", "最后一关大挑战！先帮七个苹果装满十格箱，再选出七加六等于几？"),
    ("q5_hint", "gauss", "七和三凑成十，六个苹果拿走三个后还剩几个呢？"),
    ("q5_explain", "gauss", "把六拆成三和三，七加三凑成一箱十，再加上剩下的三，等于十三！"),
    # Shared praise clips
    ("praise_1", "lele", "答对啦！你真棒！"),
    ("praise_2", "gauss", "太聪明了，凑十魔法成功！"),
    ("praise_3", "lele", "哇，一百分！继续闯关吧！"),
    # Recap song and medal
    (
        "recap_song",
        "narrator",
        "一九一九好朋友，二八二八手拉手，三七三七真亲密，四六四六一起走，五五凑成一双手！看大数，拆小数，凑成十，算得数！",
    ),
    ("recap_medal", "gauss", "恭喜你通关啦！你和乐乐一起学会了凑十魔法，点亮了小小高斯魔法师勋章！"),
]


async def synth_one(clip_id: str, speaker: str, text: str, sem: asyncio.Semaphore) -> None:
    voice, rate, pitch = VOICE_MAP.get(speaker, FALLBACK_VOICE)
    raw_mp3 = TMP_DIR / f"{clip_id}.mp3"
    out_mp3 = OUT_DIR / f"{clip_id}.mp3"
    async with sem:
        for attempt in range(5):
            v, r, p = (voice, rate, pitch) if attempt < 3 else FALLBACK_VOICE
            try:
                comm = edge_tts.Communicate(text=text, voice=v, rate=r, pitch=p)
                await comm.save(str(raw_mp3))
                if raw_mp3.exists() and raw_mp3.stat().st_size > 800:
                    break
            except Exception as e:
                if attempt == 4:
                    raise RuntimeError(f"TTS failed for {clip_id} ({v}): {e}") from e
                await asyncio.sleep(1.0 * (attempt + 1))

    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(raw_mp3),
            "-af", (
                "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB,"
                "areverse,"
                "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,"
                "areverse,"
                "loudnorm=I=-16:TP=-1.5:LRA=11"
            ),
            "-ar", "24000", "-ac", "1", "-b:a", "48k",
            str(out_mp3),
        ],
        check=True,
    )
    print(f"OK {out_mp3.name} ({out_mp3.stat().st_size} bytes)")


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(4)
    await asyncio.gather(*[synth_one(cid, spk, txt, sem) for cid, spk, txt in CLIPS])
    print(f"Generated {len(CLIPS)} clips in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
