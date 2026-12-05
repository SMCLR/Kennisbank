---
id: dns-cache-legen-windows
title: DNS-cache legen in Windows
category: windows
subcategory: Netwerk op de client
description: De DNS-resolvercache van een Windows-client legen met ipconfig /flushdns, de inhoud bekijken en controleren of een naam opnieuw wordt opgelost.
kind: command
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: beginner
tech: [CMD, PowerShell, DNS]
tags: [dns, flushdns, dns cache, dns-cache legen, resolver cache, naamresolutie, name resolution, ipconfig, website laadt oude ip, registerdns, displaydns, Clear-DnsClientCache, nslookup]
wp: [B1-K1-W1, B1-K2-W2]
related: [ipconfig-ip-configuratie, cmd-basiscommandos-naslag, lokale-gebruikers-groepen, dns-werkt-niet-diagnosepad, nslookup-dig]
rights: Geen verhoogde rechten nodig voor /flushdns en /displaydns; /registerdns vraagt meestal een verhoogde prompt
status: official
errorcodes: [Could not flush the DNS Resolver Cache]
source: Microsoft Learn - ipconfig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - Clear-DnsClientCache | https://learn.microsoft.com/en-us/powershell/module/dnsclient/clear-dnsclientcache | official | DnsClient-module
---
## Doel

Windows onthoudt antwoorden van DNS-servers tijdelijk in de DNS-resolvercache van de DNS Client-service. Met `ipconfig /flushdns` gooi je die lokale antwoorden weg, zodat de volgende opzoeking opnieuw bij de DNS-server terechtkomt.

## Wanneer gebruik je dit?

- Een hostnaam wijst na een DNS-wijziging nog naar het oude IP-adres.
- Een site of server is bereikbaar op IP-adres, maar niet (meer) op naam.
- Je hebt het `hosts`-bestand aangepast en wilt zeker zijn dat Windows geen oud antwoord meer gebruikt.
- Je test een nieuw DNS-record en wilt niet wachten tot de TTL (levensduur van het record) is verlopen.

> [!INFO] Het legen van de cache lost een fout op de DNS-server zelf niet op. Staat het verkeerde adres ook op de server, dan haalt de client na het legen gewoon opnieuw het foute antwoord op.

## Commando's

Cache legen. Dit wijzigt alleen de tijdelijke cache op deze computer, er gaat geen configuratie verloren.

```cmd change
ipconfig /flushdns
```

Inhoud van de cache bekijken (alleen lezen). Bij een grote cache is de uitvoer lang; pijp hem naar een bestand of naar `more`.

```cmd safe
ipconfig /displaydns
```

Dynamische DNS-registratie van deze computer opnieuw starten en DHCP-leases vernieuwen. Dit heeft een verhoogde prompt nodig.

```cmd change admin
ipconfig /registerdns
```

PowerShell-equivalenten uit de DnsClient-module:

```powershell safe
Get-DnsClientCache | Select-Object Entry, RecordType, Data, TimeToLive | Sort-Object Entry
```

```powershell change
Clear-DnsClientCache
```

## Parameters

| Schakelaar | Wat het doet | Admin nodig |
| --- | --- | --- |
| `/flushdns` | Leegt de DNS-resolvercache | Normaal niet |
| `/displaydns` | Toont de inhoud van de cache | Niet |
| `/registerdns` | Registreert naam en adressen opnieuw bij DNS en ververst DHCP-leases | Meestal wel |
| `Clear-DnsClientCache` | PowerShell-variant van `/flushdns` | Normaal niet |

## Voorbeeld

Een collega heeft het A-record van `intranet.contoso.local` laten wijzigen van `192.168.10.20` naar `192.168.10.45`, maar jouw pc blijft het oude adres geven.

```cmd change
ipconfig /flushdns
nslookup intranet.contoso.local
```

## Verwachte uitvoer

```text output
Windows-IP-configuratie

De DNS Resolver Cache is leeggemaakt.
```

> [!INFO] De exacte tekst hangt af van de taal van Windows. Op een Engelstalige installatie staat er "Successfully flushed the DNS Resolver Cache."; controleer daarom op de strekking, niet op de letterlijke zin.

Daarna levert `nslookup` het nieuwe adres:

```text output
Server:  dc01.contoso.local
Address:  192.168.10.10

Name:    intranet.contoso.local
Address:  192.168.10.45
```

## Veelvoorkomende fouten

- **"Could not flush the DNS Resolver Cache: Function failed during execution."** De DNS Client-service (`Dnscache`) draait waarschijnlijk niet. Controleer de status met `Get-Service Dnscache` en start de service als dat is toegestaan.
- **Er verandert niets na het legen.** De DNS-server geeft zelf nog het oude antwoord (server-cache of nog niet gerepliceerd record), of de client gebruikt een `hosts`-regel. Controleer `C:\Windows\System32\drivers\etc\hosts`.
- **De browser blijft de oude site tonen.** Veel browsers hebben een eigen DNS-cache. Sluit de browser volledig en open hem opnieuw.
- **`/registerdns` geeft een melding over verhoging.** Start de opdrachtprompt met "Als administrator uitvoeren".

## Controle achteraf

1. Voer `ipconfig /displaydns` uit: de oude naam staat er niet meer in (of pas weer na een nieuwe opzoeking).
2. Vraag de DNS-server rechtstreeks: `nslookup <naam>` gebruikt de Windows-cache niet, dus het resultaat laat zien wat de server antwoordt.
3. Vergelijk met wat de client zelf oplost: `Resolve-DnsName <naam>` gebruikt wel het normale clientgedrag.

```powershell safe
Resolve-DnsName -Name intranet.contoso.local -Type A -DnsOnly
```

## Waarschuwingen

> [!TIP] Lukt het legen wel maar blijft de naam fout, vergelijk dan `nslookup <naam>` met `nslookup <naam> <andere-dns-server>`. Verschillen wijzen op een probleem bij de DNS-server in plaats van bij de client.

---
id: ipconfig-ip-configuratie
title: ipconfig - IP-configuratie bekijken en vernieuwen
category: windows
subcategory: Netwerk op de client
description: Met ipconfig bekijk je het IP-adres, de gateway en de DNS-servers van een Windows-client en vernieuw je een DHCP-lease.
kind: command
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; uitvoertekst verschilt per taal
difficulty: beginner
tech: [CMD, TCP/IP, DHCP, DNS]
tags: [ipconfig, ip-adres, ip address, default gateway, standaardgateway, dhcp lease, release, renew, apipa, 169.254, mac-adres, geen internet, netwerk traag]
wp: [B1-K1-W1, B1-K2-W2]
related: [dns-cache-legen-windows, cmd-basiscommandos-naslag, systeeminformatie-drivers, dhcp-probleem-169-254-diagnosepad, geen-internet-diagnosepad]
rights: Geen verhoogde rechten voor weergeven; /release en /renew vragen meestal een verhoogde prompt
status: official
errorcodes: [169.254.x.x]
source: Microsoft Learn - ipconfig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

`ipconfig` toont de netwerkinstellingen van elke netwerkadapter en kan een door DHCP verkregen configuratie opnieuw aanvragen. Het is meestal het eerste commando bij de melding "ik heb geen internet".

## Wanneer gebruik je dit?

- Je wilt weten welk IP-adres, subnetmasker, gateway en DNS-server een pc gebruikt.
- Je vermoedt dat de pc geen adres van DHCP heeft gekregen.
- Je zoekt het fysieke adres (MAC) van een adapter, bijvoorbeeld voor een DHCP-reservering.

## Commando's

Samenvatting per adapter (alleen lezen):

```cmd safe
ipconfig
```

Volledige details, inclusief MAC-adres, DHCP-server, leasetijden en DNS-suffix:

```cmd safe
ipconfig /all
```

DHCP-lease vrijgeven en opnieuw aanvragen. Je verliest tijdelijk de verbinding; doe dit dus niet via een Remote Desktop-sessie op dezelfde adapter.

```cmd change admin
ipconfig /release
ipconfig /renew
```

## Parameters

| Schakelaar | Betekenis |
| --- | --- |
| `/all` | Toont alle configuratiedetails |
| `/release [adapter]` | Geeft het IPv4-adres vrij dat via DHCP is verkregen |
| `/renew [adapter]` | Vraagt een nieuwe DHCP-lease aan |
| `/flushdns` | Leegt de DNS-resolvercache |
| `/displaydns` | Toont de DNS-resolvercache |
| `/registerdns` | Registreert de naam opnieuw in DNS |

Voor een specifieke adapter geef je de naam tussen aanhalingstekens, bijvoorbeeld `ipconfig /renew "Ethernet"`.

## Voorbeeld

```cmd safe
ipconfig /all
```

## Verwachte uitvoer

Ingekort en met voorbeeldwaarden; de labels zijn bij een Nederlandstalige Windows vertaald.

```text output
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : contoso.local
   Description . . . . . . . . . . . : Intel(R) Ethernet Connection
   Physical Address. . . . . . . . . : 3C-52-82-AA-10-20
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 192.168.10.57(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.10.1
   DHCP Server . . . . . . . . . . . : 192.168.10.10
   DNS Servers . . . . . . . . . . . : 192.168.10.10
```

## Veelvoorkomende fouten

- **Adres begint met 169.254.** Dit is een automatisch privéadres (APIPA): de pc kreeg geen antwoord van een DHCP-server. Controleer kabel of wifi, de switchpoort en de DHCP-server.
- **Geen default gateway.** Verkeer naar andere netwerken en internet werkt niet. Bij DHCP: controleer optie 003 (router) in de scope; bij een vast adres: vul de gateway in.
- **Verkeerd subnet.** Staat het adres in een ander netwerk dan de rest (bijvoorbeeld 192.168.1.x terwijl het bedrijfsnetwerk 192.168.10.x is), dan hangt de pc vaak achter een eigen router of heeft hij een oud vast adres.
- **`/renew` mislukt of blijft hangen.** Er is geen DHCP-server bereikbaar op die adapter. Test eerst de gateway met `ping`.

## Controle achteraf

1. Voer `ipconfig` opnieuw uit en controleer of adres, masker, gateway en DNS kloppen met het netwerkplan.
2. Test de gateway: `ping 192.168.10.1`.
3. Test naamresolutie: `nslookup www.example.com`.

## Waarschuwingen

> [!WAARSCHUWING] `ipconfig /release` op een pc waarmee je op afstand verbonden bent verbreekt je eigen sessie. Voer `release` en `renew` in een keer uit in dezelfde regel of ga naar de console.

---
id: cmd-basiscommandos-naslag
title: CMD-basiscommando's - naslag
category: windows
subcategory: Opdrachtprompt
description: Compact overzicht van veelgebruikte CMD-commando's voor navigeren, bestanden, zoeken en systeemgegevens, met aanduiding wat alleen leest en wat wijzigt.
kind: reference
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: beginner
tech: [CMD]
tags: [cmd, opdrachtprompt, command prompt, dir, cd, copy, move, del, type, findstr, where, whoami, hostname, set, cheatsheet, naslag, batch]
wp: [B1-K1-W1, B1-K1-W2]
related: [ipconfig-ip-configuratie, robocopy-bestanden-kopieren, services-processen-beheren]
rights: Geen verhoogde rechten nodig, tenzij je in systeemmappen wijzigt
status: official
errorcodes: []
source: Microsoft Learn - Windows commands | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | official | Overzichtspagina Windows-commando's
---
## Doel

Dit artikel is een naslag voor de opdrachtprompt (`cmd.exe`). Per groep staat wat een commando doet en of het iets wijzigt. Gebruik `<commando> /?` voor de ingebouwde hulp van het commando zelf.

## Navigeren en bekijken

| Commando | Doet | Wijzigt iets |
| --- | --- | --- |
| `dir` | Toont bestanden en mappen | Nee |
| `cd map` | Gaat naar een map; `cd /d D:\Data` wisselt ook van schijf | Nee |
| `tree` | Toont de mapstructuur | Nee |
| `type bestand.txt` | Toont de inhoud van een tekstbestand | Nee |
| `more` | Toont uitvoer pagina voor pagina | Nee |

```cmd safe
dir /a
dir C:\Windows\System32 /s /b *.dll
cd /d D:\Data
type C:\Windows\System32\drivers\etc\hosts
```

`dir /a` toont ook verborgen bestanden, `/s` zoekt in submappen en `/b` geeft alleen de namen.

## Bestanden en mappen beheren

```cmd change
mkdir D:\Data\Projecten
copy C:\Temp\rapport.docx D:\Data\Projecten\
ren D:\Data\Projecten\rapport.docx rapport-2024.docx
move D:\Data\Projecten\rapport-2024.docx D:\Archief\
```

`mkdir` maakt een map, `copy` kopieert een bestand, `ren` hernoemt en `move` verplaatst.

```cmd danger
del D:\Testmap\oud.txt
rmdir /s /q D:\Testmap
```

`del` verwijdert bestanden zonder prullenbak; `rmdir /s /q` verwijdert een hele map met inhoud zonder te vragen. Test dit eerst op een nutteloze testmap en controleer met `dir` dat je in de juiste map zit. Voor grote kopieer- en synchronisatietaken is `robocopy` geschikter dan `copy`.

## Zoeken en filteren

```cmd safe
findstr /i /s /c:"error" C:\Logs\*.log
dir C:\Logs /b | findstr /i "app"
where notepad
```

`findstr /i` zoekt hoofdletterongevoelig, `/s` in submappen en `/c:"tekst"` zoekt een letterlijke zin. `where` toont het pad waar een uitvoerbaar bestand gevonden wordt.

## Gebruiker en systeem

| Commando | Doet |
| --- | --- |
| `whoami` | Toont de aangemelde gebruiker; `whoami /groups` toont de groepslidmaatschappen |
| `hostname` | Toont de computernaam |
| `ver` | Toont de Windows-versie |
| `set` | Toont omgevingsvariabelen; `set PATH` toont er een |
| `cls` | Maakt het scherm leeg |

```cmd safe
whoami /groups
hostname
ver
set USERNAME
```

## Veelvoorkomende fouten

- **"Toegang geweigerd" of "Access is denied."** Je hebt geen rechten op die map of de prompt moet verhoogd worden gestart.
- **"Het systeem kan het opgegeven pad niet vinden."** Typefout, of de schijfletter bestaat niet; gebruik `cd /d` bij een andere schijf.
- **Spaties in paden.** Zet het pad tussen aanhalingstekens: `cd "C:\Program Files"`.
- **`'x' is not recognized as an internal or external command`.** Het programma staat niet in het `PATH`; gebruik het volledige pad of controleer met `where`.

## Waarschuwingen

> [!WAARSCHUWING] CMD kent geen prullenbak en geen ongedaanmaken. Controleer bij `del` en `rmdir` altijd eerst met `dir` wat je gaat verwijderen.

---
id: gpupdate-gpresult
title: Groepsbeleid verversen en controleren met gpupdate en gpresult
category: windows
subcategory: Groepsbeleid op de client
description: Groepsbeleid direct toepassen met gpupdate en met gpresult nagaan welke GPO's op een computer of gebruiker van kracht zijn.
kind: command
platform: Windows 10/11 (domeinlid)
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, Group Policy, Active Directory]
tags: [gpupdate, gpresult, groepsbeleid, group policy, gpo, rsop, beleid toepassen, force, policy refresh, welke gpo geldt, resultant set of policy]
wp: [B1-K1-W3, B1-K2-W2]
related: [ipconfig-ip-configuratie, event-viewer-get-winevent-wevtutil, gpo-beheer-powershell]
rights: gpupdate voor gebruikersbeleid normaal geen admin; computerbeleid en gpresult /scope computer vragen een verhoogde prompt
status: official
errorcodes: [1058, 1030]
source: Microsoft Learn - gpupdate | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/gpupdate | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - gpresult | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/gpresult | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

