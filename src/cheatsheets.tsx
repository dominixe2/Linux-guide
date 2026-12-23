import React, { useMemo, useState } from "react";
import { ScrollView, Text, TextInput, View, StyleSheet } from "react-native";

type Entry = { title: string; code: string; note: string };
type Sheet = { id: string; title: string; intro: string; entries: Entry[] };

const sheets: Sheet[] = [
  { id: "navigation", title: "Navigace a orientace", intro: "Nejdřív zjisti, kde jsi. Potom pracuj s cestou. Linux rozlišuje velká a malá písmena.", entries: [
    {title:"Kde právě jsem",code:"pwd",note:"Vypíše absolutní cestu aktuálního adresáře."},
    {title:"Obsah složky včetně skrytých souborů",code:"ls -lah",note:"-l dlouhý formát, -a skryté položky, -h čitelné velikosti."},
    {title:"Domovský adresář",code:"cd ~",note:"~ je zkratka domovského adresáře."},
    {title:"O úroveň výš",code:"cd ..",note:"Dvě tečky označují nadřazený adresář."},
    {title:"Zpět do předchozí složky",code:"cd -",note:"Přepne na předchozí pracovní adresář."},
    {title:"Strom složek",code:"tree -L 2",note:"Zobrazí strom do hloubky dvou úrovní; tree může být nutné doinstalovat."}
  ]},
  { id: "files", title: "Soubory a adresáře", intro: "Před mazáním vždy ověř cestu pomocí pwd a ls. Kopírování a přesun si nejdřív zkoušej na testovacích souborech.", entries: [
    {title:"Vytvořit složku včetně nadřazených",code:"mkdir -p projekty/linux",note:"-p vytvoří chybějící části cesty."},
    {title:"Vytvořit prázdný soubor",code:"touch poznamky.txt",note:"Pokud soubor existuje, aktualizuje jeho časové značky."},
    {title:"Zkopírovat soubor",code:"cp zdroj.txt kopie.txt",note:"Zdroj zůstane zachován."},
    {title:"Zkopírovat adresář",code:"cp -r projekt/ zaloha/",note:"-r kopíruje rekurzivně."},
    {title:"Přesunout nebo přejmenovat",code:"mv stary.txt novy.txt",note:"mv umí přesun i přejmenování."},
    {title:"Smazat jeden soubor",code:"rm soubor.txt",note:"Běžně neputuje do koše. Ověř přesnou cestu."},
    {title:"Najít soubory podle názvu",code:"find . -type f -name '*.txt'",note:"Hledá běžné soubory s příponou .txt od aktuální složky."},
    {title:"Zjistit typ souboru",code:"file neznamy_soubor",note:"Nespoléhá jen na příponu."}
  ]},
  { id: "text", title: "Text, hledání a logy", intro: "Velké výpisy neposílej celé do terminálu. Používej less, head, tail a grep.", entries: [
    {title:"Přečíst soubor",code:"cat soubor.txt",note:"Vypíše celý obsah."},
    {title:"Procházet dlouhý soubor",code:"less /var/log/syslog",note:"Šipky/PageUp/PageDown; q ukončí prohlížení."},
    {title:"Prvních 20 řádků",code:"head -n 20 soubor.txt",note:"head ukazuje začátek."},
    {title:"Posledních 50 řádků",code:"tail -n 50 soubor.txt",note:"tail ukazuje konec."},
    {title:"Sledovat nový obsah logu",code:"tail -f aplikace.log",note:"Průběžně zobrazuje přibývající řádky; Ctrl+C ukončí."},
    {title:"Hledat text bez ohledu na velikost",code:"grep -in 'error' aplikace.log",note:"-i ignoruje velikost písmen, -n ukáže čísla řádků."},
    {title:"Počítat řádky, slova a bajty",code:"wc -lwm soubor.txt",note:"-l řádky, -w slova, -m znaky."},
    {title:"Seřadit a odstranit duplicitní řádky",code:"sort seznam.txt | uniq",note:"uniq odstraňuje pouze sousední duplicity, proto se často kombinuje se sort."}
  ]},
  { id: "permissions", title: "Oprávnění a uživatelé", intro: "Nepoužívej sudo jako univerzální opravu. Nejprve zjisti, kdo soubor vlastní a jaká práva má.", entries: [
    {title:"Zobrazit oprávnění",code:"ls -l soubor",note:"Pořadí: typ, práva vlastníka, skupiny a ostatních."},
    {title:"Přidat vlastníkovi právo spuštění",code:"chmod u+x skript.sh",note:"u = vlastník, +x = přidat spouštění."},
    {title:"Práva 755",code:"chmod 755 skript.sh",note:"Vlastník rwx, skupina a ostatní r-x."},
    {title:"Změnit vlastníka",code:"sudo chown uzivatel:skupina soubor",note:"Vyžaduje správná oprávnění; ověř cíl před spuštěním."},
    {title:"Zjistit aktuálního uživatele",code:"whoami",note:"Vypíše jméno uživatele."},
    {title:"Zjistit skupiny a UID",code:"id",note:"Užitečné při diagnostice přístupu."},
    {title:"Spustit příkaz jako správce",code:"sudo příkaz",note:"Zvýšená práva mohou poškodit systém. Rozuměj příkazu před potvrzením."}
  ]},
  { id: "system", title: "Systém, procesy a disk", intro: "Diagnostikuj před změnou: zjisti vytížení, paměť, místo na disku a procesy.", entries: [
    {title:"Informace o jádře",code:"uname -a",note:"Vypíše jádro, architekturu a další údaje."},
    {title:"Procesy",code:"ps aux",note:"Seznam procesů; syntaxi podporuje běžný procps."},
    {title:"Interaktivní procesy",code:"top",note:"q ukončí; h zobrazí nápovědu."},
    {title:"Ukončit proces podle PID",code:"kill PID",note:"Výchozí SIGTERM žádá proces o ukončení. PID si ověř."},
    {title:"Využití paměti",code:"free -h",note:"Ukazuje RAM a swap."},
    {title:"Volné místo na discích",code:"df -h",note:"Ukazuje kapacitu připojených souborových systémů."},
    {title:"Velikost adresáře",code:"du -sh ~/Downloads",note:"Souhrnná velikost adresáře."},
    {title:"Informace o systému",code:"uptime",note:"Doba běhu, počet uživatelů a load average."}
  ]},
  { id: "network", title: "Síť a připojení", intro: "Síťová diagnostika: rozhraní → IP adresa → DNS → dosažitelnost → port/služba.", entries: [
    {title:"IP adresy rozhraní",code:"ip addr",note:"Zobrazí síťová rozhraní a adresy."},
    {title:"Směrovací tabulka",code:"ip route",note:"Ukáže výchozí bránu a trasy."},
    {title:"Ověřit dosažitelnost",code:"ping -c 4 example.com",note:"ICMP může být v síti blokované; neúspěch sám o sobě nedokazuje výpadek webu."},
    {title:"DNS dotaz",code:"getent hosts example.com",note:"Použije systémový resolver."},
    {title:"Naslouchající porty",code:"ss -tuln",note:"TCP/UDP, listening sockets, číselné porty."},
    {title:"HTTP hlavičky",code:"curl -I https://example.com",note:"Pošle HEAD požadavek; curl je nutné mít nainstalovaný."},
    {title:"Stáhnout soubor",code:"curl -LO https://example.com/soubor",note:"Ověř zdroj URL a důvěryhodnost staženého souboru."}
  ]},
  { id: "packages", title: "Správci balíčků", intro: "Příkazy se liší podle distribuce. Nezaměňuj aktualizaci indexu balíčků s upgradem systému.", entries: [
    {title:"Arch – úplná aktualizace",code:"sudo pacman -Syu",note:"Rolling release: neprováděj partial upgrade."},
    {title:"Arch – instalace",code:"sudo pacman -S název",note:"Instaluje balíček z nakonfigurovaných repozitářů."},
    {title:"Debian/Ubuntu – obnovit seznam",code:"sudo apt update",note:"Obnoví indexy, neaktualizuje samo instalované balíčky."},
    {title:"Debian/Ubuntu – upgrade",code:"sudo apt upgrade",note:"Aktualizuje nainstalované balíčky podle indexů."},
    {title:"Debian/Ubuntu – instalace",code:"sudo apt install název",note:"Instaluje balíček a závislosti."},
    {title:"Fedora – upgrade",code:"sudo dnf upgrade",note:"Aktualizuje nainstalované balíčky."},
    {title:"Fedora – instalace",code:"sudo dnf install název",note:"Instaluje balíček."},
    {title:"Termux – aktualizace",code:"pkg update && pkg upgrade",note:"Používej pkg rozhraní v Termuxu."},
    {title:"Termux – instalace",code:"pkg install název",note:"Balíčky Termuxu jsou pro jeho vlastní prostředí."},
    {title:"Alpine – instalace",code:"sudo apk add název",note:"Alpine používá apk."}
  ]},
  { id: "shell", title: "Shell operátory a přesměrování", intro: "Tady začíná skutečná síla Linuxu: skládání malých programů do větších pracovních postupů.", entries: [
    {title:"Pipe – výstup do dalšího příkazu",code:"ps aux | grep firefox",note:"stdout prvního programu se stane stdin druhého."},
    {title:"Pokračovat pouze po úspěchu",code:"příkaz1 && příkaz2",note:"Druhý příkaz se spustí jen při návratovém kódu 0."},
    {title:"Pokračovat při chybě",code:"příkaz1 || echo 'Nastala chyba'",note:"Pravá strana se spustí, pokud levá skončí neúspěchem."},
    {title:"Spustit příkazy za sebou",code:"příkaz1; příkaz2",note:"Druhý se spustí bez ohledu na výsledek prvního."},
    {title:"Přepsat soubor výstupem",code:"echo 'text' > soubor.txt",note:"> přepíše cílový soubor."},
    {title:"Připojit výstup na konec",code:"echo 'další' >> soubor.txt",note:">> zachová dosavadní obsah a připojí další text."},
    {title:"Přesměrovat chybový výstup",code:"příkaz 2> chyba.log",note:"Číslo 2 označuje stderr."},
    {title:"Zobrazit návratový kód",code:"echo $?",note:"0 obvykle znamená úspěch, nenulová hodnota chybu."}
  ]},
  { id: "bash", title: "Bash – rychlá syntaxe", intro: "Skript ukládej do souboru, používej uvozovky kolem proměnných a testuj nejprve na neškodných datech.", entries: [
    {title:"Shebang",code:"#!/usr/bin/env bash",note:"Určuje interpret skriptu."},
    {title:"Proměnná",code:"jmeno="Linux"",note:"Při přiřazení nepíš mezery kolem =."},
    {title:"Vypsat proměnnou",code:"echo "$jmeno"",note:"Uvozovky chrání mezery a expanzi."},
    {title:"Podmínka",code:"if [[ -f "$soubor" ]]; then echo "Existuje"; fi",note:"-f testuje běžný soubor."},
    {title:"Cyklus",code:"for x in *.txt; do echo "$x"; done",note:"Projde soubory odpovídající globu."},
    {title:"Funkce",code:"pozdrav() { echo "Ahoj $1"; }",note:"$1 je první poziční argument funkce."},
    {title:"Nastavit spustitelnost",code:"chmod u+x skript.sh && ./skript.sh",note:"Spustí skript z aktuální složky."}
  ]},
  { id: "python", title: "Python – rychlý start", intro: "Python je vhodný pro vlastní nástroje, automatizaci, práci se soubory a API.", entries: [
    {title:"Verze Pythonu",code:"python --version",note:"Na některých systémech použij python3."},
    {title:"Spustit skript",code:"python3 program.py",note:"Spustí soubor v Pythonu 3."},
    {title:"Vytvořit virtuální prostředí",code:"python3 -m venv .venv",note:"Oddělí závislosti projektu od systému."},
    {title:"Aktivovat v Linux shellu",code:"source .venv/bin/activate",note:"Prompt obvykle ukáže aktivní prostředí."},
    {title:"Instalovat balíček do prostředí",code:"python -m pip install requests",note:"Spouští pip přes aktuální interpreter."},
    {title:"Ukončit virtuální prostředí",code:"deactivate",note:"Vrátí shell do běžného prostředí."}
  ]},
  { id: "git", title: "Git – základní workflow", intro: "Před uložením změn si vždy zkontroluj, co přesně commitneš.", entries: [
    {title:"Klonovat repozitář",code:"git clone URL",note:"Vytvoří lokální kopii repozitáře."},
    {title:"Zobrazit stav",code:"git status",note:"Ukáže změněné, nové a připravené soubory."},
    {title:"Zobrazit diff",code:"git diff",note:"Prohlédni si změny před přidáním."},
    {title:"Připravit soubor",code:"git add soubor",note:"Přidá změny do staging area."},
    {title:"Vytvořit commit",code:"git commit -m "Popis změny"",note:"Uloží snapshot připravených změn."},
    {title:"Historie",code:"git log --oneline -10",note:"Posledních deset commitů v krátkém formátu."},
    {title:"Stáhnout změny",code:"git pull",note:"Stáhne a integruje změny z upstream větve."}
  ]},
  { id: "termux", title: "Termux – tahák pro Android", intro: "Termux běží v aplikačním sandboxu Androidu. Není to root shell ani plná linuxová distribuce.", entries: [
    {title:"Aktualizovat balíčky",code:"pkg update && pkg upgrade",note:"Pravidelně aktualizuj balíčky Termuxu."},
    {title:"Povolit sdílené úložiště",code:"termux-setup-storage",note:"Android zobrazí žádost o oprávnění; zpřístupní ~/storage/shared."},
    {title:"Nainstalovat běžné nástroje",code:"pkg install git python nano openssh curl wget",note:"Nainstaluje nástroje do Termux prostředí."},
    {title:"Zjistit architekturu",code:"uname -m",note:"Ukáže architekturu prostředí."},
    {title:"Zobrazit prefix Termuxu",code:"echo $PREFIX",note:"Typicky /data/data/com.termux/files/usr."},
    {title:"Seznam nainstalovaných balíčků",code:"pkg list-installed",note:"Vypíše nainstalované balíčky."},
    {title:"Hledat balíček",code:"pkg search název",note:"Vyhledá dostupné balíčky."},
    {title:"Ukončit SSH relaci",code:"exit",note:"Ukončí shell nebo vzdálenou relaci."}
  ]}
];

