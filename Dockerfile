# --- STEP 1: Build the React Application ---
FROM node:22-alpine AS builder

WORKDIR /app

# Copy dependency manifests first to leverage Docker layer caching
COPY package*.json ./

# Install dependencies (using npm ci for reliable, clean installs)
RUN npm ci

# Copy the rest of the project source code
COPY . .

# Build the production-ready static files into /app/dist (or /app/build depending on your setup)
RUN npm run build

# --- STEP 2: Serve with Nginx (Non-Root) ---
FROM nginxinc/nginx-unprivileged:alpine

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built static files from the builder stage into Nginx's public folder
COPY --from=builder /app/dist /usr/share/nginx/html

# OpenShift requires containers to listen on non-privileged ports (like 8080)
EXPOSE 8080

# Start Nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]