Groepsbeleid wordt op een domeinlid standaard met tussenpozen ververst (ongeveer elke 90 minuten met een willekeurige afwijking). `gpupdate` dwingt een directe verversing af; `gpresult` laat zien welk beleid daadwerkelijk is toegepast en uit welke GPO het komt.

## Wanneer gebruik je dit?

- Je hebt net een GPO aangepast of gekoppeld en wilt de werking nu testen.
- Een instelling (schijfletter, printer, achtergrond) verschijnt niet op een pc.
- Je wilt weten of een pc of gebruiker een GPO door filtering of beveiliging overslaat.

## Commando's

Beleid verversen. Alleen gewijzigde instellingen worden toegepast.

```cmd change
gpupdate
```

Alle instellingen opnieuw toepassen, ook die niet gewijzigd zijn:

```cmd change admin
gpupdate /force
```

Samenvatting van het toegepaste beleid (alleen lezen):

```cmd safe
gpresult /r
```

Alleen het computerdeel of alleen het gebruikersdeel:

```cmd safe admin
gpresult /scope computer /r
```

```cmd safe
gpresult /scope user /r
```

HTML-rapport met per instelling de winnende GPO:

```cmd safe
gpresult /h C:\Temp\gpo-rapport.html /f
```

## Parameters

| Optie | Commando | Betekenis |
| --- | --- | --- |
| `/force` | gpupdate | Past alle beleid opnieuw toe |
| `/target:computer` of `/target:user` | gpupdate | Beperkt de verversing tot computer of gebruiker |
| `/logoff` | gpupdate | Meldt de gebruiker af als een instelling dat vereist |
| `/boot` | gpupdate | Herstart de computer als een instelling dat vereist |
| `/r` | gpresult | Toont een samenvatting van het resultaatbeleid |
| `/scope` | gpresult | `user` of `computer` |
| `/h bestand` | gpresult | Schrijft een HTML-rapport |
| `/f` | gpresult | Overschrijft een bestaand rapportbestand |

## Voorbeeld

Na het aanpassen van de GPO "Netwerkschijven" test je op een pc:

```cmd change
gpupdate /force
gpresult /scope user /r
```

Kijk in de uitvoer onder "Applied Group Policy Objects" of de GPO erin staat.

## Verwachte uitvoer

```text output
Updating policy...

Computer Policy update has completed successfully.
User Policy update has completed successfully.
```

Gebruik `gpresult /r` en zoek op de kopjes "Applied Group Policy Objects" en "The following GPOs were not applied because they were filtered out". Bij een Nederlandstalige Windows zijn die kopjes vertaald.

## Veelvoorkomende fouten

- **Een GPO staat bij "filtered out".** Beveiligingsfiltering of WMI-filter laat de GPO niet toe; de computer of gebruiker heeft bijvoorbeeld geen leesrecht en "Apply group policy" op de GPO.
- **`gpresult` zegt dat er geen gegevens beschikbaar zijn voor de gebruiker.** Dan is de gebruiker nog niet aangemeld in een sessie die je kunt opvragen, of je vraagt de verkeerde scope op.
- **Domeincontroller niet bereikbaar.** Het beleid kan dan niet worden opgehaald. Controleer DNS en verbinding met de DC (bijvoorbeeld `nslookup contoso.local`).
- **Eventlog-ID 1058 of 1030 in het Systeemlogboek (GroupPolicy).** Het groepsbeleidsobject kon niet gelezen worden, vaak door DNS- of SYSVOL-problemen. Zie het artikel over Event Viewer om gericht te filteren.

## Controle achteraf

1. Open het HTML-rapport en zoek de gewenste instelling; het rapport toont de winnende GPO.
2. Controleer dat de instelling in de praktijk zichtbaar is (schijf gemapt, achtergrond gewijzigd).
3. Sommige instellingen (software-installatie, schijven in de aanmeldscripts) werken pas na afmelden of herstarten.

## Waarschuwingen

> [!WAARSCHUWING] Met `/logoff` en `/boot` wordt een gebruiker afgemeld of de pc herstart zonder verdere vraag. Zorg dat niemand ongeopend werk heeft.

> [!TIP] Bij verversen ziet de pc alleen de GPO-versie op de domeincontroller waarmee hij praat. Net aangepast beleid kan door replicatie tussen domeincontrollers enige tijd op zich laten wachten.

---
id: sfc-dism-systeembestanden-herstellen
title: Systeembestanden herstellen met sfc en DISM
category: windows
subcategory: Herstel en reparatie
description: Beschadigde Windows-systeembestanden controleren en herstellen met sfc /scannow en DISM /RestoreHealth, in de juiste volgorde.
kind: procedure
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, DISM, SFC]
tags: [sfc, scannow, dism, restorehealth, systeembestanden, system file checker, corrupt, beschadigd, windows herstellen, component store, cbs.log, windows update fout, blauw scherm]
wp: [B1-K1-W1, B1-K1-W3]
related: [event-viewer-get-winevent-wevtutil, systeeminformatie-drivers, services-processen-beheren]
rights: Administrator (verhoogde prompt)
status: official
errorcodes: [0x800f081f, 0x800f0906]
source: Microsoft Learn - sfc | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/sfc | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - Repair a Windows Image | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/repair-a-windows-image | official | DISM-documentatie
---
## Doel

De System File Checker (`sfc`) vergelijkt beveiligde systeembestanden met een bekende goede kopie in de Windows-componentenopslag en herstelt afwijkingen. Is die opslag zelf beschadigd, dan herstelt `DISM` de opslag eerst, waarna `sfc` weer kan werken.

## Wanneer gebruik je dit?

- Windows Update of een onderdeel geeft steeds fouten.
- Ingebouwde apps of Windows-functies crashen zonder duidelijke oorzaak.
- Na een onverwachte uitschakeling of een kapotte update vermoed je beschadigde systeembestanden.

## Procedure

Start een opdrachtprompt of PowerShell als administrator. Voer de stappen in deze volgorde uit.

1. Controleer de componentenopslag (snel, wijzigt niets).
2. Lukt dat, voer de uitgebreide scan uit.
3. Meldt DISM beschadiging, herstel dan de opslag.
4. Draai daarna `sfc /scannow`.
5. Herstart de computer en controleer opnieuw.

Snelle controle van de opslag:

```cmd safe admin
DISM /Online /Cleanup-Image /CheckHealth
```

Uitgebreide scan (kan enkele minuten duren):

```cmd safe admin
DISM /Online /Cleanup-Image /ScanHealth
```

Opslag herstellen met Windows Update als bron. Hiervoor is internettoegang nodig.

```cmd change admin
DISM /Online /Cleanup-Image /RestoreHealth
```

Daarna de systeembestanden controleren en herstellen:

```cmd change admin
sfc /scannow
```

Alleen controleren zonder iets te herstellen:

```cmd safe admin
sfc /verifyonly
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `/Online` | Werkt op het draaiende Windows |
| `/Cleanup-Image` | Onderhoudsopdrachten voor de afbeelding |
| `/CheckHealth` | Kijkt of beschadiging al is vastgelegd; wijzigt niets |
| `/ScanHealth` | Scant de opslag op beschadiging; wijzigt niets |
| `/RestoreHealth` | Scant en repareert beschadiging |
| `/Source` en `/LimitAccess` | Gebruik een andere bron (bijvoorbeeld install.wim) en blokkeer Windows Update als bron |
| `sfc /scannow` | Scant alle beveiligde bestanden en herstelt ze |

PowerShell-variant van de DISM-stappen:

```powershell change admin
Repair-WindowsImage -Online -ScanHealth
Repair-WindowsImage -Online -RestoreHealth
```

## Voorbeeld

Herstel met een lokale Windows-installatiebron wanneer de pc geen internet heeft. Vervang de schijfletter en het indexnummer door de waarden van jouw installatiemedium; de edities staan in `install.wim` of `install.esd`.

```cmd change admin
DISM /Online /Cleanup-Image /RestoreHealth /Source:WIM:D:\sources\install.wim:1 /LimitAccess
```

## Verwachte uitvoer

```text output
Windows Resource Protection did not find any integrity violations.
```

of na herstel:

```text output
Windows Resource Protection found corrupt files and successfully repaired them.
```

## Veelvoorkomende fouten

- **"Windows Resource Protection found corrupt files but was unable to fix some of them."** Voer eerst `DISM /Online /Cleanup-Image /RestoreHealth` uit en daarna `sfc /scannow` opnieuw. Details staan in het CBS-logboek.
- **DISM-fout 0x800f081f (bronbestanden niet gevonden) of 0x800f0906.** De bron voor reparatie is niet bereikbaar. Controleer de internetverbinding of geef een `/Source` op die bij dezelfde Windows-versie en -build hoort.
- **Verwijzing naar 0x800f081f bij Windows-onderdelen.** Zelfde oorzaak: de payload ontbreekt in de opslag.
- **"There is a system repair pending which requires reboot to complete."** Herstart de computer en voer `sfc` daarna opnieuw uit.

## Controle achteraf

Details van `sfc` staan in `C:\Windows\Logs\CBS\CBS.log`; DISM logt in `C:\Windows\Logs\DISM\dism.log`. Haal alleen de sfc-regels eruit:

```cmd safe admin
findstr /c:"[SR]" %windir%\Logs\CBS\CBS.log > "%userprofile%\Desktop\sfclogs.txt"
```

Voer daarna `sfc /verifyonly` opnieuw uit; de melding hoort nu "did not find any integrity violations" te zijn.

## Waarschuwingen

> [!WAARSCHUWING] Onderbreek `sfc` of DISM niet halverwege (geen uitzetten of afsluiten van het venster). Maak bij een belangrijke pc eerst een back-up of herstelpunt.

> [!INFO] `sfc` herstelt alleen beveiligde Windows-bestanden, niet je eigen bestanden of instellingen van programma's.

---
id: ntfs-rechten-icacls
title: NTFS-rechten beheren met icacls
category: windows
subcategory: Bestandsrechten
description: NTFS-rechten op mappen bekijken, toekennen, intrekken en terugzetten met icacls, inclusief overerving en een ACL-back-up.
kind: command
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gevorderd
tech: [CMD, NTFS, ACL, icacls]
tags: [icacls, ntfs, rechten, permissions, acl, overerving, inheritance, toegang geweigerd, access denied, grant, deny, takeown, mapmachtigingen, modify, full control]
wp: [B1-K1-W3, B1-K2-W1, P2-K2-W1]
related: [netwerkshares-net-use-smbshare, fileserver-agdlp-smbshare, lokale-gebruikers-groepen, toegang-geweigerd-rechten-diagnosepad, linux-permissies-chmod-chown]
rights: Administrator of eigenaar met WRITE_DAC-recht op het object
status: official
errorcodes: [Access is denied, 0x5]
source: Microsoft Learn - icacls | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

`icacls` toont en wijzigt de toegangslijst (ACL) van bestanden en mappen op NTFS. Je kunt rechten toekennen of weigeren, overerving aan- en uitzetten en een ACL opslaan en terugzetten.

## Wanneer gebruik je dit?

- Een gebruiker krijgt "Toegang geweigerd" op een map.
- Je wilt rechten voor een groep op een map instellen via script in plaats van het tabblad Beveiliging.
- Je wilt de bestaande rechten eerst vastleggen voordat je ze aanpast.

## Commando's

Rechten van een map bekijken (alleen lezen):

```cmd safe
icacls D:\Data\Finance
```

Rechten toekennen. `(OI)(CI)` laat de rechten overerven naar bestanden en submappen, `M` is Modify.

```cmd change admin
icacls D:\Data\Finance /grant "CONTOSO\GG_Finance:(OI)(CI)M"
```

Recht intrekken voor een gebruiker of groep (verwijdert zowel toekenning als weigering van dat account):

```cmd change admin
icacls D:\Data\Finance /remove "CONTOSO\jdevries"
```

Overerving van de bovenliggende map omzetten naar expliciete rechten en daarna uitzetten:

```cmd change admin
icacls D:\Data\Finance /inheritance:d
```

ACL opslaan en later terugzetten:

```cmd safe admin
icacls D:\Data /save C:\Backup\data-acl.txt /t /c
```

```cmd change admin
icacls D:\ /restore C:\Backup\data-acl.txt
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `/grant account:rechten` | Voegt rechten toe aan bestaande rechten |
| `/deny account:rechten` | Weigert rechten; een weigering gaat boven een toekenning |
| `/remove account` | Verwijdert alle vermeldingen van dat account |
| `/inheritance:e` of `d` of `r` | Schakelt overerving in; schakelt uit en kopieert overgeërfde rechten; schakelt uit en verwijdert overgeërfde rechten |
| `/t` | Past toe op alle submappen en bestanden |
| `/c` | Gaat door bij fouten |
| `/save` en `/restore` | Slaat een ACL op in een bestand en zet hem terug |

Basisrechten: `F` volledig beheer, `M` wijzigen, `RX` lezen en uitvoeren, `R` alleen lezen, `W` schrijven, `D` verwijderen. Overervingsvlaggen: `(OI)` object-inherit (bestanden), `(CI)` container-inherit (mappen), `(IO)` alleen overerven, `(NP)` niet verder doorgeven.

## Voorbeeld

De groep `CONTOSO\GG_Finance` moet bestanden mogen wijzigen in `D:\Data\Finance`; verder mag niemand van de groep `Users` er bij.

```cmd change admin
icacls D:\Data\Finance /save C:\Backup\finance-acl.txt /t /c
icacls D:\Data\Finance /inheritance:d
icacls D:\Data\Finance /remove "BUILTIN\Users"
icacls D:\Data\Finance /grant "CONTOSO\GG_Finance:(OI)(CI)M"
icacls D:\Data\Finance
```

## Verwachte uitvoer

```text output
D:\Data\Finance CONTOSO\GG_Finance:(OI)(CI)(M)
                NT AUTHORITY\SYSTEM:(OI)(CI)(F)
                BUILTIN\Administrators:(OI)(CI)(F)

Successfully processed 1 files; Failed processing 0 files
```

## Veelvoorkomende fouten

- **"Access is denied." (0x5).** Je account heeft geen wijzigingsrecht op de ACL. Start de prompt als administrator of neem eigenaarschap (`takeown`).
- **Het account wordt niet herkend.** Gebruik `DOMEIN\naam` of `COMPUTER\naam`; controleer de spelling van de groepsnaam.
- **Rechten werken niet op bestanden.** Je gaf alleen `(CI)` of geen overervingsvlaggen op, dus de rechten gelden alleen voor de map zelf.
- **Een gebruiker heeft toch geen toegang.** Een `deny`-vermelding of een beperkender recht op het share-niveau wint. De effectieve rechten van een netwerkshare zijn de meest beperkende combinatie van share- en NTFS-recht.

## Controle achteraf

1. Voer `icacls <pad>` opnieuw uit en controleer de lijst.
2. Test met een testaccount dat de groep wel en niet bevat: bestand aanmaken, wijzigen en verwijderen.
3. Gebruiker moet zich opnieuw aanmelden na een groepswijziging, omdat het toegangstoken pas dan wordt vernieuwd.

## Waarschuwingen

> [!WAARSCHUWING] `icacls /inheritance:r` verwijdert alle overgeërfde rechten. Verwijder je daarna ook de beheerders, dan sluit je jezelf buiten. Geef eerst expliciet `Administrators` en `SYSTEM` rechten, en test op een testmap.

> [!WAARSCHUWING] `icacls /reset` zet de rechten terug naar de standaard van de bovenliggende map en gooit eigen instellingen weg. Maak eerst een back-up met `/save`.

