---
id: standaardwachtwoorden-apparaten-opsporen
title: Standaardwachtwoorden op netwerkapparaten opsporen en vervangen
category: security
subcategory: netwerk- en apparaatbeveiliging
description: Fabriekswachtwoorden op camera's, printers en appliances vinden en vervangen door unieke, beheerde wachtwoorden.
kind: procedure
platform: Netwerkapparaten, Linux en Windows met Nmap
difficulty: gemiddeld
tech: [Security, Nmap, SNMP, Netwerk]
tags: [standaardwachtwoord, fabriekswachtwoord, default credentials, camera, printer, hardening]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Camera's, printers, UPS'en, NAS-systemen en beheerkaarten komen vaak binnen met een bekende standaardaanmelding. Wie het netwerk bereikt, kan zo'n apparaat overnemen. Je spoort deze apparaten op en geeft ze elk een eigen wachtwoord.

## Voorbereiding

Scan alleen netwerken waarvoor je schriftelijk toestemming hebt. Geautomatiseerde inlogpogingen kunnen accounts blokkeren of eenvoudige apparaten laten vastlopen, dus test eerst op één exemplaar.

## Apparaten vinden

```bash
nmap -sn 192.168.10.0/24
nmap -sV -p 22,23,80,443,8080,8443 192.168.10.0/24
nmap -p 80,443,8080 --script http-default-accounts 192.168.10.25
sudo nmap -sU -p 161 --script snmp-info 192.168.10.25
```

Het script `http-default-accounts` herkent alleen een beperkte set webinterfaces. Geen treffer betekent dus niet dat het wachtwoord veranderd is. Controleer de overige apparaten handmatig aan de hand van de handleiding.

## Vervangen

| Onderdeel | Actie |
|---|---|
| Beheeraccount | Uniek lang wachtwoord, opgeslagen in de wachtwoordkluis |
| Extra fabrieksaccounts | Uitschakelen of het wachtwoord wijzigen |
| SNMP | Community `public` en `private` vervangen, liefst SNMPv3 |
| Telnet en HTTP | Uitschakelen als SSH en HTTPS beschikbaar zijn |
| Beheerinterface | Alleen bereikbaar vanuit het beheernetwerk |

Noteer in de inventaris per apparaat: hostnaam, IP-adres, model, firmwareversie, eigenaar en de verwijzing naar de kluisregel. Zet het wachtwoord zelf nooit in de inventaris.

## Structureel voorkomen

- Neem het wijzigen van de standaardaanmelding op in de opleverchecklist.
- Herhaal de controle na een fabrieksreset of vervanging, want dan komt de standaardwaarde terug.
- Plan elk kwartaal een nieuwe scan en vergelijk die met de inventaris.

## Controle achteraf

Probeer op een steekproef met de fabriekswaarde in te loggen: dit moet mislukken. Controleer of het nieuwe wachtwoord uit de kluis werkt, of Telnet niet meer antwoordt en of SNMP niet meer reageert op `public`.

---
id: remote-supporttools-misbruik-detecteren
title: Misbruik van remote-supporttools voorkomen en detecteren
category: security
subcategory: detectie en monitoring
description: Hoe aanvallers AnyDesk, TeamViewer en vergelijkbare tools gebruiken en hoe je ongeautoriseerd gebruik blokkeert.
kind: procedure
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Security, Windows, PowerShell, AppLocker]
tags: [anydesk, teamviewer, remote support, quick assist, helpdeskfraude, rmm]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers gebruiken legitieme hulpsoftware omdat die ondertekend is en vaak niet door antivirus wordt tegengehouden. Een bekend patroon: iemand belt als zogenaamde helpdesk en laat de gebruiker de tool starten. Na een inbraak wordt zo'n tool ook als achterdeur geïnstalleerd. Jij legt vast welk hulpmiddel mag en signaleert de rest.

## Opsporen

