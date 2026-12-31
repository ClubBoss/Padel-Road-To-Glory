#!/usr/bin/env bash
# Сборка для закрытого теста: релизная сборка из origin/main, закрыта от поисковиков.
# Код в репозитории не меняется: правка делается во временной копии. Ничего не публикует.
# Запуск: make-test-build.sh <папка репозитория> <куда положить архив>
set -euo pipefail
repo=$(cd "$1" && pwd); mkdir -p "$2"; out=$(cd "$2" && pwd)
here=$(cd "$(dirname "$0")" && pwd)
for tool in bun node npm npx git zip unzip; do
  command -v "$tool" >/dev/null || { echo "Missing $tool; see scripts/player-test/README.md" >&2; exit 1; }
done
git -C "$repo" fetch -q origin main
work=$(mktemp -d)/src
git -C "$repo" worktree add -q --detach "$work" origin/main
trap 'git -C "$repo" worktree remove --force "$work"' EXIT
cd "$work"
sha=$(git rev-parse --short=8 HEAD)
bun install --frozen-lockfile >/dev/null 2>&1
# С PR 140 игра сама открывается на английском. Если это изменят, check-test-build.mjs остановит сборку.
npm run -s build:release >/dev/null 2>&1
# Строка идёт в уже имеющийся блок /*: Cloudflare берёт только последний блок для одного пути, второй стёр бы защиту.
if grep -qx '/\*' dist-release/_headers; then sed -i.bak '\|^/\*$|a\
  X-Robots-Tag: noindex, nofollow' dist-release/_headers && rm dist-release/_headers.bak
else printf '/*\n  X-Robots-Tag: noindex, nofollow\n' >> dist-release/_headers; fi
n=$(find dist-release -type f | wc -l); big=$(find dist-release -type f -size +25M | wc -l)
[ "$n" -le 1000 ] && [ "$big" -eq 0 ] || { echo "Не пройдёт предел Cloudflare: файлов $n, больше 25 МБ: $big"; exit 1; }
cp "$here"/check-*.mjs scripts/
node "$here/phone-tabs.mjs" scripts/qa/career-file.mjs
CAREERS=$(mktemp -d); export CAREERS; npx tsx scripts/qa/phone-careers.ts "$CAREERS" 3,4,8,30,60,110 >/dev/null
# Две группы по очереди: шесть браузеров сразу перегружают машину, и нажатия не успевают.
together() { local pids=() job bad=0; for job in "$@"; do bash -c "$job" & pids+=($!); done
  for job in "${pids[@]}"; do wait "$job" || bad=1; done; [ $bad -eq 0 ] || failed=1; }
# В репозитории нет прежних архивов и сохранённых карьер: чего нет рядом со скриптом, то пропускается вслух.
have() { local f; for f in "$@"; do [ -e "$here/$f" ] || { echo "ПРОПУЩЕНО, нет файла: $f" >&2; return 1; }; done; }
failed=0 # Все группы идут до конца: видно сразу всё, что упало.
export LANG_CODE=en OLDDEF="$here/old-career-e9de6ec2" LEAGUE_ROW="$here/old-ranked-2932cbed/league-done.json"
# ONLY='node scripts/check-….mjs': повторить одну упавшую проверку, когда остальные уже прошли на этом же коммите.
if [ -n "${ONLY:-}" ]; then together "$ONLY"; else
together 'node scripts/smoke-release.mjs' 'SIZE=320x568 node scripts/smoke-release.mjs' 'JOBS=30:375x667:tabs,110:390x844:tabs node scripts/check-screens.mjs'
together 'node scripts/check-art.mjs' 'node scripts/check-settings.mjs' 'node scripts/check-keep.mjs'
together 'node scripts/qa/career-file.mjs dist-release "$CAREERS" "${OUT:-$CAREERS}/file" ${OLDER:-$([ -d "$OLDDEF" ] && echo "$OLDDEF")}' 'node scripts/check-practice.mjs'
together 'node scripts/check-test-build.mjs' 'JOBS=3:390x844,8:320x568 node scripts/check-screens.mjs'
together 'node scripts/check-case.mjs' 'SIZE=320x568 node scripts/check-case.mjs' "$(have old-ranked-2932cbed/league-done.json && echo node scripts/check-league.mjs || echo true)"
fi
# Обновление поверх прежних архивов из этой же папки. UPDATE_FROM='sha sha' меняет список, пустая строка пропускает.
jobs=(); for old in ${UPDATE_FROM-e9de6ec2 1283b689 3531bdaa 5e4058c5 2932cbed 25650ec7 4d1a54b5}; do have "padel-test-$old.zip" || continue; mkdir -p "$CAREERS/$old"; unzip -qo "$here/padel-test-$old.zip" -d "$CAREERS/$old"
  jobs+=("echo \"Поверх $old: \$(OLD=$CAREERS/$old NEW=dist-release node scripts/check-update.mjs || echo ОШИБКА)\" | tee $CAREERS/$old.txt; ! grep -q ОШИБКА $CAREERS/$old.txt"); done
