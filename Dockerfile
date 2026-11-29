FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ENV CI=1
CMD ["npx", "expo", "start", "--web", "--lan", "--port", "8081"]
