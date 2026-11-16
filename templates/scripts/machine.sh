# Sourced (not run) by build.sh, scripts/py and bin/new_short.sh: loads this machine's settings.
# File: $CARTOON_SHORTS_ENV, else ${XDG_CONFIG_HOME:-~/.config}/cartoon-3d-shorts/machine.env (written by the skill's
# bin/machine.sh). Plain KEY=value lines, # comments, a leading ~ is expanded. A variable already set in the
# environment wins over the file, so `GL=swangle sh build.sh` still works.
MACHINE_ENV=${CARTOON_SHORTS_ENV:-${XDG_CONFIG_HOME:-$HOME/.config}/cartoon-3d-shorts/machine.env}
if [ -f "$MACHINE_ENV" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    case $line in ''|'#'*) continue;; esac
    k=${line%%=*}; v=${line#*=}
    case $k in *[!A-Z0-9_]*|'') continue;; esac
    case $v in '~'*) v=$HOME${v#\~};; esac
    eval "set_=\${$k+x}"
    [ -n "$set_" ] || { eval "$k=\$v"; export "$k"; }
  done < "$MACHINE_ENV"
fi
# defaults when the file is missing a key
: "${LEMO_OPUSCAR_HOME:=$HOME/lemo-opuscar}"
if [ -z "${PY:-}" ]; then
  if [ -x "$LEMO_OPUSCAR_HOME/.venv/bin/python" ]; then PY=$LEMO_OPUSCAR_HOME/.venv/bin/python
  elif [ -x "$LEMO_OPUSCAR_HOME/.venv/Scripts/python.exe" ]; then PY=$LEMO_OPUSCAR_HOME/.venv/Scripts/python.exe
  else PY=python3; fi
fi
: "${GL:=angle}" "${WORKERS:=2}" "${LEMO_FETCH:=0}" "${WHISPER_MODEL:=base.en}"
export LEMO_OPUSCAR_HOME PY GL WORKERS LEMO_FETCH WHISPER_MODEL
