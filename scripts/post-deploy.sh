#!/usr/bin/env bash
# Diyaliz web sitesi — deploy sonrası işlemler.
#
# Her deploy'dan (git pull) sonra bir kez çalıştırın. İlk kurulumda da kullanılır: vendor yoksa
# önce bağımlılıkları kurar, .env içindeki APP_KEY boşsa üretir. Tekrar çalıştırmak güvenlidir:
# migration'lar yalnızca yeni olanları uygular, şema ve içerik aktarımı var olan veriyi ezmez.
#
# Kullanım (aaPanel "deploy sonrası komut" alanına veya SSH'den):
#   bash /www/wwwroot/<site-klasoru>/scripts/post-deploy.sh
#
# İsteğe bağlı ortam değişkenleri:
#   PHP_BIN=/www/server/php/84/bin/php   Kullanılacak PHP (varsayılan: otomatik bulunur)
#   COMPOSER_BIN=/usr/bin/composer       Kullanılacak Composer (varsayılan: otomatik bulunur)
#   WEB_USER=www                         Dosya sahibi yapılacak web kullanıcısı (aaPanel'de "www")
#   SKIP_COMPOSER=1                      composer install adımını atla
#   SKIP_MAINTENANCE=1                   Bakım modunu açıp kapatma

set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
APP_DIR="$REPO_DIR/backend"
WEB_USER="${WEB_USER:-www}"

say()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
ok()   { printf '\033[0;32m    %s\033[0m\n' "$*"; }
warn() { printf '\033[0;33m    UYARI: %s\033[0m\n' "$*"; }
fail() { printf '\033[0;31mHATA: %s\033[0m\n' "$*" >&2; exit 1; }

# --- PHP'yi bul -------------------------------------------------------------
find_php() {
    if [[ -n "${PHP_BIN:-}" ]]; then echo "$PHP_BIN"; return; fi
    for v in 84 85 83; do
        if [[ -x "/www/server/php/$v/bin/php" ]]; then echo "/www/server/php/$v/bin/php"; return; fi
    done
    command -v php || true
}

PHP_BIN="$(find_php)"
[[ -n "$PHP_BIN" && -x "$PHP_BIN" ]] || fail "PHP bulunamadı. PHP_BIN=/www/server/php/84/bin/php şeklinde belirtin."

PHP_VERSION="$("$PHP_BIN" -r 'echo PHP_VERSION;')"
"$PHP_BIN" -r 'exit(version_compare(PHP_VERSION, "8.3.0", ">=") ? 0 : 1);' \
    || fail "PHP $PHP_VERSION çok eski; en az 8.3 gerekli ($PHP_BIN)."

[[ -f "$APP_DIR/artisan" ]] || fail "Laravel uygulaması bulunamadı: $APP_DIR"

cd "$APP_DIR"

# .env yoksa örnekten oluştur (ilk kurulum); veritabanı bilgilerini kurulum ekranı yazar.
if [[ ! -f .env ]]; then
    [[ -f .env.example ]] || fail "$APP_DIR/.env ve .env.example yok."
    cp .env.example .env
    set_env() {
        if grep -q "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else printf '%s=%s\n' "$1" "$2" >> .env; fi
    }
    set_env APP_ENV production
    set_env APP_DEBUG false
    set_env LOG_LEVEL warning
fi
artisan() { "$PHP_BIN" artisan "$@" --no-interaction; }

# .env'deki bir değeri tırnaksız okur.
env_value() { grep -E "^$1=" .env | head -n1 | cut -d= -f2- | tr -d '"'"'"'' || true; }

# Web kullanıcısının yazması gereken klasörleri WRITABLE dizisine koyar:
# storage, bootstrap/cache ve görsel klasörü (MEDIA_ROOT; yoksa oluşturulur).
writable_paths() {
    WRITABLE=("$APP_DIR/storage" "$APP_DIR/bootstrap/cache")
    local media
    media="$("$PHP_BIN" artisan tinker --execute='echo config("media.root");' 2>/dev/null | tail -n1 || true)"
    if [[ -n "$media" ]]; then
        mkdir -p "$media"
        WRITABLE+=("$media")
    fi
}