```powershell
Get-Process | Where-Object ProcessName -match 'anydesk|teamviewer|rustdesk|screenconnect|quickassist'
Get-CimInstance Win32_Service |
  Where-Object PathName -match 'anydesk|teamviewer|rustdesk|screenconnect' |
  Select-Object Name, State, StartMode, PathName
Get-WinEvent -FilterHashtable @{LogName='System'; Id=7045} -MaxEvents 50 |
  Format-List TimeCreated, Message
```

Event 7045 meldt een nieuw geïnstalleerde service. Draagbare versies installeren niets, dus zoek in EDR- of Sysmon-logs ook naar processen vanuit `Downloads`, `AppData` en `Temp`.

## Sporen van verbindingen

| Tool | Logbestand |
|---|---|
| AnyDesk (geïnstalleerd) | `%PROGRAMDATA%\AnyDesk\connection_trace.txt` en `ad_svc.trace` |
| AnyDesk (draagbaar) | `%APPDATA%\AnyDesk\ad.trace` |
| TeamViewer | `Connections_incoming.txt` in de installatiemap |

Kopieer deze bestanden als bewijs voordat je de software verwijdert.

## Blokkeren

1. Kies één goedgekeurde tool en beschrijf wie een sessie mag starten.
2. Blokkeer de overige met AppLocker of App Control for Business, op uitgever en niet alleen op bestandsnaam. Draai eerst in auditmodus. AppLocker vereist de service Application Identity.
3. Blokkeer de domeinen van niet-toegestane diensten in DNS-filter of proxy.
4. Verwijder lokale beheerrechten van gewone gebruikers.
5. Spreek af dat de helpdesk nooit ongevraagd belt om software te installeren, en geef gebruikers een nummer om terug te bellen.

## Reageren op een treffer

Isoleer het apparaat, bepaal wie de sessie opende, controleer welke bestanden zijn overgezet en wijzig de wachtwoorden die tijdens de sessie zijn gebruikt.

## Controle achteraf

Start op een testapparaat een niet-toegestane tool: die moet geblokkeerd worden en in het AppLocker-log verschijnen (event 8004 in het log EXE and DLL). Controleer ook of de goedgekeurde tool nog werkt.

---
id: wmi-persistentie-event-subscriptions
title: WMI-persistentie via event subscriptions opsporen
category: security
subcategory: incidentrespons
description: Hoe aanvallers WMI-filters en consumers gebruiken om terug te komen en hoe je ze opvraagt en verwijdert.
kind: procedure
platform: Windows 10/11 en Windows Server
difficulty: gevorderd
tech: [Security, WMI, PowerShell, Sysmon]
tags: [wmi, persistentie, event subscription, eventfilter, eventconsumer, incidentrespons]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn - WMI | https://learn.microsoft.com/en-us/windows/win32/wmisdk/wmi-start-page | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een permanente WMI-subscription voert Windows automatisch een actie uit bij een gebeurtenis, bijvoorbeeld na het opstarten. Dit staat niet in Opstarten of Taakplanner. Een subscription bestaat uit drie delen.

| Klasse | Rol |
|---|---|
| `__EventFilter` | De voorwaarde, als WQL-query |
| `__EventConsumer` | De actie, vooral `CommandLineEventConsumer` of `ActiveScriptEventConsumer` |
| `__FilterToConsumerBinding` | Koppelt filter en actie |

## Opvragen

Voer uit in een verhoogde PowerShell-sessie.

```powershell
$ns = 'root\subscription'
Get-CimInstance -Namespace $ns -ClassName __EventFilter | Format-List Name, Query, EventNamespace
Get-CimInstance -Namespace $ns -ClassName __EventConsumer | Format-List *
Get-CimInstance -Namespace $ns -ClassName __FilterToConsumerBinding | Format-List Filter, Consumer
```

`SCM Event Log Filter` met `SCM Event Log Consumer` is normaal aanwezig. Ook beheersoftware van hardwareleveranciers kan subscriptions maken. Verdacht zijn aanroepen van PowerShell met gecodeerde opdrachten, scripts in `Temp` of `ProgramData` en willekeurige namen.

