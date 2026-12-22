# The photograph server: Node with no dependencies, reading the private bucket through the service's variables.
FROM node:22-alpine
WORKDIR /app
COPY server.mjs .
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.mjs"]
