FROM oven/bun:1.3

WORKDIR /app
EXPOSE 8080

COPY package.json tsconfig.json ./
ENV NODE_ENV=production
ENV DATABASE=postgres
RUN bun install --production

COPY src ./src

CMD ["bun", "src/index.ts"]
