# Развёртывание

Цель: https://usmonovich.github.io/milliy-aplus-russian/ (репозиторий `usmonovich/milliy-aplus-russian`, GitHub Pages через Actions).

## Шаги
1. Создать пустой публичный репозиторий `usmonovich/milliy-aplus-russian` (без README).
2. Settings → Pages → Source: **GitHub Actions**.
3. Выполнить `git push -u origin main`. Workflow `.github/workflows/deploy.yml` запустит тесты и сборку и опубликует `dist/`.
4. Проверить, что сайт открывается, затем — офлайн-режим: открыть сайт, отключить сеть, перезагрузить страницу.

## Локально
```bash
npm ci
```
```bash
npm test
```
```bash
npm run build && npm run preview
```

## Безопасность соседних приложений
`base: './'`, свой префикс кэшей и своё хранилище, поэтому публикация не влияет на Milliy A+ Primary и Skyward Academy (они живут на том же домене в других путях).