# Dosya sahipliği yalnızca root olarak ve web kullanıcısı varsa değiştirilebilir.
can_chown() { [[ "$(id -u)" == 0 ]] && id "$WEB_USER" >/dev/null 2>&1; }

# --- Composer -----------------------------------------------------------------
COMPOSER_DONE=0
run_composer() {
    COMPOSER_BIN="${COMPOSER_BIN:-$(command -v composer || true)}"
    if [[ -z "$COMPOSER_BIN" ]]; then
        [[ -f "$APP_DIR/vendor/autoload.php" ]] \
            || fail "composer bulunamadı ve vendor klasörü yok. Composer'ı kurun (aaPanel → App Store) veya COMPOSER_BIN belirtin."
        warn "composer bulunamadı; bağımlılık adımı atlandı."
        return
    fi
    say "PHP bağımlılıkları (composer install)"
    # aaPanel deploy kancası HOME tanımlamadan çalışır; composer HOME veya COMPOSER_HOME olmadan durur.
    if [[ -z "${HOME:-}" && -z "${COMPOSER_HOME:-}" ]]; then
        HOME="$(getent passwd "$(id -u)" 2>/dev/null | cut -d: -f6 || true)"
        if [[ -n "$HOME" && -d "$HOME" ]]; then
            export HOME
        else
            unset HOME
            export COMPOSER_HOME="${TMPDIR:-/tmp}/composer-home"
            mkdir -p "$COMPOSER_HOME"
        fi
    fi
    COMPOSER_ARGS=(install --no-dev --optimize-autoloader --no-interaction --no-progress)
    # composer bir PHAR ise seçilen PHP ile çalıştır; değilse (kabuk sarmalayıcı) doğrudan çağır.
    if head -c 200 "$COMPOSER_BIN" 2>/dev/null | grep -q 'php'; then
        "$PHP_BIN" "$COMPOSER_BIN" "${COMPOSER_ARGS[@]}"
    else
        "$COMPOSER_BIN" "${COMPOSER_ARGS[@]}"
    fi
    COMPOSER_DONE=1
}

# İlk kurulum: vendor yoksa artisan hiç çalışmaz; bağımlılıkları bakım modundan önce kur.
if [[ ! -f "$APP_DIR/vendor/autoload.php" ]]; then
    [[ "${SKIP_COMPOSER:-0}" == 1 ]] && fail "vendor klasörü yok; SKIP_COMPOSER=1 ile ilk kurulum yapılamaz."
    run_composer
fi

# --- Uygulama anahtarı ----------------------------------------------------------
if ! grep -Eq '^APP_KEY=("?)base64:.+' .env && ! grep -Eq '^APP_KEY=[^"[:space:]]+' .env; then
    say "Uygulama anahtarı oluşturuluyor (APP_KEY boştu)"
    grep -q '^APP_KEY=' .env || printf '\nAPP_KEY=\n' >> .env
    artisan key:generate --force >/dev/null && ok "APP_KEY oluşturuldu."
fi

# --- Kurulum durumu --------------------------------------------------------------
# site:install-status: 0 kurulu, 3 kurulum gerekli, 4 veritabanına bağlanılamadı.
# Başka bir kod uygulamanın hiç başlayamadığı anlamına gelir (ör. eski bağımlılıklar).
install_status() {
    INSTALL_OUTPUT="$(artisan site:install-status 2>&1)" && INSTALL_STATUS=0 || INSTALL_STATUS=$?
}
install_status
case "$INSTALL_STATUS" in
    0|3|4) ;;
    *)
        if [[ "$COMPOSER_DONE" != 1 && "${SKIP_COMPOSER:-0}" != 1 ]]; then
            warn "Kurulum durumu okunamadı (çıkış kodu $INSTALL_STATUS); bağımlılıklar güncellenip tekrar denenecek."
            run_composer
            install_status
        fi
        ;;
