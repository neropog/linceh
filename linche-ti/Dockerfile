FROM php:8.4-apache

ENV PORT=10000 \
    LINCHE_CACHE_DIR=/tmp/linche-ti

RUN docker-php-ext-install pdo_mysql \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && install -d -o www-data -g www-data -m 0750 "$LINCHE_CACHE_DIR" \
    && sed -i 's/^Listen 80$/Listen ${PORT}/' /etc/apache2/ports.conf \
    && sed -i 's/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/' /etc/apache2/sites-available/000-default.conf \
    && php -r 'foreach (["pdo_mysql","curl","mbstring","SimpleXML"] as $ext) { if (!extension_loaded($ext)) { fwrite(STDERR, "Missing PHP extension: $ext\n"); exit(1); } }'

WORKDIR /var/www/html
COPY index.html *.css *.js noticias.json portal.php noticias-api.php ./
COPY edicao.php importador.php visao-geral.php leitura-noticias.php ./
COPY imagens/ ./imagens/
COPY fontes/ ./fontes/

RUN printf '%s\n' '<FilesMatch "^(edicao|importador|visao-geral|leitura-noticias)\.php$">' 'Require all denied' '</FilesMatch>' \
    > /etc/apache2/conf-available/linche-ti.conf \
    && a2enconf linche-ti

EXPOSE 10000
