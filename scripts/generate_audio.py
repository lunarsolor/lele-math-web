"""
Generate multi-character Edge TTS MP3 clips for:
- lesson_zero: 《神奇的数字 0：空篮子的超能力》 (Lele + Duoduo + Brahmagupta + narrator)
- lesson01:    《星光苹果园的十格木箱》 (Lele + Duoduo + Gauss from Germany + narrator)
               (Updated: removed 1..100 story, added Duoduo, Gauss introduced simply.)

Voices:
- narrator: zh-CN-XiaoxiaoNeural (-4%, +0Hz)
- lele:     zh-CN-YunxiaNeural (+2%, +4Hz)
- duoduo:   zh-CN-XiaoyiNeural (+2%, +4Hz)
- gauss:    zh-CN-YunxiNeural (-2%, +6Hz)
- brahma:   zh-CN-YunjianNeural (-10%, -6Hz)
"""
import asyncio
import subprocess
from pathlib import Path
from typing import Dict, List, Tuple

import edge_tts

AUDIO_ROOT = Path(__file__).resolve().parent.parent / "public" / "audio"
TMP_DIR = Path("/tmp/lele_math_tts_v2")

VOICE_MAP: Dict[str, Tuple[str, str, str]] = {
    "narrator": ("zh-CN-XiaoxiaoNeural", "-4%", "+0Hz"),
    "lele": ("zh-CN-YunxiaNeural", "+2%", "+4Hz"),
    "duoduo": ("zh-CN-XiaoyiNeural", "+2%", "+4Hz"),
    "gauss": ("zh-CN-YunxiNeural", "-2%", "+6Hz"),
    "brahma": ("zh-CN-YunjianNeural", "-10%", "-6Hz"),
}
FALLBACK_VOICE = ("zh-CN-XiaoxiaoNeural", "-2%", "+0Hz")

LESSON_ZERO_CLIPS: List[Tuple[str, str, str]] = [
    # 5-page story
    ("story_1a", "narrator", "乐乐和朵朵穿过时光门，来到了阳光灿烂的古老星光市集。"),
    ("story_1b", "duoduo", "哇，桌上有好多竹篮子！可是芒果被吃光啦，空空的怎么写呢？"),
    ("story_2a", "brahma", "欢迎你们！我是古印度数学家婆罗摩笈多爷爷。看，我在沙盘上画一个圆圆的零！"),
    ("story_2b", "lele", "圆圆的好像一个小太阳！原来空空的、一个也没有，就叫做零呀！"),
    ("story_3a", "lele", "爷爷，我发现尺子和起跑线的最开头，也有一个圆圆的零！"),
    ("story_3b", "brahma", "说得太好啦！零不光表示没有，还是每次跑步和冒险出发的起点呢！"),
    ("story_4a", "brahma", "零还有两个超级魔法！加上零，数字一点不变；可要是站在数字一右边，一秒就变成十！"),
    ("story_4b", "duoduo", "哇！一变成十，变大好多倍呀！零真是一个神奇的小魔术师！"),
    ("story_5a", "narrator", "听到这里，乐乐和朵朵开心得跳了起来。"),
    ("story_5b", "duoduo", "我们也想去零的魔法实验台，亲手变出空篮子和数字十！"),
    # 2 interactive lab rounds
    ("lab_empty_prompt", "brahma", "点一点篮子里的星光果，一颗一颗收起来，看看最后剩下几个吧！"),
    ("lab_empty_done", "duoduo", "哇！三、二、一、零！果子收光光，空篮子就是圆圆的零！"),
    ("lab_ten_prompt", "brahma", "快把发光的数字零，放到数字一的右边，看看会发生什么魔法！"),
    ("lab_ten_done", "lele", "轰隆隆，大变身！零站在右边，一瞬间变成了十！"),
    # 5 quiz items (prompt / hint / explain)
    ("q1_prompt", "brahma", "找一找，哪一个竹篮子里装着零颗星光果呢？"),
    ("q1_hint", "duoduo", "零就是空空的、一颗果子也没有哦，再睁大眼睛找找吧！"),
    ("q1_explain", "brahma", "空空的篮子里一颗果子也没有，所以用圆圆的零来表示！"),
    ("q2_prompt", "brahma", "小青蛙准备在荷叶起跑线上跳远啦！最开头的起点数字是几呢？"),
    ("q2_hint", "lele", "还没开始往前跳呢，最左边的起跑点数字是圆圆的谁呀？"),
    ("q2_explain", "brahma", "在起跑线和尺子的最开头，都要从起点零开始出发哦！"),
    ("q3_prompt", "brahma", "盘子里有四颗草莓，又放了零颗。现在一共有几颗草莓呢？"),
    ("q3_hint", "duoduo", "零有隐身魔法哦，四颗草莓加上零颗，一点也没有变多也没有变少！"),
    ("q3_explain", "brahma", "任何数加上零都还是它自己，所以四加零等于四！"),
    ("q4_prompt", "brahma", "盘子里有三颗果子，乐乐和朵朵吃掉了三颗。现在还剩几颗呢？"),
    ("q4_hint", "lele", "本来有三颗，全部吃光光啦，空盘子应该用哪个数字表示呢？"),
    ("q4_explain", "brahma", "三颗果子吃掉三颗，一颗不剩变空盘子，所以三减三等于零！"),
    ("q5_prompt", "brahma", "把发光的零放在数字二的右边，二会变身成哪个更大的数字呢？"),
    ("q5_hint", "duoduo", "零站在右边会发动变身魔法！二和零排在一起读作什么呢？"),
    ("q5_explain", "brahma", "零站在数字二的右边，一秒就帮它变身成了二十！"),
    # Shared praise clips (Lele, Duoduo, Brahmagupta)
    ("praise_lele", "lele", "答对啦！你真棒！"),
    ("praise_duoduo", "duoduo", "太厉害啦，找到小魔法了！"),
    ("praise_brahma", "brahma", "真聪明！你已经懂了零的秘密！"),
    # Song and Medal
    (
        "recap_song",
        "narrator",
        "圆圆的零蛋本领大，空空篮子全靠它。起跑线头从零数，加零减零不变啦。站到右边施魔法，一变十呀二变二十啦！",
    ),
    ("recap_medal", "brahma", "恭喜你和乐乐、朵朵通关啦！你点亮了神奇数字零的魔法师勋章！"),
]

