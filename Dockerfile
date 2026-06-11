FROM node:20-alpine

ENV NODE_ENV=production
ENV PORT=5000

WORKDIR /usr/src/app

COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

COPY . .

# Create necessary runtime directories and set ownership to non-root user
RUN mkdir -p logs uploads && \
    chown -R node:node /usr/src/app

# Run the app
EXPOSE 5000

CMD ["node", "server.js"]