## Logbronnen

- Log `Microsoft-Windows-WMI-Activity/Operational`, event 5861: registratie van een permanente consumer.
- Sysmon event 19, 20 en 21: filter, consumer en binding, als de Sysmon-configuratie deze registreert.

## Verwijderen

Leg eerst de uitvoer vast en bewaar het aangeroepen script als bewijs. Waarschuwing: de volgende opdrachten verwijderen objecten definitief. Vervang `Verdacht` door de gevonden namen en controleer eerst de selectie zonder `Remove-CimInstance`.

```powershell
Get-CimInstance -Namespace $ns -ClassName __FilterToConsumerBinding |
  Where-Object { $_.Filter.Name -eq 'Verdacht' } | Remove-CimInstance
Get-CimInstance -Namespace $ns -ClassName CommandLineEventConsumer -Filter "Name='Verdacht'" |
  Remove-CimInstance
Get-CimInstance -Namespace $ns -ClassName __EventFilter -Filter "Name='Verdacht'" |
  Remove-CimInstance
```

Bij een scriptconsumer gebruik je de klasse `ActiveScriptEventConsumer`. De naam van filter en consumer kan verschillen.

## Controle achteraf

Draai de drie opvragingen opnieuw, herstart het systeem en controleer nogmaals. Komt de subscription terug, dan is er een tweede persistentiemechanisme. Onderzoek ook andere systemen op dezelfde namen en opdrachtregels.

---
id: dll-hijacking-zoekvolgorde
title: DLL-hijacking en de DLL-zoekvolgorde in Windows
category: security
subcategory: endpointbeveiliging
description: Hoe een kwaadaardige DLL via schrijfbare mappen wordt geladen en hoe je dat voorkomt.
kind: concept
platform: Windows 10/11 en Windows Server
difficulty: gevorderd
tech: [Security, Windows, Process Monitor, Sysmon]
tags: [dll hijacking, zoekvolgorde, path, process monitor, schrijfrechten, safedllsearchmode]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Microsoft Learn - Dynamic-link library search order | https://learn.microsoft.com/en-us/windows/win32/dlls/dynamic-link-library-search-order | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een programma dat een DLL zonder volledig pad laadt, laat Windows ernaar zoeken. Kan een gebruiker een bestand zetten in een map die eerder wordt doorzocht dan de echte locatie, dan draait zijn code met de rechten van dat programma. Bij een service die als SYSTEM draait leidt dat tot rechtenverhoging.

## Zoekvolgorde

Voor gewone desktopprogramma's met SafeDllSearchMode aan (standaard) geldt, vereenvoudigd:

1. Speciale gevallen, zoals al geladen modules en KnownDLLs.
2. De map van het programma.
3. `C:\Windows\System32`.
4. De 16-bits systeemmap.
5. `C:\Windows`.
6. De huidige werkmap.
7. De mappen in `PATH`.

Programma's kunnen deze volgorde zelf aanpassen.

## Zwakke plekken vinden

Filter in Process Monitor op `Result` is `NAME NOT FOUND` en `Path` ends with `.dll`. Zo zie je waar een programma vergeefs zoekt. Controleer daarna wie in die map mag schrijven. Voor de systeembrede PATH:

```powershell
[Environment]::GetEnvironmentVariable('Path','Machine') -split ';' |
  Where-Object { $_ -and (Test-Path $_) } |
  ForEach-Object { icacls $_ }
```

Let op `(W)`, `(M)` of `(F)` voor `Users`, `Authenticated Users` of `Everyone` (in een Nederlandse Windows vertaald).

## Voorkomen

| Maatregel | Effect |
|---|---|
| Installeren onder `C:\Program Files` | Gewone gebruikers kunnen niet in de programmamap schrijven |
| Schrijfrechten op PATH-mappen en servicemappen verwijderen | Geen plek voor een valse DLL |
| App Control for Business met DLL-controle | Onbekende DLL's laden niet |
| Ontwikkelaars: `SetDefaultDllDirectories` of volledig pad | Onveilige mappen worden niet doorzocht |
| Leveranciersupdates installeren | Bekende hijacks worden opgelost |

