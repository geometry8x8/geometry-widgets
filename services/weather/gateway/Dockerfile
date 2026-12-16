FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package.json server.mjs cache.mjs met-normalize.mjs ./
RUN mkdir -p /data && chown node:node /data
USER node
ENV PORT=8080 DCE_CACHE_DIR=/data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s --start-period=10s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","server.mjs"]
