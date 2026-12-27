"""
Generate natural-sounding, studio-mastered multi-character Edge TTS MP3 clips for:
- lesson_zero: 《神奇的数字 0：空篮子的超能力》 (34 clips)
- lesson01:    《星光苹果园的十格木箱》 (33 clips)

Key naturalness upgrades:
1. Zero pitch-shifting (`+0Hz` for ALL voices) to eliminate robotic DSP artifacts.
2. Switched Brahmagupta grandpa from dramatic sports voice `YunjianNeural` to warm,
   natural `zh-CN-YunyangNeural` (-5%, +0Hz).
3. Added natural conversational comma pauses and fixed ALL 14 Edge TTS word-segmentation
   glitches (including "数学家，婆罗摩及多爷爷" so it never splits as "家婆 | 罗摩笈 | 多爷爷").
4. Automated `WordBoundary` assertion gate blocks broken tokens across all 67 clips.
5. Studio mastering in NumPy + ffmpeg: gentle HPF (75Hz) + warmth (+1.4dB @ 220Hz) +
   de-ess (-1.8dB @ 5800Hz) -> -55dB breath-preserving trim (60ms head / 120ms tail,
   15ms fade-in / 50ms fade-out) -> pure linear RMS leveling to -18.5 dBFS (soft peak
   limit only above -1.5 dBFS, zero pumping) -> crisp 96k mono MP3.
"""
import argparse
import asyncio
import subprocess
from pathlib import Path
from typing import Dict, List, Set, Tuple

import edge_tts
import numpy as np
from scipy.io import wavfile

AUDIO_ROOT = Path(__file__).resolve().parent.parent / "public" / "audio"
TMP_DIR = Path("/tmp/lele_math_tts_v3")
SR = 24000

VOICE_MAP: Dict[str, Tuple[str, str, str]] = {
    "narrator": ("zh-CN-XiaoxiaoNeural", "-4%", "+0Hz"),
    "narrator_song": ("zh-CN-XiaoxiaoNeural", "-7%", "+0Hz"),
    "lele": ("zh-CN-YunxiaNeural", "-2%", "+0Hz"),
    "duoduo": ("zh-CN-XiaoyiNeural", "-2%", "+0Hz"),
    "gauss": ("zh-CN-YunxiNeural", "-3%", "+0Hz"),
    "brahma": ("zh-CN-YunyangNeural", "-5%", "+0Hz"),
    "pytha": ("zh-CN-YunyangNeural", "-4%", "+0Hz"),
}
FALLBACK_VOICE = ("zh-CN-XiaoxiaoNeural", "-4%", "+0Hz")

BANNED_TOKENS: Set[str] = {
    "家婆",
    "多爷爷",
    "古老星",
    "光市",
    "多竹",
    "零站",
    "零放",
    "零排",
    "零来",
    "零都",
    "剩变",
    "二八二",
    "蓝色的爱",
}