---
id: event-viewer-get-winevent-wevtutil
title: Logboeken lezen met Event Viewer, Get-WinEvent en wevtutil
category: windows
subcategory: Logboeken en diagnose
description: Windows-gebeurtenislogboeken openen, filteren en exporteren met eventvwr, Get-WinEvent en wevtutil, met veelvoorkomende gebeurtenis-ID's.
kind: command
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, CMD, Event Viewer]
tags: [event viewer, logboeken, get-winevent, wevtutil, eventvwr, gebeurtenissen, event log, eventid, systeemlog, applicatielog, security log, onverwacht afgesloten, kernel-power, 4625]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W2]
related: [services-processen-beheren, sfc-dism-systeembestanden-herstellen, gpupdate-gpresult, logs-verzamelen-interpreteren]
rights: Geen verhoogde rechten voor System en Application; het Security-logboek en exporteren vragen administrator
status: official
errorcodes: [41, 1074, 6005, 6006, 6008, 7034, 7036, 4624, 4625]
source: Microsoft Learn - Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | official | Microsoft.PowerShell.Diagnostics
source: Microsoft Learn - wevtutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wevtutil | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

Windows schrijft gebeurtenissen naar logboeken (System, Application, Security en veel meer). Zo achterhaal je wat er vlak voor een crash, herstart of foutmelding gebeurde. Dit artikel toont de grafische weg, de PowerShell-weg en de oude `wevtutil`-weg.

## Wanneer gebruik je dit?

- Een pc is onverwacht herstart of vastgelopen.
- Een service start niet of stopt steeds.
- Je zoekt mislukte of geslaagde aanmeldingen.
- Je wilt logs exporteren voor een collega of leverancier.

## Commando's

De grafische tool openen:

```cmd safe
eventvwr.msc
```

De laatste 20 gebeurtenissen uit het Systeemlogboek:

```powershell safe
Get-WinEvent -LogName System -MaxEvents 20
```

Fouten en kritieke meldingen van de afgelopen 24 uur filteren met een hashtable. `Level` 1 is kritiek, 2 fout, 3 waarschuwing, 4 informatie.

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 1,2; StartTime = (Get-Date).AddDays(-1) } | Select-Object TimeCreated, Id, ProviderName, Message
```

Op gebeurtenis-ID zoeken, bijvoorbeeld onverwacht afsluiten (Kernel-Power 41):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41 } -MaxEvents 5 | Format-List TimeCreated, Message
```

Mislukte aanmeldingen in het Security-logboek (administrator nodig):

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4625 } -MaxEvents 10
```

Vergelijkbaar met `wevtutil`: de laatste 5 gebeurtenissen, nieuwste eerst, als tekst.

```cmd safe
wevtutil qe System /c:5 /rd:true /f:text
```

Een logboek exporteren naar een `.evtx`-bestand:

```cmd safe admin
wevtutil epl System C:\Temp\system.evtx
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-LogName` | Naam van het logboek, bijvoorbeeld System, Application, Security |
| `-MaxEvents` | Maximum aantal gebeurtenissen |
| `-FilterHashtable` | Snel filteren op LogName, Id, Level, ProviderName, StartTime, EndTime |
| `wevtutil qe` | Query events; `/c:` aantal, `/rd:true` nieuwste eerst, `/f:text` of `xml` |
| `wevtutil epl` | Export log naar `.evtx` |
| `wevtutil el` | Toont alle beschikbare logboeknamen |

## Voorbeeld

Een gebruiker meldt dat de pc vannacht uit zichzelf is herstart.

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41, 1074, 6005, 6006, 6008; StartTime = (Get-Date).AddDays(-2) } | Sort-Object TimeCreated | Select-Object TimeCreated, Id, Message
```

## Verwachte uitvoer

```text output
TimeCreated          Id Message
-----------          -- -------
11/20/2024 22:41:10 1074 The process C:\Windows\System32\RuntimeBroker.exe ... has initiated the restart of computer ...
11/20/2024 22:41:45 6006 The Event log service was stopped.
11/20/2024 22:42:20 6005 The Event log service was started.
```

## Veelvoorkomende gebeurtenis-ID's

| ID | Bron | Betekenis |
| --- | --- | --- |
| 41 | Kernel-Power | Computer herstart zonder schone afsluiting |
| 1074 | User32 | Afsluiten of herstarten is gestart door een proces of gebruiker |
| 6005 | EventLog | Gebeurtenislogservice gestart (meestal bij opstarten) |
| 6006 | EventLog | Gebeurtenislogservice gestopt (schone afsluiting) |
| 6008 | EventLog | Vorige afsluiting was onverwacht |
| 7034 | Service Control Manager | Service is onverwacht gestopt |
| 7036 | Service Control Manager | Service is gestart of gestopt |
| 4624 | Security | Geslaagde aanmelding |
| 4625 | Security | Mislukte aanmelding |

## Veelvoorkomende fouten

- **"No events were found that match the specified selection criteria."** Er zijn geen gebeurtenissen die aan je filter voldoen; dat is geen fout. Verruim de periode of het Level.
- **Toegang geweigerd bij Security.** Start PowerShell als administrator.
- **Geen resultaten door een verkeerde logboeknaam.** Gebruik `Get-WinEvent -ListLog *` of `wevtutil el` om de exacte naam te zien.
- **Veel gebeurtenissen en traag.** Filter met `-FilterHashtable` aan de bronzijde in plaats van met `Where-Object` achteraf.

## Controle achteraf

1. Controleer de tijden: de oorzaak staat meestal vlak voor de eerste kritieke melding.
2. Klik in Event Viewer op de gebeurtenis en lees het tabblad Details voor bronnen en foutcodes.
3. Zoek op de combinatie van bron en ID als je een foutcode wilt opzoeken.

## Waarschuwingen

> [!WAARSCHUWING] `wevtutil cl <logboek>` wist een logboek definitief. Doe dit nooit zonder eerst te exporteren, en nooit in een onderzoek naar een beveiligingsincident.

---
id: services-processen-beheren
title: Services en processen beheren
category: windows
subcategory: Services en processen
description: Windows-services en processen bekijken, starten, stoppen en beëindigen met Get-Service, sc, tasklist en taskkill.
kind: command
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, CMD, Services]
tags: [service, services, dienst, get-service, restart-service, sc, tasklist, taskkill, get-process, stop-process, proces beëindigen, programma reageert niet, spooler, vastgelopen, opstarttype]
wp: [B1-K1-W1, B1-K2-W2]
related: [event-viewer-get-winevent-wevtutil, cmd-basiscommandos-naslag, sfc-dism-systeembestanden-herstellen, service-start-niet-diagnosepad, linux-systemctl-journalctl]
rights: Bekijken zonder verhoogde rechten; starten, stoppen en configureren van services vraagt administrator
status: official
errorcodes: [1053, 1060, 5]
source: Microsoft Learn - Get-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-service | official | Microsoft.PowerShell.Management
source: Microsoft Learn - tasklist | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/tasklist | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - taskkill | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/taskkill | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - sc config | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/sc-config | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

Een service is een achtergrondprogramma dat bij het opstarten of op aanvraag draait (bijvoorbeeld de printspooler). Een proces is een draaiend programma. Hieronder zie je hoe je beide bekijkt en, als het moet, herstart of beëindigt.

## Wanneer gebruik je dit?

- Een functie (printen, DNS, Windows Update) werkt niet en de bijbehorende service staat gestopt.
- Een programma reageert niet meer en moet worden afgesloten.
- Je wilt weten welk proces veel processor of geheugen gebruikt.

## Commando's

Services bekijken (alleen lezen):

```powershell safe
Get-Service -Name Spooler
Get-Service | Where-Object Status -eq 'Running' | Sort-Object DisplayName
```

Een service herstarten en het opstarttype instellen:

```powershell change admin
Restart-Service -Name Spooler
Set-Service -Name Spooler -StartupType Automatic
```

Zelfde met de CMD-hulpmiddelen. Let op de spatie na `start=`; die is verplicht.

```cmd safe
sc query spooler
sc qc spooler
```

```cmd change admin
net stop spooler
net start spooler
sc config spooler start= auto
```

Processen bekijken:

```cmd safe
tasklist
tasklist /fi "imagename eq notepad.exe"
tasklist /svc
```

```powershell safe
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU, WorkingSet
```

Een proces beëindigen:

```cmd danger
taskkill /im notepad.exe
taskkill /pid 4120 /f
```

```powershell danger
Stop-Process -Name notepad -WhatIf
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Set-Service -StartupType` | `Automatic`, `Manual` of `Disabled` |
| `sc config naam start= auto` | `auto`, `demand` (handmatig) of `disabled`; spatie na het is-teken |
| `tasklist /fi "filter"` | Filtert, bijvoorbeeld op `imagename`, `pid` of `status` |
| `tasklist /svc` | Toont per proces de gehoste services |
| `taskkill /im naam` | Beëindigt op procesnaam; zonder `/f` wordt eerst gevraagd af te sluiten |
| `taskkill /pid nummer /f` | Beëindigt een proces met kracht |
| `-WhatIf` | Toont wat een PowerShell-commando zou doen zonder uit te voeren |

## Voorbeeld

De printer reageert niet en de printspooler lijkt vast te staan.

```powershell change admin
Get-Service -Name Spooler
Restart-Service -Name Spooler
Get-Service -Name Spooler
```

## Verwachte uitvoer

```text output
Status   Name               DisplayName
------   ----               -----------
Running  Spooler            Print Spooler
```

## Veelvoorkomende fouten

- **Toegang geweigerd (systeemfout 5).** Voer de prompt als administrator uit.
- **Service kan niet worden gestopt of gestart omdat een afhankelijke service ontbreekt.** Bekijk de afhankelijkheden met `Get-Service <naam> -DependentServices` en `-RequiredServices`.
- **Foutcode 1053 of 1060.** 1053: de service reageerde niet op tijd op een start- of stopverzoek; 1060: de service bestaat niet. Controleer de naam met `Get-Service` en kijk in het Systeemlogboek (bron Service Control Manager).
- **`taskkill` weigert een proces te beëindigen.** Het proces is een beschermd systeemproces of draait onder een andere gebruiker.

## Controle achteraf

1. Controleer de status met `Get-Service <naam>`.
2. Test de functie zelf (bijvoorbeeld een testafdruk).
3. Blijft de service stoppen, lees dan de gebeurtenissen van bron Service Control Manager (ID 7034 en 7036) in het Systeemlogboek.

## Waarschuwingen

> [!WAARSCHUWING] Beëindig nooit kritieke systeemprocessen zoals `csrss.exe`, `wininit.exe`, `winlogon.exe` of `lsass.exe`. Dit kan een directe herstart of blauw scherm veroorzaken. Oefen eerst met een onschuldig programma zoals `notepad.exe`.

> [!TIP] Wil je weten wat een service doet voordat je hem uitschakelt, zoek dan eerst de weergavenaam en de afhankelijkheden op. Uitschakelen is vaak lastiger te herstellen dan een herstart.

---
id: netwerkshares-net-use-smbshare
title: Netwerkshares koppelen en delen met net use en New-SmbShare
category: windows
subcategory: Netwerkshares
description: Netwerkschijven koppelen met net use, shares bekijken met net share en een map delen met New-SmbShare, inclusief veelvoorkomende fouten 5, 53 en 1219.
kind: command
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, SMB, NTFS]
tags: [net use, net share, new-smbshare, get-smbshare, netwerkschijf, network drive, share, delen, smb, unc, \\server\share, schijf koppelen, toegang geweigerd, 1219, systeemfout 53]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W1]
related: [ntfs-rechten-icacls, fileserver-agdlp-smbshare, robocopy-bestanden-kopieren, net-use-systeemfouten-5-53-67-1219-1326]
rights: Koppelen als gewone gebruiker; een share maken vraagt administrator
status: official
errorcodes: [53, 5, 1219, 67]
source: Microsoft Learn - net use | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/net-use | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - New-SmbShare | https://learn.microsoft.com/en-us/powershell/module/smbshare/new-smbshare | official | SmbShare-module
---
## Doel

Een share is een map die via het netwerk beschikbaar wordt gesteld, aan te spreken met een UNC-pad als `\\server\share`. Hieronder koppel je een share als netwerkschijf en maak je zelf een share.

## Wanneer gebruik je dit?

- Een gebruiker moet de netwerkschijf `Z:` weer terug hebben.
- Je wilt een map op een Windows-computer of -server delen.
- Je onderzoekt waarom een share niet bereikbaar is.

## Commando's

Gekoppelde verbindingen bekijken en een share koppelen:

```cmd safe
net use
```

```cmd change
net use Z: \\fileserver01\data /persistent:yes
```

Wil je met andere inloggegevens koppelen, laat dan het wachtwoord via `*` vragen in plaats van het in het commando te typen:

```cmd change
net use Z: \\fileserver01\data /user:CONTOSO\jdevries *
```

Een koppeling verwijderen:

```cmd change
net use Z: /delete
```

Op de server: bestaande shares bekijken en een share maken.

```cmd safe
net share
```

```powershell safe
Get-SmbShare
```

```powershell change admin
New-SmbShare -Name Projecten -Path D:\Shares\Projecten -FullAccess "CONTOSO\GG_IT" -ChangeAccess "CONTOSO\GG_Projecten"
```

Een share verwijderen (de map en bestanden blijven staan):

```powershell change admin
Remove-SmbShare -Name Projecten
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `net use X: \\server\share` | Koppelt een share aan schijfletter X |
| `/persistent:yes` of `no` | Houdt de koppeling na afmelden wel of niet vast |
| `/user:domein\naam *` | Gebruikt andere inloggegevens; wachtwoord wordt gevraagd |
| `/delete` | Verwijdert de koppeling |
| `New-SmbShare -Name -Path` | Naam en lokale map van de share |
| `-FullAccess`, `-ChangeAccess`, `-ReadAccess` | Share-rechten per account of groep |
| `-FolderEnumerationMode AccessBased` | Toont gebruikers alleen mappen waar ze toegang toe hebben |

## Voorbeeld

Een gebruiker mist de projectenschijf. Controleer eerst of de server bereikbaar is en koppel dan de share.

```powershell safe
Test-NetConnection -ComputerName fileserver01 -Port 445
```

```cmd change
net use P: \\fileserver01\projecten /persistent:yes
```

## Verwachte uitvoer

```text output
The command completed successfully.
```

## Veelvoorkomende fouten

- **Systeemfout 53: "The network path was not found."** De naam wordt niet opgelost of de server is onbereikbaar. Test met `ping` en `nslookup`, en controleer of poort 445 bereikbaar is.
- **Systeemfout 67: "The network name cannot be found."** De server bestaat wel, maar de sharenaam is fout.
- **Systeemfout 5: "Access is denied."** De gebruiker heeft geen recht op de share of op de NTFS-map. Het effectieve recht is het strengste van share-recht en NTFS-recht.
- **Systeemfout 1219:** er bestaan al verbindingen met dezelfde server onder een andere gebruikersnaam. Verwijder bestaande koppelingen met `net use * /delete` (let op: dit haalt alle koppelingen weg) en koppel opnieuw.
- **Schijf verdwijnt na herstart.** De koppeling is zonder `/persistent:yes` gemaakt, of de pc heeft bij het opstarten nog geen netwerk.

## Controle achteraf

1. `net use` toont de koppeling als `OK`.
2. Open de schijf en maak en verwijder een testbestand.
3. Controleer op de server met `Get-SmbShare` en `Get-SmbShareAccess -Name Projecten` welke share-rechten gelden.

## Waarschuwingen

> [!WAARSCHUWING] Typ geen wachtwoorden in het commando zelf; ze blijven in de opdrachtgeschiedenis of in scriptbestanden achter. Gebruik `*` om het wachtwoord te laten vragen.

> [!INFO] Deel mappen bij voorkeur met share-rechten voor een groep en stuur de fijnere toegang via NTFS-rechten, zoals beschreven in het artikel over AGDLP.

---
id: robocopy-bestanden-kopieren
title: robocopy - bestanden kopiëren en synchroniseren
category: windows
subcategory: Bestandsbeheer
description: Mappen betrouwbaar kopiëren, spiegelen en loggen met robocopy, inclusief de betekenis van de afsluitcodes en een veilige proefrun met /L.
kind: command
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, robocopy, NTFS]
tags: [robocopy, kopiëren, copy, mirror, mir, synchroniseren, back-up bestanden, migratie, exitcode, /L proefrun, xcopy, bestandsserver verhuizen, log]
wp: [B1-K1-W3, B1-K2-W1]
related: [ntfs-rechten-icacls, netwerkshares-net-use-smbshare, cmd-basiscommandos-naslag]
rights: Gewone gebruiker voor eigen mappen; /B en /COPYALL met beveiligingsgegevens vragen administrator
status: official
errorcodes: [0, 1, 2, 3, 8, 16]
source: Microsoft Learn - robocopy | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/robocopy | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

`robocopy` (Robust File Copy) kopieert mappenstructuren met opties voor herhaling bij fouten, logging en het behouden van tijdstempels en rechten. Het is de aanbevolen vervanger van `copy` en `xcopy` voor serieuze kopieertaken.

## Wanneer gebruik je dit?

- Je verhuist een share of gebruikersmap naar een andere schijf of server.
- Je wilt een map periodiek synchroniseren naar een back-uplocatie.
- Een kopieeractie moet bij netwerkonderbrekingen automatisch herstellen.

## Commando's

Eerst een proefrun: toont wat er zou gebeuren zonder iets te kopiëren of te verwijderen (`/L`):

```cmd safe
robocopy D:\Data \\nas01\backup\Data /E /L /R:2 /W:5
```

Mappen inclusief lege submappen kopiëren:

```cmd change
robocopy D:\Data \\nas01\backup\Data /E /R:2 /W:5 /LOG:C:\Logs\robocopy.log /TEE
```

Spiegelen (doelmap wordt een exacte kopie, inclusief verwijderen). Alleen na een proefrun met `/L`.

```cmd danger
robocopy D:\Data \\nas01\backup\Data /MIR /R:2 /W:5 /LOG:C:\Logs\mirror.log
```

Met beveiligingsgegevens (NTFS-rechten, eigenaar) behouden, bijvoorbeeld bij een servermigratie:

```cmd change admin
robocopy D:\Shares E:\Shares /E /COPYALL /DCOPY:DAT /R:2 /W:5 /LOG:C:\Logs\migratie.log
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `/E` | Kopieert submappen, ook lege |
| `/MIR` | Spiegelt: `/E` plus verwijdert in het doel wat in de bron ontbreekt |
| `/COPYALL` | Kopieert gegevens, kenmerken, tijdstempels, ACL, eigenaar en audit-info |
| `/DCOPY:DAT` | Kopieert ook gegevens, kenmerken en tijdstempels van mappen |
| `/R:n` en `/W:n` | Aantal herhalingen en wachttijd in seconden bij een fout |
| `/LOG:bestand` | Schrijft de uitvoer naar een bestand |
| `/TEE` | Toont uitvoer ook op het scherm |
| `/L` | Alleen lijst, niets uitvoeren |
| `/XD map` en `/XF bestand` | Sluit mappen of bestanden uit |
| `/MT:n` | Meerdere kopieerthreads |
| `/Z` | Hervatbare modus voor onbetrouwbare verbindingen |

