# Stage 1: Build
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Stage 2: Production
FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html

RUN mkdir -p /etc/nginx/templates && \
    echo 'server { \
    listen ${PORT}; \
    absolute_redirect off; \
    location = / { \
        root /usr/share/nginx/html; \
        try_files /landing.html =404; \
    } \
    location ~ ^/(sw\.js|registerSW\.js|site\.webmanifest)$ { \
        root /usr/share/nginx/html; \
        add_header Cache-Control "no-cache"; \
        try_files $uri =404; \
    } \
    location / { \
        root /usr/share/nginx/html; \
        index index.html; \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/templates/default.conf.template
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]