FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm test
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server/index.js"]
