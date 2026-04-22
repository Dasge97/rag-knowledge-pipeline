FROM mcr.microsoft.com/playwright:v1.59.1-jammy

WORKDIR /app

COPY package*.json ./
RUN npm ci
RUN npm install -g opencode-ai

COPY . .

EXPOSE 3000

CMD ["npm", "run", "start"]
