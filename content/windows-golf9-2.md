---
id: windows-cmd-net-user-net-localgroup-cli-beheer
title: Lokale accounts en groepen beheren met net user en net localgroup
category: windows
subcategory: Opdrachtprompt
description: Beheer lokale Windows-gebruikersaccounts, wachtwoorden en groepslidmaatschappen snel via de opdrachtprompt met net user en net localgroup.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, Accountbeheer]
tags: [net user, net localgroup, lokale gebruikers, administrators, opdrachtprompt, cmd, accountbeheer, wachtwoord wijzigen, local users, groepsbeheer, windows client]
wp: [B1-K1-W1, B1-K1-W3]
related: [lokale-gebruikers-groepen, cmd-basiscommandos-naslag, windows-cmd-sc-query-config-services-beheren, windows-client-smb-cache-klist-kerberos-vernieuwen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands & Support | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `net user` en `net localgroup` beheer je lokale gebruikersaccounts en groepen op een Windows 10- of Windows 11-werkstation zonder grafische tools zoals `lusrmgr.msc` te openen. Dit is vooral praktisch bij Windows Home-edities (waar `lusrmgr.msc` ontbreekt), bij remote beheer of tijdens snelle werkplekinstallaties.

## Belangrijkste opdrachten

De twee opdrachten werken direct op de lokale SAM-database (Security Accounts Manager) van de client. Alleen voor het opvragen van overzichten zijn standaardrechten voldoende; voor aanpassingen is een opdrachtprompt als administrator vereist.

| Opdracht | Functie | Rechten |
| --- | --- | --- |
| `net user` | Toont alle lokale gebruikersaccounts op het werkstation | Standaard |
| `net user <naam>` | Toont status, wachtwoordbeleid en groepen van een account | Standaard |
| `net user <naam> * /add` | Maakt een nieuw lokaal account aan en vraagt veilig om een wachtwoord | Administrator |
| `net user <naam> /active:no` | Schakelt een lokaal account tijdelijk uit zonder profiel te wissen | Administrator |
| `net localgroup` | Toont alle lokale beveiligingsgroepen op het werkstation | Standaard |
| `net localgroup <groep>` | Toont alle leden van de opgegeven lokale groep | Standaard |
| `net localgroup <groep> <naam> /add` | Voegt een gebruiker toe aan een lokale groep | Administrator |
| `net localgroup <groep> <naam> /delete` | Verwijdert een gebruiker uit een lokale groep | Administrator |

### Accounts en groepen veilig inspecteren

Controleer eerst welke lokale accounts bestaan en wie lid is van de groep `Administrators` voordat je wijzigingen doorvoert.

```cmd safe
net user
net user beheer_lokaal
net localgroup
net localgroup Administrators
```

### Account aanmaken, beheren en rechten toekennen

Gebruik bij het aanmaken of wijzigen van een wachtwoord altijd `*` in plaats van het wachtwoord zichtbaar op de opdrachtregel te typen. Zo blijft het wachtwoord buiten de opdrachtgeschiedenis en buiten beeld op het scherm.

```cmd change admin
net user stage01 * /add /fullname:"Stage Werkplek" /comment:"Tijdelijk lokaal account"
net localgroup Administrators stage01 /add
net user stage01 /active:no
net localgroup Administrators stage01 /delete
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe je met `net user` de eigenschappen en groepslidmaatschappen van een lokaal beheeraccount controleert.

```text output
C:\Windows\System32>net user beheer_lokaal
Gebruikersnaam                         beheer_lokaal
Volledige naam                         Lokaal Beheer
Opmerking                              Noodaccount werkstation
Account actief                         Ja
Account verloopt                       Nooit

Wachtwoord laatst ingesteld            01-12-2026 09:15:22
Wachtwoord verloopt                    Nooit
Wachtwoord kan worden gewijzigd        01-12-2026 09:15:22
Wachtwoord vereist                     Ja
Gebruiker kan wachtwoord wijzigen      Nee

Lidmaatschap van lokale groepen        *Administrators
Lidmaatschap van globale groepen       *None
De opdracht is voltooid.
```

## Veelvoorkomende fouten

- **Systeemfout 5 (Toegang geweigerd):** De opdrachtprompt is niet geopend als administrator. Start `cmd.exe` via rechtsklik met **Als administrator uitvoeren**.
- **Verkeerde groepsnaam op Nederlandstalige Windows:** De groep `Administrators` heet ook op een Nederlandse Windows `Administrators`, maar `Users` heet `Gebruikers` en `Remote Desktop Users` heet `Gebruikers van extern bureaublad`. Controleer de exacte naam eerst met `net localgroup`.
- **Spaties in namen niet tussen aanhalingstekens:** Groepsnamen met spaties moeten altijd tussen dubbele aanhalingstekens staan, bijvoorbeeld `net localgroup "Gebruikers van extern bureaublad" stage01 /add`.
- **Lokaal account verwarren met domeinaccount:** Zonder de schakeloptie `/domain` werkt `net user` uitsluitend op de lokale computer, niet op Active Directory.

## Controle achteraf

1. Voer `net user <naam>` uit en controleer of `Account actief` op `Ja` of `Nee` staat zoals bedoeld.
2. Controleer met `net localgroup Administrators` of alleen geautoriseerde accounts lid zijn van de beheerdersgroep.
3. Test een nieuw aangemaakt account door aan te melden op het werkstation en te verifiëren dat het juiste gebruikersprofiel wordt aangemaakt.
---
id: windows-cmd-sc-query-config-services-beheren
title: Windows-services inspecteren en configureren met sc.exe
category: windows
subcategory: Services en processen
description: Controleer servicestatussen, pas opstarttypes aan en los vastgelopen Windows-services op via de opdrachtregel met sc query, sc qc en sc config.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, Services]
tags: [sc.exe, sc query, sc config, sc qc, windows services, opstarttype, service beheer, opdrachtprompt, cmd, spooler, troubleshooting, service control manager]
wp: [B1-K1-W1, B1-K1-W3]
related: [services-processen-beheren, cmd-basiscommandos-naslag, windows-cmd-net-user-net-localgroup-cli-beheer, windows-client-onedrive-reset-opdrachtregel-herstel]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands & Support | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `sc.exe` (Service Control) communiceer je direct met de Windows Service Control Manager vanuit de opdrachtprompt. Je gebruikt dit hulpmiddel om snel de status, proces-ID, afhankelijkheden en het opstarttype van services zoals `Spooler` of `wuauserv` te controleren en te herstellen.

## Belangrijkste opdrachten

Elke Windows-service heeft een korte interne **servicenaam** (zoals `Spooler`) en een langere **weergavenaam** (zoals `Print Spooler`). De meeste `sc`-subopdrachten verwachten de korte interne servicenaam.

| Opdracht | Functie | Rechten |
| --- | --- | --- |
| `sc query <naam>` | Toont huidige status (`RUNNING`, `STOPPED`, `STOP_PENDING`) | Standaard |
| `sc queryex <naam>` | Toont uitgebreide status inclusief proces-ID (`PID`) | Standaard |
| `sc qc <naam>` | Toont configuratie: opstarttype, binaire pad en afhankelijkheden | Standaard |
| `sc getkeyname "<weergavenaam>"` | Zoekt de korte servicenaam bij een weergavenaam | Standaard |
| `sc start <naam>` | Start een gestopte service | Administrator |
| `sc stop <naam>` | Verstuurt een stopverzoek naar een actieve service | Administrator |
| `sc config <naam> start= auto` | Stelt opstarttype in (`auto`, `delayed-auto`, `demand`, `disabled`) | Administrator |

### Service en afhankelijkheden veilig inspecteren

Inspecteer eerst de actuele status en configuratie voordat je een service herstart of het opstarttype wijzigt. Met `sc queryex` achterhaal je direct het `PID` als een service vastloopt in `STOP_PENDING`.

```cmd safe
sc getkeyname "Print Spooler"
sc queryex Spooler
sc qc Spooler
sc query state= all | findstr /i "SERVICE_NAME STATE"
```

### Service herstarten en opstarttype aanpassen

Let op de verplichte spatie **achter** het `=`-teken bij `sc config` (dus `start= auto`, niet `start=auto`). Een vergeten spatie zorgt direct voor een syntaxisfout.

```cmd change admin
sc stop Spooler
sc config Spooler start= auto
sc start Spooler
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van de configuratie en het herstarten van de Print Spooler-service.

```text output
C:\Windows\System32>sc qc Spooler
[SC] QueryServiceConfig SUCCESS

SERVICE_NAME: Spooler
        TYPE               : 110  WIN32_OWN_PROCESS (interactive)
        START_TYPE         : 2   AUTO_START
        ERROR_CONTROL      : 1   NORMAL
        BINARY_PATH_NAME   : C:\WINDOWS\System32\spoolsv.exe
        LOAD_ORDER_GROUP   : SpoolerGroup
        TAG                : 0
        DISPLAY_NAME       : Print Spooler
        DEPENDENCIES       : RPCSS
                           : http
        SERVICE_START_NAME : LocalSystem

C:\Windows\System32>sc queryex Spooler

SERVICE_NAME: Spooler
        TYPE               : 110  WIN32_OWN_PROCESS (interactive)
        STATE              : 4  RUNNING
                                (STOPPABLE, NOT_PAUSABLE, IGNORES_SHUTDOWN)
        PID                : 3412
```

## Veelvoorkomende fouten

- **Geen spatie achter `start=`:** `sc config Spooler start=auto` werkt niet en toont de algemene helptekst. Gebruik altijd `start= auto`, `start= demand` of `start= disabled`.
- **`sc` gebruiken in PowerShell:** In Windows PowerShell is `sc` een alias voor `Set-Content`. Gebruik in PowerShell daarom altijd expliciet `sc.exe` (of schakel over naar `cmd.exe`).
- **Weergavenaam in plaats van servicenaam:** `sc query "Windows Update"` geeft fout `1060` (service bestaat niet). Gebruik `sc getkeyname "Windows Update"` om de echte naam (`wuauserv`) te vinden.
- **Service blijft hangen op `STOP_PENDING`:** Vraag het `PID` op met `sc queryex <naam>` en beëindig alleen na controle het vastgelopen proces met `taskkill /f /pid <PID>`.

## Controle achteraf

1. Controleer met `sc query <naam>` of `STATE` weer op `4  RUNNING` staat.
2. Controleer met `sc qc <naam>` of `START_TYPE` overeenkomt met de gewenste instelling (bijvoorbeeld `2   AUTO_START`).
3. Bekijk eventueel het Windows-logboek **Systeem** in Logboeken (`eventvwr.msc`) op waarschuwingen of fouten van de Service Control Manager.
---
id: windows-cmd-arp-nslookup-route-netwerkcheck
title: Netwerkproblemen op een client diagnosticeren met arp, nslookup en route
category: windows
subcategory: Netwerk op de client
description: Controleer MAC-adrestabellen, DNS-naamomzetting en de lokale routeringstabel van een Windows-werkstation met arp, nslookup en route print.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, Netwerken]
tags: [arp, nslookup, route print, netwerkdiagnose, dns, mac-adres, routeringstabel, default gateway, opdrachtprompt, cmd, tcp-ip, troubleshooting]
wp: [B1-K1-W1, B1-K1-W3]
related: [ipconfig-ip-configuratie, cmd-basiscommandos-naslag, windows-client-smb-cache-klist-kerberos-vernieuwen, windows-cmd-sc-query-config-services-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands & Support | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client wel een IP-adres heeft maar toch geen servers of websites bereikt, helpen `arp`, `route` en `nslookup` om gericht per netwerklaag de oorzaak te vinden. Je controleert respectievelijk de lokale laag-2-bereikbaarheid (MAC-adressen), de laag-3-routering (standaardgateway en subnetten) en de laag-7-naamomzetting (DNS).

## Overzicht van de drie hulpmiddelen

Werk bij netwerkstoringen altijd systematisch van lokaal naar extern: eerst ARP in het eigen subnet, daarna de routeringstabel en tot slot DNS-resolutie.

| Opdracht | Netwerklaag | Wat controleer je? | Rechten |
| --- | --- | --- | --- |
| `arp -a` | Laag 2 / 3 | Bekende IP-naar-MAC-koppelingen in het lokale subnet | Standaard |
| `arp -d *` | Laag 2 / 3 | Leegt de lokale ARP-cache bij verouderde MAC-gegevens | Administrator |
| `route print -4` | Laag 3 | IPv4-routeringstabel, standaardgateway (`0.0.0.0`) en metrische waarden | Standaard |
| `route delete <netwerk>` | Laag 3 | Verwijdert een foutieve of conflicterende statische route | Administrator |
| `nslookup <host>` | Laag 7 | Controleert naamomzetting via de ingestelde DNS-server | Standaard |
| `nslookup <host> <dns-ip>` | Laag 7 | Test dezelfde opzoeking direct tegen een alternatieve DNS-server | Standaard |

### ARP, routering en DNS veilig controleren

Voer deze leesopdrachten uit om zonder wijzigingen te zien of de gateway een geldig MAC-adres heeft, welke standaardroute actief is en of de DNS-server reageert.

```cmd safe
arp -a
route print -4
nslookup intranet.voorbeeld.local
nslookup www.microsoft.com 1.1.1.1
```

### Verouderde ARP-cache of foutieve route opschonen

Alleen wanneer je een verouderde ARP-vermelding (bijvoorbeeld na vervanging van een router of switch) of een foutieve statische route hebt vastgesteld, voer je herstelacties uit als administrator.

```cmd change admin
arp -d *
route delete 10.20.30.0
```

## Voorbeeld

In het voorbeeld hieronder controleer je de standaardroute (`0.0.0.0`) in de IPv4-routeringstabel en test je een interne DNS-opzoeking.

```text output
C:\Users\beheer>route print -4
===========================================================================
Actieve routes:
Netwerkadres             Netmasker          Gateway       Interface  Metriek
          0.0.0.0          0.0.0.0       192.168.10.1    192.168.10.42     25
     192.168.10.0    255.255.255.0         On-link       192.168.10.42    281
===========================================================================

C:\Users\beheer>nslookup dc01.school.local
Server:  dc01.school.local
Address:  192.168.10.10

Name:    dc01.school.local
Address:  192.168.10.10
```

## Veelvoorkomende fouten

- **Geen gateway in `arp -a`:** De client kan het lokale netwerksegment niet bereiken of heeft nog niet met de gateway gecommuniceerd. Ping eerst het IP-adres van de standaardgateway en draai daarna opnieuw `arp -a`.
- **Dubbele standaardgateway bij Wi-Fi en bekabeld netwerk:** In `route print -4` staan twee regels voor `0.0.0.0`. Verkeer kiest de interface met de laagste metriek; controleer of een VPN- of Wi-Fi-adapter onbedoeld voorrang krijgt.
- **`DNS request timed out` bij `nslookup`:** De ingestelde DNS-server is onbereikbaar of geblokkeerd door een firewall. Vergelijk de uitkomst met `nslookup <host> <alternatieve-dns>` om te bepalen of het probleem bij de DNS-server of bij de netwerkverbinding ligt.
- **Verkeerd resultaat door `hosts`-bestand negeren:** `nslookup` vraagt direct de DNS-server en slaat het lokale bestand `C:\Windows\System32\drivers\etc\hosts` over, terwijl browsers dat bestand wel gebruiken.

## Controle achteraf

1. Verifieer met `arp -a` dat het IP-adres van de standaardgateway een geldig `dynamic` MAC-adres heeft.
2. Controleer met `route print -4` dat er een juiste standaardroute (`0.0.0.0`) met correcte gateway actief is.
3. Bevestig met `nslookup <host>` dat zowel interne domeinnamen als externe domeinen correct worden omgezet naar het verwachte IP-adres.
---
id: windows-client-smb-cache-klist-kerberos-vernieuwen
title: SMB-sessies en Kerberos-tickets op een Windows-client vernieuwen
category: windows
subcategory: Netwerk op de client
description: Los toegangsproblemen bij netwerkshares en vernieuwde groepsrechten op door SMB-sessies te legen en Kerberos-tickets te verversen met net use en klist.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, Kerberos, SMB]
tags: [klist, klist purge, net use, smb, kerberos, tickets vernieuwen, netwerkshare, authenticatie, active directory, opdrachtprompt, toegang geweigerd, cache legen]
wp: [B1-K1-W1, B1-K1-W3]
related: [kerberos-ntlm-authenticatie-klist, ipconfig-ip-configuratie, windows-cmd-arp-nslookup-route-netwerkcheck, windows-cmd-net-user-net-localgroup-cli-beheer]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands & Support | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker op een domeingekoppelde Windows-client nieuwe maprechten in Active Directory krijgt of met een ander account verbinding wil maken met een netwerkshare, blijft Windows vaak een bestaande SMB-sessie en oude Kerberos-tickets hergebruiken. Met `net use` en `klist` beëindig je gecachte sessies en forceer je nieuwe authenticatie zonder direct het werkstation te herstarten.