esac
case "$INSTALL_STATUS" in
    0|3) ok "$INSTALL_OUTPUT" ;;
    4) fail "Veritabanına bağlanılamadı. .env içindeki DB_* bilgilerini ve veritabanı sunucusunu kontrol edin." ;;
    *)
        printf '%s\n' "$INSTALL_OUTPUT" >&2
        fail "Uygulama başlatılamadı (site:install-status çıkış kodu $INSTALL_STATUS). Yukarıdaki çıktıyı inceleyin."
        ;;
esac

if [[ "$INSTALL_STATUS" == 3 ]]; then
    say "Kurulum bekleniyor: web kurulum ekranı hazırlanıyor"
    artisan optimize:clear >/dev/null || true
    SETUP_OUTPUT="$(artisan site:setup-code 2>&1 || true)"
    SETUP_LINE="$(printf '%s\n' "$SETUP_OUTPUT" | grep -E '^KOD:' | tail -n1 || true)"
    [[ -n "$SETUP_LINE" ]] || fail "Kurulum kodu üretilemedi (php artisan site:setup-code): $SETUP_OUTPUT"

    # Kod dosyası, .env ve yazılabilir klasörler web kullanıcısına verilir (kod yazdırılmadan önce).
    writable_paths
    CHOWN_DONE=0
    if can_chown; then
        chown -R "$WEB_USER:$WEB_USER" "${WRITABLE[@]}" "$APP_DIR/.env"
        chmod 660 "$APP_DIR/.env"
        CHOWN_DONE=1
    fi

    P_URL="$(env_value APP_URL)"
    P_URL="${P_URL%/}"
    case "$P_URL" in
        ""|http://localhost*|https://localhost*|http://127.0.0.1*|https://127.0.0.1*)
            SETUP_URL="https://<alan-adınız>/kurulum" ;;
        *) SETUP_URL="$P_URL/kurulum" ;;
    esac

    printf '\n\033[1;33m================================================================\033[0m\n'
    printf '\033[1;33m  KURULUM GEREKLİ — tarayıcıdan tamamlayın\033[0m\n'
    printf '\033[1;33m================================================================\033[0m\n'
    printf '\033[1;32m  KURULUM: %s\033[0m\n' "$SETUP_URL"
    printf '\033[1;32m  %s\033[0m\n' "$SETUP_LINE"
    printf '\033[1;33m================================================================\033[0m\n'
    printf '  Formu doldurduktan sonra bu betiği bir kez daha çalıştırın.\n\n'

    if [[ "$CHOWN_DONE" != 1 ]]; then
        printf '\033[1;31m!!! UYARI: dosya sahipliği değiştirilmedi (betik root değil veya "%s" kullanıcısı yok).\033[0m\n' "$WEB_USER"
        printf '\033[1;31m!!! Web sunucusu kullanıcısı şunları okuyup yazabilmeli, yoksa kurulum ekranı çalışmaz:\033[0m\n'
        printf '\033[1;31m!!!   %s\033[0m\n' "$APP_DIR/storage/app/kurulum.json" "$APP_DIR/.env" "${WRITABLE[@]}"
        printf '\033[1;31m!!! Betiği root olarak (gerekirse WEB_USER=<kullanıcı> ile) tekrar çalıştırın.\033[0m\n\n'
    fi
    exit 0
fi

