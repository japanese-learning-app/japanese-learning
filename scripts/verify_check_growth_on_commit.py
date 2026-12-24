#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/verify_check_growth_on_commit.py

Git pre-commit フック用「回帰テスト減少永久禁止＆スマート保護ゲート（Non-Decreasing Protection Gate）」。
- いかなる場合も過去のコミットより min_regression_checks / min_protected_fixes が減ることを永久禁止する。
- protected_fixes 件数と min_protected_fixes の整合、および台帳/回帰スクリプトの未ステージ(git add漏れ)を検出する。
- 新機能・バグ修正時は +1項目以上の新規追加を推奨しつつ、細かなUI調整（色・余白・文言など）では
  既存テストの最新化や件数維持（減少なし）でのコミットを許可し、テストの無制限な肥大化を防ぐ。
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


def evaluate_policy(prev_checks, prev_fixes, curr_checks, curr_fixes, curr_min_fixes, has_app_diff, test_files_updated):
    """純粋関数として保護判定を実行し (ok: bool, status_code: str, message: str) を返す。"""
    if curr_fixes != curr_min_fixes:
        return (
            False,
            'MISMATCH_FIX_COUNT',
            f"❌ [テスト保護ゲート] {REGISTRY_REL} の protected_fixes 件数({curr_fixes}) と "
            f"min_protected_fixes({curr_min_fixes}) が一致していません。"
        )

    if curr_checks < prev_checks or curr_fixes < prev_fixes:
        return (
            False,
            'DECREASE_BLOCKED',
            f"❌ [テスト保護ゲート違反] 回帰テスト項目数または保護台帳件数が減少しています（削除禁止）！\n"
            f"   チェック項目数: {prev_checks} ➔ {curr_checks}\n"
            f"   保護台帳件数  : {prev_fixes} ➔ {curr_fixes}"
        )

    if curr_checks > prev_checks or curr_fixes > prev_fixes:
        return (
            True,
            'GREW',
            f"📈 [テスト保護ゲート] 回帰テスト項目数: {prev_checks} ➔ {curr_checks} 項目 "
            f"(+{curr_checks - prev_checks} 追加) / 保護台帳: {prev_fixes} ➔ {curr_fixes} 件 (+{curr_fixes - prev_fixes}) OK"
        )

    if has_app_diff and test_files_updated:
        return (
            True,
            'UPDATED_EXISTING',
            f"🔄 [テスト保護ゲート] 既存回帰テストを最新仕様へ更新（現行 {curr_checks} 項目 / 保護台帳 {curr_fixes} 件を維持・減少なし）OK"
        )

    if has_app_diff:
        return (
            True,
            'KEPT_FOR_UI_TWEAK',
            f"🔒 [テスト保護ゲート] 現行 {curr_checks} 項目 / 保護台帳 {curr_fixes} 件を維持（減少なし・細かなUI/文言修正OK。新機能・バグ修正時は +1項目追加を推奨）"
        )

    return (
        True,
        'NO_APP_DIFF',
        f"🔒 [テスト保護ゲート] アプリ本体変更なし — 現行 {curr_checks} 項目 / 保護台帳 {curr_fixes} 件を維持 OK"
    )


def run_self_test():
    cases = [
        # 1. Decrease must ALWAYS be blocked
        (evaluate_policy(221, 208, 220, 208, 208, True, True), False, 'DECREASE_BLOCKED'),
        (evaluate_policy(221, 208, 221, 207, 207, False, False), False, 'DECREASE_BLOCKED'),
        # 2. Registry mismatch must be blocked
        (evaluate_policy(221, 208, 221, 208, 209, False, False), False, 'MISMATCH_FIX_COUNT'),
        # 3. Updating existing test without growing count is allowed
        (evaluate_policy(221, 208, 221, 208, 208, True, True), True, 'UPDATED_EXISTING'),
        # 4. Small UI/text tweak keeping all existing checks is allowed
        (evaluate_policy(221, 208, 221, 208, 208, True, False), True, 'KEPT_FOR_UI_TWEAK'),
        # 5. Adding +1 new check & fix is allowed
        (evaluate_policy(221, 208, 222, 209, 209, True, True), True, 'GREW'),
    ]
    for idx, (res, exp_ok, exp_code) in enumerate(cases, 1):
        ok_flag, code, msg = res
        if ok_flag != exp_ok or code != exp_code:
            print(f"❌ Self-test case #{idx} failed: got ({ok_flag}, {code}), expected ({exp_ok}, {exp_code})", file=sys.stderr)
            sys.exit(1)
    print("SELF_TEST_OK: all 6 smart non-decreasing protection gate cases passed")
    sys.exit(0)


def main():
    if '--self-test' in sys.argv:
        run_self_test()

    simulate_app_edit = '--simulate-app-edit' in sys.argv

    is_amend = detect_is_amend() and not simulate_app_edit
    baseline_ref = 'HEAD'
    if is_amend and run_git(['rev-parse', '--verify', 'HEAD~1']).returncode == 0:
        baseline_ref = 'HEAD~1'

    base_res = run_git(['show', f'{baseline_ref}:{REGISTRY_REL}'])
    if base_res.returncode != 0:
        print("ℹ️  [テスト保護ゲート] 初回台帳コミットのため通過します。")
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

    if not simulate_app_edit:
        unstaged = run_git(['diff', '--name-only', '--', REGISTRY_REL, REGRESSION_REL]).stdout.strip()
        if unstaged:
            print(
                f"❌ [テスト保護ゲート] 以下の保護スクリプト/台帳に未ステージ(git add 漏れ)の変更があります:\n"
                f"   {unstaged.splitlines()}\n"
                f"👉 git add {REGISTRY_REL} {REGRESSION_REL} を実行してからコミットしてください。",
                file=sys.stderr
            )
            sys.exit(1)

    if simulate_app_edit:
        substantive_app_files = ['app.html (simulated)']
        test_files_updated = False
    else:
        staged_res = run_git(['diff', '--cached', '--name-only', baseline_ref])
        staged_files = [p.strip() for p in staged_res.stdout.splitlines() if p.strip()]
        test_files_updated = (REGRESSION_REL in staged_files) or (REGISTRY_REL in staged_files)
        substantive_app_files = []
        for fpath in staged_files:
            if fpath in EXEMPT_JS_FILES:
                continue
            if fpath.endswith(('.html', '.js', '.css')):
                if has_substantive_diff(baseline_ref, fpath):
                    substantive_app_files.append(fpath)

    ok_flag, _, msg = evaluate_policy(
        prev_checks=prev_checks,
        prev_fixes=prev_fixes,
        curr_checks=curr_checks,
        curr_fixes=curr_fixes,
        curr_min_fixes=curr_min_fixes,
        has_app_diff=bool(substantive_app_files),
        test_files_updated=test_files_updated,
    )
    if not ok_flag:
        print(msg, file=sys.stderr)
        sys.exit(1)
    print(msg)
    sys.exit(0)


if __name__ == '__main__':
    main()