## Wanneer gebruik je deze procedure?

Gebruik deze stappen bij meldingen zoals **Toegang geweigerd** na een recente rechtenwijziging, of bij **Systeemfout 1219** (meerdere verbindingen naar dezelfde server met verschillende gebruikersnamen zijn niet toegestaan).

| Opdracht | Effect | Rechten |
| --- | --- | --- |
| `net use` | Toont alle actieve netwerkstations en verborgen `IPC$`-sessies | Standaard |
| `klist` | Toont alle Kerberos-tickets (TGT en servicetickets zoals `cifs/`) | Standaard |
| `whoami /groups` | Toont welke beveiligingsgroepen in het huidige aanmeldticket staan | Standaard |
| `net use * /delete /y` | Verbreekt alle actieve SMB-verbindingen van de gebruiker | Standaard |
| `klist purge` | Verwijdert alle Kerberos-tickets van de huidige gebruikerssessie | Standaard |
| `klist -li 0x3e7 purge` | Verwijdert Kerberos-tickets van het computeraccount (`SYSTEM`) | Administrator |

### Stap 1: Huidige SMB-sessies en Kerberos-tickets bekijken

Controleer eerst welke netwerkverbindingen openstaan en welke Kerberos-tickets zijn uitgegeven voor de bestandsserver (`cifs/<servernaam>`).

