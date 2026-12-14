# Small official Node image (the plain "node" image is about 1 GB)
FROM node:20-alpine

WORKDIR /app

# Install only production dependencies (better layer caching)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the application code
COPY . .

ENV PORT=3000
EXPOSE 3000

# Run as the non-root "node" user
USER node

CMD ["node", "server.js"]
