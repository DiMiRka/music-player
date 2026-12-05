# Music — личный музыкальный плеер для iPhone

Клиент для своего музыкального сервера (Navidrome или любой с Subsonic API).
Expo SDK 58 / React Native 0.88 / TypeScript / expo-router / expo-audio.

## Возможности

- Главная: «Моя волна» (случайные треки), недавние, новые, частые, плейлисты
- Поиск по исполнителям, альбомам и трекам
- Медиатека: плейлисты, альбомы, исполнители, избранное, скачанное
- Плеер: мини-плеер над таб-баром, полноэкранный плеер, очередь, shuffle, repeat
- Фоновое воспроизведение, управление с экрана блокировки и из Пункта управления (⏮ ⏯ ⏭)
- Офлайн: скачивание треков, альбомов и плейлистов на телефон
- Избранное (♥) синхронизируется с сервером, прослушивания отправляются в статистику (scrobble)

## Структура

```
src/
  api/subsonic.ts        Subsonic API клиент (+ тесты)
  player/player.ts       очередь, shuffle/repeat, lock screen (expo-audio AudioPlaylist)
  store/                 auth (SecureStore), downloads (expo-file-system + AsyncStorage)
  screens/               экраны
  components/            общие компоненты
  app/                   маршруты expo-router
deploy/                  Navidrome + Caddy (HTTPS) для сервера
.github/workflows/       сборка неподписанного .ipa на macOS-раннере GitHub
```

## 1. Сервер (Navidrome)

На VPS:

```bash
cd deploy
cp .env.example .env      # указать DOMAIN и путь к музыке
docker compose up -d
```

Открыть `https://DOMAIN`, создать admin-пользователя. Музыку класть в `MUSIC_DIR`
(SFTP / rsync / Syncthing), Navidrome пересканирует раз в час.

## 2. Разработка

```bash
npm install
npm run typecheck
npm test
npx expo start
```

Нативных модулей вне Expo SDK нет, поэтому интерфейс можно попробовать проверить
в Expo Go на iPhone (сканировать QR из терминала); если Expo Go откажется — только своя сборка.
Фон и экран блокировки полноценно проверяются только в собственной сборке.

## 3. Установка на iPhone

**Вариант А — бесплатный Apple ID + SideStore**
1. Запушить репозиторий на GitHub.
2. Actions → «iOS unsigned IPA» → Run workflow (~15–25 мин).
3. Скачать артефакт `Music-unsigned.ipa`.
4. Установить через SideStore (он переподписывает своим Apple ID, обновление подписи раз в 7 дней).

**Вариант Б — Apple Developer Program ($99/год)**

```bash
npx eas-cli@latest build --platform ios --profile preview
```

Установка по ссылке/QR из EAS, подпись на год. Можно TestFlight: профиль `production` + `eas submit`.

## Тесты

`npm test` — встроенный test runner Node (`node --test`), без дополнительных зависимостей.
