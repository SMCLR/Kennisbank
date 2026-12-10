---
id: casus-log4shell-kwetsbaarheid
title: Casus Log4Shell: van advisory tot verholpen kwetsbaarheid
category: security
subcategory: casussen
description: Lees hoe de Log4j-kwetsbaarheid uit 2021 werkte en hoe je de blootstelling in je eigen omgeving vindt en verhelpt.
kind: procedure
platform: Windows, Linux
difficulty: gemiddeld
tech: [Log4j, Java, CVE-2021-44228, SCA]
tags: [log4shell, log4j, kwetsbaarheidsbeheer, java, casus]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Apache Logging Services | https://logging.apache.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Log4Shell (CVE-2021-44228) was eind 2021 een van de ernstigste kwetsbaarheden van het jaar. Deze casus laat zien hoe de fout werkte en welke stappen nodig waren om alle blootstelling te vinden en te verhelpen. Je volgt de hele keten: advisory, inventarisatie, update en verificatie.

## Hoe de kwetsbaarheid werkte

Log4j 2 voerde in oudere versies lookups uit die in logberichten stonden. Een tekst als `${jndi:ldap://...}` in een HTTP-header of formulierveld kon de server verbinding laten maken met een server van de aanvaller, en daarvandaan code laten laden en uitvoeren. De fout zat in de logbibliotheek, niet in de eigen code: elke Java-dienst met een kwetsbare versie die gebruikersinvoer logde, liep risico.

Aanvallers verborgen payloads vaak door de lookup op te splitsen, bijvoorbeeld `${${lower:j}ndi:...}`. Daarom is zoeken op de letterlijke tekst `jndi` onvoldoende als enige controle.

## Blootstelling vinden

Begin met een inventarisatie van alle losse log4j-core-bestanden. Herhaal de zoekopdracht op Windows voor elke schijf.

```powershell
Get-ChildItem -Path C:\ -Filter "log4j-core*.jar" -Recurse -ErrorAction SilentlyContinue |
  Select-Object FullName, Length
```

```bash
sudo find / -name "log4j-core*.jar" 2>/dev/null
```

Controleer daarna de versie van elk gevonden bestand en vervang daarbij het pad. Op Windows open je de JAR met 7-Zip en lees je `Implementation-Version` in `META-INF/MANIFEST.MF`. Op Linux:

```bash
unzip -p /pad/naar/log4j-core.jar META-INF/MANIFEST.MF | grep -i "Implementation-Version"
```

Zoeken op bestandsnaam mist een log4j-core die is ingepakt in een andere JAR, WAR of EAR (fat jar of uber-jar). Controleer daarvoor de dependency-lijst van de bouwtool of gebruik een scanner die archieven uitpakt.

| Versie | Status |
| :--- | :--- |
| 2.0-beta9 tot en met 2.14.1 (behalve de backports 2.3.x en 2.12.x met fix) | Kwetsbaar voor Log4Shell |
| 2.15.0 | Onvolledige fix (CVE-2021-45046) |
| 2.16.0 en 2.17.0 | Latere kwetsbaarheden, alsnog updaten |
| 2.17.1 of later (Java 7: 2.12.4, Java 6: 2.3.2) | Minimumversie |

## Verhelpen

1. Update naar minimaal de versie uit de tabel die bij je Java-versie past, bij voorkeur de nieuwste.
2. Herstart elke service. Een draaiend proces blijft de oude jar gebruiken.
3. Werk ook de dependencies in je build-pipeline bij, anders komt de oude versie terug in de volgende release.
4. Kun je nog niet updaten, verwijder dan de klasse `JndiLookup` uit de JAR (stop de service en bewaar eerst een kopie buiten de applicatiemap) en start de service weer. Op Windows kan dat met 7-Zip. Beperk ook uitgaand verkeer van servers naar internet. Dit vervangt de update niet.

```bash
zip -q -d /pad/naar/log4j-core.jar org/apache/logging/log4j/core/lookup/JndiLookup.class
```

## Controle achteraf

