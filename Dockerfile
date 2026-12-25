FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS base
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev

COPY tsconfig.json ./
COPY src ./src
COPY public ./public
COPY LICENSE ./LICENSE
# the fixed test set and the older training rows, for dataset versions (made-up sentences)
COPY eval/decision/dev.json eval/decision/heldout.json eval/decision/cases.json eval/decision/holdout.json eval/decision/usernames.json eval/decision/usernames-heldout.json eval/decision/names.json ./eval/decision/
COPY eval/decision/finetune/train.jsonl eval/decision/finetune/val.jsonl ./eval/decision/finetune/
COPY scripts/post-deploy-check.mjs ./scripts/post-deploy-check.mjs

# Install dev deps only for tsc build, or run directly via tsx in production
RUN npm install --no-save typescript @types/node @types/express @types/cors @types/multer && \
    npx tsc -p tsconfig.json && \
    cp src/ontology.json dist/ontology.json

EXPOSE 8787
ENV NODE_ENV=production
ENV PORT=8787
# Listen on all interfaces inside the container; docker-compose publishes to host loopback only
ENV HOST=0.0.0.0

# Run as the unprivileged "node" user (uid 1000); the data volume must be writable by it
RUN mkdir -p /data/vault && chown -R node:node /data /app
USER node

CMD ["node", "dist/server.js"]
