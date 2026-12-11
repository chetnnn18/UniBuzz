# syntax=docker/dockerfile:1

FROM node:24-alpine AS backend-deps

WORKDIR /app/backend

COPY unibuzz-backend/package.json unibuzz-backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:24-alpine AS frontend-build

WORKDIR /app/frontend

COPY unibuzz-frontend/package.json unibuzz-frontend/package-lock.json ./
RUN npm ci

COPY unibuzz-frontend/ ./
RUN npm run build

FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=10000
ENV FRONTEND_DIST_DIR=/app/frontend/dist

COPY --from=backend-deps /app/backend/node_modules ./node_modules
COPY unibuzz-backend/package.json ./package.json
COPY unibuzz-backend/src ./src
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

EXPOSE 10000

CMD ["npm", "start"]