- Zoek opnieuw naar log4j-core-bestanden en controleer de versie van elk exemplaar.
- Doorzoek ook de gecomprimeerde logs, inclusief verhulde varianten, met `sudo find /var/log -type f -exec zgrep -iE 'jndi|\$\{(lower|upper|::-)' {} +` en onderzoek elke treffer. Applicatielogs kunnen ergens anders staan.
- Stuur in een testomgeving `${jndi:ldap://127.0.0.1:1389/test}` mee in een header die wordt gelogd. Start vooraf op dezelfde server `nc -lv 1389`: er mag geen verbinding binnenkomen.
- Leg de vondsten, de versies en de datum van de update vast in het kwetsbaarhedenregister.
---
id: sast-dast-sca-vergeleken
title: SAST, DAST en SCA: soorten applicatiebeveiligingstests vergeleken
category: security
subcategory: web- en applicatiebeveiliging
description: Zie in welk stadium van de ontwikkeling elke testsoort werkt en welke fouten of risico's je ermee vindt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SAST, DAST, SCA, Semgrep, OWASP ZAP]
tags: [sast, dast, sca, applicatiebeveiliging, devsecops]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Applicatiebeveiliging vraagt om meer dan een penetratietest aan het einde van een project. Drie testsoorten vullen elkaar aan: SAST analyseert de broncode, DAST test een draaiende applicatie en SCA controleert de externe bibliotheken die de applicatie gebruikt. Dit artikel zet de verschillen naast elkaar, zodat je de juiste test op het juiste moment inzet.

## Vergelijking

| Kenmerk | SAST | DAST | SCA |
| :--- | :--- | :--- | :--- |
| Wat wordt getest | Broncode of bytecode | Draaiende applicatie via HTTP | Afhankelijkheden en pakketten |
| Moment | Tijdens het schrijven en in de build | Op een testomgeving | Bij build en periodiek |
| Typische vondst | SQL-injectie in de code, hardcoded geheimen | Ontbrekende headers, reflected XSS (actieve scan) | Bekende CVE in een library |
| Beperking | Veel false positives | Ziet alleen wat bereikbaar is | Vindt geen fouten in eigen code |

## Voorbeelden per testsoort

Een SAST-scan op de huidige map met Semgrep:

```bash
semgrep scan --config auto .
```

Een SCA-controle op een Node.js-project. Het commando slaat ontwikkelafhankelijkheden over:

```bash
npm audit --omit=dev
```

Een SCA-controle op een Python-project met een requirements-bestand:

```bash
pip-audit -r requirements.txt
```

Een DAST-baselinescan met het script `zap-baseline.py` uit de officiële ZAP-container. Deze scan crawlt de site en beoordeelt de antwoorden passief, zonder aanvallen uit te voeren. Gebruik alleen een testomgeving die je zelf beheert:

```bash
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://<testomgeving>
```

## Combineren in de pipeline

Zet SAST en SCA als verplichte stap in de build, met een drempel voor ernstige bevindingen. Plan DAST na de deployment naar test. Een actieve scan (bijvoorbeeld `zap-full-scan.py`) voert aanvallen uit en kan gegevens wijzigen of de applicatie verstoren. Gebruik daarvoor nooit productie als doel.

## Controle achteraf

- Controleer of een bewust ingebouwde kwetsbaarheid in een testbranch door de SAST-stap wordt gemeld.
- Controleer of `npm audit` of `pip-audit` een bekende CVE in een oude testversie van een library aanwijst.
- Bekijk de DAST-rapportage op ontbrekende securityheaders en noteer de bevindingen per endpoint.
- Controleer per bevinding of het een echte fout of een false positive is, en leg die beslissing vast.
---
id: webshells-opsporen-webserver
title: Webshells opsporen op een webserver
category: security
subcategory: incidentrespons
description: Vind webshells op een IIS- of Linux-webserver via bestandswijzigingen, webserverlogs en verdacht procesgedrag.
kind: procedure
platform: Windows Server, Linux
difficulty: gevorderd
tech: [IIS, Apache, Sysmon, PowerShell, Bash]
tags: [webshell, incidentrespons, webserver, forensisch onderzoek, detectie]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: NCSC-NL | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een webshell is een klein script dat een aanvaller op een webserver plaatst om via HTTP opdrachten uit te voeren. Omdat het verkeer lijkt op gewoon webverkeer, blijft een webshell vaak lang onopgemerkt. Dit artikel beschrijft hoe je bestanden, logs en processen controleert om een webshell te vinden.

