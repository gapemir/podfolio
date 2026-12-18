# bundles gn and podfolio sources into gn/gn.js and pod.js
FROM python:3-alpine AS js
WORKDIR /src
COPY gn/ gn/
COPY pod_js/ pod_js/
RUN python3 gn/builder.py -d gn && python3 gn/builder.py -s pod_js -o pod.js

# php-fpm, runs everything in ./php/
FROM php:8.3-fpm-alpine AS php
RUN apk add --no-cache libzip \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS libzip-dev \
    && docker-php-ext-install mysqli zip \
    && apk del .build-deps \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
WORKDIR /var/www/html
COPY php/ php/
# a new user_data volume takes its owner from this folder
RUN mkdir data && chown www-data:www-data data

# nginx, serves static files and passes ./php/ and ./data/ to php-fpm
FROM nginx:stable-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
WORKDIR /var/www/html
COPY *.html ./
COPY css/ css/
COPY translations/ translations/
COPY gn/css/ gn/css/
COPY gn/translations/ gn/translations/
COPY --from=js /src/gn/gn.js gn/
COPY --from=js /src/pod.js ./