## Voorbeeld

Een gebruikersmap wordt gekopieerd, zonder de map `Temp`.

```cmd change
robocopy D:\Home\jdevries E:\Home\jdevries /E /XD Temp /R:2 /W:5 /LOG:C:\Logs\jdevries.log
```

## Verwachte uitvoer

```text output
               Total    Copied   Skipped  Mismatch    FAILED    Extras
    Dirs :        12        12         0         0         0         0
   Files :       348       348         0         0         0         0
   Bytes :   1.20 g    1.20 g         0         0         0         0
```

## Afsluitcodes

`robocopy` geeft geen 0 voor succes. De code is een optelsom van bits.

| Code | Betekenis |
| --- | --- |
| 0 | Niets gekopieerd, bron en doel zijn gelijk |
| 1 | Een of meer bestanden zijn gekopieerd |
| 2 | Extra bestanden of mappen in het doel gevonden |
| 4 | Verschillen (mismatches) gevonden |
| 8 | Sommige bestanden of mappen konden niet worden gekopieerd |
| 16 | Ernstige fout; niets gekopieerd |

Waarden 0 tot en met 7 gelden over het algemeen als geslaagd; 8 of hoger betekent een fout. Controleer de code met `echo %ERRORLEVEL%` direct na het commando.

## Veelvoorkomende fouten

- **Code 8 of "ERROR 5 (0x00000005) Access is denied."** Geen lees- of schrijfrecht; draai als administrator of controleer share- en NTFS-rechten.
- **"ERROR 32 ... used by another process".** Een bestand is open. Plan de kopie buiten werktijd of sluit het programma.
- **Doelmap leeg na `/MIR`.** De bron-parameter stond verkeerd om, of de bron was onbereikbaar. Bekijk altijd eerst de proefrun.
- **Rechten kloppen niet na kopiëren.** Gebruik `/COPYALL` (of `/SEC`) en voer uit met voldoende rechten.

## Controle achteraf

1. Lees het logbestand onderaan op de kolom `FAILED`.
2. Vergelijk aantallen: `dir /s /a-d` aan beide kanten, of `robocopy ... /L` voor een tweede proefrun; die hoort geen verschillen te tonen.
3. Test een paar bestanden handmatig.

## Waarschuwingen

> [!WAARSCHUWING] `/MIR` verwijdert bestanden in de doelmap die in de bron niet bestaan. Wissel je bron en doel per ongeluk om, dan verwijder je echte gegevens. Voer altijd eerst uit met `/L` en test op een lege testmap.

---
id: remote-desktop-inschakelen-gebruiken
title: Remote Desktop inschakelen en gebruiken
category: windows
subcategory: Beheer op afstand
description: Remote Desktop (RDP) aanzetten op Windows 10/11 Pro, gebruikers toevoegen, de firewall openen en verbinden met mstsc.
kind: procedure
platform: Windows 10/11 Pro, Enterprise en Education (Home kan alleen verbinden)
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [PowerShell, RDP, Firewall]
tags: [remote desktop, rdp, mstsc, extern bureaublad, terminal server, 3389, op afstand verbinden, remote desktop users, nla, firewall regel, verbinding mislukt, remote bureaublad]
wp: [B1-K1-W3, B1-K2-W1]
related: [lokale-gebruikers-groepen, services-processen-beheren, ipconfig-ip-configuratie, test-netconnection, windows-firewall-regels]
rights: Administrator op de doelcomputer om RDP in te schakelen; gewone gebruiker in de groep Remote Desktop Users om te verbinden
status: practice
errorcodes: [3389]
source: Microsoft Learn - mstsc | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/mstsc | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - Enable-NetFirewallRule | https://learn.microsoft.com/en-us/powershell/module/netsecurity/enable-netfirewallrule | official | NetSecurity-module
---
## Doel

Met Remote Desktop beheer je een Windows-computer of -server vanaf een andere computer alsof je ervoor zit. Deze procedure zet de functie aan op de doelcomputer, laat de juiste gebruikers toe en test de verbinding.

## Wanneer gebruik je dit?

- Je beheert servers of pc's zonder fysiek toegang.
- Een medewerker werkt vanuit huis op een kantoorpc.
- Je test een VM in een lab zonder de hypervisorconsole.

> [!INFO] Windows 10/11 Home kan wel verbinden met een andere pc, maar kan zelf geen Remote Desktop-verbinding ontvangen.

## Procedure

Doe de stappen op de doelcomputer als administrator.

1. Zet Remote Desktop aan: via Instellingen, System, Remote Desktop, of met de registerwaarde hieronder.
2. Open de Windows-firewallregels voor Remote Desktop.
3. Voeg de gebruiker toe aan de groep Remote Desktop Users (beheerders mogen al verbinden).
4. Test vanaf de clientcomputer de poort en verbind.

Remote Desktop aanzetten via het register (`fDenyTSConnections` 0 betekent: verbindingen toegestaan):

```powershell change admin
Set-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server' -Name 'fDenyTSConnections' -Value 0
```

Firewallregels inschakelen (de weergavegroep heet op een Engelstalige Windows "Remote Desktop"):

```powershell change admin
Enable-NetFirewallRule -DisplayGroup "Remote Desktop"
```

Een gebruiker toevoegen aan de groep die mag verbinden:

```cmd change admin
net localgroup "Remote Desktop Users" jdevries /add
```

Controle van de poort vanaf de client:

```powershell safe
Test-NetConnection -ComputerName pc-balie01 -Port 3389
```

Verbinden met het ingebouwde programma:

```cmd change
mstsc /v:pc-balie01
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `/v:server` | Computernaam of IP-adres, eventueel met `:poort` |
| `/f` | Start op volledig scherm |
| `/w:breedte /h:hoogte` | Eigen venstergrootte |
| `/admin` | Verbindt met een beheersessie (vooral voor servers) |
| `/multimon` | Gebruikt meerdere beeldschermen |

## Voorbeeld

Beheerder verbindt met een server als beheerder, op volledig scherm:

```cmd change
mstsc /v:srv-app01.contoso.local /f /admin
```

## Verwachte uitvoer

```text output
ComputerName     : pc-balie01
RemotePort       : 3389
TcpTestSucceeded : True
```

## Veelvoorkomende fouten

- **`TcpTestSucceeded : False`.** De firewall blokkeert poort 3389, RDP staat uit, de computer staat uit of in slaapstand, of er staat een netwerkfirewall tussen.
- **"Your credentials did not work" of een melding over de gebruikersrechten.** Het account zit niet in `Remote Desktop Users` of `Administrators`, of het wachtwoord is fout. Gebruik `DOMEIN\gebruiker` als je een domeinaccount gebruikt.
- **Foutmelding over verificatie of "function requested is not supported" (CredSSP).** De client en de server hebben verschillende beveiligingsinstellingen voor CredSSP of NLA; werk beide systemen bij in plaats van de beveiliging te verlagen.
- **Verbinding lukt, maar iemand anders wordt afgemeld.** Standaard kan een Windows-client slechts een interactieve sessie tegelijk hebben.

## Controle achteraf

1. Verbind en controleer dat je de verwachte gebruiker ziet: voer in de sessie `whoami` uit.
2. Meldt zich een andere gebruiker aan, dan wordt de lokale gebruiker meestal vergrendeld of afgemeld.
3. Controleer op de doelcomputer in Event Viewer (Security, ID 4624 type 10) dat de aanmelding zichtbaar is.

## Waarschuwingen

> [!WAARSCHUWING] Zet poort 3389 nooit zonder aanvullende beveiliging open naar internet. Gebruik een VPN of een Remote Desktop Gateway. Laat Network Level Authentication (NLA) aan staan.

> [!VERIFIEER] De registerinstelling voor Remote Desktop en de naam van de firewallgroep zijn bevestigd in de praktijk, maar worden niet uitputtend in de officiële commandopagina's beschreven. Controleer de naam van de firewallgroep op een niet-Engelse Windows met `Get-NetFirewallRule -DisplayGroup *` of via de grafische instelling.

---
id: lokale-gebruikers-groepen
title: Lokale gebruikers en groepen beheren
category: windows
subcategory: Gebruikersbeheer
description: Lokale accounts en groepen aanmaken, wijzigen en uitschakelen met net user, net localgroup en de PowerShell-cmdlets New-LocalUser en Add-LocalGroupMember.
kind: command
platform: Windows 10/11, Windows Server (niet op domeincontrollers)
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, Gebruikersbeheer]
tags: [lokale gebruiker, local user, net user, net localgroup, new-localuser, add-localgroupmember, administrators, groep, account aanmaken, account uitschakelen, wachtwoord, lusrmgr, beheerder]
wp: [B1-K1-W3, B1-K2-W1]
related: [ntfs-rechten-icacls, remote-desktop-inschakelen-gebruiken, ad-gebruikers-groepen-powershell]
rights: Administrator
status: official
errorcodes: [2224, 2220, 1378, 2245, 5]
source: Microsoft Learn - net user | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/net-user | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - New-LocalUser | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.localaccounts/new-localuser | official | Microsoft.PowerShell.LocalAccounts
---
## Doel

Lokale accounts bestaan alleen op één computer, los van Active Directory. Je gebruikt ze voor losse pc's, testmachines en noodtoegang. Dit artikel toont de klassieke `net`-opdrachten en de moderne PowerShell-cmdlets.

## Wanneer gebruik je dit?

- Je maakt een testaccount of beheeraccount op een pc buiten het domein.
- Een gebruiker moet tijdelijk lid worden van de groep Administrators of Remote Desktop Users.
- Je zet een lokaal account uit zonder het te verwijderen.

## Commando's

Bekijken (alleen lezen):

```cmd safe
net user
net user jdevries
net localgroup Administrators
```

```powershell safe
Get-LocalUser
Get-LocalGroupMember -Group "Administrators"
```

Een account aanmaken. Met het sterretje vraagt `net user` om het wachtwoord, zodat het niet in de geschiedenis komt:

```cmd change admin
net user testgebruiker * /add /fullname:"Test Gebruiker"
```

Met PowerShell (het wachtwoord wordt als beveiligde tekenreeks gevraagd):

```powershell change admin
$wachtwoord = Read-Host -AsSecureString "Wachtwoord voor testgebruiker"
New-LocalUser -Name "testgebruiker" -Password $wachtwoord -FullName "Test Gebruiker" -Description "Testaccount voor labomgeving"
```

Een account aan een groep toevoegen en uitschakelen:

```powershell change admin
Add-LocalGroupMember -Group "Remote Desktop Users" -Member "testgebruiker"
Disable-LocalUser -Name "testgebruiker"
```

Verwijderen (definitief):

```powershell danger admin
Remove-LocalUser -Name "testgebruiker" -WhatIf
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `net user naam * /add` | Maakt een account; wachtwoord wordt gevraagd |
| `net user naam /active:no` | Schakelt een account uit; `yes` zet het weer aan |
| `net localgroup groep naam /add` | Voegt een lid toe aan een lokale groep |
| `New-LocalUser -Name -Password` | Maakt een account met een `SecureString`-wachtwoord |
| `-PasswordNeverExpires` | Wachtwoord verloopt niet (alleen voor service-accounts overwegen) |
| `-WhatIf` | Toont wat zou gebeuren zonder uit te voeren |

## Voorbeeld

Een stagiair krijgt voor een week een lokaal account met remote toegang op een testpc.

```powershell change admin
$wachtwoord = Read-Host -AsSecureString "Wachtwoord stagiair"
New-LocalUser -Name "stagiair01" -Password $wachtwoord -FullName "Stagiair Een" -AccountExpires (Get-Date).AddDays(7)
Add-LocalGroupMember -Group "Remote Desktop Users" -Member "stagiair01"
```

## Verwachte uitvoer

```text output
Name       Enabled Description
----       ------- -----------
stagiair01 True
```

## Veelvoorkomende fouten

- **Systeemfout 2224: "The user name already exists."** Het account bestaat al; gebruik `net user <naam>` om het te bekijken.
- **Systeemfout 2220: "The group name could not be found."** Controleer de groepsnaam; deze is op een niet-Engelse Windows vertaald (bijvoorbeeld de groep voor beheerders).
- **Systeemfout 1378:** het account is al lid van de groep.
- **Systeemfout 2245:** het wachtwoord voldoet niet aan de wachtwoordregels (lengte, complexiteit, geschiedenis).
- **Toegang geweigerd (5).** Voer de prompt uit als administrator.
- **Cmdlet niet gevonden.** De module `Microsoft.PowerShell.LocalAccounts` ontbreekt of je gebruikt een domeincontroller, waar geen lokale gebruikers bestaan.

## Controle achteraf

1. `Get-LocalUser -Name <naam>` toont of `Enabled` op `True` staat.
2. `Get-LocalGroupMember -Group "<groep>"` toont het lidmaatschap.
3. Test een aanmelding met het account; verwijder tijdelijke accounts als de test klaar is.

## Waarschuwingen