## Stap 1: recent gewijzigde scriptbestanden zoeken

Een aanvaller zet een webshell vaak in een uploadmap of een andere bestaande map. Zoek naar recent gewijzigde scriptbestanden. Een aanvaller kan tijdstempels vervalsen, dus vergelijk ook met een schone versie van de applicatie.

Op IIS:

```powershell
Get-ChildItem -Path C:\inetpub\wwwroot -Recurse -File -Include *.aspx,*.ashx,*.asp,*.php |
  Where-Object { $_.LastWriteTime -gt (Get-Date).AddDays(-14) -or
                 $_.CreationTime -gt (Get-Date).AddDays(-14) } |
  Select-Object FullName, CreationTime, LastWriteTime
```

Op Linux:

```bash
find /var/www -type f -name "*.php" \( -mtime -14 -o -ctime -14 \) -ls
```

## Stap 2: webserverlogs doorzoeken

Zoek verzoeken naar scripts in uploadmappen. POST is verdacht, maar een webshell kan ook via GET werken. Pas de map en het logpad aan.

```bash
grep -E "(GET|POST) .*/uploads/.*\.(php|phtml)" /var/log/apache2/access.log
```

```powershell
Select-String -Path C:\inetpub\logs\LogFiles\W3SVC*\*.log -Pattern '(GET|POST) \S*/uploads/\S*\.(aspx|ashx|asp|php)'
```

## Stap 3: verdachte procesketens zoeken

Een webserverproces dat een shell start, is een sterke aanwijzing. Op Windows toont Sysmon-event 1 (ProcessCreate) het ouderproces, mits Sysmon al geïnstalleerd was. Zoek naar `w3wp.exe` als ouder van een shell:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Sysmon/Operational'; Id=1} |
  Where-Object { $_.Message -match 'ParentImage: .*\\w3wp\.exe' -and
                 $_.Message -match '(?m)^Image: .*\\(cmd|powershell|pwsh)\.exe' }
```

Op Linux bekijk je de processen van de webservergebruiker (`www-data` op Debian en Ubuntu, vaak `apache` op RHEL). Dit toont alleen wat nu draait.

```bash
ps -u www-data -o pid,ppid,lstart,cmd --forest
```

## Waarschuwing

Verwijder een verdacht bestand niet direct. Isoleer eerst de server en bewaar een kopie met hash (`cp -p` en `sha256sum`, of `Get-FileHash`) en de logs. Herstel daarna vanaf een schone bron, dicht het lek en wijzig alle inloggegevens die op de server bekend waren.

## Controle achteraf

- Controleer of de zoekopdracht een bewust geplaatst, leeg testbestand (`.php` of `.aspx`) in de uploadmap van een testserver vindt, en verwijder dat bestand daarna.
- Bekijk of de logpatronen ook legitieme verzoeken treffen en stel ze bij waar nodig.
- Controleer of het Sysmon-logboek recente events met ID 1 en het veld ParentImage bevat.
- Leg de gevonden bestanden, hashes en tijdstempels vast in het incidentdossier.
---
id: sigma-detectieregels
title: Detectieregels schrijven en delen met Sigma
category: security
subcategory: detectie en monitoring
description: Leer de opbouw van een Sigma-regel en zet die met een converter om naar de querytaal van je eigen SIEM.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Sigma, Sysmon, Splunk, sigma-cli]
tags: [sigma, detectieregels, siem, sysmon, logbronnen]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: SigmaHQ | https://sigmahq.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sigma is een open formaat voor detectieregels in YAML. Een regel beschrijft het gedrag dat je zoekt, los van het SIEM-product. Met een converter maak je daar een query van voor de tool die je gebruikt. Zo kun je regels delen tussen teams en organisaties zonder elke regel opnieuw te schrijven.

## Opbouw van een regel

Een Sigma-regel heeft vaste velden. De belangrijkste zijn:

| Veld | Functie |
| :--- | :--- |
| title | Korte naam van de detectie |
| id | Unieke UUID, genereer er altijd een nieuwe |
| logsource | Bron van de logs, bijvoorbeeld Windows process creation |
| detection | Selectiecriteria en de conditie die ze combineert |
| falsepositives | Bekende legitieme gevallen |
| level | Ernst: informational, low, medium, high of critical |

```yaml
title: Certutil gebruikt om bestanden te downloaden
id: <genereer-een-nieuwe-uuid>
status: experimental
description: Detecteert certutil met de urlcache-optie, een bekende manier om payloads binnen te halen.
logsource:
    category: process_creation
    product: windows
