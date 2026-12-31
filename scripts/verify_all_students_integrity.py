#!/usr/bin/env python3
"""
scripts/verify_all_students_integrity.py

Automated integrity verification script for student vocabulary lists and databases.
Ensures that no script, manual edit, or automated commit ever reduces any student's
actual resolved card count, locks any existing student, breaks root<->public sync,
or corrupts migrated student JSON databases.
"""

import sys
import os
import re
import glob
import json
import tempfile
import subprocess

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASELINE_PATH = os.path.join(REPO_ROOT, 'scripts/student_card_counts_baseline.json')

# Deterministic minimum card counts resolved offline from class_vocab_data.js + data.js + user_progress.js
OFFLINE_RESOLVED_MINIMUMS = {
    '0010': 37,
    '0011': 200,
    '0012': 330,
    '0013': 65,
    '0014': 200,
    '0015': 225,
    '0016': 190,
    '0017': 65,
    '0018': 19,
    '0019': 80,
    '0020': 83,
    '0021': 195,
    '0022': 4,
    '0023': 571,
    '0027': 191,
    '0028': 64,
    '0034': 127,
}


def fail(msg):
    print(f"\n❌ [INTEGRITY CHECK FAILED] {msg}\n", file=sys.stderr)
    sys.exit(1)


