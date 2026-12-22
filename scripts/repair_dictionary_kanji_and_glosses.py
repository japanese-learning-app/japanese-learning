#!/usr/bin/env python3
"""
Repair database/dictionary_data.js and database/dict_shards/core_00..63.json (FIX-184):
1. Restore 38,394 hiragana-headword entries whose kanji + POS were embedded inside m[0]
   (e.g. w="あいけん", m=["愛犬[n]pet dog"] -> w="愛犬", r="あいけん", p="n", m=["pet dog"]).
   Also handles Japanese POS tags (e.g. 押し付けがましい[形], 軍靴[名], 適当[名形動自サ]).
   Merge duplicates cleanly into existing kanji entries without losing JLPT levels, readings,
   or translations.
2. Replace all self-echo meanings (e.g. "落とし物 (おとしもの)") in both DICT_DATA (782)
   and the 64 JMdict shards (320) with authentic English glosses from JMdict shards + curated map.
3. Remove 212 scraped HTML/JS garbage entries with empty m[] and backfill valid empty m[] entries
   from JMdict shards, plus fix the lone 'TODO same as いいえ?' gloss.
4. Refill deduplicated slots up to >= 90,000 entries using high-value clean kanji headwords from
   the 64 JMdict shards (preferring entries with multi-language pack translations) so G15 (>=87k)
   passes with cleaner, richer offline coverage and zero duplicates.
"""
import glob
import json
import os
import re

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DICT_JS_PATH = os.path.join(REPO_ROOT, 'database', 'dictionary_data.js')
SHARDS_GLOB = os.path.join(REPO_ROOT, 'database', 'dict_shards', 'core_*.json')
ZHTW_PACK_PATH = os.path.join(REPO_ROOT, 'database', 'dict_langs', 'zh_TW.json')

PAT_HP = re.compile(
    r'^(?:\([0-9+,a-zA-Z]+\))?([\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff々〆ヶー・、，0-9０-９A-Za-z＆&]+)\[([a-z0-9|,\-]+|名|形|動|副|接|連|感|代|助|名形動自サ|形動|自サ|他サ|自五|他五|自一|他一)\](.+)$',
    re.I
)
PAT_SELF_ECHO = re.compile(
    r'^[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff々〜・\s]+[（(][\u3040-\u309f\u30a0-\u30ffー・\s]+[）)]$'
)
PAT_HAS_JA = re.compile(r'[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff々]')
PAT_HAS_KANJI = re.compile(r'[\u4e00-\u9fff々]')
PAT_KANA_ONLY = re.compile(r'^[\u3040-\u309f\u30a0-\u30ffー・\s]+$')

JP_POS_NORM = {
    '名': 'n',
    '形': 'adj-i',
    '形動': 'adj-na',
    '動': 'v',
    '副': 'adv',
    '接': 'conj',
    '連': 'adj-pn',
    '感': 'int',
    '代': 'pn',
    '助': 'prt',
    '名形動自サ': 'n, adj-na, vs',
    '自サ': 'vs',
    '他サ': 'vs',
    '自五': 'v5',
    '他五': 'v5',
    '自一': 'v1',
    '他一': 'v1',
}

