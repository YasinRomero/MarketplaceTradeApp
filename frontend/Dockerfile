# INTIDO — Expo Web (compilación) y Nginx (servidor).
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV CI=1
COPY package.json package-lock.json ./
# El lockfile heredado no incluye todas las dependencias declaradas: reconciliar con npm install.
RUN npm install --include=dev --no-audit --no-fund
COPY . .
# EXPO_PUBLIC_* se integra en el JS durante la compilación, no en tiempo de ejecución.
ARG EXPO_PUBLIC_API_URL=http://localhost:3001
ENV EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL}
RUN npx expo export --platform web

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
