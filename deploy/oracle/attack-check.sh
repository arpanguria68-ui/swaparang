#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-only
#
# Turn the attack check service on or off. It scores texts for prompt injection and never goes online itself.
#   sudo ./attack-check.sh on     fetch the model once (about 0.7 GB, checked), start the service, connect the app
#   sudo ./attack-check.sh off    disconnect the app and stop the service; the model files stay
# The guardrail that uses it is switched on under Guardrails in the admin panel.
set -euo pipefail
cd "$(dirname "$0")"
die() { echo "attack-check: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "run it with sudo"
[ -f .env ] || die "no .env here"

REPO=https://huggingface.co/Horizon-Labs/prompt-injection-guard-base/resolve/ada120c45cc8b32ef3e692b84f9cb3810bb3ed89
MODEL_SHA=2a54630d9292ab0b08f9bceebae997aff1247440128957323af6f4a83f147d59
WORDS_SHA=d7b0f29200689f4cfd05500ca27aefde6b640efed487b8d9f8f7005beeac61b1

set_env() { # name value: replaces the line, or adds it; the file keeps its owner and rights
  if grep -q "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else printf '\n%s=%s\n' "$1" "$2" >> .env; fi
}
fetch() { # path sha256
  local to="models/guard/$(basename "$1")"
  echo "$2  $to" | sha256sum -c --quiet - 2> /dev/null && return
  curl -fsSL --retry 3 -o "$to.part" "$REPO/$1"
  echo "$2  $to.part" | sha256sum -c --quiet - || { rm -f "$to.part"; die "$1 is not the expected file"; }
  chmod 644 "$to.part"
  mv "$to.part" "$to"
}
healthy() { # container
  for _ in $(seq 60); do
    [ "$(docker inspect "$1" --format '{{.State.Health.Status}}' 2> /dev/null)" = healthy ] && return 0
    sleep 3
  done
  return 1
}
profiles() { sed -n 's/^COMPOSE_PROFILES=//p' .env | tail -1 | tr -d "\"' " | tr , '\n' | grep -vx guard | grep . | paste -sd, - || true; }

off() {
  set_env GUARD_URL ""
  set_env COMPOSE_PROFILES "$(profiles)"
  docker compose up -d --no-build --no-deps cloak
  docker compose --profile guard rm -sf guard
}

case "${1:-}" in
  on)
    mkdir -p models/guard
    fetch onnx/model_quantized.onnx "$MODEL_SHA"
    fetch tokenizer.json "$WORDS_SHA"
    docker compose --profile guard up -d --build --no-deps guard
    healthy "$(docker compose --profile guard ps -q guard)" || { docker compose --profile guard rm -sf guard; die "the service did not start; the app was not touched"; }
    rest="$(profiles)"
    set_env COMPOSE_PROFILES "${rest:+$rest,}guard"
    set_env GUARD_URL http://guard:8091
    docker compose up -d --no-build --no-deps cloak
    healthy cloak-cloak-1 || { off; die "the app did not become healthy with it; it is off again"; }
    echo "attack-check: on" ;;
  off) off; healthy cloak-cloak-1 || die "off, but the app is not healthy: docker logs cloak-cloak-1"; echo "attack-check: off" ;;
  *) die "usage: attack-check.sh on | off" ;;
esac