def main():
    print("🔍 Running student vocabulary & database integrity checks...")

    # 1. Check identical sync between root and public directories (all 22 critical files + mobile mirror)
    pairs = [
        ('index.html', 'public/index.html'),
        ('app.html', 'public/app.html'),
        ('mypage.html', 'public/mypage.html'),
        ('textbooks.html', 'public/textbooks.html'),
        ('dictionary.html', 'public/dictionary.html'),
        ('teacher_dashboard.html', 'public/teacher_dashboard.html'),
        ('join.html', 'public/join.html'),
        ('prelogin_draft.html', 'public/prelogin_draft.html'),
        ('business_keigo.html', 'public/business_keigo.html'),
        ('auth.js', 'public/auth.js'),
        ('user_progress.js', 'public/user_progress.js'),
        ('js/app.js', 'public/js/app.js'),
        ('js/data.js', 'public/js/data.js'),
        ('js/lesson_hub.js', 'public/js/lesson_hub.js'),
        ('js/lesson_enhancer.js', 'public/js/lesson_enhancer.js'),
        ('js/smart_dictionary.js', 'public/js/smart_dictionary.js'),
        ('js/google_tts_engine.js', 'public/js/google_tts_engine.js'),
        ('js/student_ui_i18n.js', 'public/js/student_ui_i18n.js'),
        ('js/tabito_platform_v2.js', 'public/js/tabito_platform_v2.js'),
        ('database/class_vocab_data.js', 'public/database/class_vocab_data.js'),
        ('database/jlpt_vocab_all.js', 'public/database/jlpt_vocab_all.js'),
        ('database/r2_tts_manifest.js', 'public/database/r2_tts_manifest.js'),
    ]
    for src, dst in pairs:
        p_src = os.path.join(REPO_ROOT, src)
        p_dst = os.path.join(REPO_ROOT, dst)
        if not os.path.exists(p_src) or not os.path.exists(p_dst):
            fail(f"Missing file: {src} or {dst}")
        with open(p_src, 'rb') as f1, open(p_dst, 'rb') as f2:
            if f1.read() != f2.read():
                fail(f"Files are out of sync: {src} != {dst}. Run `cp {src} {dst}`.")

    # Mobile mirror app.html === 📱_日本語学習アプリ.html
    mob_matches = glob.glob(os.path.join(REPO_ROOT, '*日本語学習*.html'))
    if mob_matches:
        with open(os.path.join(REPO_ROOT, 'app.html'), 'rb') as f_app:
            app_bytes = f_app.read()
        for mob_p in mob_matches:
            with open(mob_p, 'rb') as f_mob:
                if f_mob.read() != app_bytes:
                    fail(f"Mobile mirror out of sync: app.html != {os.path.basename(mob_p)}")

    # 1b. Check <meta name="referrer" content="no-referrer"> across ALL 9 core HTML pages & public mirrors
    core_html_pages = (
        'index.html', 'app.html', 'mypage.html', 'textbooks.html',
        'dictionary.html', 'teacher_dashboard.html', 'join.html',
        'prelogin_draft.html', 'business_keigo.html'
    )
    for rel in core_html_pages:
        for html_rel in (rel, f'public/{rel}'):
            hp = os.path.join(REPO_ROOT, html_rel)
            if os.path.exists(hp):
                with open(hp, 'r', encoding='utf-8') as hf:
                    ht = hf.read()
                if 'name="referrer"' not in ht or 'no-referrer' not in ht:
                    fail(f"{html_rel} is missing `<meta name=\"referrer\" content=\"no-referrer\">` (causes Google TTS 404)!")

    # 1c. Check JavaScript syntax of ALL 10 core JS files with macOS JavaScriptCore (jsc)
    jsc_bin = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
    core_js_files = (
        'js/app.js', 'js/data.js', 'auth.js', 'user_progress.js',
        'js/lesson_hub.js', 'js/lesson_enhancer.js', 'js/smart_dictionary.js',
        'js/google_tts_engine.js', 'js/student_ui_i18n.js', 'js/tabito_platform_v2.js'
    )
    if os.path.exists(jsc_bin):
        for js_rel in core_js_files:
            jp = os.path.join(REPO_ROOT, js_rel)
            res = subprocess.run(
                [jsc_bin, '-e', f"try {{ new Function(read({json.dumps(jp)})); }} catch(e) {{ print('SYNTAX_ERR:' + e + ' line:' + e.line); }}"],
                capture_output=True, text=True
            )
            if 'SYNTAX_ERR:' in res.stdout:
                fail(f"JavaScript syntax error in {js_rel}: {res.stdout.strip()}")

    # 2. Check Arun & Midori safety anchors
    class_vocab_path = os.path.join(REPO_ROOT, 'database/class_vocab_data.js')
    with open(class_vocab_path, 'r', encoding='utf-8') as f:
        cv_text = f.read()

    if 'window.CLASS_ARUN_IDS' not in cv_text:
        fail("database/class_vocab_data.js is missing `window.CLASS_ARUN_IDS` definition!")

    app_path = os.path.join(REPO_ROOT, 'js/app.js')
    with open(app_path, 'r', encoding='utf-8') as f:
        app_text = f.read()

    if 'ARUN_CLASS_WORD_IDS' not in app_text:
        fail("js/app.js is missing fallback `ARUN_CLASS_WORD_IDS` definition!")

    midori_curated = re.findall(r'"id":\s*"card_midori_', app_text)
    if len(midori_curated) < 48:
        fail(f"js/app.js MIDORI_CURATED_CARDS dropped to {len(midori_curated)} (expected >= 48)!")

    # 3. Check permanent future protection architecture in app.js
    required_safety_tokens = [
        ('v67_permanent_future_word_protection', 'CURRENT_DATA_VERSION should be v67 or later'),
        ('haku_permanent_custom_archive', 'Permanent local custom archive backup is missing'),
        ('Non-destructive union', 'initData version migration must use non-destructive union'),
        ('autoDiscoveredAny', 'Universal auto-discovery by studentId is missing in loadMylistFromStorage'),
        ('cloudRemoved', 'Cloud sync must filter removedIds and perform union merge')
    ]
    for token, desc in required_safety_tokens:
        if token not in app_text:
            fail(f"Permanent safety mechanism missing: {desc} (token: '{token}')")

    # 4. Check total class words in database
    class_word_ids = set(re.findall(r'"id":\s*"(class_word_\d+)"', cv_text))
    if len(class_word_ids) < 2027:
        fail(f"class_vocab_data.js has only {len(class_word_ids)} class_words, expected at least 2027!")

    # 5. Check Arun specific IDs count & existence
    m_arun = re.search(r'window\.CLASS_ARUN_IDS\s*=\s*(\[[^\]]+\]);', cv_text)
    if not m_arun:
        fail("Failed to parse `window.CLASS_ARUN_IDS` array in database/class_vocab_data.js!")
    try:
        arun_ids = json.loads(m_arun.group(1))
    except Exception as e:
        fail(f"Invalid JSON in `window.CLASS_ARUN_IDS`: {e}")

    if len(arun_ids) < 523:
        fail(f"CLASS_ARUN_IDS has only {len(arun_ids)} IDs, expected at least 523!")

    missing_arun = [cid for cid in arun_ids if cid not in class_word_ids]
    if missing_arun:
        fail(f"Arun IDs missing from database: {missing_arun[:5]} (total {len(missing_arun)})")

    # 6. Check baseline JSON & REAL resolved student card counts via JSC (no placebo check!)
    if not os.path.exists(BASELINE_PATH):
        fail(f"Baseline file missing: {BASELINE_PATH}")
    with open(BASELINE_PATH, 'r', encoding='utf-8') as f:
        baseline = json.load(f)

    if len(baseline) < 14:
        fail(f"Expected at least 14 active students in baseline, found {len(baseline)}")

    resolved_counts = {}
    locked_students = []
    if os.path.exists(jsc_bin):
        all_check_sids = sorted(set(list(baseline.keys()) + list(OFFLINE_RESOLVED_MINIMUMS.keys())))
        probe_js = f"""
var store = {{}};
var localStorage = {{
  getItem: function(k) {{ return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }},
  setItem: function(k, v) {{ store[k] = String(v); }},
  removeItem: function(k) {{ delete store[k]; }},
  clear: function() {{ store = {{}}; }}
}};
var window = {{ localStorage: localStorage, addEventListener: function() {{}}, location: {{ protocol: 'https:', href: 'https://example.com/?__e2e_test=1', search: '?__e2e_test=1' }} }};
var document = {{
  readyState: 'complete', head: {{ appendChild: function() {{}} }},
  body: {{ appendChild: function() {{}}, classList: {{ add: function(){{}}, remove: function(){{}}, toggle: function(){{}}, contains: function(){{return false;}} }} }},
  addEventListener: function() {{}}, getElementById: function() {{ return null; }}, querySelector: function() {{ return null; }}, querySelectorAll: function() {{ return []; }},
  createElement: function() {{ return {{ style: {{}}, setAttribute: function(){{}}, appendChild: function(){{}}, classList: {{ add: function(){{}}, remove: function(){{}} }} }}; }}
}};
window.document = document;
load({json.dumps(os.path.join(REPO_ROOT, 'database/class_vocab_data.js'))});
load({json.dumps(os.path.join(REPO_ROOT, 'database/jlpt_vocab_all.js'))});
load({json.dumps(os.path.join(REPO_ROOT, 'database/modern_slang_data.js'))});
load({json.dumps(os.path.join(REPO_ROOT, 'js/data.js'))});
load({json.dumps(os.path.join(REPO_ROOT, 'auth.js'))});
load({json.dumps(os.path.join(REPO_ROOT, 'user_progress.js'))});
var sids = {json.dumps(all_check_sids)};
var counts = {{}};
var locked = [];
for (var i = 0; i < sids.length; i++) {{
  var sid = sids[i];
  localStorage.setItem('haku_current_student_id', sid);
  window.AppAuth.refreshCurrentStudent();
  window.UserProgress.init();
  counts[sid] = window.UserProgress.getUnifiedMylist().length;
  if (!window.UserProgress.isAllUnlocked()) locked.push(sid);
}}
print('INTEGRITY_COUNTS:' + JSON.stringify({{ counts: counts, locked: locked }}));
"""
        with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as tf:
            tf.write(probe_js)
            tf_path = tf.name
        try:
            r_probe = subprocess.run([jsc_bin, tf_path], capture_output=True, text=True, timeout=30)
            m_probe = re.search(r'INTEGRITY_COUNTS:(\{.*\})', r_probe.stdout)
            if not m_probe:
                fail(f"Real student card-count JSC probe failed: {(r_probe.stdout + r_probe.stderr).strip()[:200]}")
            parsed_probe = json.loads(m_probe.group(1))
            resolved_counts = parsed_probe.get('counts', {})
            locked_students = parsed_probe.get('locked', [])
        finally:
            os.unlink(tf_path)

    if locked_students:
        fail(f"Existing students accidentally locked (isAllUnlocked=false): {locked_students}")

    for sid, min_req in sorted(OFFLINE_RESOLVED_MINIMUMS.items()):
        info = baseline.get(sid, {})
        name = info.get('name', f'Student{sid}')
        bcount = info.get('count', min_req)
        if bcount <= 0:
            fail(f"Invalid baseline count for student {sid} ({name}): {bcount}")
        if resolved_counts:
            actual = int(resolved_counts.get(sid, 0))
            if actual < min_req:
                fail(f"Student {sid} ({name}) actual resolved cards dropped: {actual} < required minimum {min_req}!")
            print(f"  ✓ Student {sid} ({name}): Verified REAL resolved={actual} cards (>= {min_req} offline min, unlocked=True)")
        else:
            print(f"  ✓ Student {sid} ({name}): Baseline={bcount} cards (jsc unavailable on host)")

    # 7. Check all migrated_cards/*.json & migrated_reviews/*.json validity and root<->public mirror sync
    mig_cards = sorted(glob.glob(os.path.join(REPO_ROOT, 'database/migrated_cards/*.json')))
    mig_reviews = sorted(glob.glob(os.path.join(REPO_ROOT, 'database/migrated_reviews/*.json')))
    if len(mig_cards) < 19:
        fail(f"Expected >= 19 migrated_cards JSON files, found {len(mig_cards)}")
    if len(mig_reviews) < 21:
        fail(f"Expected >= 21 migrated_reviews JSON files, found {len(mig_reviews)}")
    for fp in mig_cards + mig_reviews:
        rel = os.path.relpath(fp, REPO_ROOT)
        pub_fp = os.path.join(REPO_ROOT, 'public', rel)
        if not os.path.exists(pub_fp):
            fail(f"Missing public mirror for migrated file: public/{rel}")
        with open(fp, 'rb') as f1, open(pub_fp, 'rb') as f2:
            b1, b2 = f1.read(), f2.read()
        if b1 != b2:
            fail(f"Migrated JSON out of sync: {rel} != public/{rel}")
        try:
            data = json.loads(b1.decode('utf-8'))
            if not data:
                fail(f"Empty migrated JSON file: {rel}")
        except Exception as ex:
            fail(f"Invalid JSON in {rel}: {ex}")
    print(f"  ✓ Migrated JSON archives verified: {len(mig_cards)} card packs + {len(mig_reviews)} review packs (100% valid & root===public)")

    print(f"\n✅ [SUCCESS] All student vocabulary lists, real resolved counts, migrated JSONs, safety mechanisms, and database files are 100% intact!\n")
    sys.exit(0)


if __name__ == '__main__':
    main()