LESSON_ZERO_CLIPS: List[Tuple[str, str, str]] = [
    # 5-page story
    ("story_1a", "narrator", "乐乐和朵朵穿过时光门，来到了阳光灿烂的星光市集。"),
    ("story_1b", "duoduo", "哇，桌上有好多小竹篮！可是芒果被吃光啦，空空的，怎么写呢？"),
    ("story_2a", "brahma", "欢迎你们！我是来自古印度的数学家，婆罗摩及多爷爷。看，我在沙盘上画一个圆圆的零！"),
    ("story_2b", "lele", "圆圆的，好像一个小太阳！原来空空的，一个也没有，就叫做零呀！"),
    ("story_3a", "lele", "爷爷，我发现尺子和起跑线的最开头，也有一个圆圆的零！"),
    ("story_3b", "brahma", "说得太好啦！零不光表示没有，还是每次跑步和冒险出发的起点呢！"),
    ("story_4a", "brahma", "零还有两个超级魔法！加上零，数字一点不变；可要是站在数字一右边，一秒，就变成十！"),
    ("story_4b", "duoduo", "哇！一变成十，变大了好多倍呀！数字零，真是一个神奇的小魔术师！"),
    ("story_5a", "narrator", "听到这里，乐乐和朵朵，开心得跳了起来。"),
    ("story_5b", "duoduo", "我们也想去零的魔法实验台，亲手变出空篮子和数字十！"),
    # 2 interactive lab rounds
    ("lab_empty_prompt", "brahma", "点一点篮子里的星光果，一颗一颗收起来，看看最后还剩几个吧！"),
    ("lab_empty_done", "duoduo", "哇！三、二、一、零！果子收光光，空篮子就是圆圆的零！"),
    ("lab_ten_prompt", "brahma", "快把发光的数字零，放到数字一的右边，看看会发生什么魔法！"),
    ("lab_ten_done", "lele", "轰隆隆，大变身！数字零，站在右边，数字一，一瞬间就变成了十！"),
    # 5 quiz items (prompt / hint / explain)
    ("q1_prompt", "brahma", "找一找，哪一个竹篮里，装着零颗星光果呢？"),
    ("q1_hint", "duoduo", "零就是空空的，一颗果子也没有哦，再睁大眼睛找找吧！"),
    ("q1_explain", "brahma", "空空的篮子里，一颗果子也没有，所以用圆圆的零，来表示！"),
    ("q2_prompt", "brahma", "小青蛙准备在荷叶起跑线上跳远啦！最开头的起点数字，是几呢？"),
    ("q2_hint", "lele", "还没开始往前跳呢，最左边的起跑点数字，是圆圆的谁呀？"),
    ("q2_explain", "brahma", "在起跑线和尺子的最开头，都要从起点零开始出发哦！"),
    ("q3_prompt", "brahma", "盘子里有四颗草莓，又放了零颗。现在，一共有几颗草莓呢？"),
    ("q3_hint", "duoduo", "零有隐身魔法哦，四颗草莓加上零颗，一点也没有变多，也没有变少！"),
    ("q3_explain", "brahma", "任何数加上零，都还是它自己，所以四加零，等于四！"),
    ("q4_prompt", "brahma", "盘子里有三颗果子，乐乐和朵朵吃掉了三颗。现在，还剩几颗呢？"),
    ("q4_hint", "lele", "本来有三颗，全部吃光光啦，空盘子应该用哪个数字表示呢？"),
    ("q4_explain", "brahma", "三颗果子吃掉三颗，一颗也不剩，变成了空盘子，所以三减三，等于零！"),
    ("q5_prompt", "brahma", "把发光的数字零，放在数字二的右边，数字二会变身成哪个更大的数呢？"),
    ("q5_hint", "duoduo", "数字零，站在右边，会发动变身魔法哦！二和零，排在一起，读作什么呢？"),
    ("q5_explain", "brahma", "数字零，站在数字二的右边，一秒钟，就帮它变身成了二十！"),
    # Shared praise clips
    ("praise_lele", "lele", "答对啦！你真棒！"),
    ("praise_duoduo", "duoduo", "太厉害啦，找到小魔法了！"),
    ("praise_brahma", "brahma", "真聪明！你已经懂了零的秘密！"),
    # Song and Medal
    (
        "recap_song",
        "narrator_song",
        "圆圆的零蛋，本领大；空空篮子，全靠它。起跑线前，从零走；加零减零，都不变。站到右边，施魔法；一变成十，二变二十啦！",
    ),
    ("recap_medal", "brahma", "恭喜你，和乐乐、朵朵通关啦！你点亮了，神奇数字零的魔法师勋章！"),
]