Sysmon event 7 registreert geladen modules. Het staat standaard uit en geeft veel ruis, dus filter op niet-ondertekende DLL's in gebruikersmappen. Controleer een verdacht bestand met `Get-AuthenticodeSignature`.

## Controle achteraf

Herhaal de rechtencontrole en test met een gewoon account of je in de aangepaste map geen bestand meer kunt maken. Controleer of de applicatie en de service nog normaal starten.

---
id: netwerkshares-te-ruime-rechten-opsporen
title: Netwerkshares met te ruime rechten opsporen en rechtzetten
category: security
subcategory: identiteit en toegang
description: Shares met Everyone- of Authenticated Users-rechten vinden en terugbrengen naar need-to-know.
kind: procedure
platform: Windows Server 2016+
difficulty: gemiddeld
tech: [Windows Server, SMB, NTFS, PowerShell]
tags: [share, rechten, everyone, authenticated users, ntfs, need to know]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Learn - SMB | https://learn.microsoft.com/en-us/windows-server/storage/file-server/file-server-smb-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Brede groepen op shares geven iedere gebruiker, en dus ook malware onder dat account, toegang tot gegevens die niet nodig zijn. De effectieve toegang is de beperkste combinatie van share- en NTFS-rechten, dus controleer beide.

## Inventariseren

```powershell
Get-SmbShare -Special $false | Get-SmbShareAccess |
  Format-Table Name, AccountName, AccessControlType, AccessRight
```

Controleer de NTFS-rechten op SID, zodat de taal van Windows geen rol speelt. De SID's staan voor Everyone, Authenticated Users en de lokale groep Users; een SID eindigend op `-513` is Domain Users.

```powershell
$breed = 'S-1-1-0','S-1-5-11','S-1-5-32-545'
Get-ChildItem D:\Data -Directory -Recurse -Depth 2 | ForEach-Object {
  $map = $_.FullName
  (Get-Acl $map).GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier]) |
    Where-Object { $_.IdentityReference.Value -in $breed -or $_.IdentityReference.Value -like '*-513' } |
    Select-Object @{n='Map';e={$map}}, IdentityReference, FileSystemRights, IsInherited
}
```

## Rechtzetten

1. Bepaal met de data-eigenaar wie lezen of wijzigen nodig heeft.
2. Maak groepen volgens AGDLP en vul ze voordat je iets intrekt.
3. Maak een back-up van de rechten.

```powershell
icacls D:\Data\Financien /save C:\Beheer\financien-acl.txt /t
Grant-SmbShareAccess -Name Financien -AccountName 'DOMEIN\DL-Financien-RW' -AccessRight Change -Force
Revoke-SmbShareAccess -Name Financien -AccountName 'Everyone' -Force
icacls D:\Data\Financien /grant "DOMEIN\DL-Financien-RW:(OI)(CI)M"
icacls D:\Data\Financien /inheritance:d
icacls D:\Data\Financien /remove:g *S-1-1-0 *S-1-5-11 *S-1-5-32-545
```

Herhaal het intrekken voor andere brede groepen, zoals Authenticated Users op de share of Domain Users. `/remove:g` verwijdert geen overgeërfde regels. Daarom zet je eerst de overerving om in expliciete regels. Controleer of beheerders en SYSTEM volledige toegang houden. Terugzetten doe je met `icacls D:\Data /restore C:\Beheer\financien-acl.txt`. Submappen met eigen expliciete regels pas je apart aan.

## Controle achteraf

Meld opnieuw aan met een testgebruiker uit de groep en een zonder lidmaatschap. De eerste kan werken, de tweede krijgt toegang geweigerd. Draai de inventarisatie nogmaals en leg de eigenaar en de volgende controledatum vast.