# Kurulu site: kalmış bir kurulum kodu siteyi /kurulum'a yönlendirir; sil.
if ! CLEAR_OUTPUT="$(artisan site:setup-code --clear 2>&1)"; then
    rm -f "$APP_DIR/storage/app/kurulum.json" 2>/dev/null || true
    if [[ -e "$APP_DIR/storage/app/kurulum.json" ]]; then
        fail "Kurulum kodu dosyası silinemedi; site /kurulum'a yönlenir. $APP_DIR/storage/app/kurulum.json dosyasını silin. ($CLEAR_OUTPUT)"
    fi
    warn "Kurulum kodu temizlenemedi: $CLEAR_OUTPUT"
fi

say "Ortam"
ok "Klasör : $APP_DIR"
ok "PHP    : $PHP_VERSION ($PHP_BIN)"
APP_URL_VALUE="$(env_value APP_URL)"
ok "APP_URL: ${APP_URL_VALUE:-<boş>}"

# --- Bakım modu ---------------------------------------------------------------
MAINTENANCE_ON=0
leave_maintenance() {
    if [[ "$MAINTENANCE_ON" == 1 ]]; then
        artisan up >/dev/null 2>&1 && ok "Bakım modu kapatıldı." || warn "Bakım modu kapatılamadı; 'php artisan up' çalıştırın."
    fi
}
trap leave_maintenance EXIT

if [[ "${SKIP_MAINTENANCE:-0}" != 1 ]]; then
    say "Bakım modu açılıyor"
    artisan down --retry=15 >/dev/null && MAINTENANCE_ON=1 && ok "Ziyaretçiler kısa süre bakım sayfası görecek."
fi

# --- Composer (güncelleme) ------------------------------------------------------
if [[ "${SKIP_COMPOSER:-0}" != 1 && "$COMPOSER_DONE" != 1 ]]; then
    run_composer
fi

# --- Veritabanı -----------------------------------------------------------------
say "Veritabanı güncelleniyor (migrate)"
artisan migrate --force

say "Varsayılan şemalar (yalnızca eksikse eklenir)"
artisan db:seed --class=DiagramSeeder --force

# --- Önbellekler ----------------------------------------------------------------
say "Önbellekler yenileniyor"
artisan optimize:clear >/dev/null
artisan config:cache >/dev/null && ok "Yapılandırma önbelleği hazır."
if artisan route:cache >/dev/null 2>&1; then
    ok "Rota önbelleği hazır."
else
    artisan route:clear >/dev/null
    warn "Rota önbelleği oluşturulamadı; önbelleksiz devam ediliyor."
fi
artisan view:cache >/dev/null && ok "Görünüm önbelleği hazır."

# --- Dosya izinleri ---------------------------------------------------------------
say "Dosya izinleri"
writable_paths
if can_chown; then
    chown -R "$WEB_USER:$WEB_USER" "${WRITABLE[@]}"
    ok "Sahibi $WEB_USER yapıldı: ${WRITABLE[*]}"
    if [[ "$(stat -c %U .env 2>/dev/null || true)" == "$WEB_USER" ]]; then
        chown "root:$WEB_USER" .env && chmod 640 .env && ok ".env izinleri daraltıldı."
    fi
else
    for d in "${WRITABLE[@]}"; do
        [[ -w "$d" ]] || warn "$d yazılabilir değil; web kullanıcısına ($WEB_USER) yazma izni verin."
    done
    ok "Yazma izinleri kontrol edildi."
fi

# --- Bakım modundan çık ve kontrol et ---------------------------------------------
leave_maintenance
MAINTENANCE_ON=0

say "Kontrol"
if [[ -n "${APP_URL_VALUE:-}" ]] && command -v curl >/dev/null 2>&1; then
    CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "${APP_URL_VALUE%/}/api/health" || true)"
    if [[ "$CODE" == 200 ]]; then ok "Sağlık kontrolü başarılı (${APP_URL_VALUE%/}/api/health)."
    else warn "Sağlık kontrolü $CODE döndü: ${APP_URL_VALUE%/}/api/health"; fi
fi

printf '\n\033[1;32mDeploy sonrası işlemler tamamlandı.\033[0m\n'
