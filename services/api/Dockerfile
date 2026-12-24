FROM node:24-bookworm-slim AS build
WORKDIR /srv
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /srv
COPY --from=build /srv/node_modules ./node_modules
COPY --from=build /srv/dist ./dist
COPY migrations ./migrations
COPY seed ./seed
COPY package.json ./
USER node
EXPOSE 10000
CMD ["node", "dist/server.js"]
