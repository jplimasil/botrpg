# Etapa 1: compila o TypeScript
FROM node:20-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Etapa 2: só o necessário para rodar
FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY assets ./assets
USER node
# O token vem da variável de ambiente DISCORD_TOKEN (nunca copie o .env para a imagem).
CMD ["node", "dist/index.js"]
