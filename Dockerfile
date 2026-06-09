# syntax=docker/dockerfile:1
#
# bank-adib-api — Express, listens on :4001. Internal-only Azure Container App
# (reached by main-server; never exposed past the ACA environment).
#
#   docker build -t <acr>.azurecr.io/bank-adib-api:<tag> .

############################
# Build stage
############################
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build       # tsc (rootDir "src") → dist/index.js

############################
# Runtime stage
############################
FROM node:20-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

# ca-certificates: TLS to the model-api over its ACA internal https FQDN.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist

EXPOSE 4001
CMD ["node", "dist/index.js"]