detection:
    selection:
        Image|endswith: '\certutil.exe'
        CommandLine|contains: 'urlcache'
    condition: selection
falsepositives:
    - Beheerscripts die certutil legitiem gebruiken
level: high
```

## Omzetten naar je SIEM

Met sigma-cli zet je de regel om naar de querytaal van je SIEM. Kies een backend en een pipeline die de regel aan je logbron aanpast. De Sysmon-pipeline vertaalt de categorie `process_creation` naar Sysmon-event 1. Installeer eerst beide plugins. Vervang vóór het omzetten ook de tijdelijke waarde bij `id` door een echte UUID (`uuidgen` of `[guid]::NewGuid()`), anders weigert sigma-cli de regel.

```bash
sigma plugin install splunk
sigma plugin install sysmon
sigma convert -t splunk -p sysmon regel.yml
```

De uitvoer is per backend anders. Een Splunk-query voor deze regel ziet er bijvoorbeeld zo uit:

```text
EventID=1 Image="*\\certutil.exe" CommandLine="*urlcache*"
```

Controleer altijd of de veldnamen in je eigen SIEM kloppen (bijvoorbeeld `EventCode` in plaats van `EventID`) en voeg zelf de juiste index toe. Een query die niet bij je logbron past, vindt niets zonder foutmelding.

## Controle achteraf

- Voer op een testsysteem `certutil -urlcache` uit (dit toont alleen de cache) en controleer of de query een treffer geeft.
- Controleer of Sysmon-event 1 de velden Image en CommandLine bevat in je SIEM.
- Vergelijk de omgezette query met de bedoeling van de regel en noteer welke veldnamen je hebt aangepast.
- Controleer of de regel bij een week normale beheerlogs niet onnodig veel treffers geeft.
---
id: yara-regels-basis
title: YARA-regels: verdachte bestanden herkennen op patronen
category: security
subcategory: detectie en monitoring
description: Schrijf een eenvoudige YARA-regel met strings en voorwaarden en laat die op een map los om verdachte bestanden te vinden.
kind: procedure
platform: Windows, Linux
difficulty: gevorderd
tech: [YARA, PowerShell, Bash]
tags: [yara, malwaredetectie, patroonherkenning, webshell, forensisch onderzoek]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: YARA-project | https://virustotal.github.io/yara/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

YARA beschrijft bestanden aan de hand van tekstpatronen en binaire kenmerken. Een regel bestaat uit een naam, strings en een conditie. Met YARA zoek je naar families van bestanden, zoals varianten van een webshell, in plaats van naar één enkele hash. Dat maakt het bruikbaar bij incidentonderzoek.

## Een eenvoudige regel

Sla de volgende regel op als `regels.yar`. De regel zoekt naar twee veelgebruikte PHP-patronen die in webshells voorkomen.

```text
rule Verdacht_PHP_patroon
{
    meta:
        description = "Eenvoudige indicator voor een mogelijke webshell"
    strings:
        $a = "eval(base64_decode(" ascii nocase
        $b = "shell_exec(" ascii nocase
    condition:
        filesize < 500KB and any of them
}
```

De conditie `filesize < 500KB` beperkt de treffers tot kleine bestanden. Dat scheelt valse treffers in grote bestanden, maar een grotere webshell mis je hierdoor. Ook legitieme code gebruikt `shell_exec`.

## Uitvoeren

Op Linux met recursief zoeken en de matchende strings weergeven:

```bash
yara -r -s regels.yar /var/www
```

Op Windows, met de YARA-binary die je zelf hebt geïnstalleerd:

```powershell
.\yara64.exe -r -s .\regels.yar C:\inetpub\wwwroot
```

De uitvoer toont per treffer de regelnaam en het bestandspad, en door `-s` ook de offsets en de gevonden strings. Een treffer is een aanwijzing, geen bewijs. Controleer elk bestand handmatig.

## Controle achteraf

- Maak een testbestand dat `eval(base64_decode(` bevat, en controleer of de regel het bestand vindt.
- Controleer of een schoon bestand zonder die patronen geen treffer geeft.
- Controleer of de regels zonder foutmelding laden; bij een syntaxfout wordt er niets gescand.
- Leg de versie van de regels en het scandoel vast, zodat de scan later te herhalen is.
---
id: verdachte-bestanden-virustotal-sandbox
title: Verdachte bestanden laten analyseren: VirusTotal, sandboxen en privacyrisico's
category: security
subcategory: incidentrespons
description: Gebruik een hash in plaats van het bestand zelf en weet wanneer een upload naar een online dienst een datalek kan veroorzaken.
kind: procedure
platform: Windows, Linux
difficulty: beginner
tech: [VirusTotal, Sandbox, SHA-256, PowerShell]
tags: [virustotal, sandbox, hash, privacy, datalek]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: VirusTotal | https://www.virustotal.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een verdacht bestand wil je snel weten of het bekend is als kwaadaardig. Een online dienst kan dat, maar het is niet altijd veilig. Dit artikel laat zien hoe je eerst met een hash zoekt, wanneer je een bestand mag uploaden en welke risico's daarbij horen.

## Stap 1: bereken de hash

Een hash identificeert een bestand zonder dat je de inhoud deelt. Gebruik SHA-256.

```powershell
Get-FileHash -Algorithm SHA256 .\bestand.exe
```

```bash
sha256sum bestand.exe
```

Op Windows zonder PowerShell kan ook:

```text
certutil -hashfile bestand.exe SHA256
```

## Stap 2: zoek de hash op

Zoek de hash op in de dienst die je gebruikt. Een treffer met veel detecties is een sterke aanwijzing. Geen treffer betekent alleen dat het bestand onbekend is, niet dat het veilig is. Een nieuw of gericht gemaakt bestand kan dus onbekend zijn.

## Stap 3: upload alleen als het mag

Een bestand dat je naar de publieke VirusTotal uploadt, wordt gedeeld met beveiligingsbedrijven en kan door betalende gebruikers worden gedownload. Ga ervan uit dat je dat niet kunt terugdraaien. Gratis online sandboxen maken inzendingen vaak ook openbaar. Upload daarom nooit vertrouwelijke documenten, klantgegevens of bestanden uit een lopend onderzoek naar een publieke dienst: een aanvaller kan zo ook zien dat zijn bestand is ontdekt. Het uploaden van een bijlage met persoonsgegevens kan zelf een datalek zijn.

Gebruik voor gevoelige bestanden een interne sandbox, die op eigen infrastructuur draait en waarvan de resultaten binnen de organisatie blijven. Analyseer ook een kwaadaardig bestand nooit op een productiesysteem.

## Controle achteraf

- Controleer of de hash van een kopie gelijk is aan de hash van het origineel.
- Test de zoekstap met de hash van een bekend, onschadelijk bestand, zoals een standaard Windows-programma.
- Controleer voordat je iets uploadt of het bestand persoonsgegevens of bedrijfsgeheimen bevat.
- Noteer de hash, het tijdstip van de controle en het resultaat in het incidentdossier.
---
id: cyberchef-payloads-ontleden
title: CyberChef gebruiken om Base64- en verhulde PowerShell-payloads te ontleden
category: security
subcategory: incidentrespons
description: Maak gecodeerde commando's uit logs of mails stap voor stap leesbaar met CyberChef-recepten.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [CyberChef, Base64, PowerShell, UTF-16LE]
tags: [cyberchef, base64, powershell, obfuscatie, payload]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: GCHQ CyberChef | https://gchq.github.io/CyberChef/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers verbergen PowerShell-commando's vaak met Base64-codering. Zo'n commando staat dan als een lange reeks tekens in een logregel of bijlage. CyberChef zet die reeks in stappen terug naar leesbare tekst, zodat je ziet wat er daadwerkelijk gebeurt. Dit artikel laat zien welke recepten je nodig hebt.

## Achtergrond: de codering

De parameter `-EncodedCommand` (ook afgekort tot `-enc` of `-e`) van PowerShell verwacht Base64 van tekst in UTF-16LE. Daarom is een gewone Base64-decodering niet genoeg: het resultaat bevat nul-bytes tussen de letters.

## Recept in CyberChef

1. Plak de Base64-tekst in het invoerveld.
2. Voeg de bewerking From Base64 toe.
3. Voeg de bewerking Decode text toe en kies de codering UTF-16LE (1200).
4. Lees de uitvoer en beoordeel de opdracht zonder die uit te voeren.
5. Zie je daarin opnieuw een Base64-blok, decodeer dat dan apart. Bij gecomprimeerde inhoud voeg je na From Base64 de bewerking Gunzip of Raw Inflate toe.

Je kunt ook lokaal met PowerShell decoderen. Onderstaande regel zet de tekst alleen om en voert niets uit. Voeg nooit `iex` of `Invoke-Expression` toe.

```powershell
[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String("<base64>"))
```

## Waarschuwing

Voer een gedecodeerd commando nooit uit en open gevonden URL's niet. CyberChef verwerkt de invoer in je browser, maar de invoer kan in de adresbalk terechtkomen; deel zulke links dus niet. Gebruik voor gevoelige payloads bij voorkeur de gedownloade, offline versie.

## Controle achteraf

- Codeer een testtekst met `[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes('Get-Date'))` en controleer of je met het recept de originele tekst terugkrijgt.
- Controleer of het recept met UTF-16LE de juiste tekst oplevert en niet een reeks nul-bytes.
- Noteer welke bewerkingen je hebt gebruikt, zodat een collega de analyse kan herhalen.
- Leg vast bij welke logregel, welk tijdstip en welk proces de payload hoort.
---
id: windows-artefacten-prefetch-amcache-lnk
title: Windows-artefacten voor onderzoek: Prefetch, Amcache, ShimCache en LNK-bestanden
category: security
subcategory: forensisch onderzoek
description: Lees welke sporen Windows bijhoudt van uitgevoerde programma's en geopende bestanden en wat elk spoor wel en niet bewijst.
kind: reference
platform: Windows
difficulty: gevorderd
tech: [Prefetch, Amcache, ShimCache, LNK, Windows]
tags: [prefetch, amcache, shimcache, lnk, artefacten]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows slaat sporen op van programma's die draaien en bestanden die worden geopend. Die artefacten helpen bij het reconstrueren van een incident, maar elk bewijst iets anders. Dit artikel zet de belangrijkste sporen op een rij en beschrijft wat je ermee kunt aantonen.

## Overzicht van de artefacten

| Artefact | Locatie | Wat het aantoont |
| :--- | :--- | :--- |
| Prefetch | C:\Windows\Prefetch\\*.pf | Uitvoering van een programma, met aantal runs en laatste runtijden |
| Amcache | C:\Windows\appcompat\Programs\Amcache.hve | Aanwezigheid van een programmabestand, met pad en SHA-1-hash (bij grote bestanden alleen over de eerste 31 MB); geen sluitend bewijs van uitvoering |
| ShimCache | HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\AppCompatCache | Windows heeft het bestand gezien; uitvoering is niet bewezen |
| LNK-bestanden | %APPDATA%\Microsoft\Windows\Recent | Een bestand of map is geopend, vaak door een gebruiker |

## Prefetch controleren

Prefetch staat standaard aan op Windows-clients, maar niet op Windows Server. Controleer eerst de instelling (0 is uit, 1 alleen programma's, 2 alleen het opstarten, 3 beide) en bekijk daarna de bestanden in een venster met beheerdersrechten.

```powershell
reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management\PrefetchParameters" /v EnablePrefetcher
```

```powershell
dir C:\Windows\Prefetch\*.pf
```

Een `.pf`-bestand is een binaire structuur. Gebruik een parser, zoals PECmd van Eric Zimmerman, om de tijdstempels en het aantal runs te lezen.

## LNK-bestanden doorzoeken

```powershell
Get-ChildItem "$env:APPDATA\Microsoft\Windows\Recent" -Filter *.lnk
```

Een LNK-bestand bewaart het doel, de tijdstempels en soms het volume-serienummer van het bronmedium. Dat laatste is nuttig bij een USB-stick.

## Interpretatie

Een vermelding in ShimCache of Amcache bewijst op zichzelf niet dat een programma is gestart; Prefetch is daarvoor een sterker spoor. ShimCache wordt bovendien pas bij afsluiten of herstarten naar het register geschreven. Combineer altijd meerdere bronnen voordat je een conclusie trekt, en noteer de tijdzone en de bron van elk tijdstempel.

## Controle achteraf

- Controleer met een testprogramma dat er na het starten een Prefetch-bestand verschijnt.
- Open een testbestand via Verkenner en controleer of er een LNK-bestand in de Recent-map staat.
- Verifieer dat de registerwaarde EnablePrefetcher de verwachte status toont op het onderzochte systeem.
- Documenteer welke artefacten zijn gebruikt, en welke conclusies alleen met meerdere bronnen zijn onderbouwd.
---
id: geheugenanalyse-volatility-basis
title: Geheugenanalyse met Volatility: basisbegrippen en eerste plugins
category: security
subcategory: forensisch onderzoek
description: Begrijp wat een geheugendump laat zien en bekijk met Volatility 3 processen, verbindingen en verdachte injecties.
kind: concept
platform: Windows, Linux
difficulty: gevorderd
tech: [Volatility 3, Python, Geheugenforensica]
tags: [volatility, geheugenanalyse, geheugendump, malfind, forensisch onderzoek]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Volatility Foundation | https://volatilityfoundation.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geheugendump bevat wat er op een moment in het RAM-geheugen stond. Daar vind je processen, netwerkverbindingen en code die nooit op schijf is opgeslagen. Volatility leest die dump uit en maakt de structuren van het besturingssysteem zichtbaar. Dit artikel behandelt de basis met Volatility 3.

## Basisbegrippen

- Een dump is een momentopname. Wat daarna gebeurt, staat er niet in, en van wat al eerder is afgesloten vind je hooguit restanten.
- Volatility 3 gebruikt symbolen (ISF-bestanden) in plaats van de oude profielen. Voor Windows haalt het die meestal zelf op, waarvoor internet nodig is. Voor Linux maak je ze zelf voor de exacte kernel, bijvoorbeeld met dwarf2json.
- Plugins hebben de vorm `windows.<naam>` of `linux.<naam>`.

## Eerste plugins

Start met de identificatie van het systeem. Gebruik het pad naar je eigen dump.

```bash
python3 vol.py -f memdump.raw windows.info
python3 vol.py -f memdump.raw windows.pslist
python3 vol.py -f memdump.raw windows.pstree
python3 vol.py -f memdump.raw windows.psscan
python3 vol.py -f memdump.raw windows.netscan
python3 vol.py -f memdump.raw windows.malware.malfind
```

- `windows.pslist` toont processen met PID en PPID. Een onverwacht ouderproces is een aanwijzing.
- `windows.pstree` toont dezelfde gegevens als boom.
- `windows.psscan` zoekt procesobjecten in het hele geheugen en vindt ook beëindigde of verborgen processen.
- `windows.netscan` toont netwerkverbindingen en luisterende poorten, soms ook al gesloten verbindingen.
- `windows.malware.malfind` (in oudere versies `windows.malfind`) zoekt uitvoerbaar geheugen dat niet door een bestand wordt ondersteund. Een MZ-kop in zo'n gebied is verdacht, maar niet altijd kwaadaardig.

Op een Linux-dump gebruik je de Linux-plugins, zoals `linux.pslist`.

## Waarschuwing

Een geheugendump bevat wachtwoorden, sessiesleutels en andere gevoelige gegevens. Bewaar de dump versleuteld en upload die niet naar een online dienst.

## Controle achteraf

- Controleer of `windows.info` de verwachte Windows-versie en build toont.
- Vergelijk de uitvoer van `pslist` en `psscan` en verklaar elk proces dat alleen in `psscan` staat.
- Controleer of `windows.netscan` een bekende testverbinding van het systeem toont.
- Documenteer de Volatility-versie en de gebruikte symbolen, zodat de analyse reproduceerbaar blijft.
---
id: browserartefacten-onderzoek-incident
title: Browsergeschiedenis en downloads onderzoeken bij een incident
category: security
subcategory: forensisch onderzoek
description: Vind waar Chrome, Edge en Firefox geschiedenis en downloads opslaan en gebruik die sporen om een besmetting te herleiden.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [Chrome, Edge, Firefox, SQLite]
tags: [browsergeschiedenis, downloads, sqlite, incidentrespons, chrome]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Google Chrome | https://www.google.com/chrome/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel besmettingen beginnen met een download of een bezoek aan een pagina. De browser bewaart die sporen in SQLite-databases. Met een kopie van die databases reconstrueer je de route van de gebruiker, zonder het originele profiel te wijzigen.

## Locaties

| Browser | Bestand |
| :--- | :--- |
| Chrome | %LOCALAPPDATA%\Google\Chrome\User Data\Default\History |
| Edge | %LOCALAPPDATA%\Microsoft\Edge\User Data\Default\History |
| Firefox | %APPDATA%\Mozilla\Firefox\Profiles\<profiel>\places.sqlite |

Bij Chrome en Edge staan downloads in dezelfde History-database, in de tabel downloads. Firefox bewaart bezoeken, bladwijzers en downloadgegevens in places.sqlite. Andere profielen van Chrome en Edge staan in mappen zoals `Profile 1`.

## Stap 1: kopieer de database

Sluit de browser eerst, ook eventuele achtergrondprocessen, zodat de database niet is vergrendeld. Voer de commando's uit onder het account van de onderzochte gebruiker, of vervang de omgevingsvariabele door het pad naar diens profiel. Kopieer ook de bijbehorende journal- of WAL-bestanden en werk daarna op de kopie.

```powershell
New-Item -ItemType Directory -Path C:\onderzoek -Force | Out-Null
Copy-Item "$env:LOCALAPPDATA\Google\Chrome\User Data\Default\History*" C:\onderzoek\
Get-FileHash "$env:LOCALAPPDATA\Google\Chrome\User Data\Default\History", C:\onderzoek\History
```

## Stap 2: query de downloads

Chrome en Edge slaan tijden op als microseconden sinds 1601; de query rekent die om naar UTC. De tabel `downloads_url_chains` bevat de URL's waarlangs het bestand is opgehaald. Voer de query met sqlite3 uit op de kopie:

```powershell
sqlite3.exe -header C:\onderzoek\History "SELECT d.target_path, d.tab_url, c.url, datetime(d.start_time/1000000-11644473600, 'unixepoch') AS gestart FROM downloads d JOIN downloads_url_chains c ON c.id = d.id ORDER BY d.start_time DESC, c.chain_index;"
```

## Stap 3: bezoeken van Firefox

Kopieer `places.sqlite*` uit de profielmap op dezelfde manier en voer deze query uit op de kopie:

```sql
SELECT url, datetime(last_visit_date/1000000, 'unixepoch') AS bezocht
FROM moz_places
WHERE last_visit_date IS NOT NULL
ORDER BY last_visit_date DESC
LIMIT 100;
```

## Waarschuwing

Verwijder of wijzig nooit de originele profieldatabase. Een browser die na het incident opnieuw wordt gestart, kan sporen overschrijven. Werk altijd met een gedocumenteerde kopie.

## Controle achteraf

- Controleer of de hash van de kopie gelijk is aan die van het origineel, voordat je de kopie opent.
- Vergelijk een bekende testdownload met de uitkomst van de query om de tijdsomrekening te valideren.
- Leg de hash van elke kopie vast in het onderzoeksdossier.
- Koppel de gevonden downloads aan proces- en Prefetch-gegevens om de besmetting te bevestigen.
