# Use an Node.js image
FROM node:lts-bookworm-slim

# Set the working directory inside the container
WORKDIR /app
# Copy package.json and package-lock.json
COPY package*.json ./
# Install application dependencies
RUN npm install
# Copy the rest of the application source code
USER root
COPY . .
# Expose port 5024
EXPOSE 5024

# Command to run the application
CMD ["node", "server.js"]