---
id: geheimen-in-bestanden-fileshares-opsporen
title: Wachtwoorden en geheimen in bestanden op fileshares opsporen
category: security
subcategory: identiteit en toegang
description: Zoeken naar wachtwoordlijsten, scripts en configuratiebestanden met geheimen en ze veilig opruimen.
kind: procedure
platform: Windows met PowerShell
difficulty: gemiddeld
tech: [PowerShell, SMB, Security]
tags: [geheimen, wachtwoordlijst, fileshare, select-string, credentials, opruimen]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Microsoft Learn - Select-String | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/select-string | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een inbraak zoeken aanvallers op shares naar wachtwoorden in spreadsheets, scripts en configuratiebestanden. Jij zoekt eerder en ruimt op. Regel vooraf toestemming: je kunt persoonsgegevens tegenkomen.

## Zoeken op bestandsnaam

```powershell
Get-ChildItem \\fs01\Data -Recurse -File -ErrorAction SilentlyContinue |
  Where-Object Name -match 'wachtwoord|password|credential|inlog|\.kdbx$|\.pfx$|\.pem$|\.ppk$|^id_rsa$|^unattend\.xml$' |
  Select-Object FullName, LastWriteTime, Length
```

## Zoeken in tekstbestanden

```powershell
$ext = '.ps1','.bat','.cmd','.vbs','.txt','.ini','.config','.xml','.json','.yml','.env'
$patroon = 'password\s*[=:]','wachtwoord\s*[=:]','pwd\s*=','-AsPlainText','BEGIN .*PRIVATE KEY','cpassword'
Get-ChildItem \\fs01\Data -Recurse -File -ErrorAction SilentlyContinue |
  Where-Object { $_.Extension -in $ext } |
  Select-String -Pattern $patroon |
  Select-Object Path, LineNumber, Pattern |
  Export-Csv C:\Beheer\treffers.csv -NoTypeInformation
```

De uitvoer bevat bewust niet de gevonden regel, anders maak je zelf een wachtwoordlijst. Beveilig het rapport toch. `Select-String` leest Word- en Excel-bestanden niet inhoudelijk; beoordeel die op naam of met een tool voor gegevensclassificatie. Doorzoek ook SYSVOL: `cpassword` wijst op oude Group Policy Preferences met een ontsleutelbaar wachtwoord.

## Opruimen

1. Bepaal per treffer de eigenaar.
2. Wijzig eerst het wachtwoord of trek de sleutel in. Oude kopieën staan nog in back-ups en schaduwkopieën.
3. Verplaats het geheim naar een wachtwoordkluis of gMSA.
4. Pas het script aan zodat het de kluis gebruikt en test het.
5. Verplaats het oude bestand naar een afgeschermde quarantainemap. Verwijder het pas na akkoord van de eigenaar, want dat is definitief.

Controleer in aanmeldlogs of het gelekte account onverwacht is gebruikt.

## Controle achteraf

Draai beide zoekopdrachten opnieuw en beoordeel de resterende treffers. Controleer of het oude wachtwoord niet meer werkt, of geplande taken en services nog draaien en of gewone gebruikers niet bij de quarantaine en het rapport kunnen.

---
id: bluetooth-nfc-risicos
title: Bluetooth- en NFC-risico's op zakelijke apparaten
category: security
subcategory: netwerk- en apparaatbeveiliging
description: Bekende aanvalstypen via Bluetooth en NFC en praktische instellingen om ze te beperken.
kind: reference
platform: Windows, Android en iOS
difficulty: beginner
tech: [Security, Bluetooth, NFC, Intune]
tags: [bluetooth, nfc, bluesnarfing, koppelen, relay, mobiele beveiliging]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bluetooth en NFC werken op korte afstand, maar zijn niet vanzelf veilig. Met deze tabel schat je risico's in en kies je instellingen voor zakelijke apparaten.

## Aanvalstypen