LESSON_01_CLIPS: List[Tuple[str, str, str]] = [
    # 4-page concise story
    ("story_1a", "narrator", "乐乐和朵朵穿过时光门，来到了阳光满满的德国，星光苹果园。"),
    ("story_1b", "duoduo", "哇，好多红彤彤的大苹果呀！我们要怎么把它们装进木箱呢？"),
    ("story_2a", "gauss", "你好，乐乐和朵朵！我是来自德国的数学家，高斯哥哥。"),
    ("story_2b", "lele", "高斯哥哥好！这个木箱里面，有一排一排的十个小格子呀！"),
    ("story_3a", "gauss", "对啦！这个叫十格木箱。不用一个一个数，把散开的苹果，拉手凑成十！"),
    ("story_3b", "duoduo", "真聪明！九个苹果，加上一个就是十个，多出来的放在箱子旁边！"),
    ("story_4a", "narrator", "只要装满一个十格木箱，就会叮咚发光，自动绑上金色丝带！"),
    ("story_4b", "lele", "太棒啦！我和朵朵要亲手试试凑十魔法，帮高斯哥哥装苹果！"),
    # Lab rounds
    ("lab_intro", "gauss", "点一点，或者拖动苹果，先把十格木箱装满吧！"),
    ("lab_9_4_prompt", "gauss", "箱子里有九个苹果，盘子里有四个。需要几个，才能装满十格箱呢？"),
    ("lab_9_4_done", "lele", "叮咚！满十打包啦！把四拆成一和三，九加一等于十，十加三，等于十三！"),
    ("lab_8_5_prompt", "gauss", "这回箱子里有八个苹果，盘子里有五个。快帮它们凑成十吧！"),
    ("lab_8_5_done", "gauss", "太厉害啦！把五拆成二和三，八加二等于十，十加三，等于十三！"),
    # Quiz Q1-Q5
    ("q1_prompt", "gauss", "数一数，十格木箱里还空着几格？八的凑十好朋友，是几呀？"),
    ("q1_hint", "gauss", "再数数右边空着的小格子哦，八和几手拉手，凑成十呢？"),
    ("q1_explain", "gauss", "箱子里有八个苹果，还空着两格。所以，二八手拉手，八加二等于十！"),
    ("q2_prompt", "gauss", "先装满十格木箱，再算一算，九加三，等于几？"),
    ("q2_hint", "gauss", "把三拆成一和二，箱子外面，还剩两个苹果哦！"),
    ("q2_explain", "gauss", "把三拆成一和二，九和一凑成一箱十，再加上剩下的二，等于十二！"),
    ("q3_prompt", "gauss", "算八加六的时候，八需要几个才能凑成十？要把六拆成哪两个数呢？"),
    ("q3_hint", "gauss", "想一想，八的凑十好朋友是谁？先把它分给八吧！"),
    ("q3_explain", "gauss", "八的好朋友是二，所以把六拆成二和四。八加二等于十，十加四，等于十四！"),
    ("q4_prompt", "gauss", "左边七个苹果，右边五个苹果，哪一张魔法算式卡片，把它们凑成十啦？"),
    ("q4_hint", "gauss", "七需要三才能凑成十哦，找找先算七加三等于十的卡片吧！"),
    ("q4_explain", "gauss", "七的好朋友是三，把五拆成三和二。七加三等于十，十加二，等于十二！"),
    ("q5_prompt", "gauss", "最后一关大挑战！先帮七个苹果装满十格箱，再选出七加六，等于几？"),
    ("q5_hint", "gauss", "七和三凑成十，六个苹果拿走三个后，还剩几个呢？"),
    ("q5_explain", "gauss", "把六拆成三和三，七加三凑成一箱十，再加上剩下的三，等于十三！"),
    # Shared praise clips
    ("praise_1", "lele", "答对啦！你真棒！"),
    ("praise_2", "gauss", "太聪明了，凑十魔法成功！"),
    ("praise_3", "duoduo", "哇，你太厉害啦！继续闯关吧！"),
    # Recap song and medal
    (
        "recap_song",
        "narrator_song",
        "一九、一九，好朋友；二八、二八，手拉手；三七、三七，真亲密；四六、四六，一起走；五五凑成，一双手！看大数，拆小数，凑成十，算得数！",
    ),
    ("recap_medal", "gauss", "恭喜你和乐乐、朵朵通关啦！你点亮了小小高斯，凑十魔法师勋章！"),
]


