#!/usr/bin/env bash
# Конвертирует видео скинов из ~/Desktop/Голуби в:
#   - assets/skins/skin-<slug>.mp4  (h.264, 540x540, truecolor — основной формат для игры)
#   - assets/skins/skin-<slug>.gif  (240x240, fallback / превью)
# Использует ffmpeg и двухпроходный палитровый рендер для GIF.

set -e

SRC="/Users/sergeysergey/Desktop/Голуби"
DST="/Users/sergeysergey/Desktop/Тапать голубя/assets/skins"
mkdir -p "$DST"

# Размер для mp4 (квадрат). 540 — комфортный sweet spot между качеством и весом.
MP4_SIZE=540
MP4_FPS=24
GIF_SIZE=320
GIF_FPS=14

# slug|folder
MAP=(
  "stock|Стоковый голубь"
  "67|67"
  "popit|Голуб попит"
  "schoolboy|Скул бой"
  "zubrila|Зубрила"
  "battery|Батарейка"
  "lustra|Голубь люстра"
  "gamer|Игроман"
  "pikmi|Пикми голубь"
  "rockers|Рокеры"
  "spy|Голубь Шпиониро Голубиро"
  "rainbow|Радуга"
  "shrek|Шрек"
  "fiona|Фиона"
  "naruto|Наруто"
  "fairy|Фея"
  "elsa|Эльза"
)

# Общий фильтр: квадратный crop по меньшей стороне → масштаб → задаваемый размер.
SQUARE_FILTER_MP4="crop='min(iw\,ih)':'min(iw\,ih)',scale=${MP4_SIZE}:${MP4_SIZE}:flags=lanczos,fps=${MP4_FPS}"
SQUARE_FILTER_GIF_BASE="crop='min(iw\,ih)':'min(iw\,ih)',scale=${GIF_SIZE}:${GIF_SIZE}:flags=lanczos,fps=${GIF_FPS}"

for entry in "${MAP[@]}"; do
  slug="${entry%%|*}"
  folder="${entry##*|}"
  src_dir="$SRC/$folder"
  if [[ ! -d "$src_dir" ]]; then
    echo "skip: no $folder"
    continue
  fi
  mp4_src="$(ls "$src_dir"/*.mp4 2>/dev/null | head -n1)"
  if [[ -z "$mp4_src" ]]; then
    echo "skip: no mp4 in $folder"
    continue
  fi

  out_mp4="$DST/skin-$slug.mp4"
  out_gif="$DST/skin-$slug.gif"
  echo "→ $folder -> skin-$slug (mp4 + gif)"

  # ===== 1) MP4 (h.264, web-friendly, faststart) =====
  ffmpeg -y -loglevel error -i "$mp4_src" \
    -an \
    -vf "$SQUARE_FILTER_MP4" \
    -c:v libx264 \
    -preset slow \
    -crf 20 \
    -profile:v high \
    -level 4.0 \
    -pix_fmt yuv420p \
    -movflags +faststart \
    "$out_mp4"

  # ===== 2) GIF (двухпроходная конвертация для качественной палитры) =====
  palette="$(mktemp -t palette-XXXX).png"
  ffmpeg -y -loglevel error -i "$mp4_src" \
    -vf "${SQUARE_FILTER_GIF_BASE},palettegen=stats_mode=diff:max_colors=192" \
    "$palette"
  ffmpeg -y -loglevel error -i "$mp4_src" -i "$palette" \
    -lavfi "${SQUARE_FILTER_GIF_BASE}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" \
    -loop 0 "$out_gif"
  rm -f "$palette"
done

echo
echo "Done. Files:"
ls -lh "$DST" | awk 'NR>1 {print $9, $5}'
