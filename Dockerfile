# Estagio de build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Estagio de producao
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY --from=builder /app/dist ./dist
# Expõe a porta que a aplicação roda
EXPOSE 3000

ENV NODE_ENV=production
# Inicia o servidor
CMD ["node", "dist/server.js"]