# Updated Lesson 01 (now Lesson 5): removed 1..100 story, added Duoduo, Gauss introduced simply
LESSON_01_CLIPS: List[Tuple[str, str, str]] = [
    # 4-page concise story
    ("story_1a", "narrator", "乐乐和朵朵穿过时光门，来到了阳光满满的德国星光苹果园。"),
    ("story_1b", "duoduo", "哇，好多红彤彤的大苹果呀！我们要怎么把它们装进木箱呢？"),
    ("story_2a", "gauss", "你好，乐乐和朵朵！我是来自德国的数学家高斯哥哥。"),
    ("story_2b", "lele", "高斯哥哥好！这个木箱里面有一排一排的十个小格子呀！"),
    ("story_3a", "gauss", "对啦！这个叫十格木箱。不用一个一个数，把散开的苹果拉手凑成十！"),
    ("story_3b", "duoduo", "真聪明！九个苹果加上一个就是十个，多出来的放在箱子旁边！"),
    ("story_4a", "narrator", "只要装满一个十格木箱，就会叮咚发光，自动绑上金色丝带！"),
    ("story_4b", "lele", "太棒啦！我和朵朵要亲手试试凑十魔法，帮高斯哥哥装苹果！"),
    # Lab rounds
    ("lab_intro", "gauss", "点一点或拖动苹果，先把十格木箱装满吧！"),
    ("lab_9_4_prompt", "gauss", "箱子里有九个苹果，盘子里有四个。需要几个才能装满十格箱呢？"),
    ("lab_9_4_done", "lele", "叮咚！满十打包啦！把四拆成一和三，九加一等于十，十加三等于十三！"),
    ("lab_8_5_prompt", "gauss", "这回箱子里有八个苹果，盘子里有五个。快帮它们凑成十吧！"),
    ("lab_8_5_done", "gauss", "太厉害啦！把五拆成二和三，八加二等于十，十加三等于十三！"),
    # Quiz Q1-Q5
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
    # Shared praise clips (Lele, Gauss, Duoduo)
    ("praise_1", "lele", "答对啦！你真棒！"),
    ("praise_2", "gauss", "太聪明了，凑十魔法成功！"),
    ("praise_3", "duoduo", "哇，你太厉害啦！继续闯关吧！"),
    # Recap song and medal
    (
        "recap_song",
        "narrator",
        "一九一九好朋友，二八二八手拉手，三七三七真亲密，四六四六一起走，五五凑成一双手！看大数，拆小数，凑成十，算得数！",
    ),
    ("recap_medal", "gauss", "恭喜你和乐乐、朵朵通关啦！你点亮了小小高斯凑十魔法师勋章！"),
]


async def synth_one(subdir: str, clip_id: str, speaker: str, text: str, sem: asyncio.Semaphore) -> None:
    voice, rate, pitch = VOICE_MAP.get(speaker, FALLBACK_VOICE)
    out_dir = AUDIO_ROOT / subdir
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_mp3 = TMP_DIR / f"{subdir}_{clip_id}.mp3"
    out_mp3 = out_dir / f"{clip_id}.mp3"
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
                    raise RuntimeError(f"TTS failed for {subdir}/{clip_id} ({v}): {e}") from e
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
    print(f"OK {subdir}/{out_mp3.name} ({out_mp3.stat().st_size} bytes)")


async def main() -> None:
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(5)
    tasks = []
    # Always synthesize all lesson_zero clips + updated lesson01 story/praise/medal clips
    for cid, spk, txt in LESSON_ZERO_CLIPS:
        tasks.append(synth_one("lesson_zero", cid, spk, txt, sem))
    updated_l1_ids = {
        "story_1a", "story_1b", "story_2a", "story_2b",
        "story_3a", "story_3b", "story_4a", "story_4b",
        "praise_3", "recap_medal",
    }
    for cid, spk, txt in LESSON_01_CLIPS:
        if cid in updated_l1_ids or not (AUDIO_ROOT / "lesson01" / f"{cid}.mp3").exists():
            tasks.append(synth_one("lesson01", cid, spk, txt, sem))
    await asyncio.gather(*tasks)
    # Remove obsolete story_5a / story_5b from lesson01
    for old_name in ("story_5a.mp3", "story_5b.mp3"):
        p = AUDIO_ROOT / "lesson01" / old_name
        if p.exists():
            p.unlink()
            print(f"REMOVED obsolete lesson01/{old_name}")
    print(f"Done! Synthesized {len(tasks)} clips.")


if __name__ == "__main__":
    asyncio.run(main())
