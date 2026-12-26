#!/bin/bash
# نشر موقع مكتب المثال على Cloudflare: أول مرة، وأي تحديث بعدها.
# التشغيل: افتح Terminal داخل مجلد المشروع واكتب:  bash deploy.sh
# كل المخرجات تنحفظ في deploy.log
set -e
cd "$(dirname "$0")"
exec > >(tee deploy.log) 2>&1

say() { printf '\n== %s\n' "$1"; }
trap 'echo; echo "== توقف النشر بسبب خطأ (التفاصيل فوق)."' ERR

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js غير مثبت. نزّله من https://nodejs.org (نسخة LTS) ثم شغّل الملف مرة ثانية."
  exit 1
fi

say "1) تجهيز الأدوات..."
npm install --no-fund --no-audit --loglevel=error

say "2) تسجيل الدخول في Cloudflare..."
if ! npx wrangler whoami 2>&1 | grep -q "You are logged in"; then
  echo "بيفتح المتصفح: سجّل دخولك في Cloudflare واضغط Allow."
  npx wrangler login
fi

if grep -q REPLACE_WITH_DATABASE_ID wrangler.jsonc; then
  say "3) إنشاء قاعدة البيانات..."
  out=$(npx wrangler d1 create travel-db --binding DB 2>&1) || { echo "$out"; exit 1; }
  echo "$out"
  if grep -q REPLACE_WITH_DATABASE_ID wrangler.jsonc; then
    id=$(echo "$out" | grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' | head -1)
    [ -n "$id" ] && perl -pi -e "s/REPLACE_WITH_DATABASE_ID/$id/" wrangler.jsonc
  fi
fi

if grep -q REPLACE_WITH_KV_ID wrangler.jsonc; then
  say "4) إنشاء مخزن الصور..."
  out=$(npx wrangler kv namespace create IMAGES --binding IMAGES 2>&1) || { echo "$out"; exit 1; }
  echo "$out"
  if grep -q REPLACE_WITH_KV_ID wrangler.jsonc; then
    id=$(echo "$out" | grep -oE '[0-9a-f]{32}' | head -1)
    [ -n "$id" ] && perl -pi -e "s/REPLACE_WITH_KV_ID/$id/" wrangler.jsonc
  fi
fi

if grep -q "REPLACE_WITH" wrangler.jsonc; then
  echo "ما قدرت أكمل إعداد wrangler.jsonc تلقائياً."
  exit 1
fi

say "5) تجهيز جداول قاعدة البيانات..."
npx wrangler d1 migrations apply travel-db --remote

say "6) رفع الموقع..."
# CLAUDECODE=1: يسجّل رابط workers.dev تلقائياً إذا الحساب ما عنده واحد، بدون أسئلة
CLAUDECODE=1 npx wrangler deploy

say "7) الإعدادات السرية..."
secrets=$(npx wrangler secret list 2>/dev/null || echo "")
PW=""
if ! echo "$secrets" | grep -q '"ADMIN_PASSWORD"'; then
  PW=$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 12)
  printf '%s' "$PW" | npx wrangler secret put ADMIN_PASSWORD
fi
# الدفع الإلكتروني اختياري: اكتب مفاتيحك من لوحة ثواني قبل تشغيل السكربت
if [ -n "${THAWANI_SECRET_KEY:-}" ] && [ -n "${THAWANI_PUBLISHABLE_KEY:-}" ]; then
  printf '%s' "$THAWANI_SECRET_KEY" | npx wrangler secret put THAWANI_SECRET_KEY
  printf '%s' "$THAWANI_PUBLISHABLE_KEY" | npx wrangler secret put THAWANI_PUBLISHABLE_KEY
fi

say "تم النشر ✅"
if grep -q '"custom_domain": true' wrangler.jsonc; then
  echo "الموقع على الدومين: $(grep -oE '"SITE_URL": *"[^"]+' wrangler.jsonc | sed -E 's/.*"//')"
else
  echo "الرابط العام شغال (مكتوب فوق في خطوة 6)، ولوحة التحكم نفس الرابط وبعده /admin"
fi
if [ -n "$PW" ]; then
  echo "كلمة مرور لوحة التحكم: $PW"
fi
echo "DEPLOY_DONE"
