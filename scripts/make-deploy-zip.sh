#!/usr/bin/env bash
# ساخت بسته استقرار ویندوز: MosharekatYar-App.zip
set -euo pipefail
ROOT=/home/z/my-project
STAGE=/tmp/stage/MosharekatYar-App
ZIP="$ROOT/download/MosharekatYar-App.zip"

rm -rf /tmp/stage "$ZIP"
mkdir -p "$STAGE" "$ROOT/download"

# پوشه‌های لازم
cp -r "$ROOT/src" "$STAGE/src"
cp -r "$ROOT/public" "$STAGE/public"
cp -r "$ROOT/scripts" "$STAGE/scripts"
cp -r "$ROOT/prisma" "$STAGE/prisma"
cp -r "$ROOT/data" "$STAGE/data"
cp -r "$ROOT/docs" "$STAGE/docs"

# فایل‌های ریشه
cp "$ROOT/package.json" "$ROOT/bun.lock" "$ROOT/next.config.ts" "$ROOT/tsconfig.json" \
   "$ROOT/postcss.config.mjs" "$ROOT/tailwind.config.ts" "$ROOT/components.json" \
   "$ROOT/eslint.config.mjs" "$ROOT/START-APP.bat" "$ROOT/REBUILD-APP.bat" \
   "$ROOT/README-FA.md" "$ROOT/.gitignore" "$STAGE/"

# اطمینان از CRLF بودن فایل‌های bat (الزامی برای cmd ویندوز)
sed -i 's/\r*$/\r/' "$STAGE/START-APP.bat" "$STAGE/REBUILD-APP.bat"
python3 "$ROOT/scripts/lint-bat.py" "$STAGE/START-APP.bat" "$STAGE/REBUILD-APP.bat"

# بهداشت بسته: بدون داده واقعی و لاگ‌ها
rm -f "$STAGE/data/state.json"
find "$STAGE" -name "*.log" -delete

cd /tmp/stage && zip -r -q "$ZIP" MosharekatYar-App

echo "== zip created: $ZIP"
ls -la "$ZIP"
echo "== files count: $(unzip -l "$ZIP" | grep -cE '^\s+[0-9]+\s+[0-9-]+')
$(unzip -l "$ZIP" | tail -2)"
