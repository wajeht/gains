FROM node:24.22.1-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53 AS dependencies

RUN apk update && apk add --no-cache ffmpeg curl

WORKDIR /usr/src/app

COPY --chown=node:node package*.json ./

RUN npm install

# Local development only. compose.yaml targets this stage and mounts the source over /usr/src/app.
FROM dependencies AS dev

EXPOSE 80

HEALTHCHECK CMD curl -f http://localhost:80/healthz || exit 1

CMD ["npm", "run", "dev:hmr"]

FROM dependencies

COPY --chown=node:node ./ ./

RUN npm run build

USER node

EXPOSE 80

HEALTHCHECK CMD curl -f http://localhost:80/healthz || exit 1

CMD ["npm", "run", "start"]
