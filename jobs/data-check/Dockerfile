# The daily check of the Data collection's sources. It reads the records from the live site's API when it runs.
FROM node:22-alpine
WORKDIR /app
COPY check.mjs ./
USER node
CMD ["node", "check.mjs"]
