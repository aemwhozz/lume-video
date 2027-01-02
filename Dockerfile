# Headless Linux runtime for Nooncut (CLI, MCP, batch rendering & local Linux CI)
FROM node:22.19-bookworm-slim

COPY --from=ghcr.io/astral-sh/uv:0.6.12 /uv /usr/local/bin/uv

ENV DEBIAN_FRONTEND=noninteractive \
    LUME_RUNTIME=/opt/nooncut/runtime \
    HF_HUB_OFFLINE=1 \
    DO_NOT_TRACK=1 \
    HYPERFRAMES_NO_TELEMETRY=1 \
    HYPERFRAMES_NO_UPDATE_CHECK=1 \
    LUME_NO_UPDATE_CHECK=1 \
    LUME_CHROME=/usr/bin/chromium

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    ffmpeg \
    chromium \
    fonts-liberation \
    fonts-noto-core \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/nooncut

COPY package.json package-lock.json posix.txt ./
RUN mkdir -p "${LUME_RUNTIME}/bin" "${LUME_RUNTIME}/model" "${LUME_RUNTIME}/world" \
    && cp package.json package-lock.json "${LUME_RUNTIME}/" \
    && npm --prefix "${LUME_RUNTIME}" ci --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org/ \
    && uv venv --python 3.12 --seed "${LUME_RUNTIME}/venv" \
    && "${LUME_RUNTIME}/venv/bin/python" -m pip --isolated install --no-cache-dir --disable-pip-version-check --only-binary=:all: --require-hashes -r posix.txt \
    && "${LUME_RUNTIME}/venv/bin/python" -m pip --isolated check

COPY . .
RUN cp lume-scene.jsx "${LUME_RUNTIME}/lume-scene.jsx" \
    && useradd -m -u 10001 nooncut \
    && chown -R nooncut:nooncut /opt/nooncut

USER nooncut

ENTRYPOINT ["node", "/opt/nooncut/nooncut.mjs"]
CMD ["help"]
