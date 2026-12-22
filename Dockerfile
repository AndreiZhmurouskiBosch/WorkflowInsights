# --- STEP 1: Temporary Build Room ---
FROM node:22-alpine AS builder

WORKDIR /app

# Declare the build arguments passed from OpenShift's BuildConfig
ARG TOKEN_VALUE
ARG EMAIL_VALUE

# Copy dependency manifests
COPY package*.json ./

# Dynamically generate the .npmrc file using the injected secret values

RUN echo "Token length: ${#TOKEN_VALUE}, Email length: ${#EMAIL_VALUE}"

RUN printf "registry=https://registry.npmjs.org/\n\
@bosch:registry=https://artifactory.boschdevcloud.com/artifactory/api/npm/lab000089-npm-release-local/\n\
//artifactory.boschdevcloud.com/artifactory/api/npm/lab000089-npm-release-local/:_authToken=%s\n\
//artifactory.boschdevcloud.com/artifactory/api/npm/lab000089-npm-release-local/:email=%s\n" \
"$TOKEN_VALUE" "$EMAIL_VALUE" > /root/.npmrc

# Run npm ci (it will now successfully authenticate using /root/.npmrc)
RUN npm ci --loglevel verbose

# Copy the rest of the project source code and build
COPY . .
RUN npm run build

# --- STEP 2: The Final Nginx Shop ---
FROM nginxinc/nginx-unprivileged:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]