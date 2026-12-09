#!/usr/bin/env python3
"""Searches the part of a session's log that was cut away (dfo-coldcut, T13) and prints the best matching pieces, at most 4 000 tokens.

Usage: python3 oppslag.py <session log> <words ...>
Reads the one file it is given, and only a session log: a .jsonl file under <config>/projects/, where <config> is CLAUDE_CONFIG_DIR or ~/.claude.
Stores nothing, sends nothing.
"""
import json
import math
import os
import sys

MAKS_TEGN = 14000   # 4 000 tokens of 3.5 characters
BIT = 1200
EGET_HODE = "[dfo-coldcut "
GAMMELT_HODE = "[dfo-kaldkutt "   # T22: the head before the names changed


def merke(b):
    """What a call was about, short: its file, path, command or pattern."""
    inn = b.get("input") if isinstance(b.get("input"), dict) else {}
    hva = next((inn[k] for k in ("file_path", "notebook_path", "path", "command", "pattern", "url") if isinstance(inn.get(k), str)), "")
    return f"result of {b.get('name')} {hva[:200]}".strip().replace("\n", " ")


VERKTOY = "mcp__dfo-coldcut__oppslag"   # T34 (0.5.6): the lookup as the mod's own tool (hooks/oppslag.ts)


def eget_oppslag(b):
    """T24 KC-4: the mod's own lookup only, as plan.ts kommando() writes it: Bash, `python3 '<root>/oppslag.py' '<log>' <words>`. Any other call that
    names oppslag.py (a Read or an Edit of such a file, say) is searched like the rest. T34 (0.5.6): and a call of the lookup tool."""
    if b.get("name") == VERKTOY:
        return True
    inn = b.get("input") if isinstance(b.get("input"), dict) else {}
    k = inn.get("command")
    return b.get("name") == "Bash" and isinstance(k, str) and k.startswith("python3 ") and "/oppslag.py' '" in k


def tekster(rad, egne, kall):
    """(what, text) of a row of the conversation; the engine's own rows, the mod's heads and earlier lookups are left out."""
    if isinstance(rad, dict) and rad.get("type") == "attachment" and isinstance(rad.get("attachment"), dict) and rad["attachment"].get("type") == "queued_command":
        p = rad["attachment"].get("prompt")      # sent while a turn worked: a row of the log, not of the conversation
        for x in [{"text": p}] if isinstance(p, str) else p if isinstance(p, list) else []:
            if isinstance(x, dict) and isinstance(x.get("text"), str):
                yield "user", x["text"]
        return
    if not isinstance(rad, dict) or rad.get("type") not in ("user", "assistant") or rad.get("isMeta") or not isinstance(rad.get("message"), dict):
        return
    c = rad["message"].get("content")
    for b in [{"type": "text", "text": c}] if isinstance(c, str) else c if isinstance(c, list) else []:
        if not isinstance(b, dict):
            continue
        if b.get("type") == "text" and isinstance(b.get("text"), str):
            if not b["text"].startswith((EGET_HODE, GAMMELT_HODE, "<local-command-", "<command-name>/compact")):
                yield rad["type"], b["text"]
        elif b.get("type") == "tool_use":
            t = json.dumps(b.get("input"), ensure_ascii=False)
            kall[b.get("id")] = merke(b)
            if eget_oppslag(b):
                egne.add(b.get("id"))
            else:
                yield f"call {b.get('name')}", t
        elif b.get("type") == "tool_result" and b.get("tool_use_id") not in egne:
            r = b.get("content")
            for x in [{"text": r}] if isinstance(r, str) else r if isinstance(r, list) else []:
                if isinstance(x, dict) and isinstance(x.get("text"), str):
                    yield kall.get(b.get("tool_use_id"), "result"), x["text"]


def biter(tekst):
    """Pieces of about BIT characters, at line breaks; a longer line is split with an overlap, so no word is lost in a seam."""
    ut = ""
    for linje in tekst.splitlines(keepends=True):
        deler = [linje] if len(linje) <= BIT else [linje[i:i + BIT] for i in range(0, len(linje), BIT - 100)]
        for d in deler:
            if ut and len(ut) + len(d) > BIT:
                yield ut
                ut = ""
            ut += d
    if ut:
        yield ut


def tillatt(sti):
    """T33 4b (T32 M3): None when the file is a session log, a .jsonl file under <config>/projects/ (CLAUDE_CONFIG_DIR, else ~/.claude); else why not.
    Both are taken with their links resolved, so `..` or a link out of the folder is refused too."""
    konfig = os.path.expanduser(os.environ.get("CLAUDE_CONFIG_DIR") or os.path.join("~", ".claude"))
    rot = os.path.normcase(os.path.realpath(os.path.join(konfig, "projects")))
    fil = os.path.normcase(os.path.realpath(sti))
    try:
        under = fil != rot and os.path.commonpath([rot, fil]) == rot
    except ValueError:      # another drive on Windows
        under = False
    if under and fil.endswith(".jsonl"):
        return None
    return "Reads only a session log: a .jsonl file under the projects folder of Claude Code's config (CLAUDE_CONFIG_DIR or ~/.claude)."


def finn(sti, ordene):
    rader = []
    with open(sti, encoding="utf-8", errors="replace") as f:
        for linje in f:
            try:
                rader.append(json.loads(linje))
            except ValueError:
                pass
    grenser = [i for i, r in enumerate(rader) if isinstance(r, dict) and r.get("subtype") == "compact_boundary"]
    egne, kall, alle, sett = set(), {}, [], set()
    for r in rader[:grenser[-1]] if grenser else rader:
        for hva, t in tekster(r, egne, kall):
            for b in biter(t):
                if b.strip() and b.strip() not in sett:
                    sett.add(b.strip())
                    alle.append((hva, b.strip(), b.lower()))
    ordene = sorted({o.lower() for o in ordene})
    vekt = {o: math.log(1 + len(alle) / (1 + sum(o in b for _, _, b in alle))) for o in ordene}
    poeng = [(sum(vekt[o] for o in ordene if o in b), i) for i, (_, _, b) in enumerate(alle)]
    ut, n = [], 0
    for p, i in sorted(poeng, reverse=True):
        if p <= 0:
            break
        t = f"--- {alle[i][0]} (piece {i + 1} of {len(alle)})\n{alle[i][1]}\n"
        if n + len(t) > MAKS_TEGN - 1:
            break
        ut.append(t)
        n += len(t)
    return "".join(ut) or "No matches. Try other words (a name, a path, a number).\n"


def main(arg):
    ordene = " ".join(arg[1:]).split()
    if not ordene:
        print(__doc__, file=sys.stderr)
        return 2
    nei = tillatt(arg[0])
    if nei:
        print(nei, file=sys.stderr)
        return 2
    try:
        print(finn(arg[0], ordene), end="")
    except OSError as e:
        print(f"Cannot read the log: {e.strerror}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