```cmd safe
net use
klist
whoami /groups
```

### Stap 2: SMB-sessies sluiten en Kerberos-tickets vernieuwen

Sluit eerst alle open bestanden op netwerkshares. Verbreek daarna de SMB-sessies en wis de Kerberos-cache. Wil je ook de computeraccount-tickets vernieuwen (bijvoorbeeld voor machine-GPO's), voer dan de laatste opdracht als administrator uit.

```cmd change admin
net use * /delete /y
klist purge
klist -li 0x3e7 purge
gpupdate /force
```

Na het wissen vraagt Windows automatisch een nieuw TGT en een nieuw `cifs/`-serviceticket aan zodra je de netwerkshare opnieuw opent, bijvoorbeeld met `dir \\fs01.school.local\projecten`.

## Voorbeeld

Onderstaande uitvoer toont het legen van de SMB-verbindingen en het verwijderen van de Kerberos-tickets van de ingelogde gebruiker.

```text output
C:\Users\jansen>net use
Nieuwe verbindingen worden onthouden.

Status       Lokaal    Extern                    Netwerk
-------------------------------------------------------------------------------
OK           P:        \\fs01.school.local\projecten
                                                Microsoft Windows Network
OK                     \\fs01.school.local\IPC$ Microsoft Windows Network
De opdracht is voltooid.

C:\Users\jansen>net use * /delete /y
De opdracht is voltooid.

C:\Users\jansen>klist purge
Current LogonId is 0:0x8a4f2
        Deleting all tickets:
        Ticket(s) purged!
```

## Veelvoorkomende fouten

- **Alleen `klist purge` draaien zonder SMB-sessie te sluiten:** Zolang een bestaande `IPC$`- of shareverbinding openstaat, blijft Windows de oude sessie gebruiken en wordt geen nieuw `cifs/`-ticket opgehaald.
- **Lokaal beveiligingstoken blijft ongewijzigd:** Voor toegang tot externe shares werkt `klist purge` meestal direct, maar voor lokale rechten (zoals een nieuwe lokale beheerdersgroep via GPO) is alsnog afmelden en opnieuw aanmelden nodig om het lokale Windows-token te vernieuwen.
- **Open bestanden op een netwerkschijf:** `net use * /delete /y` kan een melding geven dat bestanden nog in gebruik zijn. Sluit eerst Verkenner-vensters en Office-documenten die op de share staan.
- **Verbinding op IP-adres gebruikt NTLM:** Kerberos werkt alleen met een geldige domeinnaam (`\\fs01.school.local\share`). Verbinden op IP-adres valt terug op NTLM en gebruikt geen Kerberos-tickets.

## Controle achteraf

1. Open de netwerkshare opnieuw via FQDN (`\\server.domein.local\share`) en controleer of lezen en schrijven volgens de nieuwe rechten werken.
2. Draai opnieuw `klist` en verifieer dat er een nieuw `krbtgt`-ticket en een nieuw `cifs/<server>`-ticket met actuele begintijd aanwezig zijn.
3. Controleer met `net use` of de verwachte netwerkverbinding met status `OK` is hersteld.
---
id: windows-client-onedrive-reset-opdrachtregel-herstel
title: OneDrive-synchronisatie op Windows herstellen via de opdrachtregel
category: windows
subcategory: Opdrachtprompt
description: Herstel een vastgelopen of niet-synchroniserende OneDrive-client op Windows 10 en 11 via een gecontroleerde reset vanaf de opdrachtregel zonder lokaal dataverlies.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, OneDrive]
tags: [onedrive, onedrive reset, synchronisatie, cloudopslag, opdrachtprompt, cmd, client herstel, troubleshooting, microsoft 365, werkplekbeheer, sync probleem]
wp: [B1-K1-W1, B1-K1-W3]
related: [cmd-basiscommandos-naslag, services-processen-beheren, windows-cmd-sc-query-config-services-beheren, windows-client-smb-cache-klist-kerberos-vernieuwen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands & Support | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer de OneDrive-synchronisatieclient op Windows blijft hangen op **Wijzigingen verwerken**, bestanden niet meer uploadt of geen pictogram in het systeemvak toont, herstel je de client snel met een opdrachtregelreset (`OneDrive.exe /reset`). De reset wist de lokale synchronisatiedatabase en bouwt deze opnieuw op, zonder dat lokale bestanden of cloudbestanden worden verwijderd.

## Installatielocaties en opties

Afhankelijk van hoe OneDrive op het werkstation is geïnstalleerd (per gebruiker of per machine voor alle gebruikers), staat `OneDrive.exe` in een andere map. Controleer eerst welk pad aanwezig is.

| Pad of opdracht | Situatie / functie |
| --- | --- |
| `%localappdata%\Microsoft\OneDrive\OneDrive.exe` | Standaardlocatie bij installatie per gebruiker |
| `C:\Program Files\Microsoft OneDrive\OneDrive.exe` | Installatie per computer (64-bits Windows) |
| `C:\Program Files (x86)\Microsoft OneDrive\OneDrive.exe` | Oudere 32-bits installatie per computer |
| `OneDrive.exe /reset` | Stopt OneDrive, reset de lokale sync-cache en start herindexering |
| `OneDrive.exe /background` | Start de OneDrive-client handmatig op de achtergrond |

### Stap 1: Actieve processen en installatiepad controleren

Controleer eerst of `OneDrive.exe` draait en op welk pad het uitvoerbare bestand op dit werkstation staat.

```cmd safe
tasklist /fi "imagename eq OneDrive.exe"
if exist "%localappdata%\Microsoft\OneDrive\OneDrive.exe" echo Per-user gevonden
if exist "C:\Program Files\Microsoft OneDrive\OneDrive.exe" echo Program Files gevonden
if exist "C:\Program Files (x86)\Microsoft OneDrive\OneDrive.exe" echo Program Files (x86) gevonden
```

### Stap 2: OneDrive resetten en opnieuw starten

Voer de reset uit in het gebruikersaccount waar het probleem optreedt (niet onder een ander beheeraccount). Gebruik het pad dat in stap 1 is gevonden. Wacht daarna 1 tot 2 minuten; verschijnt het OneDrive-wolkje niet vanzelf terug in het systeemvak, start OneDrive dan handmatig met de tweede regel.

```cmd change
"C:\Program Files\Microsoft OneDrive\OneDrive.exe" /reset
"C:\Program Files\Microsoft OneDrive\OneDrive.exe" /background
```

Gebruik bij een per-user installatie hetzelfde principe met `%localappdata%\Microsoft\OneDrive\OneDrive.exe /reset`:

```cmd change
"%localappdata%\Microsoft\OneDrive\OneDrive.exe" /reset
"%localappdata%\Microsoft\OneDrive\OneDrive.exe" /background
```

## Voorbeeld

Onderstaande uitvoer toont de controle van het draaiende OneDrive-proces en het opzoeken van het juiste uitvoerbare bestand voordat de reset wordt uitgevoerd.

```text output
C:\Users\student>tasklist /fi "imagename eq OneDrive.exe"

Image Name                     PID Session Name        Session#    Mem Usage
========================= ======== ================ =========== ============
OneDrive.exe                  8244 Console                    1    142.316 K

C:\Users\student>if exist "C:\Program Files\Microsoft OneDrive\OneDrive.exe" echo Program Files gevonden
Program Files gevonden

C:\Users\student>"C:\Program Files\Microsoft OneDrive\OneDrive.exe" /reset
```

## Veelvoorkomende fouten

- **Reset uitgevoerd onder verkeerd gebruikersaccount:** Als je de opdrachtprompt start als een andere administrator (bijvoorbeeld een los admin-account), reset je OneDrive voor dat admin-profiel in plaats van voor de gebruiker. Voer de reset altijd uit in de sessie van de gebruiker zelf.
- **Melding dat Windows het bestand niet kan vinden:** Het pad wijkt af tussen per-user (`%localappdata%`) en per-machine (`C:\Program Files\Microsoft OneDrive`). Controleer het exacte pad eerst met `if exist`.
- **Direct opnieuw resetten tijdens herindexeren:** Na een reset vergelijkt OneDrive alle lokale en online bestanden opnieuw. Bij grote mappen kan dit enkele minuten duren; onderbreek dit proces niet onnodig.
- **Lokale bestandsconflicten of ongeldige tekens:** Als één specifiek bestand de synchronisatie blokkeert (bijvoorbeeld door een open Office-bestand of verboden tekens in de bestandsnaam), blijft na de reset een duidelijke foutmelding op dat bestand zichtbaar.

## Controle achteraf

1. Controleer met `tasklist /fi "imagename eq OneDrive.exe"` of het proces opnieuw actief is.
2. Klik op het OneDrive-pictogram in het systeemvak en controleer of de status verandert naar **Uw bestanden zijn gesynchroniseerd**.
3. Maak een klein testbestand aan in de OneDrive-map en verifieer in OneDrive voor het web dat het bestand binnen enkele seconden verschijnt.