> [!WAARSCHUWING] Geef niet zomaar beheerdersrechten aan accounts. Geef het minimale lidmaatschap dat nodig is en verwijder of schakel testaccounts na gebruik uit.

> [!WAARSCHUWING] Verwijderen met `Remove-LocalUser` is definitief: het profiel en de SID gaan verloren en rechten die aan de SID hangen werken niet meer. Test eerst met `-WhatIf`.

---
id: systeeminformatie-drivers
title: Systeeminformatie en drivers opvragen
category: windows
subcategory: Hardware en drivers
description: Windows-versie, hardware en drivers opvragen met systeminfo, Get-ComputerInfo, driverquery en Get-PnpDevice, en apparaten met een foutcode vinden.
kind: reference
platform: Windows 10/11
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, Drivers, WMI]
tags: [systeminfo, get-computerinfo, driverquery, get-pnpdevice, pnputil, drivers, apparaatbeheer, device manager, windows versie, build, bios, geheugen, foutcode 43, onbekend apparaat, hardware inventaris]
wp: [B1-K1-W1, B1-K1-W3]
related: [sfc-dism-systeembestanden-herstellen, event-viewer-get-winevent-wevtutil, ipconfig-ip-configuratie]
rights: Bekijken zonder verhoogde rechten; drivers installeren of verwijderen vraagt administrator
status: official
errorcodes: [Code 10, Code 28, Code 43]
source: Microsoft Learn - systeminfo | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/systeminfo | official | Windows Server 2022 / Windows 10-11 documentatie
source: Microsoft Learn - Get-ComputerInfo | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-computerinfo | official | Microsoft.PowerShell.Management
source: Microsoft Learn - driverquery | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/driverquery | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

Voor een inventarisatie of een melding wil je weten welke Windows-versie, hardware en drivers een computer heeft. Dit artikel somt de commando's op, gegroepeerd per vraag. Alle commando's hieronder zijn alleen-lezen.

## Wanneer gebruik je dit?

- Een leverancier vraagt om versie, buildnummer of BIOS-versie.
- Een apparaat staat in Apparaatbeheer met een uitroepteken.
- Je vergelijkt de driverversie voor en na een update.

## Commando's

Algemene systeemgegevens (versie, geheugen, hotfixes, netwerkkaarten):

```cmd safe
systeminfo
```

Alleen enkele regels, bijvoorbeeld de naam en versie van het besturingssysteem:

```cmd safe
systeminfo | findstr /B /C:"OS Name" /C:"OS Version" /C:"System Type"
```

Meer details per eigenschap met PowerShell:

```powershell safe
Get-ComputerInfo -Property WindowsProductName, WindowsVersion, OsBuildNumber, CsTotalPhysicalMemory
```

Windows-versie in een venster (grafisch):

```cmd safe
winver
```

Geladen drivers met details:

```cmd safe
driverquery /v /fo table
driverquery /si
```

Videokaart en driverversie:

```powershell safe
Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, DriverDate
```

Apparaten die niet de status `OK` hebben:

```powershell safe
Get-PnpDevice -PresentOnly | Where-Object Status -ne 'OK'
```

Apparaten met een foutcode uit Apparaatbeheer:

```powershell safe
Get-CimInstance Win32_PnPEntity | Where-Object ConfigManagerErrorCode -ne 0 | Select-Object Name, ConfigManagerErrorCode
```

Drivers uit het driverarchief (driverpackages) bekijken:

```cmd safe admin
pnputil /enum-drivers
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `systeminfo /s computer` | Vraagt de gegevens van een externe computer op (rechten en bereikbaarheid vereist) |
| `driverquery /v` | Uitgebreide uitvoer |
| `driverquery /si` | Toont of drivers digitaal ondertekend zijn |
| `driverquery /fo csv` | Uitvoer in CSV-formaat |
| `Get-PnpDevice -PresentOnly` | Alleen aanwezige apparaten |

## Voorbeeld

Een pc meldt "onbekend apparaat". Zoek het met de foutcode:

```powershell safe
Get-CimInstance Win32_PnPEntity | Where-Object ConfigManagerErrorCode -ne 0 | Select-Object Name, DeviceID, ConfigManagerErrorCode
```

## Verwachte uitvoer

```text output
Name                       DeviceID                         ConfigManagerErrorCode
----                       --------                         ----------------------
Unknown device             PCI\VEN_8086&DEV_XXXX\3&11583659               28
```

## Veelvoorkomende foutcodes in Apparaatbeheer

| Code | Betekenis |
| --- | --- |
| Code 10 | Het apparaat kan niet starten |
| Code 28 | De drivers voor dit apparaat zijn niet geïnstalleerd |
| Code 43 | Windows heeft het apparaat gestopt omdat het problemen meldde |

## Veelvoorkomende fouten

- **`systeminfo` is traag.** Het commando haalt veel gegevens op, vooral hotfixes en netwerkkaarten. Dat is normaal; wacht enkele seconden.
- **`Get-ComputerInfo` niet gevonden.** Het cmdlet bestaat in Windows PowerShell 5.1 en PowerShell 7; ontbreekt het, controleer dan de PowerShell-versie.
- **Uitvoer in een andere taal.** Labels als "OS Name" zijn op een Nederlandstalige Windows vertaald; pas het zoekpatroon van `findstr` aan.
- **Code 28 na herinstallatie.** Installeer de driver van de fabrikant of via Windows Update; controleer de hardware-ID in `DeviceID`.

## Controle achteraf

1. Voer het opvragende commando opnieuw uit en vergelijk de driverversie en datum.
2. Controleer dat Apparaatbeheer geen waarschuwingen meer toont.
3. Zoek bij hardwarefouten in het Systeemlogboek naar de bron van het apparaat.

## Waarschuwingen

> [!TIP] Bewaar de uitvoer van `systeminfo` of `Get-ComputerInfo` in een bestand met `> C:\Temp\systeeminfo.txt` als je een leverancier of collega moet informeren; dat voorkomt overtypen.

---
id: windows-server-rollen-installeren
title: Serverrollen en -onderdelen installeren met Install-WindowsFeature
category: windows-server
subcategory: Rollen en onderdelen
description: Windows Server-rollen en -onderdelen bekijken, installeren en verwijderen met Get-WindowsFeature, Install-WindowsFeature en Uninstall-WindowsFeature.
kind: command
platform: Windows Server 2016/2019/2022
version: Windows Server 2016, 2019 en 2022; featurenamen kunnen per versie verschillen
difficulty: gemiddeld
tech: [PowerShell, Server Manager, Rollen]
tags: [install-windowsfeature, get-windowsfeature, uninstall-windowsfeature, rol installeren, serverrol, feature, add-windowsfeature, includemanagementtools, whatif, dns rol, dhcp rol, ad ds rol, server manager, rsat]
wp: [B1-K2-W1, B1-K2-W2]
related: [ad-ds-forest-installeren, dhcp-scope-beheren, dns-server-zones-records, windows-server-backup-wbadmin]
rights: Administrator op de server
status: official
errorcodes: [Success]
source: Microsoft Learn - Install-WindowsFeature | https://learn.microsoft.com/en-us/powershell/module/servermanager/install-windowsfeature | official | ServerManager-module
source: Microsoft Learn - Get-WindowsFeature | https://learn.microsoft.com/en-us/powershell/module/servermanager/get-windowsfeature | official | ServerManager-module
---
## Doel

Een Windows Server doet pas iets nuttigs als je er rollen (bijvoorbeeld DNS, DHCP, Active Directory) en onderdelen op installeert. Met de ServerManager-cmdlets doe je dat herhaalbaar en scriptbaar, zonder de wizard.

## Wanneer gebruik je dit?

- Je bouwt een nieuwe server in een lab of productie en wilt dezelfde rol altijd op dezelfde manier installeren.
- Je installeert de rol op Server Core, waar geen grafische Server Manager is.
- Je wilt controleren welke rollen al op een server staan.

> [!INFO] Deze cmdlets werken op Windows Server. Op Windows 10/11 gebruik je `Enable-WindowsOptionalFeature` of RSAT-onderdelen.

## Commando's

Beschikbare rollen en onderdelen bekijken, met de status Installed of Available:

```powershell safe
Get-WindowsFeature
Get-WindowsFeature -Name DNS, DHCP, AD-Domain-Services
```

Eerst testen wat een installatie zou doen (`-WhatIf` voert niets uit):

```powershell safe admin
Install-WindowsFeature -Name DNS -IncludeManagementTools -WhatIf
```

De rol echt installeren, inclusief beheergereedschap:

```powershell change admin
Install-WindowsFeature -Name DNS -IncludeManagementTools
```

Meerdere rollen tegelijk, en op een externe server:

```powershell change admin
Install-WindowsFeature -Name DHCP, AD-Domain-Services -IncludeManagementTools -ComputerName srv-dc02
```

Verwijderen (hier alleen als proefrun met `-WhatIf`):

```powershell danger admin
Uninstall-WindowsFeature -Name DNS -WhatIf
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Name` | Naam van de feature, zoals `DNS`, `DHCP`, `AD-Domain-Services`, `FS-FileServer`, `Web-Server`, `Windows-Server-Backup` |
| `-IncludeManagementTools` | Installeert ook de beheerconsoles en PowerShell-modules |
| `-IncludeAllSubFeature` | Installeert alle onderliggende onderdelen |
| `-Restart` | Herstart de server automatisch als dat nodig is |
| `-ComputerName` | Installeert op een externe server |
| `-Source` | Pad naar een bron als de bestanden niet op de server staan |
| `-WhatIf` | Toont wat er zou gebeuren zonder iets te wijzigen |

## Voorbeeld

Een nieuwe server krijgt de rollen DNS en DHCP. Daarna controleer je de status.

```powershell change admin
Install-WindowsFeature -Name DNS, DHCP -IncludeManagementTools
Get-WindowsFeature -Name DNS, DHCP
```

## Verwachte uitvoer

```text output
Success Restart Needed Exit Code      Feature Result
------- -------------- ---------      --------------
True    No             Success        {DHCP Server, DNS Server, DHCP Server Tools...}
```

## Veelvoorkomende fouten

- **`Success` is `False` of de Exit Code is niet `Success`.** Lees de foutmelding in de uitvoer en in de Server Manager-logboeken. Vaak ontbreekt een bron of wacht een eerdere installatie op een herstart.
- **De bronbestanden zijn niet gevonden.** Bij een server met verwijderde onderdelen heb je `-Source` nodig met een pad naar de `sources\sxs`-map van de installatiemedia.
- **Verkeerde featurenaam.** Namen zijn niet de weergavenamen; zoek ze met `Get-WindowsFeature`.
- **Beheerconsole ontbreekt.** Je hebt `-IncludeManagementTools` niet gebruikt.

## Controle achteraf

1. `Get-WindowsFeature -Name <naam>` toont `Installed` in de kolom Install State.
2. Controleer of de bijbehorende service draait, bijvoorbeeld `Get-Service DNS`.
3. Moet de server herstarten (`Restart Needed` is `Yes`), plan dat dan in.

## Waarschuwingen

> [!WAARSCHUWING] Het installeren van de rol Active Directory-domeinservices (`AD-Domain-Services`) maakt de server nog geen domeincontroller. Daarvoor is een aparte promotiestap nodig; zie het artikel over `Install-ADDSForest`.

> [!WAARSCHUWING] `Uninstall-WindowsFeature` verwijdert een rol, mogelijk met gegevens en configuratie van die rol. Test met `-WhatIf` en maak eerst een back-up of snapshot.

---
id: ad-ds-forest-installeren
title: Active Directory-forest installeren met Install-ADDSForest
category: windows-server
subcategory: Active Directory
description: Een nieuw Active Directory-forest en eerste domeincontroller opzetten met Install-ADDSForest, inclusief voorbereiding, controle en waarschuwingen.
kind: procedure
platform: Windows Server 2016/2019/2022
version: Windows Server 2016, 2019 en 2022; functioneel niveau en parameters per versie controleren
difficulty: gevorderd
tech: [PowerShell, Active Directory, DNS]
tags: [install-addsforest, active directory, ad ds, nieuw forest, domein aanmaken, domeincontroller, dcpromo, dsrm, forest functional level, test-addsforestinstallation, dcdiag, forest root domain]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-rollen-installeren, ad-gebruikers-groepen-powershell, dns-server-zones-records]
rights: Lokale administrator op de server die domeincontroller wordt
status: official
errorcodes: [DSRM, 0x80070005]
source: Microsoft Learn - Install-ADDSForest | https://learn.microsoft.com/en-us/powershell/module/addsdeployment/install-addsforest | official | ADDSDeployment-module
source: Microsoft Learn - Test-ADDSForestInstallation | https://learn.microsoft.com/en-us/powershell/module/addsdeployment/test-addsforestinstallation | official | ADDSDeployment-module
---
## Doel

Met `Install-ADDSForest` maak je een nieuw forest met een eerste domein en promoveer je de server tot domeincontroller. Dit is de basis van een nieuwe Active Directory-omgeving.

## Wanneer gebruik je dit?

- Je bouwt een nieuwe lab- of bedrijfsomgeving met een eigen Active Directory.
- Je automatiseert de installatie van een eerste domeincontroller.

> [!WAARSCHUWING] Dit is een ingrijpende, moeilijk terug te draaien stap. De server herstart en wordt een domeincontroller. Oefen eerst in een lab of VM met een snapshot en doe het niet op een bestaande productieserver zonder plan.

## Procedure

1. Geef de server een definitieve naam en een vast IP-adres.
2. Controleer of het lokale `Administrator`-wachtwoord is ingesteld, omdat dat account het eerste domeinbeheeraccount wordt.
3. Installeer de rol (zie het artikel over serverrollen).
4. Test de voorwaarden met `Test-ADDSForestInstallation`.
5. Installeer het forest.
6. Controleer na de herstart.

Rol installeren:

```powershell change admin
Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools
```

Voorwaarden testen (wijzigt niets; het wachtwoord voor de herstelmodus wordt gevraagd):

```powershell safe admin
Test-ADDSForestInstallation -DomainName "ad.contoso.nl" -DomainNetbiosName "CONTOSO" -SafeModeAdministratorPassword (Read-Host -AsSecureString "DSRM-wachtwoord")
```

Forest installeren:

```powershell danger admin
Install-ADDSForest `
  -DomainName "ad.contoso.nl" `
  -DomainNetbiosName "CONTOSO" `
  -ForestMode WinThreshold `
  -DomainMode WinThreshold `
  -InstallDns `
  -SafeModeAdministratorPassword (Read-Host -AsSecureString "DSRM-wachtwoord")
```

Het commando vraagt standaard om bevestiging en herstart de server daarna zelf.

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-DomainName` | DNS-naam van het nieuwe domein |
| `-DomainNetbiosName` | NetBIOS-naam (korte naam) van het domein |
| `-ForestMode` en `-DomainMode` | Functioneel niveau; `WinThreshold` is het niveau van Windows Server 2016 |
| `-InstallDns` | Installeert en configureert DNS op deze server |
| `-SafeModeAdministratorPassword` | Wachtwoord voor Directory Services Restore Mode (DSRM) |
| `-DatabasePath`, `-LogPath`, `-SysvolPath` | Locatie van de AD-database, logbestanden en SYSVOL |
| `-NoRebootOnCompletion` | Voorkomt de automatische herstart |

> [!VERIFIEER] Controleer de waarden voor `-ForestMode` en `-DomainMode` die jouw Windows Server-versie ondersteunt met `Get-Help Install-ADDSForest -Parameter ForestMode`, omdat nieuwere serverversies extra niveaus kennen.

## Voorbeeld

Een lab-domein `ad.contoso.nl` met eerste domeincontroller `dc01`, vast IP-adres `192.168.10.10`.

```powershell safe admin
Get-NetIPConfiguration
Test-ADDSForestInstallation -DomainName "ad.contoso.nl" -DomainNetbiosName "CONTOSO" -SafeModeAdministratorPassword (Read-Host -AsSecureString "DSRM-wachtwoord")
```

