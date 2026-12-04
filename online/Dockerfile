FROM node:22-bookworm-slim
WORKDIR /game
COPY --chown=node:node playtest/ ./playtest/
COPY --chown=node:node online/ ./online/
USER node
ENV HOST=0.0.0.0 PORT=8787
EXPOSE 8787
CMD ["node","online/server.cjs"]