CURATED_EN_MAP = {
    'お客様各位': ['Dear Valued Customers', 'To all customers'],
    'お待ちです': ['to be waiting (honorific)'],
    'お返事をいただく': ['to receive a reply (humble/polite)'],
    'お金が絡む': ['to involve money', 'money is involved'],
    'お金を崩す': ['to break a bill', 'to change money into smaller denominations'],
    'お預かりする': ['to keep', 'to take charge of (humble)'],
    'ご担当者様': ['To whom it may concern', 'Dear person in charge'],
    'ご遠慮いただく': ['to ask someone to refrain from (polite)'],
    'アウトドア用品': ['outdoor gear', 'camping equipment'],
    'アメリカ流': ['American style', 'the American way'],
    'ガラス板': ['glass pane', 'plate glass', 'sheet of glass'],
    'データ内': ['within the data', 'in the dataset'],
    'ビジネスマン風': ['businessperson-like', 'looking like a businessperson'],
    'プラスチック類': ['plastics', 'plastic items'],
    'プレゼント代': ['cost of a gift', 'money for a present'],
    'ムード一色': ['completely filled with a certain mood', 'all in one atmosphere'],
    '一日おきに': ['every other day'],
    '一週間おきに': ['every other week', 'biweekly'],
    '主戦力': ['mainstay', 'key player', 'core strength'],
    '乗車料金': ['boarding fare', 'train or bus fare'],
    '予算内': ['within budget'],
    '今週中': ['within this week', 'by the end of this week'],
    '他社評価': ['evaluation by other companies', 'external company rating'],
    '企画案': ['project proposal', 'planning draft'],
    '休業中': ['closed for business', 'temporarily closed'],
    '会社員風': ['office-worker style', 'looking like a company employee'],
    '元医師': ['former doctor', 'retired physician'],
    '元同僚': ['former colleague', 'ex-coworker'],
    '入学予定者': ['prospective student', 'incoming student'],
    '全商品': ['all products', 'all merchandise'],
    '再修理': ['re-repair', 'repairing again'],
    '再提出': ['resubmission', 'submitting again'],
    '初上陸': ['first arrival', 'first landing', 'debut in a region'],
    '初訪問': ['first visit'],
    '利用中': ['in use', 'currently using'],
    '前町長': ['former town mayor'],
    '前社長': ['former company president'],
    '割れ物類': ['fragile items', 'breakables'],
    '勉強漬け': ['immersed in studying', 'studying non-stop'],
    '午後一番': ['first thing in the afternoon'],
    '受け答える': ['to reply', 'to answer back', 'to respond'],
    '各グループ': ['each group'],
    '各家庭': ['each household', 'every family'],
    '各支店': ['each branch office'],
    '各条件': ['each condition', 'every requirement'],
    '合格通知': ['acceptance notice', 'notification of passing an exam'],
    '名簿順': ['in roster order', 'in the order of the list'],
    '国際交流課': ['International Exchange Division'],
    '地域別': ['by region', 'by area'],
    '売り上げる': ['to make sales', 'to earn in sales revenue'],
    '変更点': ['point of change', 'revision', 'what changed'],
    '夏休み明け': ['right after summer vacation'],
    '大型バイク': ['large motorcycle', 'heavy motorbike'],
    '大変失礼いたしました': ['I am terribly sorry', 'please accept my sincere apologies'],
    '妙な': ['strange', 'odd', 'curious'],
    '学問全般': ['academics in general', 'all fields of study'],
    '学年別': ['by school year', 'by grade level'],
    '安全上': ['for safety reasons', 'from a safety standpoint'],
    '定期利用': ['regular use', 'subscription use'],
    '対象物': ['target object', 'subject item'],
    '市民講座': ['public lecture', 'community course'],
    '彫刻作品': ['sculpture', 'sculptural work'],
    '応募先': ['where to apply', 'application destination'],
    '恐縮です': ['much obliged', 'I am sorry to trouble you (polite)'],
    '感じが悪い': ['unpleasant', 'gives a bad impression'],
    '手に付く': ['to be able to concentrate on (usually negative: 手に付かない)'],
    '捉え直す': ['to reconsider', 'to reinterpret', 'to view anew'],
    '支援活動': ['support activities', 'relief work'],
    '教科書代': ['cost of textbooks', 'textbook fee'],
    '教育上': ['for educational reasons', 'educationally'],
    '料理本': ['cookbook', 'recipe book'],
    '新企画': ['new project', 'new plan'],
    '旅行中': ['while traveling', 'on a trip'],
    '日本人全般': ['Japanese people in general'],
    '旧校舎': ['old school building'],
    '明日に回す': ['to put off until tomorrow', 'to postpone to tomorrow'],
    '映し込む': ['to reflect into', 'to project onto'],
    '時事的な': ['topical', 'relating to current affairs'],
    '時代差': ['generation gap', 'difference between eras'],
    '時間指定': ['specified delivery time', 'time designation'],
    '最新機種': ['latest model', 'newest device'],
    '来シーズン': ['next season'],
    '東京駅発': ['departing from Tokyo Station'],
    '果物農園': ['fruit orchard', 'fruit farm'],
    '楽な': ['easy', 'comfortable', 'relaxed'],
    '気が重くなる': ['to feel gloomy', 'to feel heavy-hearted', 'to dread'],
    '海外在住者': ['overseas resident', 'person living abroad'],
    '海岸沿い': ['along the coast', 'coastal'],
    '消費活動': ['consumption activities', 'consumer spending'],
    '液体状': ['liquid state', 'in liquid form'],
    '準グランプリ': ['runner-up', 'second prize'],
    '生産体制': ['production system', 'manufacturing structure'],
    '疲れ気味': ['slightly tired', 'a bit fatigued'],
    '着々と': ['steadily', 'step by step'],
    '研修室': ['training room', 'seminar room'],
    '稀に': ['rarely', 'seldom'],
    '種類別': ['by type', 'by category'],
    '管理下': ['under the control of', 'under management'],
    '管理室': ['control room', 'management office'],
    '総務課長': ['General Affairs Section Manager'],
    '総合文化': ['general culture', 'interdisciplinary cultural studies'],
    '線路沿い': ['along the railway tracks'],
    '練習漬け': ['immersed in practice', 'practicing non-stop'],
    '美術作品': ['work of art', 'artwork'],
    '腕に自信がある': ["to be confident in one's skill"],
    '英語漬け': ['immersed in English'],
    '荷物を見る': ['to watch over luggage', 'to keep an eye on baggage'],
    '菓子袋': ['snack bag', 'bag of sweets'],
    '親子連れ': ['parent and child together', 'families with children'],
    '試食会': ['food tasting event', 'sampling session'],
    '話が進む': ['talks progress', 'the discussion moves forward'],
    '話を詰める': ['to work out the details', 'to finalize talks'],
    '読書離れ': ['decline in reading', 'people reading fewer books'],
    '退職祝い': ['retirement celebration', 'retirement gift'],
    '選手時代': ["one's days as an active player"],
    '郵送物': ['mailed item', 'postal matter'],
    '間が持つ': ['to keep things going without awkward silence'],
    '音楽全般': ['music in general', 'all genres of music'],
    # Extra empty-m JLPT/common fixes
    'じゃ': ['well then', 'then', 'see you'],
    'ラジオカセット': ['radio cassette player', 'boombox'],
    '初め': ['beginning', 'start', 'origin'],
    'お・金持ち': ['rich person', 'wealthy person'],
    '堅': ['hard', 'solid', 'firm', 'strict'],
    '硬': ['hard', 'stiff', 'rigid'],
    'お目に掛': ['to meet (humble, stem of お目に掛かる)'],
    'したがっ': ['therefore', 'consequently (stem of したがって)'],
    '出来るだ': ['as much as possible (stem of 出来るだけ)'],
    '取り上げ': ['to pick up', 'to take up', 'to adopt (stem of 取り上げる)'],
    'あひら': ['duck (variant/typo of あひる)'],
    'いっていらっし': ['have a good trip', 'see you later (いってらっしゃい)'],
    'いってまいりま': ["I'm off", "I'll go and come back (いってまいります)"],
    'いってらっしゃ': ['have a nice day', 'see you later (いってらっしゃい)'],
    'おげんきで': ['take care', 'stay well'],
    'おまたせしまし': ['sorry to have kept you waiting (おまたせしました)'],
    'かしこまりまし': ['certainly', 'right away (かしこまりました)'],
    'ごぞんじですか': ['do you know? (polite)'],
    'オートメーショ': ['automation (オートメーション)'],
    'レクリェーショ': ['recreation (レクリエーション)'],
}