## Verwachte uitvoer

Na de test, zonder fouten:

```text output
Message                                                  Context          RebootRequired Status
-------                                                  -------          -------------- ------
Operation completed successfully                         DCPromo.General.6 False          Success
```

Tijdens de echte installatie verschijnen waarschuwingen, onder andere over een DNS-delegatie die niet kan worden gemaakt. Voor een nieuw forest in een eigen netwerk is die melding normaal.

## Veelvoorkomende fouten

- **De wachtwoordcontrole of het lokale beheerderswachtwoord faalt.** Stel een sterk lokaal Administrator-wachtwoord in voordat je begint.
- **Toegang geweigerd (0x80070005).** Voer PowerShell uit als administrator.
- **DNS-waarschuwingen of de naam wordt niet opgelost.** Controleer of de server naar een juist DNS-adres wijst; na de installatie moet hij naar zichzelf (zijn eigen IP of `127.0.0.1`) wijzen.
- **De test geeft een melding over de netwerkkaart.** Een adapter met DHCP geeft een waarschuwing; stel een vast adres in.

## Controle achteraf

1. Meld je na de herstart aan met `CONTOSO\Administrator`.
2. Controleer het domein en forest.
3. Voer een diagnose uit met `dcdiag`.

```powershell safe admin
Get-ADDomain
Get-ADForest
```

```cmd safe admin
dcdiag /q
nltest /dsgetdc:CONTOSO
```

`dcdiag /q` toont alleen fouten; geen uitvoer betekent dat alle tests slagen.

## Waarschuwingen

> [!WAARSCHUWING] Bewaar het DSRM-wachtwoord veilig; zonder dat kun je een domeincontroller niet in de herstelmodus herstellen. Gebruik een eigen DNS-naam van een domein dat je beheert (bijvoorbeeld een subdomein) in plaats van een openbare naam die je niet bezit. Maak voor een productieomgeving minstens twee domeincontrollers en een back-upplan.

---
id: ad-gebruikers-groepen-powershell
title: AD-gebruikers en -groepen beheren met PowerShell
category: windows-server
subcategory: Active Directory
description: Gebruikersaccounts aanmaken, opzoeken, ontgrendelen en aan groepen toevoegen met New-ADUser, Get-ADUser, Unlock-ADAccount en Add-ADGroupMember.
kind: command
platform: Windows Server 2016/2019/2022 met de ActiveDirectory-module (RSAT)
version: Windows Server 2016, 2019 en 2022; cmdlets uit de ActiveDirectory-module
difficulty: gemiddeld
tech: [PowerShell, Active Directory]
tags: [new-aduser, get-aduser, unlock-adaccount, add-adgroupmember, set-adaccountpassword, disable-adaccount, search-adaccount, account geblokkeerd, locked out, wachtwoord resetten, active directory gebruiker, groepslid, ou, samaccountname]
wp: [B1-K1-W1, B1-K2-W2, B1-K2-W1]
related: [lokale-gebruikers-groepen, fileserver-agdlp-smbshare, gpo-beheer-powershell, ad-ds-forest-installeren, powershell-gebruikers-uit-csv, aanmelden-domeinverbinding-diagnosepad]
rights: Domeinbeheerder of een account met gedelegeerde rechten op de OU
status: official
errorcodes: [ADIdentityNotFoundException, 4740]
source: Microsoft Learn - New-ADUser | https://learn.microsoft.com/en-us/powershell/module/activedirectory/new-aduser | official | ActiveDirectory-module
source: Microsoft Learn - Unlock-ADAccount | https://learn.microsoft.com/en-us/powershell/module/activedirectory/unlock-adaccount | official | ActiveDirectory-module
source: Microsoft Learn - Add-ADGroupMember | https://learn.microsoft.com/en-us/powershell/module/activedirectory/add-adgroupmember | official | ActiveDirectory-module
---
## Doel

Met de ActiveDirectory-module beheer je accounts en groepen scriptbaar: een nieuwe medewerker aanmaken, een geblokkeerd account ontgrendelen, een wachtwoord resetten of een groepslidmaatschap wijzigen.

## Wanneer gebruik je dit?

- Een nieuwe medewerker moet een account in de juiste OU krijgen.
- Een gebruiker meldt "mijn account is geblokkeerd".
- Je voegt veel gebruikers tegelijk toe aan een groep.

> [!INFO] De module is aanwezig op een domeincontroller of via RSAT (Remote Server Administration Tools) op een beheerwerkstation. Controleer met `Get-Module -ListAvailable ActiveDirectory`.

## Commando's

Gebruiker opzoeken en de belangrijkste eigenschappen tonen (alleen lezen):

```powershell safe
Get-ADUser -Identity jdevries -Properties LockedOut, Enabled, LastLogonDate, PasswordLastSet
Get-ADUser -Filter "Name -like 'Jan*'" | Select-Object Name, SamAccountName
```

Alle momenteel geblokkeerde accounts:

```powershell safe
Search-ADAccount -LockedOut
```

Een nieuw account aanmaken. Het wachtwoord wordt gevraagd als beveiligde tekenreeks:

```powershell change admin
New-ADUser -Name "Jan de Vries" -GivenName "Jan" -Surname "de Vries" -SamAccountName "jdevries" -UserPrincipalName "jdevries@ad.contoso.nl" -Path "OU=Gebruikers,DC=ad,DC=contoso,DC=nl" -AccountPassword (Read-Host -AsSecureString "Startwachtwoord") -ChangePasswordAtLogon $true -Enabled $true
```

Account ontgrendelen en wachtwoord resetten:

```powershell change admin
Unlock-ADAccount -Identity jdevries
Set-ADAccountPassword -Identity jdevries -Reset -NewPassword (Read-Host -AsSecureString "Nieuw wachtwoord")
Set-ADUser -Identity jdevries -ChangePasswordAtLogon $true
```

Groepslidmaatschap beheren:

```powershell change admin
Add-ADGroupMember -Identity "GG_Finance" -Members jdevries
Get-ADGroupMember -Identity "GG_Finance" | Select-Object Name, SamAccountName
```

Een account uitschakelen (bijvoorbeeld bij uitdiensttreding):

```powershell change admin
Disable-ADAccount -Identity jdevries
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Name`, `-GivenName`, `-Surname` | Weergavenaam, voornaam en achternaam |
| `-SamAccountName` | Aanmeldnaam (kortere, oudere notatie) |
| `-UserPrincipalName` | Aanmeldnaam in de vorm gebruiker@domein |
| `-Path` | Distinguished name van de OU waarin het account komt |
| `-AccountPassword` | Wachtwoord als `SecureString` |
| `-ChangePasswordAtLogon` | Verplicht een nieuw wachtwoord bij de eerste aanmelding |
| `-Enabled` | Zet het account aan of uit |
| `-Reset` (bij Set-ADAccountPassword) | Reset zonder het oude wachtwoord te kennen |

## Voorbeeld

Nieuwe medewerker Jan de Vries bij Finance:

```powershell change admin
$pw = Read-Host -AsSecureString "Startwachtwoord"
New-ADUser -Name "Jan de Vries" -GivenName "Jan" -Surname "de Vries" -SamAccountName "jdevries" -UserPrincipalName "jdevries@ad.contoso.nl" -Path "OU=Finance,OU=Gebruikers,DC=ad,DC=contoso,DC=nl" -AccountPassword $pw -ChangePasswordAtLogon $true -Enabled $true
Add-ADGroupMember -Identity "GG_Finance" -Members jdevries
```

## Verwachte uitvoer

```text output
DistinguishedName : CN=Jan de Vries,OU=Finance,OU=Gebruikers,DC=ad,DC=contoso,DC=nl
Enabled           : True
GivenName         : Jan
Name              : Jan de Vries
SamAccountName    : jdevries
Surname           : de Vries
UserPrincipalName : jdevries@ad.contoso.nl
```

## Veelvoorkomende fouten

- **"Cannot find an object with identity" (`ADIdentityNotFoundException`).** De naam of OU bestaat niet. Controleer de schrijfwijze en zoek met `-Filter`.
- **Het wachtwoord voldoet niet aan de eisen van het domein.** Het account kan niet worden ingeschakeld; gebruik een wachtwoord dat voldoet aan lengte, complexiteit en geschiedenis.
- **Toegang geweigerd.** Het uitvoerende account heeft geen rechten op die OU. Vraag delegatie aan of gebruik een beheeraccount.
- **Het account wordt direct weer geblokkeerd.** Een apparaat, mobiele e-mail of geplande taak gebruikt nog het oude wachtwoord. Zoek de bron in het Security-logboek van de domeincontroller (ID 4740 geeft de bron van de blokkade aan).
- **Cmdlet niet gevonden.** Installeer RSAT of de module `ActiveDirectory`.

## Controle achteraf

1. `Get-ADUser -Identity <naam> -Properties Enabled, LockedOut` toont de actuele status.
2. De gebruiker meldt zich aan; controleer of het wijzigen van het wachtwoord bij eerste aanmelding werkt.
3. Controleer het lidmaatschap met `Get-ADGroupMember`. Leden moeten zich opnieuw aanmelden voordat nieuwe groepsrechten gelden.

## Waarschuwingen

> [!WAARSCHUWING] Typ nooit wachtwoorden in leesbare vorm in scripts of in de geschiedenis. Gebruik `Read-Host -AsSecureString` of een beveiligde bron, en laat gebruikers hun startwachtwoord direct wijzigen.

---
id: dns-server-zones-records
title: DNS-server - zones en records beheren met PowerShell
category: windows-server
subcategory: DNS
description: Een DNS-zone en records aanmaken, bekijken en verwijderen op een Windows DNS-server met Add-DnsServerPrimaryZone en Add-DnsServerResourceRecordA.
kind: command
platform: Windows Server 2016/2019/2022 met de DNS-serverrol
version: Windows Server 2016, 2019 en 2022; cmdlets uit de DnsServer-module
difficulty: gemiddeld
tech: [PowerShell, DNS, Active Directory]
tags: [dns server, add-dnsserverprimaryzone, add-dnsserverresourcerecorda, a-record, cname, ptr, reverse lookup zone, forward lookup zone, get-dnsserverresourcerecord, forwarder, dns record toevoegen, naamresolutie, ad-integrated zone]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-cache-legen-windows, windows-server-rollen-installeren, ad-ds-forest-installeren, dhcp-scope-beheren]
rights: Beheerder van de DNS-server (bijvoorbeeld DnsAdmins of domeinbeheerder)
status: official
errorcodes: []
source: Microsoft Learn - Add-DnsServerResourceRecordA | https://learn.microsoft.com/en-us/powershell/module/dnsserver/add-dnsserverresourcerecorda | official | DnsServer-module
source: Microsoft Learn - Add-DnsServerPrimaryZone | https://learn.microsoft.com/en-us/powershell/module/dnsserver/add-dnsserverprimaryzone | official | DnsServer-module
---
## Doel

Een DNS-server vertaalt namen naar IP-adressen. Met de DnsServer-cmdlets maak je zones (de namespace van een domein) en records aan, bekijk je ze en pas je ze aan.

## Wanneer gebruik je dit?

- Een server of apparaat moet bereikbaar zijn onder een naam.
- Je maakt een nieuwe zone voor een domein of voor reverse lookups.
- Je ruimt verouderde records op.

## Commando's

Bestaande zones en records bekijken (alleen lezen):

```powershell safe
Get-DnsServerZone
Get-DnsServerResourceRecord -ZoneName "ad.contoso.nl" | Select-Object HostName, RecordType, RecordData
```

Een Active Directory-geïntegreerde primaire zone maken:

```powershell change admin
Add-DnsServerPrimaryZone -Name "app.contoso.nl" -ReplicationScope "Domain"
```

Zone zonder Active Directory (bestandsgebaseerd):

```powershell change admin
Add-DnsServerPrimaryZone -Name "lab.test" -ZoneFile "lab.test.dns"
```

Reverse lookup-zone voor een subnet:

```powershell change admin
Add-DnsServerPrimaryZone -NetworkId "192.168.10.0/24" -ReplicationScope "Domain"
```

Een A-record met bijbehorend PTR-record maken:

```powershell change admin
Add-DnsServerResourceRecordA -Name "srv-app01" -ZoneName "ad.contoso.nl" -IPv4Address "192.168.10.20" -CreatePtr -TimeToLive 01:00:00
```

Een alias (CNAME) maken:

```powershell change admin
Add-DnsServerResourceRecordCName -Name "intranet" -HostNameAlias "srv-app01.ad.contoso.nl" -ZoneName "ad.contoso.nl"
```

Een record verwijderen (hier als proefrun met `-WhatIf`):

```powershell danger admin
Remove-DnsServerResourceRecord -ZoneName "ad.contoso.nl" -Name "srv-app01" -RRType A -WhatIf
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Name` (zone) | Naam van de zone |
| `-ReplicationScope` | `Domain`, `Forest`, `Legacy` of `Custom` voor AD-integratie |
| `-ZoneFile` | Bestandsnaam voor een niet-AD-zone |
| `-NetworkId` | Subnet voor een reverse lookup-zone, bijvoorbeeld `192.168.10.0/24` |
| `-IPv4Address` | Adres in het A-record |
| `-CreatePtr` | Maakt ook het bijbehorende PTR-record |
| `-TimeToLive` | Levensduur van het record in de cache van clients |
| `-ComputerName` | Voert het commando uit op een externe DNS-server |

## Voorbeeld

De server `srv-app01` krijgt de naam `intranet` erbij:

```powershell change admin
Add-DnsServerResourceRecordA -Name "srv-app01" -ZoneName "ad.contoso.nl" -IPv4Address "192.168.10.20" -CreatePtr
Add-DnsServerResourceRecordCName -Name "intranet" -HostNameAlias "srv-app01.ad.contoso.nl" -ZoneName "ad.contoso.nl"
```

## Verwachte uitvoer

Controleer het resultaat met `Get-DnsServerResourceRecord`:

```text output
HostName  RecordType RecordData
--------  ---------- ----------
srv-app01 A          192.168.10.20
intranet  CNAME      srv-app01.ad.contoso.nl.
```

## Veelvoorkomende fouten

- **Zone of record bestaat al.** Gebruik `Get-DnsServerZone` of `Get-DnsServerResourceRecord` om te zien wat er al staat.
- **PTR-record wordt niet aangemaakt.** De reverse lookup-zone voor het subnet bestaat niet; maak die eerst aan.
- **Clients zien het nieuwe record niet.** Een clientcache en de TTL kunnen een oud antwoord geven; leeg de cache met `ipconfig /flushdns`.
- **Record verschijnt niet op de tweede DNS-server.** AD-replicatie is nog niet voltooid of loopt fout; controleer de replicatie met `repadmin /replsummary`.

## Controle achteraf

1. Vraag het record op bij de server: `Resolve-DnsName srv-app01.ad.contoso.nl -Server dc01`.
2. Controleer de reverse lookup: `Resolve-DnsName 192.168.10.20 -Server dc01`.
3. Test vanaf een client met `nslookup intranet.ad.contoso.nl`.

```powershell safe
Resolve-DnsName -Name intranet.ad.contoso.nl -Server dc01
```

## Waarschuwingen

> [!WAARSCHUWING] Een verwijderd record verdwijnt meteen voor alle clients. Controleer met `Get-DnsServerResourceRecord` en test eerst met `-WhatIf`. Verwijder nooit op goed geluk SRV-records van Active Directory; clients kunnen dan geen domeincontroller meer vinden.