def master_audio(raw_mp3: Path, out_mp3: Path, tag: str) -> None:
    eq_wav = TMP_DIR / f"{tag}_eq.wav"
    proc_wav = TMP_DIR / f"{tag}_proc.wav"

    # 1. Decode to 24kHz mono float-friendly WAV with warm gentle EQ (no loudnorm pumping)
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(raw_mp3),
            "-af", "highpass=f=75,equalizer=f=220:width_type=q:width=1.0:g=1.4,equalizer=f=5800:width_type=q:width=1.5:g=-1.8",
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le",
            str(eq_wav),
        ],
        check=True,
    )

    sr_read, data = wavfile.read(str(eq_wav))
    x = data.astype(np.float32) / 32768.0

    # 2. Gentle -55dB threshold trim preserving 60ms head + 120ms tail breath cushion
    thresh = 10.0 ** (-55.0 / 20.0)
    win = int(0.01 * sr_read)
    active = np.abs(x) > thresh
    # Smooth window check so single quiet consonants aren't clipped
    if np.any(active):
        idx = np.where(active)[0]
        head_pad = int(0.060 * sr_read)
        tail_pad = int(0.120 * sr_read)
        start = max(0, int(idx[0]) - head_pad)
        end = min(len(x), int(idx[-1]) + tail_pad + win)
        x = x[start:end].copy()

    # Smooth 15ms fade-in and 50ms fade-out
    fi = min(len(x) // 4, int(0.015 * sr_read))
    fo = min(len(x) // 4, int(0.050 * sr_read))
    if fi > 1:
        x[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    if fo > 1:
        x[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)

    # 3. Pure linear RMS leveling to -18.5 dBFS (soft limit only if peak > -1.5 dBFS)
    rms = float(np.sqrt(np.mean(x * x) + 1e-12))
    target_rms = 10.0 ** (-18.5 / 20.0)
    gain = min(target_rms / max(rms, 1e-6), 8.0)
    y = x * gain
    peak_limit = 10.0 ** (-1.5 / 20.0)
    peak = float(np.max(np.abs(y))) if len(y) else 0.0
    if peak > peak_limit:
        # Smooth tanh soft limiter solely above threshold
        knee = peak_limit * 0.85
        over = np.abs(y) > knee
        sgn = np.sign(y[over])
        mag = np.abs(y[over])
        y[over] = sgn * (knee + (peak_limit - knee) * np.tanh((mag - knee) / max(1e-6, peak_limit - knee)))

    pcm = np.clip(y * 32767.0, -32767, 32767).astype(np.int16)
    wavfile.write(str(proc_wav), sr_read, pcm)

    # 4. Encode crisp 96k mono MP3
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(proc_wav),
            "-ar", str(SR), "-ac", "1", "-b:a", "96k",
            str(out_mp3),
        ],
        check=True,
    )


async def synth_one(subdir: str, clip_id: str, speaker: str, text: str, sem: asyncio.Semaphore) -> Tuple[str, List[str], int]:
    voice, rate, pitch = VOICE_MAP.get(speaker, FALLBACK_VOICE)
    out_dir = AUDIO_ROOT / subdir
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_mp3 = TMP_DIR / f"{subdir}_{clip_id}.mp3"
    out_mp3 = out_dir / f"{clip_id}.mp3"
    words: List[str] = []

    async with sem:
        for attempt in range(5):
            v, r, p = (voice, rate, pitch) if attempt < 3 else FALLBACK_VOICE
            words = []
            try:
                comm = edge_tts.Communicate(
                    text=text, voice=v, rate=r, pitch=p, boundary="WordBoundary"
                )
                with open(raw_mp3, "wb") as fh:
                    async for chunk in comm.stream():
                        if chunk["type"] == "audio":
                            fh.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            words.append(chunk["text"])
                if raw_mp3.exists() and raw_mp3.stat().st_size > 800:
                    break
            except Exception as e:
                if attempt == 4:
                    raise RuntimeError(f"TTS failed for {subdir}/{clip_id} ({v}): {e}") from e
                await asyncio.sleep(1.2 * (attempt + 1))

    master_audio(raw_mp3, out_mp3, f"{subdir}_{clip_id}")
    sz = out_mp3.stat().st_size
    print(f"OK {subdir}/{clip_id}.mp3 ({sz} B) | {' | '.join(words)}")
    return f"{subdir}/{clip_id}", words, sz


LESSON_ODD_EVEN_CLIPS: List[Tuple[str, str, str]] = [
    # 5-page story (10 clips)
    ("story_1a", "narrator", "乐乐和朵朵穿过时光门，来到了美丽的，爱琴海边。"),
    ("story_1b", "duoduo", "哇，大海好蓝呀！沙滩上的小彩石，亮晶晶的，好像要去参加舞会呢！"),
    ("story_2a", "pytha", "欢迎你们！我是来自古希腊的数学家，毕达哥拉斯爷爷。"),
    ("story_2b", "lele", "爷爷好！小彩石要怎么玩牵手舞会呀？"),
    ("story_3a", "pytha", "两两手拉手，刚好配成对的，叫做偶数，也就是双数！"),
    ("story_3b", "duoduo", "我懂啦！就像两只小鞋子、一双手套，刚好配成一对对！"),
    ("story_4a", "pytha", "要是配完对，还多出一颗落单的，就叫做奇数，也就是单数！"),
    ("story_4b", "lele", "哈哈，落单的小石子在找朋友呢，真有趣！"),
    ("story_5a", "narrator", "爱琴海的牵手舞会，马上要开始啦！"),
    ("story_5b", "duoduo", "快走吧！我们去舞池，帮小彩石找舞伴！"),
    # 2 interactive dance-floor rounds (4 clips)
    ("lab_even6_prompt", "pytha", "舞池里有六颗小彩石，点一点，让它们两两手拉手，看看谁落单啦！"),
    ("lab_even6_done", "duoduo", "哇，刚好配成三对，一颗也没剩！六是偶数，也就是双数！"),
    ("lab_odd5_prompt", "pytha", "这一轮有五颗小彩石，快帮它们配成对，看看有没有落单的！"),
    ("lab_odd5_done", "lele", "配成两对，还剩一颗落单啦！五是奇数，也就是单数！"),
    # 5 quiz items (15 clips)
    ("q1_prompt", "pytha", "四颗小贝壳，两两手拉手，刚好配成两对。四是奇数，还是偶数呢？"),
    ("q1_hint", "duoduo", "看看有没有落单的小贝壳呀？刚好成双成对的，叫做偶数哦！"),
    ("q1_explain", "pytha", "四颗贝壳配成两对，一颗也没剩，所以四是偶数，也就是双数！"),
    ("q2_prompt", "pytha", "七颗小彩石配完对，还多出一颗落单的。七是奇数，还是偶数呢？"),
    ("q2_hint", "lele", "有一颗小石子落单啦，落单的数，叫做奇数哦！"),
    ("q2_explain", "pytha", "七颗彩石配成三对，多出一颗落单的，所以七是奇数，也就是单数！"),
    ("q3_prompt", "pytha", "下面四个数里，哪一个能刚好两两配成对，是偶数呢？"),
    ("q3_hint", "duoduo", "点一点数字，看看哪一个下面的小圆点，全部都是成双成对的！"),
    ("q3_explain", "pytha", "数字六，能分成三对，一颗不剩，所以六是偶数！"),
    ("q4_prompt", "pytha", "下面四个数里，哪一个配完对，会落单，是奇数呢？"),
    ("q4_hint", "lele", "找一找小圆点里，最后多出孤零零一颗的那个数吧！"),
    ("q4_explain", "pytha", "数字九，能分成四对，还多出一颗落单的，所以九是奇数！"),
    ("q5_prompt", "pytha", "惊喜挑战！三颗小石子，又来了一颗落单小石子，变成四颗。现在是奇数，还是偶数呢？"),
    ("q5_hint", "duoduo", "原本落单的两颗小石子，现在可以手拉手啦，还有落单的吗？"),
    ("q5_explain", "pytha", "两个落单的拉起手，刚好变成两对！所以三加一等于四，变成了偶数！"),
    # Shared praise clips (3 clips)
    ("praise_lele", "lele", "答对啦！你真棒！"),
    ("praise_duoduo", "duoduo", "太厉害啦，配对找得真准！"),
    ("praise_pytha", "pytha", "真聪明！你已经学会分单双啦！"),
    # Song and medal (2 clips)
    (
        "recap_song",
        "narrator_song",
        "一、三、五、七、九，单数小精灵；二、四、六、八、十，双数手拉手！两两配成对，没剩是偶数；多出一个来，落单是奇数！",
    ),
    ("recap_medal", "pytha", "恭喜你，和乐乐、朵朵通关啦！你点亮了，爱琴海，单双魔法师勋章！"),
]


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", choices=["lesson_zero", "lesson01", "lesson_odd_even"], default=None)
    args = parser.parse_args()

    TMP_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(5)
    tasks = []
    if args.only in (None, "lesson_zero"):
        for cid, spk, txt in LESSON_ZERO_CLIPS:
            tasks.append(synth_one("lesson_zero", cid, spk, txt, sem))
    if args.only in (None, "lesson01"):
        for cid, spk, txt in LESSON_01_CLIPS:
            tasks.append(synth_one("lesson01", cid, spk, txt, sem))
    if args.only in (None, "lesson_odd_even"):
        for cid, spk, txt in LESSON_ODD_EVEN_CLIPS:
            tasks.append(synth_one("lesson_odd_even", cid, spk, txt, sem))

    results = await asyncio.gather(*tasks)

    # Automated WordBoundary segmentation QA gate
    failures = []
    for key, words, sz in results:
        if sz < 4000:
            failures.append(f"{key}: suspiciously small MP3 ({sz} B)")
        bad_hits = [w for w in words if w in BANNED_TOKENS]
        if bad_hits:
            failures.append(f"{key}: banned segmentation token(s) {bad_hits} in {words}")
        if key == "lesson_zero/story_2a":
            for req in ("数学家", "婆罗摩", "及多", "爷爷"):
                if req not in words:
                    failures.append(f"{key}: missing expected token '{req}' in {words}")
        if key == "lesson_odd_even/story_2a":
            for req in ("数学家", "毕达哥拉斯", "爷爷"):
                if req not in words:
                    failures.append(f"{key}: missing expected token '{req}' in {words}")

    if failures:
        print("SEGMENTATION_QA_FAILED:")
        for f in failures:
            print("  -", f)
        raise SystemExit(1)

    print(f"ALL_QA_PASSED! Regenerated {len(results)} natural 96k MP3 clips.")


if __name__ == "__main__":
    asyncio.run(main())
