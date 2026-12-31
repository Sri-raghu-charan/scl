FROM node:22-alpine AS build
WORKDIR /app
COPY shared/package.json ./shared/
COPY client/package.json ./client/
RUN npm --prefix shared install && npm --prefix client install
COPY shared ./shared
COPY client ./client
RUN npm --prefix shared run build && npm --prefix client run build

FROM nginx:1.27-alpine AS runtime
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