---
id: dhcp-scope-beheren
title: DHCP-scope aanmaken en beheren met PowerShell
category: windows-server
subcategory: DHCP
description: Een DHCP-server autoriseren, een scope maken, opties en reserveringen instellen met Add-DhcpServerInDC, Add-DhcpServerv4Scope en Set-DhcpServerv4OptionValue.
kind: procedure
platform: Windows Server 2016/2019/2022 met de DHCP-serverrol
version: Windows Server 2016, 2019 en 2022; cmdlets uit de DhcpServer-module
difficulty: gemiddeld
tech: [PowerShell, DHCP, Active Directory]
tags: [dhcp, add-dhcpserverv4scope, set-dhcpserverv4optionvalue, add-dhcpserverindc, dhcp autoriseren, scope, reservering, exclusion, lease, router optie, dns optie, geen ip-adres, 169.254]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-rollen-installeren, dns-server-zones-records, ipconfig-ip-configuratie, ad-ds-forest-installeren, dhcp-dora, dhcp-probleem-169-254-diagnosepad]
rights: Beheerder van de DHCP-server; autoriseren in Active Directory vraagt Enterprise Admin of gedelegeerde rechten
status: official
errorcodes: [169.254.x.x]
source: Microsoft Learn - Add-DhcpServerv4Scope | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/add-dhcpserverv4scope | official | DhcpServer-module
source: Microsoft Learn - Add-DhcpServerInDC | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/add-dhcpserverindc | official | DhcpServer-module
---
## Doel

Een DHCP-server deelt automatisch IP-adressen en netwerkinstellingen uit. Een scope is het bereik van adressen dat de server uitdeelt, samen met de opties (gateway, DNS) die clients meekrijgen.

## Wanneer gebruik je dit?

- Je zet een nieuwe DHCP-server op in een Active Directory-domein.
- Een nieuw subnet of VLAN heeft adressen nodig.
- Een printer of server moet altijd hetzelfde adres krijgen (reservering).

## Procedure

1. Installeer de DHCP-rol.
2. Autoriseer de server in Active Directory (anders deelt hij geen adressen uit).
3. Maak de scope.
4. Stel de opties in (router, DNS-server, domeinnaam).
5. Voeg eventueel uitsluitingen en reserveringen toe.
6. Controleer met een client.

Rol installeren:

```powershell change admin
Install-WindowsFeature -Name DHCP -IncludeManagementTools
```

Server autoriseren in Active Directory:

```powershell change admin
Add-DhcpServerInDC -DnsName "dc01.ad.contoso.nl" -IPAddress 192.168.10.10
Get-DhcpServerInDC
```

Scope maken (adressen 192.168.10.100 tot en met 192.168.10.200, lease van 8 dagen):

```powershell change admin
Add-DhcpServerv4Scope -Name "Clients" -StartRange 192.168.10.100 -EndRange 192.168.10.200 -SubnetMask 255.255.255.0 -LeaseDuration 8.00:00:00 -State Active
```

Opties instellen op scope-niveau:

```powershell change admin
Set-DhcpServerv4OptionValue -ScopeId 192.168.10.0 -Router 192.168.10.1 -DnsServer 192.168.10.10 -DnsDomain "ad.contoso.nl"
```

Uitsluitingsbereik en reservering:

```powershell change admin
Add-DhcpServerv4ExclusionRange -ScopeId 192.168.10.0 -StartRange 192.168.10.150 -EndRange 192.168.10.160
Add-DhcpServerv4Reservation -ScopeId 192.168.10.0 -IPAddress 192.168.10.50 -ClientId "00-15-5D-01-02-03" -Name "printer-balie" -Description "Printer balie"
```

Uitgegeven adressen bekijken (alleen lezen):

```powershell safe
Get-DhcpServerv4Scope
Get-DhcpServerv4Lease -ScopeId 192.168.10.0
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Name` | Naam van de scope |
| `-StartRange` en `-EndRange` | Eerste en laatste adres van het bereik |
| `-SubnetMask` | Subnetmasker |
| `-LeaseDuration` | Leasetijd in `dagen.uren:minuten:seconden` |
| `-State` | `Active` of `InActive` |
| `-ScopeId` | Netwerkadres van de scope, bijvoorbeeld `192.168.10.0` |
| `-Router`, `-DnsServer`, `-DnsDomain` | DHCP-opties voor gateway, DNS en domeinnaam |
| `-ClientId` | MAC-adres van het apparaat bij een reservering |

## Voorbeeld

De pc's op het netwerk 192.168.10.0/24 krijgen een adres van `.100` tot `.200`, gateway `.1` en DNS `.10`:

```powershell change admin
Add-DhcpServerv4Scope -Name "Clients" -StartRange 192.168.10.100 -EndRange 192.168.10.200 -SubnetMask 255.255.255.0 -State Active
Set-DhcpServerv4OptionValue -ScopeId 192.168.10.0 -Router 192.168.10.1 -DnsServer 192.168.10.10 -DnsDomain "ad.contoso.nl"
```

## Verwachte uitvoer

```text output
ScopeId        SubnetMask     Name     State    StartRange       EndRange         LeaseDuration
-------        ----------     ----     -----    ----------       --------         -------------
192.168.10.0   255.255.255.0  Clients  Active   192.168.10.100   192.168.10.200   8.00:00:00
```

## Veelvoorkomende fouten

- **Clients krijgen geen adres (169.254.x.x).** De server is niet geautoriseerd, de scope staat op `InActive`, of er staat geen DHCP-relay tussen een ander VLAN en de server. Controleer `Get-DhcpServerInDC` en de scope-status.
- **Clients krijgen een adres maar geen internet.** De router-optie (gateway) ontbreekt of is fout; controleer met `Get-DhcpServerv4OptionValue -ScopeId 192.168.10.0`.
- **Adresconflict.** Een apparaat met een vast adres zit in het bereik. Maak een uitsluiting of verklein het bereik.
- **Twee DHCP-servers in een netwerk.** Een tweede (bijvoorbeeld in een router) deelt andere instellingen uit. Zet er een uit of gebruik een bewuste failover-opzet.
- **Autoriseren mislukt.** Het account heeft geen rechten in Active Directory (Enterprise Admins of delegatie).

## Controle achteraf

1. Vraag op een client een nieuw adres aan met `ipconfig /release` en `ipconfig /renew`.
2. Controleer met `ipconfig /all` of het adres in het bereik valt en gateway en DNS kloppen.
3. Bekijk de lease op de server met `Get-DhcpServerv4Lease`.

## Waarschuwingen

> [!WAARSCHUWING] Een niet-geautoriseerde of verkeerd ingestelde DHCP-server in een productienetwerk verstoort alle clients. Test in een lab of een apart testnetwerk, en controleer het bereik tegen je IP-plan.

---
id: gpo-beheer-powershell
title: Groepsbeleid (GPO) beheren met PowerShell
category: windows-server
subcategory: Groepsbeleid
description: GPO's aanmaken, koppelen, rapporteren en back-uppen met New-GPO, New-GPLink, Get-GPOReport en Backup-GPO uit de GroupPolicy-module.
kind: command
platform: Windows Server 2016/2019/2022 met de GroupPolicy-module (RSAT)
version: Windows Server 2016, 2019 en 2022; cmdlets uit de GroupPolicy-module
difficulty: gevorderd
tech: [PowerShell, Group Policy, Active Directory]
tags: [gpo, new-gpo, new-gplink, backup-gpo, restore-gpo, get-gporeport, invoke-gpupdate, groepsbeleid, group policy, ou koppelen, set-gpregistryvalue, beleid terugzetten]
wp: [B1-K1-W3, B1-K2-W1, P2-K2-W1]
related: [gpupdate-gpresult, ad-gebruikers-groepen-powershell, ad-ds-forest-installeren]
rights: Domeinbeheerder of een account met rechten om GPO's te maken en te koppelen
status: official
errorcodes: [1058]
source: Microsoft Learn - New-GPO | https://learn.microsoft.com/en-us/powershell/module/grouppolicy/new-gpo | official | GroupPolicy-module
source: Microsoft Learn - Backup-GPO | https://learn.microsoft.com/en-us/powershell/module/grouppolicy/backup-gpo | official | GroupPolicy-module
---
## Doel

Groepsbeleid regelt instellingen voor computers en gebruikers in Active Directory. De GroupPolicy-module maakt het aanmaken, koppelen en back-uppen van GPO's herhaalbaar en controleerbaar.

## Wanneer gebruik je dit?

- Je wilt een instelling (bijvoorbeeld schermbeveiliging na 15 minuten) centraal uitrollen.
- Je moet een GPO vóór een wijziging veiligstellen.
- Je rapporteert welke GPO's er zijn en waar ze gekoppeld zijn.

## Commando's

Bestaande GPO's bekijken (alleen lezen):

```powershell safe
Get-GPO -All | Select-Object DisplayName, GpoStatus, ModificationTime
```

Een lege GPO maken en aan een OU koppelen:

```powershell change admin
New-GPO -Name "Bureaublad-vergrendeling" -Comment "Schermbeveiliging na 15 minuten"
New-GPLink -Name "Bureaublad-vergrendeling" -Target "OU=Werkstations,DC=ad,DC=contoso,DC=nl" -LinkEnabled Yes
```

Een registerinstelling in de GPO zetten. Controleer de instelling na afloop in de Group Policy Management Editor:

```powershell change admin
Set-GPRegistryValue -Name "Bureaublad-vergrendeling" -Key "HKCU\Software\Policies\Microsoft\Windows\Control Panel\Desktop" -ValueName "ScreenSaveTimeOut" -Type String -Value "900"
```

Een HTML-rapport van een GPO:

```powershell safe
Get-GPOReport -Name "Bureaublad-vergrendeling" -ReportType Html -Path C:\Temp\gpo-bureaublad.html
```

Back-up maken van een of alle GPO's:

```powershell change admin
New-Item -ItemType Directory -Path C:\GPOBackup -Force
Backup-GPO -Name "Bureaublad-vergrendeling" -Path C:\GPOBackup
Backup-GPO -All -Path C:\GPOBackup
```

Een GPO terugzetten uit een back-up en direct het beleid op een computer verversen:

```powershell change admin
Restore-GPO -Name "Bureaublad-vergrendeling" -Path C:\GPOBackup
Invoke-GPUpdate -Computer pc-balie01 -Force
```

Een GPO-link of GPO verwijderen (hier als proefrun met `-WhatIf`):

```powershell danger admin
Remove-GPLink -Name "Bureaublad-vergrendeling" -Target "OU=Werkstations,DC=ad,DC=contoso,DC=nl" -WhatIf
Remove-GPO -Name "Bureaublad-vergrendeling" -WhatIf
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Name` | Weergavenaam van de GPO |
| `-Target` | Distinguished name van de OU, het domein of de site waaraan je koppelt |
| `-LinkEnabled` | `Yes` of `No`; schakelt de link in of uit |
| `-Path` (Backup-GPO) | Map voor het back-upbestand |
| `-All` | Alle GPO's in het domein |
| `-ReportType` | `Html` of `Xml` |
| `-Force` (Invoke-GPUpdate) | Past alle instellingen opnieuw toe |

## Voorbeeld

Een GPO voor werkstations maken, koppelen en eerst een back-up maken van alles wat al bestaat:

```powershell change admin
Backup-GPO -All -Path C:\GPOBackup
New-GPO -Name "Bureaublad-vergrendeling"
New-GPLink -Name "Bureaublad-vergrendeling" -Target "OU=Werkstations,DC=ad,DC=contoso,DC=nl" -LinkEnabled Yes
```

## Verwachte uitvoer

```text output
DisplayName   : Bureaublad-vergrendeling
DomainName    : ad.contoso.nl
Owner         : AD\Domain Admins
Id            : 0f3c5d9a-1b2c-4d5e-8f60-aaaaaaaaaaaa
GpoStatus     : AllSettingsEnabled
```

## Veelvoorkomende fouten

- **Toegang geweigerd bij `New-GPLink`.** Je hebt geen recht om GPO's te koppelen aan die OU. Vraag delegatie aan.
- **De GPO werkt niet op de computer.** De OU in `-Target` bevat de computeraccounts niet, of beveiligingsfiltering sluit ze uit. Controleer met `gpresult /r`.
- **Instelling voor gebruikers staat in een GPO op een computer-OU.** Gebruikersinstellingen (`HKCU`) werken alleen als de GPO wordt toegepast op de OU met de gebruikers, of als loopbackverwerking is ingesteld.
- **Gebeurtenis-ID 1058 op de client.** De client kan de GPO niet lezen; controleer DNS en SYSVOL-toegang.

## Controle achteraf

1. `Get-GPO -Name <naam>` toont de status en laatste wijziging.
2. Op een testcomputer: `gpupdate /force` en daarna `gpresult /r` of een HTML-rapport.
3. Controleer dat de instelling zichtbaar werkt voor een gebruiker in de doel-OU.

## Waarschuwingen

> [!WAARSCHUWING] Een GPO die aan het domein of een grote OU is gekoppeld, treft alle objecten daarin. Test eerst op een test-OU met een paar computers en maak voor elke wijziging een back-up met `Backup-GPO`.

> [!WAARSCHUWING] Pas de ingebouwde `Default Domain Policy` en `Default Domain Controllers Policy` niet lichtvaardig aan; fouten daarin raken het hele domein.

---
id: windows-server-backup-wbadmin
title: Windows Server Backup met wbadmin
category: windows-server
subcategory: Back-up en herstel
description: Back-ups maken en terugzetten met wbadmin en de rol Windows Server Backup, inclusief doelschijven, planning en herstel van bestanden.
kind: procedure
platform: Windows Server 2016/2019/2022
version: Windows Server 2016, 2019 en 2022; opties per versie controleren met wbadmin /?
difficulty: gevorderd
tech: [CMD, wbadmin, Back-up]
tags: [wbadmin, windows server backup, back-up, backup, restore, terugzetten, system state, bare metal, schijf, schedule, get versions, windows-server-backup, herstel, versies]
wp: [B1-K2-W2, P2-K1-W1]
related: [windows-server-rollen-installeren, robocopy-bestanden-kopieren, fileserver-agdlp-smbshare, backup-herstelprocedure]
rights: Administrator of lid van Backup Operators
status: official
errorcodes: [0x8078]
source: Microsoft Learn - wbadmin | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wbadmin | official | Windows Server 2022 documentatie
---
## Doel

Windows Server Backup is de ingebouwde back-upfunctie van Windows Server. Met `wbadmin` maak je vanaf de opdrachtregel een back-up van volumes, bestanden of de systeemstatus, bekijk je de beschikbare versies en zet je gegevens terug.

## Wanneer gebruik je dit?

- Je wilt een bestaande server basaal beschermen zonder extra software.
- Je maakt een back-up vóór een grote wijziging, zoals een domeinwijziging of update.
- Je moet een bestand, map of volume terugzetten.

> [!INFO] Windows Server Backup is geen vervanging van een volledig back-upbeleid. Bewaar back-ups op een andere fysieke locatie dan de bron en test regelmatig dat terugzetten werkt.

## Procedure

1. Installeer het onderdeel (de feature heet `Windows-Server-Backup`).
2. Kies het doel: een aparte schijf of een netwerkshare.
3. Maak een back-up.
4. Controleer de versies.
5. Test het terugzetten van een testbestand.

Onderdeel installeren:

```powershell change admin
Install-WindowsFeature -Name Windows-Server-Backup
```

Beschikbare schijven bekijken (alleen lezen):

```cmd safe admin
wbadmin get disks
```

Eenmalige back-up van volume C: naar schijf E: (inclusief alle kritieke volumes voor herstel):

```cmd change admin
wbadmin start backup -backupTarget:E: -include:C: -allCritical -quiet
```

Back-up naar een netwerkshare:

```cmd change admin
wbadmin start backup -backupTarget:\\nas01\serverbackup -include:C:,D: -quiet
```

Beschikbare back-upversies bekijken (de versie-ID is nodig voor herstel):

```cmd safe admin
wbadmin get versions
```

Een map terugzetten uit een versie. Zet bij een test terug naar een aparte map:

```cmd change admin
wbadmin start recovery -version:11/30/2024-21:00 -itemType:File -items:D:\Data\Finance -recoveryTarget:D:\Herstel -recursive
```

