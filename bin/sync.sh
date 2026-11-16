#!/bin/sh
# Carry the skill (engine, templates, learnings, style lock) between machines through its git remote.
#   sh bin/sync.sh status   what is new here and on the remote
#   sh bin/sync.sh pull     get the other machines' work; prints the new learnings; runs the style check when the
#                           engine, the sound engine, the package lock or the references changed
#   sh bin/sync.sh push     send this machine's commits; runs the style check first when this machine changed the
#                           engine, the sound engine or the lock (a push never carries an unchecked look change)
# Commit first (learnings: one line each in learnings/*.md). Learnings from two machines merge by themselves
# (.gitattributes: union); anything else that conflicts stops the pull for a person to decide.
set -e
K=$(cd "$(dirname "$0")/.." && pwd); cd "$K"
STYLE="templates/engine templates/audio templates/project/package-lock.json templates/project/package.json style-lock examples/cake"
up=$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null) || {
  echo "branch $(git rev-parse --abbrev-ref HEAD) tracks no remote branch: git branch --set-upstream-to=<remote>/main"; exit 1; }
remote=${up%%/*}
case ${1:-status} in
status)
  git fetch -q "$remote"
  echo "branch $(git rev-parse --abbrev-ref HEAD) <-> $up: $(git rev-list --count '@{u}..HEAD') to push, $(git rev-list --count 'HEAD..@{u}') to pull"
  git status --short ;;
pull)
  before=$(git rev-parse HEAD)
  git pull --no-rebase --no-edit "$remote" "${up#*/}"
  if [ "$before" = "$(git rev-parse HEAD)" ]; then echo "already up to date"; exit 0; fi
  echo "new learnings:"; git diff "$before" HEAD -- learnings | grep '^+- ' | sed 's/^+/  /' || echo "  (none)"
  if [ -n "$(git diff --name-only "$before" HEAD -- $STYLE)" ]; then
    echo "the engine, sound engine, lock or references changed: running the style check"
    sh bin/style_check.sh
  fi ;;
push)
  [ -z "$(git status --porcelain -- learnings templates bin style-lock SKILL.md)" ] || { echo "uncommitted changes (commit them first):"; git status --short; exit 1; }
  git fetch -q "$remote"
  if [ -n "$(git diff --name-only '@{u}' HEAD -- $STYLE)" ]; then
    echo "this push changes the engine, sound engine, lock or references: running the style check first"
    sh bin/style_check.sh
  fi
  git push "$remote" "HEAD:${up#*/}" ;;
*) sed -n 2,9p "$0"; exit 2 ;;
esac
