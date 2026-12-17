# Stage 1: Build frontend
FROM --platform=$BUILDPLATFORM node:22-alpine AS frontend-builder
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci --replace-registry-host=always --registry=https://registry.npmjs.org
COPY frontend/ ./
RUN npm run build

# Stage 2: Build backend TypeScript
FROM --platform=$BUILDPLATFORM node:22-alpine AS backend-builder
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --replace-registry-host=always --registry=https://registry.npmjs.org
COPY server/tsconfig.json ./
COPY server/src/ ./src/
RUN npx tsc

# Stage 3: Production runtime
FROM node:22-alpine
WORKDIR /srv/server

COPY server/package*.json ./
RUN npm ci --omit=dev --replace-registry-host=always --registry=https://registry.npmjs.org && npm cache clean --force

COPY --from=backend-builder /app/dist ./dist
COPY --from=frontend-builder /app/dist ./public
COPY update.sh install.sh ./

ENV PORT=3456
ENV NODE_ENV=production
EXPOSE 3456
HEALTHCHECK --interval=10s --timeout=4s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "dist/index.js"]
