
FROM node:24-alpine

WORKDIR /app

RUN apk add --no-cache git
ENV NODE_ENV=production
WORKDIR /app
# Install dependencies first for better Docker layer caching
COPY package*.json ./
RUN npm install
COPY . .
USER root
# Expose port 5024
EXPOSE 5024

# Command to run the application
CMD ["node", "server.js"]


