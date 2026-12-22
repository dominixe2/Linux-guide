# Linux Guide 🐧

Offline český průvodce Linuxem pro Android. Postaveno na React Native, Expo, TypeScript a SQLite.

## Funkce
- Katalog linuxových příkazů: anglický název, anglické rozepsání, český význam, syntaxe a příklady.
- Vyhledávání a filtrování podle kategorií.
- Výukové lekce: shell, cesty, pipe, operátory, přesměrování, oprávnění a debugging.
- Přehled běžných chyb a postupů řešení.
- Kvíz a lokální ukládání oblíbených příkazů a dokončených lekcí.
- Obsah je zabalený v aplikaci; internet není pro běžné používání potřeba.

## Požadavky
- Node.js LTS
- npm
- Expo CLI přes npx
- Pro cloudové APK sestavení účet Expo a EAS CLI

## Spuštění
```bash
npm install
npx expo start
```
Otevři projekt v Expo Go (pro SQLite doporučujeme development build pro testování nativních funkcí) nebo spusť Android emulátor.

## Android APK
Profil `preview` je nakonfigurovaný pro instalovatelné APK:
```bash
npm install
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
Po dokončení EAS vypíše odkaz na APK. Výchozí profil `production` vytváří AAB pro Google Play.

## Offline a data
Všechny výukové texty a příkazy jsou součástí balíčku aplikace. SQLite ukládá oblíbené příkazy a dokončené lekce do zařízení. Žádné API ani účet nejsou potřeba.

## Bezpečnost
Příkazy v aplikaci jsou studijní příklady, nejsou automaticky spouštěny. U destruktivních operací jsou uvedena varování. Před použitím příkazů v reálném systému si vždy ověř cestu a parametry.

## Struktura
- `App.tsx` – navigace, obrazovky a UI
- `src/data.ts` – offline katalog, lekce, chyby a kvíz
- `app.json` – konfigurace Expo
- `eas.json` – konfigurace APK buildu