[ ${#jobs[@]} -eq 0 ] || together "${jobs[@]}"
# Карьеры с кубками и Мировой лигой из прежних архивов целы после обновления.
for old in 2932cbed e9de6ec2; do have "padel-test-$old.zip" "old-ranked-$old/cup-half.json" || continue; mkdir -p "$CAREERS/r$old"; unzip -qo "$here/padel-test-$old.zip" -d "$CAREERS/r$old"
  together "OLD=$CAREERS/r$old NEW=dist-release ROWS=$here/old-ranked-$old SHOTS=${OUT:-} node scripts/check-ranked.mjs"; done
# Карьера, сломанная ошибкой до PR 173, открывается после обновления.
if have padel-test-5e4058c5.zip broken-career-5e4058c5/broken.json; then mkdir -p "$CAREERS/b"; unzip -qo "$here/padel-test-5e4058c5.zip" -d "$CAREERS/b"
together "OLD=$CAREERS/b NEW=dist-release BROKEN=$here/broken-career-5e4058c5/broken.json SHOTS=${OUT:-} node scripts/check-broken.mjs"; fi
# Пробная карьера «живой дом» по адресу /?career=living: после обновления, без сети, обычная карьера не меняется.
if have padel-test-25650ec7.zip; then mkdir -p "$CAREERS/l"; unzip -qo "$here/padel-test-25650ec7.zip" -d "$CAREERS/l"
together "OLD=$CAREERS/l NEW=dist-release SHOTS=${OUT:-} node scripts/check-living.mjs"; fi
# Кнопка в настройках: туда и обратно со значка, на двух размерах.
together "NEW=dist-release SHOTS=${OUT:-} node scripts/check-switch.mjs" "SIZE=320x568 NEW=dist-release SHOTS=${OUT:-} node scripts/check-switch.mjs"
[ $failed -eq 0 ] || { echo 'Проверка не пройдена, архив не собран'; exit 1; }
# A targeted recheck is diagnostic. It must never publish a full candidate filename.
if [ -n "${ONLY:-}" ]; then
  echo "Выборочная проверка пройдена. Архив не изменён; для сборки запустите без ONLY."
  exit 0
fi
# Finish on the destination filesystem; do not lose a previous good archive if zip fails.
zip="$out/padel-test-$sha.zip"
(
  stage=$(mktemp -d "$out/.padel-zip.XXXXXX")
  trap 'rm -f "$stage/archive.zip"; rmdir "$stage"' EXIT
  cd dist-release
  zip -q -r "$stage/archive.zip" .
  unzip -tq "$stage/archive.zip" >/dev/null
  mv -f "$stage/archive.zip" "$zip"
)
echo "Готово: $zip · файлов $n · $(du -h "$zip" | cut -f1) · main $sha"