export default function CheatSheets() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("navigation");
  const filtered = useMemo(() => sheets.map(sheet => ({...sheet, entries: sheet.entries.filter(e => (e.title+" "+e.code+" "+e.note).toLowerCase().includes(query.toLowerCase()))})).filter(s => s.entries.length), [query]);
  const selected = filtered.find(s => s.id === active) || filtered[0];
  return <ScrollView style={styles.root} contentContainerStyle={styles.content}>
    <Text style={styles.kicker}>QUICK REFERENCE / OFFLINE</Text>
    <Text style={styles.title}>Taháky do kapsy</Text>
    <Text style={styles.intro}>Syntaxe, příklady a krátké vysvětlení. Kód můžeš podržet a označit ke zkopírování.</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder="Hledej příkaz nebo účel…" placeholderTextColor="#8DA2B2" autoCapitalize="none" style={styles.search}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {sheets.map(s => <Text key={s.id} onPress={() => setActive(s.id)} style={[styles.chip,active===s.id&&{color:"#081018",backgroundColor:"#9BE564",borderColor:"#9BE564"}]}>{s.title}</Text>)}
    </ScrollView>
    {selected ? <View>
      <Text style={styles.heading}>{selected.title}</Text>
      <Text style={styles.intro}>{selected.intro}</Text>
      {selected.entries.map((entry,i)=><View key={entry.title} style={styles.card}>
        <Text style={styles.entryTitle}>{entry.title}</Text>
        <Text selectable style={styles.code}>{entry.code}</Text>
        <Text style={styles.note}>{entry.note}</Text>
      </View>)}
    </View> : <Text style={styles.intro}>Pro hledání nebyly nalezeny žádné položky.</Text>}
    <Text style={styles.warning}>Pozor: příklady se spouštějí v reálném systému jen tehdy, když je zadáš do jeho terminálu. Před příkazy s sudo, rm, chmod nebo chown ověř cestu a účinek.</Text>
  </ScrollView>;
}