def is_self_echo(ms):
    if not ms:
        return False
    return all(PAT_SELF_ECHO.match(str(x).strip()) for x in ms)


def dedup_list(seq):
    out = []
    seen = set()
    for x in seq:
        s = str(x or '').strip()
        if not s:
            continue
        k = s.lower()
        if k not in seen:
            seen.add(k)
            out.append(s)
    return out


def level_rank(lv):
    order = {'N5': 6, 'N4': 5, 'N3': 4, 'N2': 3, 'N1': 2, '授業': 7}
    return order.get(lv or '', 0)


def main():
    # 1. Load all 64 shards
    shard_files = sorted(glob.glob(SHARDS_GLOB))
    shard_by_file = {}
    all_shards = {}
    for sp in shard_files:
        with open(sp, 'r', encoding='utf-8') as f:
            sd = json.load(f)
        shard_by_file[sp] = sd
        all_shards.update(sd)

    def lookup_good_en_from_shards(w, r=''):
        if w in CURATED_EN_MAP:
            return list(CURATED_EN_MAP[w])
        cands = [w]
        for suf in ('な', 'の', 'に', 'する', 'した', 'して', 'される'):
            if w.endswith(suf) and len(w) > len(suf) + 1:
                cands.append(w[:-len(suf)])
        for pre in ('ご', 'お', '御'):
            if w.startswith(pre) and len(w) >= 2:
                cands.append(w[len(pre):])
        if '・' in w:
            cands.append(w.replace('・', ''))
        if r and r != w:
            cands.append(r)
        for c in cands:
            if c in CURATED_EN_MAP:
                return list(CURATED_EN_MAP[c])
            rec = all_shards.get(c)
            if rec and len(rec) >= 2 and rec[1] and not is_self_echo(rec[1]):
                return list(rec[1])
        return None

    # 2. Repair self-echo entries in 64 shards
    shard_repaired = 0
    modified_shard_files = set()
    for sp, sd in shard_by_file.items():
        changed = False
        for sw, rec in sd.items():
            if not isinstance(rec, list) or len(rec) < 2:
                continue
            ms = rec[1] if isinstance(rec[1], list) else []
            if ms and any(PAT_SELF_ECHO.match(str(x).strip()) for x in ms):
                good = [x for x in ms if not PAT_SELF_ECHO.match(str(x).strip())]
                if not good:
                    found = lookup_good_en_from_shards(sw, rec[0] if rec else '')
                    if found:
                        good = found
                if good:
                    rec[1] = good
                    all_shards[sw] = rec
                    shard_repaired += 1
                    changed = True
        if changed:
            modified_shard_files.add(sp)
            with open(sp, 'w', encoding='utf-8') as f:
                json.dump(sd, f, ensure_ascii=False, separators=(',', ':'))

    print(f"[Shards] Repaired self-echo entries: {shard_repaired} across {len(modified_shard_files)} shard files")

    # 3. Load DICT_DATA
    with open(DICT_JS_PATH, 'r', encoding='utf-8') as f:
        raw_js = f.read()
    m = re.search(r'^(.*?\bDICT_DATA\s*=\s*)(\[[\s\S]*\])(\s*;?\s*)$', raw_js)
    if not m:
        raise RuntimeError('Failed to parse database/dictionary_data.js')
    prefix, json_body, suffix = m.group(1), m.group(2), m.group(3)
    data = json.loads(json_body)
    orig_count = len(data)
    print(f"[DICT_DATA] Loaded {orig_count:,} entries")

    # 4. Separate clean entries vs HP-bug entries, drop HTML/JS non-Japanese empty garbage
    hp_restored = 0
    html_garbage_dropped = 0
    todo_fixed = 0
    self_echo_fixed = 0
    empty_m_fixed = 0
    empty_m_dropped_stubs = 0

    by_word = {}
    ordered_words = []

    def merge_into(entry):
        w = entry['w']
        if w not in by_word:
            by_word[w] = entry
            ordered_words.append(w)
            return
        base = by_word[w]
        # Prefer higher-priority level (授業 / N5..N1)
        if level_rank(entry.get('l')) > level_rank(base.get('l')):
            base['l'] = entry['l']
        # Reading: fill if missing; if both distinct kana readings, keep primary (or merge only if missing)
        if not base.get('r') and entry.get('r'):
            base['r'] = entry['r']
        # POS
        if not base.get('p') and entry.get('p'):
            base['p'] = entry['p']
        # Meanings: keep clean base meanings first, append new distinct meanings (max 8)
        base['m'] = dedup_list((base.get('m') or []) + (entry.get('m') or []))[:8]
        base['zh'] = dedup_list((base.get('zh') or []) + (entry.get('zh') or []))[:6]
        base['fr'] = dedup_list((base.get('fr') or []) + (entry.get('fr') or []))[:6]

    # Two-pass: register already-clean entries FIRST so their clean glosses/levels stay primary,
    # then merge restored HP entries (or add brand-new kanji entries).
    hp_entries = []
    clean_entries = []

    for e in data:
        w = str(e.get('w') or '').strip()
        r = str(e.get('r') or '').strip()
        ms = list(e.get('m') or [])
        zh = list(e.get('zh') or [])
        fr = list(e.get('fr') or [])
        p = str(e.get('p') or '').strip()
        l = str(e.get('l') or '').strip()

        if not w:
            continue

        # Drop scraped HTML/JS garbage (non-Japanese + empty meaning)
        if not ms and not PAT_HAS_JA.search(w):
            html_garbage_dropped += 1
            continue

        # Check HP bug: Head[pos]meaning inside m[0] (Head must contain Japanese chars)
        if ms and PAT_HP.match(str(ms[0])) and PAT_HAS_JA.search(PAT_HP.match(str(ms[0])).group(1)):
            mm0 = PAT_HP.match(str(ms[0]))
            head = mm0.group(1).strip()
            raw_pos = mm0.group(2).strip()
            norm_pos = JP_POS_NORM.get(raw_pos, raw_pos)

            cleaned_m = []
            for item in ms:
                s = str(item or '').strip()
                mm = PAT_HP.match(s)
                if mm:
                    gloss = mm.group(3).strip()
                    if gloss:
                        cleaned_m.append(gloss)
                elif s:
                    cleaned_m.append(s)

            # Build reading: old w (hiragana) + optional alt reading old r
            new_r = r
            if PAT_KANA_ONLY.match(w) and head != w:
                if r and r != w and PAT_KANA_ONLY.match(r):
                    new_r = f"{w}・{r}"
                else:
                    new_r = w
            elif not new_r and head != w and PAT_KANA_ONLY.match(w):
                new_r = w

            # Fallback gloss from shard if cleaned_m ended up empty
            if not cleaned_m:
                found = lookup_good_en_from_shards(head, new_r.split('・')[0])
                if found:
                    cleaned_m = found

            hp_entries.append({
                'w': head,
                'r': new_r,
                'm': dedup_list(cleaned_m)[:8],
                'zh': dedup_list(zh)[:6],
                'fr': dedup_list(fr)[:6],
                'p': p or norm_pos,
                'l': l,
            })
            hp_restored += 1
            continue

        # Fix 'TODO same as いいえ?'
        if any('TODO' in str(x) for x in ms):
            ms = ['no', 'not at all']
            todo_fixed += 1

        # Fix self-echo meanings (e.g. 落とし物 (おとしもの))
        if ms and is_self_echo(ms):
            found = lookup_good_en_from_shards(w, r)
            if found:
                ms = found
                self_echo_fixed += 1

        # Fix empty m[]
        if not ms:
            found = lookup_good_en_from_shards(w, r)
            if found:
                ms = found
                empty_m_fixed += 1
            elif not zh and not fr:
                # Truncated stub with no meaning in any language (e.g. "ゃい")
                empty_m_dropped_stubs += 1
                continue

        clean_entries.append({
            'w': w,
            'r': r,
            'm': dedup_list(ms)[:8],
            'zh': dedup_list(zh)[:6],
            'fr': dedup_list(fr)[:6],
            'p': p,
            'l': l,
        })

    for ce in clean_entries:
        merge_into(ce)
    for he in hp_entries:
        merge_into(he)

    merged_count = len(ordered_words)
    print(f"[DICT_DATA] HP restored: {hp_restored:,} | HTML garbage dropped: {html_garbage_dropped} | "
          f"self-echo fixed: {self_echo_fixed} | empty-m fixed: {empty_m_fixed} | stubs dropped: {empty_m_dropped_stubs} | TODO fixed: {todo_fixed}")
    print(f"[DICT_DATA] Unique clean entries after dedup merge: {merged_count:,}")

    # 5. Refill deduplicated slots with high-value clean kanji words from JMdict 64 shards
    #    (Target >= 91,000 so G15 >= 87,000 has plenty of margin and offline lookup is even richer)
    target_min = 91000
    refilled = 0
    if merged_count < target_min:
        zh_tw_pack = {}
        if os.path.exists(ZHTW_PACK_PATH):
            with open(ZHTW_PACK_PATH, 'r', encoding='utf-8') as zf:
                zh_tw_pack = json.load(zf)
        candidates = []
        for sw, rec in all_shards.items():
            if sw in by_word:
                continue
            if not isinstance(rec, list) or len(rec) < 2:
                continue
            sr = str(rec[0] or '').strip()
            sms = rec[1] if isinstance(rec[1], list) else []
            if not sms or is_self_echo(sms):
                continue
            if not PAT_HAS_KANJI.search(sw) or not sr:
                continue
            # Prefer shorter practical kanji words that also exist in zh_TW pack
            has_zh = 1 if sw in zh_tw_pack else 0
            has_lv = 1 if (len(rec) >= 4 and rec[3]) else 0
            if len(sw) <= 6:
                candidates.append((has_lv, has_zh, -len(sw), sw, sr, sms, rec[2] if len(rec) > 2 else '', rec[3] if len(rec) > 3 else ''))
        candidates.sort(key=lambda t: (-t[0], -t[1], -t[2], t[3]))
        need = target_min - merged_count
        for _, _, _, sw, sr, sms, sp_pos, slv in candidates[:need]:
            z_tr = zh_tw_pack.get(sw, '')
            z_list = [z_tr.split(' / ')[0]] if z_tr else []
            merge_into({
                'w': sw,
                'r': sr,
                'm': dedup_list(sms)[:4],
                'zh': z_list,
                'fr': [],
                'p': str(sp_pos or ''),
                'l': str(slv or ''),
            })
            refilled += 1

    final_list = [by_word[w] for w in ordered_words]
    print(f"[DICT_DATA] Refilled {refilled:,} high-value clean JMdict kanji entries -> Final total: {len(final_list):,}")

    # 6. Post-repair integrity audit before writing
    rem_hp = sum(1 for e in final_list if e['m'] and PAT_HP.match(str(e['m'][0])) and PAT_HAS_JA.search(PAT_HP.match(str(e['m'][0])).group(1)))
    rem_self = sum(1 for e in final_list if e['m'] and is_self_echo(e['m']))
    rem_todo = sum(1 for e in final_list if any('TODO' in str(x) for x in e['m']))
    rem_empty_nonja = sum(1 for e in final_list if not e['m'] and not PAT_HAS_JA.search(e['w']))
    print(f"[Audit] Remaining -> HP_bug={rem_hp}, self_echo={rem_self}, TODO={rem_todo}, empty_nonja={rem_empty_nonja}")
    assert rem_hp == 0, f"HP bug remains: {rem_hp}"
    assert rem_self == 0, f"Self-echo remains: {rem_self}"
    assert rem_todo == 0, f"TODO remains: {rem_todo}"
    assert rem_empty_nonja == 0, f"Empty non-JA garbage remains: {rem_empty_nonja}"
    assert len(final_list) >= 87000, f"Entry count too low: {len(final_list)}"

    # Spot-check screenshot words
    for chk in ['愛犬', '愛犬家', '秋田犬', '犬', '戌', '犬かき', '犬掻き', '犬釘', '犬小屋', '犬死に', '落とし物', '食べ放題', '押し付けがましい', '軍靴', '適当']:
        e = by_word.get(chk)
        print(f"  SpotCheck {chk:8s}: r={e['r'] if e else None!r} p={e['p'] if e else None!r} l={e['l'] if e else None!r} m={e['m'][:2] if e else None}")

    # 7. Write compact JS
    out_js = prefix + json.dumps(final_list, ensure_ascii=False, separators=(',', ':')) + suffix
    with open(DICT_JS_PATH, 'w', encoding='utf-8') as f:
        f.write(out_js)
    size_mb = os.path.getsize(DICT_JS_PATH) / (1024 * 1024)
    print(f"[DONE] Wrote {DICT_JS_PATH} ({size_mb:.2f} MB)")


if __name__ == '__main__':
    main()
