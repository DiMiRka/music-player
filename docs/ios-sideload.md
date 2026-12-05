# Установка на iPhone без платного аккаунта (SideStore)

Схема: GitHub Actions собирает неподписанный `Music-unsigned.ipa` на macOS-раннере →
SideStore на iPhone подписывает его твоим бесплатным Apple ID → раз в 7 дней SideStore
сам продлевает подпись по Wi-Fi (компьютер нужен только для первичной установки).

Источник по SideStore: https://docs.sidestore.io/docs/installation/prerequisites (сверено 2026-12-05).

## Ограничения бесплатного Apple ID

- Одновременно не больше 3 приложений через SideStore, **включая сам SideStore**.
- Не больше 10 разных App ID за 7 дней — не переустанавливай приложение с нуля без нужды.
- Подпись живёт 7 дней; SideStore обновляет её в фоне, но при включённом LocalDevVPN.
- Обновление приложения — повторный импорт нового `.ipa` поверх старого (данные и загрузки сохраняются). **Не удаляй** приложение перед обновлением.

## Шаг 1. Сборка .ipa на GitHub

1. Создать репозиторий на GitHub (например `music-player`).
2. Запушить проект:
   ```powershell
   cd C:\Users\Dima\PycharmProjects\music-player
   git add -A
   git commit -m "Music player MVP"
   git branch -M main
   git remote add origin https://github.com/<логин>/music-player.git
   git push -u origin main
   ```
3. GitHub → репозиторий → **Actions** → «iOS unsigned IPA» → **Run workflow**.
4. Через ~15–25 минут в карточке запуска внизу будет артефакт **Music-unsigned-ipa** (zip) — скачать, внутри `Music-unsigned.ipa`.
   Если сборка упала — там же будет артефакт `xcodebuild-log`, пришли его мне.

> В публичном репозитории минуты Actions бесплатны. В приватном macOS-раннеры расходуют лимит с повышенным коэффициентом.
> Сборка запускается сама при пуше изменений в коде (src, app.json, package*.json) или вручную кнопкой Run workflow.

## Шаг 2. Подготовка (один раз)

**На iPhone** (нужен iOS 15+ и код-пароль на телефоне):
1. Поставить из App Store **LocalDevVPN** → открыть → Connect → «Allow» → ввести код-пароль.
   Этот VPN работает только внутри телефона (ничего не шлёт наружу), он нужен SideStore для установки и продления подписи.

**На Windows-ПК:**
1. Поставить **iTunes с сайта Apple** (не из Microsoft Store): https://www.apple.com/itunes/download/win64
2. Поставить **iloader**: https://github.com/nab138/iloader/releases/latest/download/iloader-windows-x64.msi

## Шаг 3. Установка SideStore

1. Подключить iPhone к ПК кабелем → на телефоне «Доверять этому компьютеру» → код-пароль.
2. Открыть iloader → войти Apple ID (регистр важен) → выбрать телефон → установить SideStore.
3. На iPhone: Настройки → Основные → VPN и управление устройством → Developer App → **Доверять**.
4. Настройки → Конфиденциальность и безопасность → внизу **Режим разработчика** → включить → перезагрузка → подтвердить.
5. Включить LocalDevVPN → открыть SideStore → войти тем же Apple ID → My Apps → нажать на счётчик «7 DAYS» у SideStore.
   Если спросит про сертификат — «Yes» / «Refresh Now».

## Шаг 4. Установка Music

1. Перекинуть `Music-unsigned.ipa` на iPhone (AirDrop не поможет с Windows — проще через iCloud Drive / Telegram «Избранное» / Google Drive → «Сохранить в Файлы»).
2. Включить LocalDevVPN → SideStore → My Apps → **«+»** слева сверху → выбрать `.ipa`.
3. Открыть Music → ввести адрес Navidrome, логин, пароль.

## Если что-то пошло не так

| Проблема | Что делать |
|---|---|
| Ошибка входа в SideStore (503, -22441, -45063) | SideStore → Settings: On-Device Anisette OFF → Anisette Server «SideStore (new)» → Auto Rotation OFF → Reset adi.pb → войти снова |
| SideStore пишет про pairing file | iloader → Delete Stored Pairing → выбрать телефон → Trust → Manage Pairing File → Place (у SideStore). Перезагрузить телефон и ПК |
| Приложение перестало открываться | Подпись истекла: включить LocalDevVPN → SideStore → My Apps → нажать на счётчик дней |
| LocalDevVPN нет в App Store твоего региона | Напиши — подберём альтернативу |
| Нет звука в фоне / нет кнопок на экране блокировки | Пришли версию iOS и что именно не работает — это место я не мог проверить без устройства |