const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#081018"},content:{padding:16,paddingBottom:40},kicker:{color:"#63D6E8",fontSize:10,fontWeight:"800",letterSpacing:1.6},title:{color:"#E8F0F5",fontSize:27,fontWeight:"900",marginTop:8},intro:{color:"#9AAEBC",fontSize:13,lineHeight:20,marginTop:8},search:{marginTop:15,marginBottom:12,borderWidth:1,borderColor:"#29404F",borderRadius:10,backgroundColor:"#101C27",paddingHorizontal:13,paddingVertical:11,color:"#E8F0F5",fontSize:14},chips:{gap:7,paddingBottom:14},chip:{overflow:"hidden",borderWidth:1,borderColor:"#29404F",borderRadius:20,paddingHorizontal:12,paddingVertical:8,color:"#B5C5D0",backgroundColor:"#101C27",fontSize:11,fontWeight:"700"},heading:{color:"#E8F0F5",fontSize:19,fontWeight:"900",marginTop:8},card:{marginTop:10,padding:13,backgroundColor:"#101C27",borderWidth:1,borderColor:"#29404F",borderRadius:12},entryTitle:{color:"#E8F0F5",fontSize:13,fontWeight:"800"},code:{color:"#9BE564",fontSize:13,fontWeight:"700",marginTop:9,padding:10,backgroundColor:"#07110D",borderRadius:8,overflow:"hidden"},note:{color:"#9AAEBC",fontSize:12,lineHeight:18,marginTop:8},warning:{color:"#FFBE69",fontSize:12,lineHeight:19,marginTop:20,padding:12,backgroundColor:"#302519",borderRadius:10}
});
