echo '0d14ee3630eaeba663bf198d17e051f52ba08bae96d1cc4f7cd6681f20e8aa1b  keyboardinuts-static.zip' | sha256sum -c -
unzip -q keyboardinuts-static.zip -d _site
test -s _site/index.html
test -s _site/assets/audio/manifest.json
patch_dir=patches/ticket-1.0.1
(cd "$patch_dir" && sha256sum -c SHA256SUMS && node test.mjs)
for file in index.html src/core/model.mjs src/storage/store.mjs src/ui/game.mjs; do
  install -m 644 "$patch_dir/$file" "_site/$file"
done
patch_dir=patches/omochi-1.1.0
(cd "$patch_dir" && sha256sum -c SHA256SUMS)
while read -r checksum filename; do
  case "$filename" in index.html|404.html|favicon.ico|llms.txt|manifest.webmanifest|robots.txt|sitemap.xml|courses/*/index.html|src/*|assets/*) install -D -m 644 "$patch_dir/$filename" "_site/$filename";; *) exit 1;; esac
done < "$patch_dir/SHA256SUMS"
node "$patch_dir/test.mjs" _site
printf '%s\n' "$GITHUB_SHA" > _site/revision.txt