| Aanval | Wat gebeurt er | Beperken |
|---|---|---|
| Bluejacking | Ongevraagde berichten naar vindbare apparaten | Niet vindbaar zijn |
| Bluesnarfing | Gegevens uitlezen via een zwakke implementatie | Updates installeren |
| Bluebugging | Functies van een apparaat op afstand bedienen | Updates, oude apparaten vervangen |
| BlueBorne, KNOB, BIAS | Kwetsbaarheden in stack of protocol | Patches voor besturingssysteem en firmware |
| Kwaadwillig koppelen | Onbekend apparaat doet zich voor als headset of toetsenbord | Alleen koppelen na controle |
| NFC-relay | Signaal van pas of telefoon wordt doorgestuurd | Ontgrendelen vereisen, afschermhoesje voor passen |
| Gemanipuleerde NFC-tag | Tag opent een kwaadaardige link | Adres controleren voor openen |

## Instellingen

- Zet Bluetooth en NFC uit waar de functie niet nodig is.
- Verwijder oude koppelingen van geleende apparaten en huurauto's.
- Accepteer nooit een koppelverzoek dat je niet zelf begon. Vergelijk de getoonde code. Koppelen zonder code (Just Works) beschermt niet tegen iemand die ertussen zit.
- Beperk op iOS AirDrop tot contacten of zet ontvangen uit.
- Vereis een schermvergrendeling voor mobiel betalen en toegangspassen.

## Centraal beheer

Met Intune of een ander MDM-systeem kun je Bluetooth en NFC beperken; de mogelijkheden verschillen per platform en beheermodus. Voor Windows bestaan in de Policy CSP onder meer `Bluetooth/AllowDiscoverableMode` en `Bluetooth/ServicesAllowedList`. Test de laatste goed: een te strakke lijst blokkeert ook muizen en headsets.

Overzicht van Bluetooth-apparaten op een Windows-pc:

```powershell
Get-PnpDevice -Class Bluetooth | Format-Table FriendlyName, Status
```

## Verlies en melding

Spreek af dat gebruikers vreemde koppelverzoeken en verloren apparaten of passen direct melden, zodat je de pas kunt blokkeren of het apparaat op afstand kunt wissen.

## Controle achteraf

Controleer op een testapparaat of het beleid is toegepast, of de pc niet vindbaar is vanaf een tweede apparaat en of toegestane randapparatuur nog werkt. Controleer in het MDM-overzicht welke apparaten niet voldoen.

---
id: edge-apparaten-vpn-firewall-doelwit
title: VPN-gateways en firewalls als doelwit: snel patchen en monitoren
category: security
subcategory: kwetsbaarheidsbeheer
description: Waarom internetgerichte apparaten vaak eerst worden aangevallen en hoe je ze bewaakt en bijwerkt.
kind: procedure
platform: VPN-gateways en firewalls
difficulty: gemiddeld
tech: [Security, VPN, Firewall, Syslog]
tags: [edge apparaat, vpn gateway, firewall, patchen, kev, monitoring]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: CISA Known Exploited Vulnerabilities | https://www.cisa.gov/known-exploited-vulnerabilities-catalog | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VPN-gateways en firewalls zijn vanaf internet bereikbaar, hebben vergaande rechten in het netwerk en draaien meestal geen EDR. Kwetsbaarheden erin worden daarom vaak binnen korte tijd misbruikt. Dit vraagt een sneller patchproces dan voor gewone servers.

## Voorbereiden

- Houd per apparaat model, softwareversie, einde ondersteuning, eigenaar en publieke adressen bij.
- Abonneer op de beveiligingsmeldingen van de leverancier en het NCSC.
- Controleer of een CVE in de CISA-catalogus van actief misbruikte kwetsbaarheden staat.
- Leg een spoedwijziging vooraf vast, met uitvalvenster en terugvalplan.

## Aanvalsoppervlak beperken

Zet webbeheer en SSH niet open naar internet en schakel ongebruikte functies uit, zoals een niet gebruikt SSL-VPN-portaal. Test van buiten het eigen netwerk, alleen op je eigen adressen:

```bash
nmap -Pn -p 22,23,80,443,4443,8443 <publiek-ip>
```

## Patchen bij een kritieke melding

1. Bepaal of jouw versie en configuratie kwetsbaar zijn.
2. Pas direct de tijdelijke maatregel van de leverancier toe als patchen niet meteen kan.
3. Maak een configuratieback-up en bewaar logs buiten het apparaat.
4. Voer de controles op misbruik uit die de leverancier beschrijft.
5. Werk bij, bij een cluster eerst de standby.

Een patch sluit het lek, maar verwijdert geen aanvaller die al binnen is. Bij tekenen van misbruik: isoleren, volgens leveranciersadvies opnieuw installeren en wachtwoorden, sleutels, certificaten en sessies vervangen.

## Bewaken

| Signaal | Waarom verdacht |
|---|---|
| Nieuw beheeraccount of gewijzigde regel zonder wijziging | Mogelijke persistentie |
| Beheeraanmelding vanaf onbekend adres | Gestolen gegevens |
| VPN-aanmeldingen uit ongebruikelijke landen | Accountmisbruik |
| Onverwachte herstart of ontbrekende logs | Uitbuiting of wissen van sporen |
| Verbindingen die het apparaat zelf opzet | Mogelijke aansturing van buiten |

Stuur logs via syslog naar een centrale server en vergelijk de configuratie periodiek met de goedgekeurde versie. Dwing MFA af op VPN-toegang.

## Controle achteraf

Controleer de softwareversie op alle clusterleden, test VPN en belangrijke verkeersstromen, herhaal de externe scan en controleer of nieuwe logregels centraal binnenkomen. Leg vast hoeveel tijd er tussen melding en patch zat.

---
id: tor-anonimiseringsverkeer-herkennen
title: Tor- en anonimiseringsverkeer in het bedrijfsnetwerk herkennen
category: security
subcategory: detectie en monitoring
description: Hoe Tor werkt, waarom het intern een risicosignaal is en hoe je het met lijsten en logs opspoort.
kind: procedure
platform: Firewall-, proxy- en DNS-logs
difficulty: gemiddeld
tech: [Security, Tor, PowerShell, SIEM]
tags: [tor, anonimisering, onion, exit node, firewalllog, detectie]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Tor Project | https://www.torproject.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tor stuurt verkeer versleuteld via meestal drie relays: guard, middle en exit. Zo is niet eenvoudig te zien wie met wie praat. Op een bedrijfsapparaat kan dat wijzen op omzeilen van filtering, malware die haar server aanstuurt of datadiefstal. Het is een signaal om te onderzoeken, geen bewijs.

## Welke lijst gebruik je

| Richting | Lijst |
|---|---|
| Intern naar Tor (gebruiker of malware) | Alle actieve relays, via Onionoo |
| Van Tor naar jouw diensten | Exit-adressen: `https://check.torproject.org/torbulkexitlist` |

Een exitlijst is dus niet geschikt om interne Tor-gebruikers te vinden: zij verbinden met een guard of bridge.

## Logs vergelijken

Het voorbeeld gaat uit van een CSV-export van de firewall met de kolom `DestinationIP`.

```powershell
$url = 'https://onionoo.torproject.org/details?type=relay&running=true&fields=or_addresses'
$relays = (Invoke-RestMethod $url).relays.or_addresses |
  ForEach-Object { ($_ -replace ':\d+$','').Trim('[',']') }
$set = [System.Collections.Generic.HashSet[string]]::new([string[]]$relays)
Import-Csv .\firewall.csv | Where-Object { $set.Contains($_.DestinationIP) }
```

Gebruik een lijst van ongeveer hetzelfde moment als de logs: relays wisselen.

## Aanvullende sporen

- DNS-vragen naar namen op `.onion`: die horen niet in gewone DNS.
- Processen met de naam `tor.exe` of een lokale luisterpoort 9050 of 9150.
- Poorten 9001 en 9030, al gebruikt Tor ook vaak 443.

