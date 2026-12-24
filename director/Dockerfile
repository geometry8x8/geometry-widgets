FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node director/server.cjs director/server.cjs
COPY --chown=node:node dashboard/ dashboard/
COPY --chown=node:node core/ core/
COPY --chown=node:node assets/ assets/
COPY --chown=node:node brands/ brands/
COPY --chown=node:node components/ components/
COPY --chown=node:node config/ config/
COPY --chown=node:node events/ events/
COPY --chown=node:node services/ services/
COPY --chown=node:node widgets/ widgets/
USER node
EXPOSE 8080
CMD ["node","director/server.cjs"]
