FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci --only=production=false

COPY . .

RUN npm run build

FROM node:20-alpine AS production

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001

WORKDIR /app

COPY package*.json ./

RUN npm ci --only=production && npm cache clean --force

COPY --from=builder /app/dist ./dist

COPY ecosystem.config.js ./

RUN mkdir -p /app/logs /app/data

RUN chown -R nodeuser:nodejs /app
USER nodeuser

EXPOSE 3000

ENV NODE_ENV=production
ENV API_PORT=3000
ENV TOKEN_LIFETIME_MS=86400000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD pm2 ping tg-notify-service || exit 1

CMD ["npm", "start"]
