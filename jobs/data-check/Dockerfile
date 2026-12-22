# The daily check of the Data collection's sources. Built from the repository root so it can read data/data.json.
FROM node:22-alpine
WORKDIR /app
COPY jobs/data-check/check.mjs ./
COPY data/data.json ./
USER node
CMD ["node", "check.mjs"]
