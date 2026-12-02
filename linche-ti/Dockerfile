FROM php:8.4-apache

ENV PORT=10000 \
    LINCHE_CACHE_DIR=/tmp/linche-ti

RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev \
    && docker-php-ext-install pdo_mysql pdo_pgsql \
    && rm -rf /var/lib/apt/lists/* \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && install -d -o www-data -g www-data -m 0750 "$LINCHE_CACHE_DIR" \
    && sed -i 's/^Listen 80$/Listen ${PORT}/' /etc/apache2/ports.conf \
    && sed -i 's/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/' /etc/apache2/sites-available/000-default.conf \
    && php -r 'foreach (["pdo_mysql","pdo_pgsql","curl","mbstring","SimpleXML"] as $ext) { if (!extension_loaded($ext)) { fwrite(STDERR, "Missing PHP extension: $ext\n"); exit(1); } }'

WORKDIR /var/www/html
COPY index.html guia.html guia-servicos.txt visita-tecnica.mp4 visita-tecnica.webm visita-tecnica.vtt *.css script.js noticias.json portal.php noticias-api.php contato.php ./
COPY acoes-portal.php banco.php configuracao.php edicao.php importador.php rss.php visao-geral.php leitura-noticias.php ./
COPY banco-postgres.sql inicializar-postgres.php /opt/linche-ti/
COPY imagens/ ./imagens/
COPY fontes/ ./fontes/

RUN printf '%s\n' '<FilesMatch "^(acoes-portal|banco|configuracao|edicao|importador|rss|visao-geral|leitura-noticias)\.php$">' 'Require all denied' '</FilesMatch>' \
    > /etc/apache2/conf-available/linche-ti.conf \
    && a2enconf linche-ti

EXPOSE 10000
CMD ["sh", "-c", "php /opt/linche-ti/inicializar-postgres.php && exec apache2-foreground"]