Dagelijkse geplande back-up instellen. Let op de waarschuwing hieronder; vervang `{schijf-id}` door de identifier uit `wbadmin get disks`.

```cmd danger admin
wbadmin enable backup -addtarget:{schijf-id} -schedule:21:00 -include:C:,D: -quiet
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-backupTarget` | Doel: een schijfletter of een UNC-pad |
| `-include` | Volumes die in de back-up komen, kommagescheiden |
| `-allCritical` | Neemt alle volumes mee die nodig zijn voor een volledig herstel |
| `-quiet` | Geen bevestigingsvraag |
| `-version` | Versie-ID uit `wbadmin get versions` |
| `-itemType` | Type herstelitem, bijvoorbeeld `File`, `Volume` of `App` |
| `-recoveryTarget` | Waar de herstelde gegevens komen |
| `-recursive` | Neemt submappen mee |
| `-schedule` | Tijdstip(pen) voor een geplande back-up |

## Voorbeeld

Eenmalige back-up voor een update, daarna controleren:

```cmd change admin
wbadmin start backup -backupTarget:E: -include:C: -allCritical -quiet
wbadmin get versions
```

## Verwachte uitvoer

```text output
Backup time: 11/30/2024 9:00 PM
Backup target: Fixed Disk labeled Backup(E:)
Version identifier: 11/30/2024-21:00
Can recover: Volume(s), File(s), Application(s), Bare Metal Recovery, System State
```

## Veelvoorkomende fouten

- **Het doel heeft te weinig ruimte.** Kies een grotere schijf of beperk het aantal volumes in `-include`.
- **Toegang geweigerd.** Voer uit als administrator of lid van Backup Operators; voor een netwerkshare moet het account ook schrijfrechten op de share hebben.
- **Schijf wordt niet getoond bij `wbadmin get disks`.** Controleer of de schijf online en geïnitialiseerd is in Schijfbeheer.
- **Terugzetten naar de oorspronkelijke locatie overschrijft gegevens.** Gebruik `-recoveryTarget` met een aparte map bij een test.
- **Foutcodes die met 0x8078 beginnen.** Dit zijn Windows Server Backup-fouten; lees de details in het logboek `Microsoft-Windows-Backup`.

## Controle achteraf

1. `wbadmin get versions` toont de nieuwe versie.
2. Zet een testbestand terug naar een tijdelijke map en open het.
3. Lees het logboek Microsoft-Windows-Backup in Event Viewer.

## Waarschuwingen

> [!WAARSCHUWING] Bij het instellen van een geplande back-up naar een hele schijf formatteert en wijdt Windows Server Backup die schijf toe aan de back-up; bestaande gegevens op de schijf gaan verloren. Controleer de schijf en test dit eerst in een lab.

> [!VERIFIEER] Bij een back-up naar een netwerkshare wordt een eerdere back-up in dezelfde map in de regel overschreven, zodat je slechts een versie houdt. Controleer dit gedrag in de huidige documentatie voordat je een bewaarbeleid op deze manier opbouwt.

> [!WAARSCHUWING] Een herstel van de systeemstatus op een domeincontroller (`wbadmin start systemstaterecovery`) is een ingrijpende handeling. Doe dit alleen volgens een herstelplan en in de herstelmodus (DSRM).

---
id: fileserver-agdlp-smbshare
title: Fileserver inrichten volgens AGDLP met New-SmbShare
category: windows-server
subcategory: Bestandsserver
description: Een gedeelde map inrichten volgens het AGDLP-principe met globale en domeinlokale groepen, NTFS-rechten via icacls en een share met New-SmbShare.
kind: procedure
platform: Windows Server 2016/2019/2022 in een Active Directory-domein
version: Windows Server 2016, 2019 en 2022; cmdlets uit ActiveDirectory en SmbShare
difficulty: gevorderd
tech: [PowerShell, Active Directory, NTFS, SMB]
tags: [agdlp, ugdla, groepen, global group, domain local group, fileserver, share, ntfs, new-smbshare, new-adgroup, rechtenstructuur, access based enumeration, afdelingsmap, least privilege]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [ntfs-rechten-icacls, netwerkshares-net-use-smbshare, ad-gebruikers-groepen-powershell, windows-server-backup-wbadmin, toegang-geweigerd-rechten-diagnosepad]
rights: Domeinbeheerder voor de groepen; lokale administrator op de fileserver
status: practice
errorcodes: []
source: Microsoft Learn - New-SmbShare | https://learn.microsoft.com/en-us/powershell/module/smbshare/new-smbshare | official | SmbShare-module
source: Microsoft Learn - New-ADGroup | https://learn.microsoft.com/en-us/powershell/module/activedirectory/new-adgroup | official | ActiveDirectory-module
source: Microsoft Learn - icacls | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls | official | Windows Server 2022 / Windows 10-11 documentatie
---
## Doel

AGDLP is een afspraak voor het toekennen van rechten: Accounts gaan in Globale groepen, die gaan in Domeinlokale groepen, die krijgen de Permissions (rechten) op de map. Zo beheer je rechten via groepslidmaatschap in plaats van per gebruiker.

## Wanneer gebruik je dit?

- Een afdeling (bijvoorbeeld Finance) krijgt een eigen gedeelde map.
- Je wilt rechten op mappen overzichtelijk en controleerbaar houden.
- Nieuwe medewerkers moeten snel toegang krijgen via een groep.

## Procedure

1. Maak een globale groep voor de afdeling (de rol van de mensen) en twee domeinlokale groepen voor de rechten (lezen en schrijven).
2. Voeg de globale groep toe aan de domeinlokale groep.
3. Maak de map en stel NTFS-rechten in met de domeinlokale groepen.
4. Maak de share en geef share-rechten.
5. Voeg gebruikers toe aan de globale groep en test.

Groepen maken:

```powershell change admin
New-ADGroup -Name "GG_Finance" -GroupScope Global -GroupCategory Security -Path "OU=Groepen,DC=ad,DC=contoso,DC=nl"
New-ADGroup -Name "DL_Finance_RW" -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groepen,DC=ad,DC=contoso,DC=nl"
New-ADGroup -Name "DL_Finance_R" -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groepen,DC=ad,DC=contoso,DC=nl"
Add-ADGroupMember -Identity "DL_Finance_RW" -Members "GG_Finance"
```

Op de fileserver de map maken:

```powershell change admin
New-Item -ItemType Directory -Path D:\Shares\Finance -Force
```

NTFS-rechten instellen. Bestond de map al, maak dan eerst een back-up van de rechten met `icacls /save`.

```cmd change admin
icacls D:\Shares\Finance /inheritance:d
icacls D:\Shares\Finance /remove "BUILTIN\Users"
icacls D:\Shares\Finance /grant "CONTOSO\DL_Finance_RW:(OI)(CI)M" "CONTOSO\DL_Finance_R:(OI)(CI)RX"
```

Share maken met rechten voor dezelfde groepen en met zichtbaarheid per toegang:

```powershell change admin
New-SmbShare -Name "Finance" -Path D:\Shares\Finance -FullAccess "CONTOSO\Domain Admins" -ChangeAccess "CONTOSO\DL_Finance_RW" -ReadAccess "CONTOSO\DL_Finance_R" -FolderEnumerationMode AccessBased
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-GroupScope Global` | Groep voor gebruikers van een afdeling of rol |
| `-GroupScope DomainLocal` | Groep voor rechten op een resource |
| `icacls /inheritance:d` | Zet overerving uit en behoudt de huidige rechten als expliciete rechten |
| `(OI)(CI)M` | Wijzigen, overerfbaar naar bestanden en mappen |
| `(OI)(CI)RX` | Lezen en uitvoeren, overerfbaar |
| `-FolderEnumerationMode AccessBased` | Gebruikers zien alleen mappen waar ze toegang toe hebben |
| `-FullAccess`, `-ChangeAccess`, `-ReadAccess` | Share-rechten |

## Voorbeeld

Medewerker `jdevries` bij Finance krijgt schrijftoegang tot `\\fileserver01\Finance`:

```powershell change admin
Add-ADGroupMember -Identity "GG_Finance" -Members jdevries
```

De gebruiker meldt zich opnieuw aan, waarna het token de nieuwe groep bevat.

## Verwachte uitvoer

```text output
Name    ScopeName Path                  Description
----    --------- ----                  -----------
Finance *         D:\Shares\Finance
```

## Veelvoorkomende fouten

- **Gebruiker kan niet bij de share, ondanks lidmaatschap.** De gebruiker moet opnieuw aanmelden; bij replicatie tussen domeincontrollers kan het even duren.
- **Gebruiker kan bestanden alleen lezen.** Het strengste van share-recht en NTFS-recht geldt. Controleer beide, plus eventuele weigeringen.
- **Rechten werken niet op submappen.** Het overervingsvlag `(OI)(CI)` ontbrak.
- **Beheerders hebben geen toegang meer.** Je hebt de overerving uitgezet en de beheerders verwijderd. Geef `Administrators` en `SYSTEM` expliciet volledige rechten.

## Controle achteraf

1. `Get-SmbShareAccess -Name Finance` en `icacls D:\Shares\Finance` tonen de rechten.
2. Test met twee gebruikers: een die wel en een die geen lid is van de groep.
3. Maak een testbestand aan, wijzig en verwijder het, en controleer dat een leesgebruiker dat niet kan.

## Waarschuwingen

> [!WAARSCHUWING] Zet nooit de groep `Everyone` of `Users` op Wijzigen of Volledig beheer voor een afdelingsmap. Geef gebruikers geen rechten rechtstreeks per account; werk via groepen zodat toegang beheersbaar blijft.

> [!INFO] De namen van groepen (GG_ voor globaal, DL_ voor domeinlokaal) zijn een naamconventie, geen eis van Windows. Kies een conventie en leg die vast in de documentatie.

---
id: server-prestaties-get-counter-perfmon
title: Serverprestaties meten met Get-Counter en perfmon
category: windows-server
subcategory: Prestaties en monitoring
description: Processor, geheugen, schijf en netwerk meten met Get-Counter, perfmon en logman, en een nulmeting vastleggen om later te vergelijken.
kind: reference
platform: Windows Server 2016/2019/2022, ook Windows 10/11
version: Windows Server 2016, 2019 en 2022; tellernamen zijn taalafhankelijk
difficulty: gevorderd
tech: [PowerShell, perfmon, logman]
tags: [get-counter, perfmon, performance monitor, prestaties, cpu, geheugen, memory, disk queue, bytes total, logman, data collector set, baseline, nulmeting, trage server, bottleneck, tellers]
wp: [B1-K2-W2, B1-K3-W2]
related: [event-viewer-get-winevent-wevtutil, services-processen-beheren, windows-server-backup-wbadmin, capaciteitsplanning, trage-pc-diagnosepad]
rights: Administrator of lid van Performance Monitor Users of Performance Log Users
status: official
errorcodes: []
source: Microsoft Learn - Get-Counter | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-counter | official | Microsoft.PowerShell.Diagnostics
source: Microsoft Learn - logman | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/logman | official | Windows Server 2022 documentatie
---
## Doel

Prestatietellers laten zien hoeveel processor, geheugen, schijf en netwerk een server gebruikt. Met `Get-Counter` lees je tellers uit, met `perfmon` zie je ze grafisch en met `logman` leg je een meting over een langere periode vast.

## Wanneer gebruik je dit?

- Gebruikers melden "de server is traag" en je zoekt het knelpunt.
- Je wilt een nulmeting (baseline) vastleggen om later mee te vergelijken.
- Je test of een wijziging, zoals extra geheugen, effect heeft.

## Commando's

Grafisch: Performance Monitor openen.

```cmd safe
perfmon
```

Alle tellersets en tellers bekijken (alleen lezen):

```powershell safe
Get-Counter -ListSet *
Get-Counter -ListSet Memory | Select-Object -ExpandProperty Counter
```

Vijf metingen om de twee seconden van het processorgebruik:

```powershell safe
Get-Counter -Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 5
```

Meerdere tellers tegelijk: beschikbaar geheugen, schijfwachtrij en netwerkverkeer.

```powershell safe
Get-Counter -Counter '\Memory\Available MBytes', '\PhysicalDisk(_Total)\Avg. Disk Queue Length', '\Network Interface(*)\Bytes Total/sec' -SampleInterval 5 -MaxSamples 3
```

Een meting op de achtergrond vastleggen met `logman` (data collector set). Het logbestand komt in `C:\PerfLogs\basis`.

```cmd change admin
logman create counter Basismeting -c "\Processor(_Total)\% Processor Time" "\Memory\Available MBytes" "\PhysicalDisk(_Total)\Avg. Disk Queue Length" -si 00:00:15 -o C:\PerfLogs\basis
logman start Basismeting
```

Meting stoppen en de set verwijderen:

```cmd change admin
logman stop Basismeting
logman delete Basismeting
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-Counter` | Pad van de teller, in de vorm `\Object(instantie)\Teller` |
| `-SampleInterval` | Seconden tussen twee metingen |
| `-MaxSamples` | Aantal metingen |
| `-Continuous` | Blijft meten tot je stopt met Ctrl+C |
| `-ListSet` | Toont tellersets en hun tellers |
| `logman -si` | Meetinterval, in de vorm `uu:mm:ss` |
| `logman -o` | Uitvoerlocatie van het logbestand |

## Voorbeeld

Een bestandsserver reageert traag. Meet in een keer processor, geheugen en schijf.

```powershell safe
Get-Counter -Counter '\Processor(_Total)\% Processor Time', '\Memory\Available MBytes', '\PhysicalDisk(_Total)\Avg. Disk Queue Length' -SampleInterval 5 -MaxSamples 6
```

## Verwachte uitvoer

```text output
Timestamp                 CounterSamples
---------                 --------------
11/30/2024 10:15:05 AM    \\srv-fs01\processor(_total)\% processor time :
                          12.4
                          \\srv-fs01\memory\available mbytes :
                          5120
                          \\srv-fs01\physicaldisk(_total)\avg. disk queue length :
                          0.02
```

## Richtlijnen bij het lezen

| Teller | Let op bij |
| --- | --- |
| `% Processor Time` | Langdurig hoog (bijvoorbeeld boven de 80-90 procent): zoek het proces dat de belasting veroorzaakt |
| `Available MBytes` | Structureel erg laag: te weinig geheugen of een proces dat geheugen vasthoudt |
| `Avg. Disk Queue Length` | Langdurig hoog: de schijf is het knelpunt |
| `Bytes Total/sec` | Vergelijk met de capaciteit van de netwerkkaart |

> [!VERIFIEER] De getalswaarden in de tabel zijn algemene vuistregels. Het juiste kritieke niveau hangt af van de hardware, het type belasting en de eigen nulmeting; een afwijking ten opzichte van de baseline zegt meer dan een los getal.

## Veelvoorkomende fouten

- **"The specified object was not found on the computer" of een andere fout over de teller.** Tellernamen zijn taalafhankelijk: op een Nederlandstalige Windows heten ze anders dan hierboven. Zoek de exacte naam met `Get-Counter -ListSet <set>`.
- **`Get-Counter` geeft toegang geweigerd bij een externe computer.** Je hebt rechten of toegang tot het register op de doelcomputer nodig.
- **Geen gegevens in `logman` na starten.** Controleer de status met `logman query Basismeting` en of de map bestaat en schrijfbaar is.
- **De meting vertekent door de meting zelf.** Een zeer kort interval of veel tellers geeft zelf belasting; gebruik 15 seconden of meer voor een lange meting.

## Controle achteraf

1. Open het logbestand (`.blg`) in Performance Monitor en bekijk de grafiek.
2. Leg de waarden in rust en onder belasting naast elkaar en bewaar ze als nulmeting.
3. Herhaal de meting na een wijziging en vergelijk.

## Waarschuwingen

> [!WAARSCHUWING] Een data collector set die blijft draaien vult de schijf met logbestanden. Stel een maximale grootte of looptijd in en ruim oude logbestanden op.
