FROM node:22-alpine AS builder

WORKDIR /workspace

ARG APP_DIR=.
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
ARG ASSET_PREFIX
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV ASSET_PREFIX=${ASSET_PREFIX}

COPY package.json package-lock.json ./
COPY apps/booking/package.json apps/booking/package-lock.json ./apps/booking/
COPY apps/admin/package.json apps/admin/package-lock.json ./apps/admin/
COPY packages/shared ./packages/shared

RUN npm install --global npm@11.12.1
RUN npm ci
RUN if [ "$APP_DIR" != "." ]; then npm ci --prefix "$APP_DIR"; fi

COPY . .
RUN cd "$APP_DIR" && npm run build
RUN set -eux; \
    mkdir -p /workspace/standalone; \
    cp -a "$APP_DIR/.next/standalone/." /workspace/standalone/; \
    mkdir -p "/workspace/standalone/$APP_DIR/.next"; \
    cp -a "$APP_DIR/.next/static" "/workspace/standalone/$APP_DIR/.next/static"; \
    if [ -d "$APP_DIR/public" ]; then \
      cp -a "$APP_DIR/public" "/workspace/standalone/$APP_DIR/public"; \
    fi

FROM node:22-alpine AS runner

WORKDIR /app

ARG APP_DIR=.
ENV APP_DIR=${APP_DIR}
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

COPY --from=builder --chown=node:node /workspace/standalone ./
USER node

EXPOSE 3000
CMD ["sh", "-c", "exec node \"$APP_DIR/server.js\""]
