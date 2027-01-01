# The site and the server that makes the cards for shared dungeons, in one. See agents/10-19-foundations/14-hosting/14.01-release-and-hosting.md.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# No install scripts: the only one is for drawing without a browser, which neither the build nor the server does.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run release

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY server ./server
# The server reads links with the game's own code.
COPY src ./src
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "server/serve.js"]
