#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/verify_check_growth_on_commit.py

Git pre-commit フック用「回帰テスト項目数 単調増加ラチェット（Monotonic Growth Gate）」。
- いかなる場合も過去のコミットより min_regression_checks / min_protected_fixes が減ることを禁止する。
- アプリ本体ファイル（.html / .js / .css ※自動キャッシュバスター行・R2音声マニフェスト単体更新を除く）に
  実質的な変更があるコミットでは、必ず前回より +1項目以上 回帰テスト項目数と保護台帳件数が
  増加していることを強制する（既存チェックへの相乗りによる件数据え置きを自動ブロック）。
"""

import os
import re
import sys
import json
import subprocess

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGISTRY_REL = 'scripts/protected_fixes_registry.json'
REGRESSION_REL = 'scripts/verify_all_regressions.py'
EXEMPT_JS_FILES = {
    'database/r2_tts_manifest.js',
    'public/database/r2_tts_manifest.js',
}


def run_git(args):
    return subprocess.run(
        ['git', '-C', REPO_ROOT] + args,
        capture_output=True, text=True
    )


def detect_is_amend():
    pid = os.getppid()
    for _ in range(5):
        if pid <= 1:
            break
        res = subprocess.run(
            ['ps', '-o', 'ppid=,args=', '-p', str(pid)],
            capture_output=True, text=True
        )
        if res.returncode != 0 or not res.stdout.strip():
            break
        parts = res.stdout.strip().split(None, 1)
        next_pid = int(parts[0]) if parts and parts[0].isdigit() else 0
        cmd_args = parts[1] if len(parts) > 1 else ''
        if 'git' in cmd_args and 'commit' in cmd_args and '--amend' in cmd_args:
            return True
        pid = next_pid
    return False


def normalize_cache_bust(line_body):
    s = re.sub(r'(\.js)\?v=[0-9_]+', r'\1?v=__CB__', line_body)
    s = re.sub(
        r"const CURRENT_DATA_VERSION = ['\"][^'\"]+['\"];",
        "const CURRENT_DATA_VERSION = '__CB__';",
        s
    )
    return s


def has_substantive_diff(baseline_ref, rel_path):
    res = run_git(['diff', '--cached', '-U0', baseline_ref, '--', rel_path])
    if res.returncode != 0:
        return True
    removed_norm = []
    added_norm = []
    for line in res.stdout.splitlines():
        if line.startswith('---') or line.startswith('+++'):
            continue
        if line.startswith('-'):
            removed_norm.append(normalize_cache_bust(line[1:]))
        elif line.startswith('+'):
            added_norm.append(normalize_cache_bust(line[1:]))
    return removed_norm != added_norm


def main():
    simulate_app_edit = '--simulate-app-edit' in sys.argv

    is_amend = detect_is_amend() and not simulate_app_edit
    baseline_ref = 'HEAD'
    if is_amend and run_git(['rev-parse', '--verify', 'HEAD~1']).returncode == 0:
        baseline_ref = 'HEAD~1'

    base_res = run_git(['show', f'{baseline_ref}:{REGISTRY_REL}'])
    if base_res.returncode != 0:
        print("ℹ️  [単調増加ラチェット] 初回台帳コミットのため通過します。")
        sys.exit(0)

    try:
        base_reg = json.loads(base_res.stdout)
    except Exception as e:
        print(f"❌ 過去台帳のJSONパースエラー: {e}", file=sys.stderr)
        sys.exit(1)

    prev_checks = base_reg.get('min_regression_checks', 27)
    prev_fixes = base_reg.get('min_protected_fixes', len(base_reg.get('protected_fixes', [])))

    reg_path = os.path.join(REPO_ROOT, REGISTRY_REL)
    try:
        with open(reg_path, 'r', encoding='utf-8') as f:
            curr_reg = json.loads(f.read())
    except Exception as e:
        print(f"❌ {REGISTRY_REL} の読み込みエラー: {e}", file=sys.stderr)
        sys.exit(1)

    curr_checks = curr_reg.get('min_regression_checks', 0)
    curr_fixes = len(curr_reg.get('protected_fixes', []))
    curr_min_fixes = curr_reg.get('min_protected_fixes', 0)

    if curr_fixes != curr_min_fixes:
        print(
            f"❌ [単調増加ラチェット] {REGISTRY_REL} の protected_fixes 件数({curr_fixes}) と "
            f"min_protected_fixes({curr_min_fixes}) が一致していません。",
            file=sys.stderr
        )
        sys.exit(1)

    if not simulate_app_edit:
        unstaged = run_git(['diff', '--name-only', '--', REGISTRY_REL, REGRESSION_REL]).stdout.strip()
        if unstaged:
            print(
                f"❌ [単調増加ラチェット] 以下の保護スクリプト/台帳に未ステージ(git add 漏れ)の変更があります:\n"
                f"   {unstaged.splitlines()}\n"
                f"👉 git add {REGISTRY_REL} {REGRESSION_REL} を実行してからコミットしてください。",
                file=sys.stderr
            )
            sys.exit(1)

    if curr_checks < prev_checks or curr_fixes < prev_fixes:
        print(
            f"❌ [単調増加ラチェット違反] 回帰テスト項目数または保護台帳件数が減少しています！\n"
            f"   チェック項目数: {prev_checks} ➔ {curr_checks}\n"
            f"   保護台帳件数  : {prev_fixes} ➔ {curr_fixes}",
            file=sys.stderr
        )
        sys.exit(1)

    if simulate_app_edit:
        substantive_app_files = ['app.html (simulated)']
    else:
        staged_res = run_git(['diff', '--cached', '--name-only', baseline_ref])
        staged_files = [p.strip() for p in staged_res.stdout.splitlines() if p.strip()]
        substantive_app_files = []
        for fpath in staged_files:
            if fpath in EXEMPT_JS_FILES:
                continue
            if fpath.endswith(('.html', '.js', '.css')):
                if has_substantive_diff(baseline_ref, fpath):
                    substantive_app_files.append(fpath)

    if substantive_app_files:
        if curr_checks < prev_checks + 1 or curr_fixes < prev_fixes + 1:
            next_checks = prev_checks + 1
            next_fixes = prev_fixes + 1
            print(
                f"\n❌ [単調増加ゲート拒否] アプリのファイルが変更されましたが、自動回帰テスト項目数が増えていません！\n"
                f"   変更ファイル例: {', '.join(substantive_app_files[:5])}\n"
                f"   回帰テスト項目数: 前回 {prev_checks}項目 ➔ 今回 {curr_checks}項目（据え置き禁止・{next_checks}項目以上が必須）\n"
                f"   恒久保護台帳件数: 前回 {prev_fixes}件 ➔ 今回 {curr_fixes}件（据え置き禁止・{next_fixes}件以上が必須）\n\n"
                f"👉 解決手順（修正依頼を受けるたびに必ず +1項目以上 積み上げるルール）:\n"
                f"   1. {REGRESSION_REL} の [G] 枠（F6の直上）に今回の修正を検証する独立チェック（G1, G2...）を +1項目 追加する\n"
                f"   2. {REGISTRY_REL} に FIX-{next_fixes:03d} を追記し、\n"
                f"      \"min_regression_checks\": {next_checks}, \"min_protected_fixes\": {next_fixes} に更新する\n"
                f"   3. git add {REGRESSION_REL} {REGISTRY_REL} してから再コミットする\n",
                file=sys.stderr
            )
            sys.exit(1)

    if curr_checks > prev_checks or curr_fixes > prev_fixes:
        print(
            f"📈 [単調増加ラチェット] 回帰テスト項目数: {prev_checks} ➔ {curr_checks} 項目 "
            f"(+{curr_checks - prev_checks} 増加！) / 保護台帳: {prev_fixes} ➔ {curr_fixes} 件 (+{curr_fixes - prev_fixes}) OK"
        )
    else:
        print(
            f"🔒 [単調増加ラチェット] アプリ本体変更なし — 現行 {curr_checks} 項目 / 保護台帳 {curr_fixes} 件を維持 OK"
        )
    sys.exit(0)


if __name__ == '__main__':
    main()
