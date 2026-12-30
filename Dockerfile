FROM node:22-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
COPY scripts ./scripts
RUN npm ci
COPY . .
ARG IMAGES_UNOPTIMIZED=""
ENV IMAGES_UNOPTIMIZED=$IMAGES_UNOPTIMIZED
RUN DATABASE_URL="postgresql://build:build@localhost/build" npm run build
RUN mkdir -p storage && chown -R node:node storage .next
ENV NODE_ENV=production PORT=3000 HOME=/home/node
EXPOSE 3000
# Hosts often mount disks owned by root. Ownership is fixed first; everything after runs as "node".
CMD ["sh", "-c", "chown node:node storage && exec setpriv --reuid=node --regid=node --init-groups sh -c 'node scripts/release.mjs && exec node node_modules/next/dist/bin/next start -p $PORT'"]