```powershell
Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 9050,9150 |
  Select-Object LocalAddress, LocalPort, OwningProcess
```

Bridges en technieken zoals obfs4 en Snowflake staan niet in de relaylijst. Combineer netwerkdetectie daarom met applicatiebeheer op de endpoints.

## Opvolgen

Controleer welk proces en welke gebruiker de verbinding maakten en of er veel data is verstuurd. Is het proces onbekend, isoleer dan het apparaat. Leg in het beleid vast of en voor wie Tor is toegestaan, bijvoorbeeld voor onderzoek op een apart netwerk.

## Controle achteraf

Test de detectieregel met een bekend relayadres in een kopie van het logbestand: die regel moet verschijnen. Controleer of de lijst automatisch wordt ververst en of een eventuele blokkade geen legitiem verkeer raakt.

---
id: cloud-iam-overbodige-rechten-opruimen
title: Least privilege in cloud-IAM: overbodige rechten opsporen en opruimen
category: security
subcategory: cloud en Microsoft 365
description: Te ruime rollen en ongebruikte rechten in Azure en AWS vinden en vervangen door beperktere rollen.
kind: procedure
platform: Microsoft Azure en AWS
difficulty: gevorderd
tech: [Azure, AWS, IAM, RBAC]
tags: [least privilege, iam, rbac, owner, access analyzer, rollen]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn - Azure RBAC | https://learn.microsoft.com/en-us/azure/role-based-access-control/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In cloudomgevingen stapelen rechten zich op: tijdelijke Owner-rollen blijven staan en serviceaccounts krijgen beheerrechten voor één taak. Elk overbodig recht vergroot de schade bij een gestolen account of sleutel.

## Azure inventariseren

```bash
az role assignment list --all --output table
az role assignment list --all --role Owner --output table
az monitor activity-log list --caller <upn> --offset 90d --max-events 1000 --output table
```

Let op Owner, Contributor en User Access Administrator op abonnement of hoger, en op toewijzingen aan losse gebruikers of verdwenen identiteiten. Het activiteitenlog toont beheerwijzigingen, geen leesacties of gegevenstoegang, en gaat beperkt terug.

## AWS inventariseren

```bash
aws iam list-attached-role-policies --role-name <rol>
aws iam get-role --role-name <rol>
aws iam generate-service-last-accessed-details --arn <rol-arn>
aws iam get-service-last-accessed-details --job-id <job-id>
```

Bekijk ook de inline policies met `aws iam list-role-policies`. IAM Access Analyzer kan ongebruikte toegang signaleren en op basis van CloudTrail een beleidsvoorstel maken.

## Vervangen

1. Vraag de eigenaar welke taken nodig zijn, ook jaarlijkse taken en noodprocedures.
2. Kies een beperktere ingebouwde rol of maak een eigen rol op de kleinste scope.
3. Wijs eerst de nieuwe rol toe en test.
4. Trek daarna de brede rol in.

```bash
az role assignment create --assignee <object-id> --role Reader --scope /subscriptions/<sub-id>/resourceGroups/<rg>
az role assignment delete --assignee <object-id> --role Contributor --scope /subscriptions/<sub-id>
```

Noteer vooraf rol, scope en identiteit, zodat je kunt terugdraaien. Maak beheerrechten tijdelijk met Privileged Identity Management in Entra ID of met tijdelijke rolsessies in AWS. Houd noodaccounts apart en bewaak ze.

## Ritme

Plan per kwartaal een toegangsreview met de eigenaar van elk abonnement of account, en geef uitzonderingen een einddatum.

## Controle achteraf

Controleer of de brede toewijzing weg is, ook de geërfde via groepen of een hoger niveau. Laat de gebruiker of pipeline de normale taken uitvoeren en volg enkele dagen de meldingen over geweigerde toegang (`AuthorizationFailed` in Azure, `AccessDenied` in AWS).
