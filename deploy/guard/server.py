# SPDX-License-Identifier: AGPL-3.0-only
"""
Swaparang attack-check sidecar: says how likely a text is a prompt injection, with the Horizon-Labs
prompt-injection-guard model (Apache 2.0, ONNX, 8-bit) on the CPU. Private to the compose network.

  POST /check   {"text": "..."}  -> {"score": 0.0 to 1.0}
  GET  /health

The tokenizer file carries the model's own clean-up (hidden characters, smuggled text, full-width letters).
A text longer than one window is read in overlapping windows and the highest score counts.
Texts are never logged or stored.
"""
import json, os, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

MODEL_DIR = os.environ.get("GUARD_MODEL_DIR", "/models")
MAX_BYTES = 200_000
WINDOW, OVERLAP = 2048, 256

ort.disable_telemetry_events()  # ONNX Runtime keeps usage statistics unless told not to
options = ort.SessionOptions()
options.intra_op_num_threads = int(os.environ.get("GUARD_THREADS", 2))
session = ort.InferenceSession(os.path.join(MODEL_DIR, "model_quantized.onnx"), options, providers=["CPUExecutionProvider"])
INPUTS = {i.name for i in session.get_inputs()}
tokenizer = Tokenizer.from_file(os.path.join(MODEL_DIR, "tokenizer.json"))
tokenizer.no_padding()
tokenizer.enable_truncation(WINDOW, stride=OVERLAP)
lock = threading.Lock()  # one text at a time: the model uses every core it is given


def score(text):
    first = tokenizer.encode(text)
    best = 0.0
    for part in [first, *first.overflowing]:
        ids = np.array([part.ids], dtype=np.int64)
        feed = {"input_ids": ids, "attention_mask": np.ones_like(ids)}
        with lock:
            logits = session.run(None, {k: v for k, v in feed.items() if k in INPUTS})[0][0].astype(np.float64)
        odds = np.exp(logits - logits.max())
        best = max(best, float(odds[1] / odds.sum()))
    return best


class Handler(BaseHTTPRequestHandler):
    timeout = 30

    def reply(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self.reply(200, {"ok": True}) if self.path == "/health" else self.reply(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/check":
            return self.reply(404, {"error": "not found"})
        try:
            size = int(self.headers.get("content-length", 0))
        except ValueError:
            size = 0
        if not 0 < size <= MAX_BYTES:
            self.close_connection = True
            return self.reply(413, {"error": "text missing or too long"})
        try:
            text = json.loads(self.rfile.read(size))["text"]
            if not isinstance(text, str):
                raise ValueError
            # a lone half of a surrogate pair is valid JSON, but not text the tokenizer takes
            text = text.encode("utf-8", "replace").decode("utf-8")
        except (ValueError, KeyError, TypeError):
            return self.reply(400, {"error": "send {\"text\": \"...\"}"})
        try:
            self.reply(200, {"score": round(score(text), 4)})
        except Exception as e:  # never the text itself
            self.reply(500, {"error": type(e).__name__})

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # the default of 5 refuses connections when several messages are checked at once
    daemon_threads = True


if __name__ == "__main__":
    Server((os.environ.get("GUARD_HOST", "0.0.0.0"), int(os.environ.get("GUARD_PORT", 8091))), Handler).serve_forever()
