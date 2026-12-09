# --- STEP 1: Temporary Build Room ---
FROM node:22-alpine AS builder

ENV http_proxy=$http_proxy
ENV https_proxy=$https_proxy
ENV HTTP_PROXY=$HTTP_PROXY
ENV HTTPS_PROXY=$HTTPS_PROXY

ARG http_proxy: http://10.143.0.177:8080
ARG https_proxy: http://10.143.0.177:8080
ARG HTTP_PROXY: http://10.143.0.177:8080
ARG HTTPS_PROXY: http://10.143.0.177:8080

WORKDIR /app
COPY package*.json ./
RUN printf 'registry=https://registry.npmjs.org/\n@bosch:registry=https://artifactory.boschdevcloud.com/artifactory/api/npm/lab000089-npm-release-local/\n//artifactory.boschdevcloud.com/artifactory/api/npm/lab000089-npm-release-local/:_authToken=%s\n//artifactory.boschdevcloud.com/artifactory/api/npm/lab000089-npm-release-local/:email=%s\n' "$NPM_TOKEN" "$NPM_EMAIL" > /root/.npmrc \
    && npm ci --loglevel verbose
COPY . .
RUN npm run build

# --- STEP 2: The Final Nginx Shop ---
FROM nginxinc/nginx-unprivileged:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]`