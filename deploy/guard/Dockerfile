# Swaparang attack-check sidecar: the Horizon-Labs prompt-injection-guard-base model (Apache 2.0, built on
# mmBERT, MIT) on ONNX Runtime. The model files are mounted at /models, so it needs no network when it runs.
FROM python:3.12-slim@sha256:5b5fe805d367f8f5a359ded6ab2652b7f9a206453ee6ee789c0045ba6ec15016
RUN pip install --no-cache-dir "onnxruntime==1.20.1" "tokenizers==0.*" "numpy==2.*" && useradd -r -u 10001 guard
USER guard
WORKDIR /app
COPY server.py ./
EXPOSE 8091
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8091/health')"
CMD ["python", "server.py"]
