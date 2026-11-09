# INTIDO — API Express + Prisma 6 + Socket.IO.
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json ./
# Este proyecto aún no tiene package-lock.json del backend.
RUN npm install --include=dev --no-audit --no-fund
COPY prisma ./prisma
RUN npx prisma generate
COPY src ./src
RUN chown -R node:node /app
USER node
EXPOSE 3001
CMD ["node", "src/server.js"]
