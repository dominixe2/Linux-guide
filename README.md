# Linux Guide 🐧

Offline česká praktická akademie Linuxu pro Android a iOS, postavená na React Native, Expo a TypeScript.

## Co aplikace učí
- Základy GNU/Linuxu: shell, terminál, souborový systém, cesty, procesy, služby, oprávnění, síť, logy a diagnostika.
- Distribuce: Arch Linux/pacman, Debian a Ubuntu/apt, Fedora/dnf, Alpine/apk.
- Android a Termux: pkg, Android storage permissions, rozdíly oproti plné distribuci a systemd.
- Skriptování: Bash, proměnné, quoting, podmínky, cykly, funkce a návratové kódy.
- Programování: Python, virtuální prostředí, spouštění skriptů.
- Vývojářské nástroje: Git, grep, find, SSH, curl, nano a další.
- Procvičování: offline katalog příkazů, lekce, kvízy, procvičování zpaměti a bezpečný virtuální terminál.

## Bezpečný simulátor
Obrazovka Akademie obsahuje výukový simulátor s virtuálním souborovým systémem. Nevykonává příkazy v telefonu a nemá přístup k reálným souborům, síti ani systémovým oprávněním. Slouží k osvojení syntaxe. Skutečné příkazy je nutné následně procvičit v samostatném Linux/Termux prostředí.

## Spuštění
```bash
npm install
npx expo start
```

## Android APK
```bash
npm install
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
EAS po dokončení sestavení poskytne odkaz na instalační APK. Pro iOS je potřeba sestavení přes EAS a Apple Developer účet / odpovídající podepisování.

## Důležité poznámky
- Termux je androidové uživatelské prostředí, ne plná distribuce Linuxu. Android omezuje přístup k systémovým cestám.
- Termux doplňky instaluj ze stejného důvěryhodného zdroje a podpisové řady jako hlavní aplikaci.
- Arch Linux je rolling release; nepoužívej partial upgrades.
- Nikdy nespouštěj příkazy se sudo/root, pokud nerozumíš jejich účinku.
- Obsah aplikace je offline; instalace balíčků a aktualizace systému se provádějí až v reálném cílovém prostředí.
