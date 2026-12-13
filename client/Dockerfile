FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json /app/

RUN npm ci && mkdir -p node_modules/.vite && chown -R node:node /app

COPY --chown=node:node . /app

# Run as the unprivileged "node" user instead of root.
USER node

EXPOSE 3000

# 0.0.0.0 inside the container so Docker can forward to it; docker-compose
# only publishes the port on the host's 127.0.0.1.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
