#!/bin/bash
# Gets everything the video maker needs into $WRONGBORN (default /opt/wrongborn). Can be run again; it skips what is there.
set -e; REPO="$(cd "$(dirname "$0")/.." && pwd)"; W="${WRONGBORN:-/opt/wrongborn}"; mkdir -p "$W/models"; cd "$W"; HF=https://huggingface.co; P=""
get() { # repository revision folder file
  local to="models/$3/$4"; mkdir -p "$(dirname "$to")"; [ -f "$to" ] || { curl -fsSL --retry 5 --retry-all-errors -C - -o "$to.part" "$HF/$1/resolve/$2/$4" && mv "$to.part" "$to"; }; }
python() { # the processor-only PyTorch is 5 GB smaller; the ordinary one works as well
  [ -f py/ok ] && return; command -v uv >/dev/null || python3 -m pip install -q uv; uv venv -q --allow-existing --python 3.13 py; local cpu="" ; curl -fsI -m 10 -o /dev/null https://download.pytorch.org/whl/cpu/torch/ 2>/dev/null && cpu="+cpu"
  [ -n "$cpu" ] && uv pip install -q --python py/bin/python --index-url https://download.pytorch.org/whl/cpu "torch==2.16.0+cpu" "torchaudio==2.11.1+cpu" || uv pip install -q --python py/bin/python torch==2.16.0 torchaudio==2.11.1
  uv pip install -q --python py/bin/python "transformers @ https://github.com/huggingface/transformers/archive/ecff27cf19b4fbbd7a75167eb40c8a35e12bfff6.tar.gz" accelerate==1.16.0 librosa==1.1.0 soxr==1.2.0 soundfile==0.14.0 scipy==1.18.1 sherpa-onnx==2.0.4 && touch py/ok; }
python & P="$P $!"
[ -d "$REPO/node_modules/@napi-rs/canvas" ] || { (cd "$REPO" && npm ci --silent --no-audit --no-fund) & P="$P $!"; }
command -v ffmpeg >/dev/null || { (apt-get update -qq && apt-get install -y -qq ffmpeg) >/dev/null & P="$P $!"; }
# the voice (ZONOS3-Mini, Apache-2.0) and the part that turns its codes into sound
for f in config.json generation_config.json chat_template.jinja processor_config.json tokenizer.json tokenizer_config.json model.safetensors voices/Wyatt.safetensors voices/Thaddeus.safetensors voices/Savannah.safetensors; do get Zyphra/ZONOS3-Mini 8843977b1f3340c2bd8d7082692809ad5189e33c zonos $f & P="$P $!"; done
for f in config.json model.safetensors; do get Zyphra/ZAC-1 3acf2d66a636d03881d23115ddf05c20b02ae2d8 zac $f & P="$P $!"; done
# the ears: one writes down what it hears, the other one finds the time of every word
for f in config.json model.safetensors vocab.json tokenizer_config.json special_tokens_map.json; do get facebook/wav2vec2-base-960h 22aad52d435eb6dbaf354bdad9b0da84ce7d6156 align $f & P="$P $!"; done
for f in base.en-encoder.int8.onnx base.en-decoder.int8.onnx base.en-tokens.txt; do get csukuangfj/sherpa-onnx-whisper-base.en 59eea950fc76df2453efb57e6c0fd334548e8ffe ears $f & P="$P $!"; done
for p in $P; do wait "$p"; done
sed -i "s#\"Zyphra/ZAC-1\"#\"$W/models/zac\"#" models/zonos/processor_config.json
echo "ready in $W"
