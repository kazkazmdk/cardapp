FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && npm ci --omit=dev --ignore-scripts --no-fund --no-audit && npm cache clean --force
COPY --chown=node:node server.js ./
COPY --chown=node:node server ./server
COPY --chown=node:node public ./public
COPY --chown=node:node scripts ./scripts
RUN chmod 0644 package.json package-lock.json && install -d -m 0700 -o node -g node /var/lib/cardapp/db /var/lib/cardapp/backups
USER node
ENV NODE_ENV=production DB_FILE=/var/lib/cardapp/db/cardapp.sqlite BACKUP_DIR=/var/lib/cardapp/backups PORT=3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD ["node","-e","fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server.js"]
