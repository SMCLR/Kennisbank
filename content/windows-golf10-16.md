---
id: win-diag-eventlog-system-app-security-ids
title: Belangrijkste Windows-client Event ID's op een rij (41, 1000, 1074, 4624, 4625, 6008, 7000, 7036)
category: windows
subcategory: Diagnostiek en Herstel
description: Herken en filter de acht belangrijkste Event ID's in System, Application en Security om crashes, herstarts, aanmeldfouten en serviceproblemen op Windows 10/11 snel te duiden.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Event Viewer]
tags: [event-id, event-viewer, get-winevent, 41, 1000, 1074, 4625, 6008, 7000, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [event-viewer-get-winevent-wevtutil, windows-client-eventlog-stroom-herstart-41-6008-1074, win-diag-kernel-power-41-hardware-vs-driver]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij storingen op een Windows-werkstation bevat de Logboeken-console (Event Viewer) duizenden meldingen, waardoor je snel het overzicht verliest. Door gericht te filteren op acht kern-Event ID's uit de logboeken `System`, `Application` en `Security` kun je binnen enkele minuten onderscheid maken tussen geplande herstarts, onverwachte uitval, applicatiecrashes, mislukte aanmeldingen en weigerende Windows-services.

## Belangrijkste onderdelen en parameters

Elke Event ID hoort bij een vast logboek en een specifieke bron (Provider). Gebruik onderstaande referentietabel om direct te bepalen waar je moet zoeken en wat een melding betekent.

| Event ID | Logboek | Bron (Provider) | Betekenis op een Windows-client |
| --- | --- | --- | --- |
| `41` | System | `Microsoft-Windows-Kernel-Power` | Systeem is opnieuw opgestart zonder eerst netjes af te sluiten (stroomuitval, crash of harde reset) |
| `1000` | Application | `Application Error` | Een applicatie of proces (zoals `explorer.exe`) is gecrasht; bevat foutmodule en uitzonderingscode |
| `1074` | System | `User32` | Geplande herstart of afsluiting gestart door gebruiker, Windows Update of beleid |
| `4624` | Security | `Microsoft-Windows-Security-Auditing` | Succesvolle aanmelding op het werkstation (bevat Logon Type zoals interactief of netwerk) |
| `4625` | Security | `Microsoft-Windows-Security-Auditing` | Mislukte aanmelding; toont accountnaam, foutstatus en bron-IP of werkstation |
| `6008` | System | `EventLog` | Meldt achteraf dat de vorige afsluiting op een specifiek tijdstip onverwacht was |
| `7000` | System | `Service Control Manager` | Een Windows-service kon niet worden gestart (bijvoorbeeld door fout wachtwoord of ontbrekend bestand) |
| `7036` | System | `Service Control Manager` | Een service heeft de status `running` of `stopped` gekregen (handig voor tijdlijnanalyse) |

## Stappenplan en commando's

Met `Get-WinEvent` en `-FilterHashtable` doorzoek je de logboeken veel sneller dan via de grafische Event Viewer, omdat Windows al op de bron filtert.

```powershell safe
# Systeem-events rond crashes, herstarts en servicefouten van de laatste 48 uur opvragen
$start = (Get-Date).AddHours(-48)
Get-WinEvent -FilterHashtable @{
    LogName   = 'System'
    Id        = 41, 1074, 6008, 7000, 7036
    StartTime = $start
} -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, ProviderName, LevelDisplayName, Message |
    Format-Table -AutoSize
```

Controleer daarna de laatste applicatiecrashes (`1000`) in het `Application`-logboek om de exacte foutmodule (`Faulting module name`) en het procespad te vinden.

```powershell safe
# Laatste 10 applicatiecrashes (Event ID 1000) uitlezen
Get-WinEvent -FilterHashtable @{
    LogName = 'Application'
    Id      = 1000
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, @{Name='Samenvatting'; Expression={($_.Message -split "`n")[0..3] -join ' | '}} |
    Format-List
```

Voor het `Security`-logboek (`4624` en `4625`) zijn administratorrechten vereist. Filter op mislukte aanmeldingen om accountlockouts of foute opgeslagen wachtwoorden op te sporen.

```powershell change admin
# Mislukte aanmeldingen (Event ID 4625) van de afgelopen 24 uur opvragen
Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4625
    StartTime = (Get-Date).AddHours(-24)
} -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, @{Name='Account'; Expression={$_.Properties[5].Value}}, @{Name='Status'; Expression={'0x{0:X}' -f $_.Properties[7].Value}} |
    Format-Table -AutoSize
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont een typische tijdlijn in het `System`-logboek na een onverwachte herstart en een weigerende service.

```text output
TimeCreated         Id ProviderName                    LevelDisplayName Message
-----------         -- ------------                    ---------------- -------
14-12-2026 09:12:04 7000 Service Control Manager       Error            The Spooler service failed to start due to the following error: ...
14-12-2026 09:11:48 41   Microsoft-Windows-Kernel-Power Critical        The system has rebooted without cleanly shutting down first...
14-12-2026 09:11:42 6008 EventLog                      Error            The previous system shutdown at 09:08:15 on 14-12-2026 was unexpected.
13-12-2026 22:01:10 1074 User32                        Information      The process C:\Windows\System32\UsoClient.exe has initiated the restart...
```

Hieruit zie je direct dat de herstart van gisteravond (`1074` door `UsoClient.exe`) een geplande Windows Update-herstart was, terwijl de uitval om `09:08:15` (`6008` gevolgd door `41`) onverwacht plaatsvond.

## Veelvoorkomende fouten

- **Security-logboek uitlezen zonder verhoogde rechten**: `Get-WinEvent -LogName Security` geeft een `UnauthorizedAccessException` in een standaard PowerShell-venster. Start PowerShell altijd als administrator voor Event ID `4624` en `4625`.
- **Event ID 41 direct als defecte voeding bestempelen**: Event ID `41` wordt ook gelogd na een blauw scherm (BSOD) of wanneer een gebruiker de aan/uit-knop vier seconden ingedrukt houdt. Inspecteer altijd de XML-details (`BugcheckCode`) en eventuele `6008`-meldingen.
- **Filteren met `Where-Object` in plaats van `-FilterHashtable`**: Eerst alle gebeurtenissen ophalen met `Get-WinEvent -LogName System | Where-Object {$_.Id -eq 1074}` is extreem traag op werkstations met grote logboeken. Gebruik altijd `-FilterHashtable`.
- **Verwachten dat `7036` altijd fouten toont**: Event ID `7036` is informatief en logt elke normale start of stop van een service; gebruik het vooral om te zien of een service vlak voor een crash stopte.

## Controle achteraf

Verifieer dat de Event Log-service (`EventLog`) actief is en dat het `System`- en `Application`-logboek nieuwe meldingen registreren zonder volgelopen te zijn.

```powershell safe
Get-Service -Name EventLog | Select-Object Name, Status, StartType
Get-WinEvent -ListLog System, Application | Select-Object LogName, IsEnabled, RecordCount, FileSize, MaximumSizeInBytes | Format-Table -AutoSize
```

---
id: win-diag-netwerk-reset-ip-winsock-dhcp
title: Stapsgewijze netwerkdiagnose en herstel op Windows 11 voordat je een volledige Netwerkreset uitvoert
category: windows
subcategory: Netwerk op de client
description: Los verbindings-, DHCP- en DNS-problemen op Windows 11 gericht op via stapsgewijze laag-voor-laag diagnose voordat je een ingrijpende Netwerkreset inzet.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Netwerk, PowerShell, Netsh]
tags: [netwerkdiagnose, netsh, winsock, dhcp, ipconfig, dns, tcp-ip, netwerkreset, windows-11, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-netsh-winsock-ip-stack-resetten, dns-cache-legen-windows, win-diag-dns-client-cache-service-dnscache]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De functie **Netwerkreset** in Windows 11 Instellingen verwijdert en herinstalleert alle netwerkadapters, waardoor opgeslagen Wi-Fi-profielen, VPN-clients, virtuele Hyper-V/WSL-switches en vaste IP-configuraties verloren kunnen gaan. Door eerst gestructureerd te diagnosticeren — van fysieke adapter en DHCP-lease tot DNS en de TCP/IP- en Winsock-stack — los je de meeste clientstoringen op zonder onnodige nevenschade.

## Belangrijkste onderdelen en parameters

Werk altijd van de laagste netwerklaag omhoog zodat je precies ziet waar de keten breekt en welke herstelstap nodig is.

| Diagnostische laag | Commando / Cmdlet | Wat controleer of herstel je? |
| --- | --- | --- |
| Adapter en linkstatus | `Get-NetAdapter` | Controleert of de netwerkkaart `Up` is en welke snelheid is onderhandeld |
| IP, gateway en DNS | `Get-NetIPConfiguration` | Toont IPv4/IPv6-adres, APIPA (`169.254.x.x`), standaardgateway en DNS-servers |
| DHCP-lease vernieuwen | `ipconfig /release` en `ipconfig /renew` | Vraagt een nieuw IP-adres aan bij de DHCP-server |
| ARP- en DNS-cache | `arp -d *` en `ipconfig /flushdns` | Verwijdert verouderde MAC-koppelingen en gecachete DNS-records |
| Connectiviteitstest | `Test-NetConnection` | Test ICMP, TCP-poort (bijv. 443) en route naar gateway of externe host |
| Stack-herstel | `netsh winsock reset` en `netsh int ip reset` | Herstelt beschadigde Winsock-catalogus en TCP/IP-registersleutels |

## Stappenplan en commando's

Start met een volledige statusopname van de actieve netwerkadapters en de huidige IP-configuratie. Let op adressen die beginnen met `169.254.` (APIPA), wat duidt op een mislukte DHCP-aanvraag.

```powershell safe
# 1. Adapterstatus en IP-configuratie inspecteren
Get-NetAdapter | Select-Object Name, Status, LinkSpeed, MacAddress | Format-Table -AutoSize
Get-NetIPConfiguration | Select-Object InterfaceAlias, IPv4Address, IPv4DefaultGateway, DNSServer | Format-List

# 2. Test bereikbaarheid van gateway, extern IP en DNS-naam
$gw = (Get-NetRoute -DestinationPrefix '0.0.0.0/0' | Sort-Object RouteMetric | Select-Object -First 1).NextHop
Test-NetConnection -ComputerName $gw
Test-NetConnection -ComputerName 1.1.1.1 -Port 443
Test-NetConnection -ComputerName www.microsoft.com -Port 443
```

Als de adapter `Up` is maar DHCP, routing of naamresolutie hapert, herstart je eerst de adapter en vernieuw je de DHCP-lease en caches.

```cmd admin
:: 3. DHCP-lease vernieuwen, DNS-cache legen en ARP-tabel opschonen
ipconfig /release
ipconfig /renew
ipconfig /flushdns
arp -d *
```

Blijft de verbinding na het vernieuwen van DHCP en DNS gestoord (bijvoorbeeld door een defecte VPN-filterdriver of corrupte Winsock-catalogus), voer dan een gerichte stack-reset uit en herstart het werkstation.

```cmd admin
:: 4. Winsock-catalogus en TCP/IP-stack herstellen (herstart vereist)
netsh winsock reset
netsh int ip reset C:\Windows\Temp\tcpip-reset.log
```

## Voorbeeld

Hieronder zie je het resultaat van `Test-NetConnection` wanneer de lokale gateway en een extern IP-adres wel reageren, maar naamresolutie naar een domeinnaam faalt.

```text output
ComputerName     : 1.1.1.1
RemoteAddress    : 1.1.1.1
RemotePort       : 443
InterfaceAlias   : Wi-Fi
SourceAddress    : 192.168.10.42
TcpTestSucceeded : True

WARNING: Name resolution of www.microsoft.com failed
ComputerName     : www.microsoft.com
RemoteAddress    :
InterfaceAlias   :
SourceAddress    :
PingSucceeded    : False
```

In dit scenario werkt de fysieke verbinding, DHCP en routing prima (`TcpTestSucceeded : True` op `1.1.1.1:443`). Een volledige Netwerkreset is overbodig; het probleem zit specifiek in de DNS-configuratie of de `Dnscache`-service.

## Veelvoorkomende fouten

- **Meteen Netwerkreset uitvoeren bij een DNS-storing**: Gebruikers raken VPN-tunnels, opgeslagen Wi-Fi-wachtwoorden en aangepaste adapterinstellingen kwijt terwijl `ipconfig /flushdns` of een andere DNS-server het direct had opgelost.
- **`netsh winsock reset` uitvoeren zonder herstart**: De wijzigingen in de Winsock-catalogus en TCP/IP-stack worden pas actief nadat Windows volledig opnieuw is opgestart.
- **Vergeten dat `ipconfig /renew` niet werkt bij een statisch IP-adres**: Wanneer een adapter handmatig is geconfigureerd, geeft `ipconfig /renew` een foutmelding; controleer eerst via `Get-NetIPInterface -AddressFamily IPv4` of `Dhcp` op `Enabled` staat.
- **Een actieve VPN- of proxy-instelling over het hoofd zien**: Een vastgelopen split-tunnel VPN of achtergebleven WinHTTP-proxy (`netsh winhttp show proxy`) kan verkeer blokkeren terwijl de fysieke netwerkkaart gezond is.

## Controle achteraf

Controleer na het herstel en een eventuele herstart of de adapter een geldig IP-adres heeft ontvangen en of naamresolutie en HTTPS-verkeer weer slagen.

```powershell safe
Get-NetIPConfiguration | Select-Object InterfaceAlias, IPv4Address, IPv4DefaultGateway, DNSServer
Resolve-DnsName -Name www.microsoft.com -Type A
Test-NetConnection -ComputerName www.microsoft.com -Port 443 | Select-Object ComputerName, RemoteAddress, TcpTestSucceeded
```

---
id: win-diag-dns-client-cache-service-dnscache
title: DNS Client-service (Dnscache) inspecteren met Get-DnsClientCache en negatieve caching begrijpen
category: windows
subcategory: Netwerk op de client
description: Analyseer de lokale DNS-resolvercache op Windows 10/11 met Get-DnsClientCache, verklaar negatieve caching (NXDOMAIN) en verifieer de werking van de Dnscache-service.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, DNS, Netwerk]
tags: [dnscache, get-dnsclientcache, dns-cache, negatieve-caching, nxdomain, clear-dnsclientcache, resolve-dnsname, netwerk, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [dns-cache-legen-windows, win-diag-netwerk-reset-ip-winsock-dhcp, windows-netsh-winsock-ip-stack-resetten]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een interne server of webapplicatie net is verhuisd of tijdelijk onbereikbaar was, blijft een Windows-werkstation soms minutenlang melden dat de hostnaam niet bestaat — zelfs nadat de DNS-server het record alweer correct teruggeeft. Dit komt vaak door de lokale **DNS Client-service (`Dnscache`)** en met name door **negatieve caching**, waarbij Windows ook mislukte DNS-opzoekingen tijdelijk opslaat. Met PowerShell inspecteer je zowel positieve als negatieve cachevermeldingen en los je naamresolutieproblemen gericht op.

## Belangrijkste onderdelen en parameters

De cmdlet `Get-DnsClientCache` leest de actuele inhoud van de Windows DNS-resolvercache rechtstreeks uit. Onderstaande eigenschappen en statuscodes zijn cruciaal bij de diagnose.

| Eigenschap / Waarde | Betekenis | Diagnose-aandachtspunt |
| --- | --- | --- |
| `Entry` / `Name` | Opgevraagde hostnaam of domeinnaam | Controleer op onverwachte DNS-achtervoegsels (search suffixes) |
| `Type` (`1`, `5`, `28`) | Recordtype (`1`=A, `5`=CNAME, `28`=AAAA) | Verifieer of IPv4 (`A`) of IPv6 (`AAAA`) wordt opgelost |
| `Status = 0` | Succesvol opgelost (`Success`) | Bevat een geldig resultaat in de kolom `Data` |
| `Status = 9003` | `DNS_ERROR_RCODE_NAME_ERROR` (NXDOMAIN) | Negatieve cache: DNS-server meldde dat de naam niet bestaat |
| `Status = 9501` | `DNS_INFO_NO_RECORDS` | Negatieve cache: domein bestaat, maar gevraagd recordtype ontbreekt |
| `TimeToLive` | Resterende geldigheid in seconden | Geeft aan hoe lang Windows het positieve of negatieve antwoord vasthoudt |

## Stappenplan en commando's

Controleer eerst of de `Dnscache`-service actief is en welke DNS-servers per netwerkinterface zijn geconfigureerd.

```powershell safe
# 1. Status van de DNS Client-service en ingestelde DNS-servers bekijken
Get-Service -Name Dnscache | Select-Object Name, Status, StartType
Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.ServerAddresses.Count -gt 0 } | Format-Table -AutoSize
```

Inspecteer vervolgens de lokale DNS-cache en filter specifiek op negatieve vermeldingen (`Status -ne 0`) of op een problematische domeinnaam.

```powershell safe
# 2. Alle negatieve cachevermeldingen (zoals NXDOMAIN / 9003) opvragen
Get-DnsClientCache | Where-Object { $_.Status -ne 0 } |
    Select-Object Entry, Type, Status, TimeToLive |
    Format-Table -AutoSize

# 3. Specifiek domein in de cache controleren en direct tegen DNS-server testen zonder cache
Get-DnsClientCache -Entry "*intranet.bedrijf.local*" | Select-Object Entry, RecordType, Status, TimeToLive, Data
Resolve-DnsName -Name "app.intranet.bedrijf.local" -NoHostsFile -DnsOnly
```

Als een verouderd of negatief record de verbinding blokkeert, leeg je de resolvercache en bekijk je desgewenst de huidige negatieve cache-TTL in het register (standaard beheerd door Windows, aanpasbaar via `MaxNegativeCacheTtl`).

```powershell change admin
# 4. Lokale DNS-clientcache legen
Clear-DnsClientCache

# Optioneel: controleren of een aangepaste MaxNegativeCacheTtl in het register staat
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters" -ErrorAction SilentlyContinue |
    Select-Object MaxCacheTtl, MaxNegativeCacheTtl
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe een negatieve vermelding (`Status 9003`) in `Get-DnsClientCache` zichtbaar wordt nadat een gebruiker een hostnaam opvroeg voordat de VPN-tunnel was opgebouwd.

```text output
Entry                       Type Status TimeToLive
-----                       ---- ------ ----------
erp.intern.bedrijf.local       1   9003        412
files.intern.bedrijf.local     1   9003        285
```

Hoewel de VPN inmiddels actief is, weigert Windows de hostnaam `erp.intern.bedrijf.local` nog 412 seconden opnieuw op te vragen zolang de cache niet wordt geleegd met `Clear-DnsClientCache`.

## Veelvoorkomende fouten

- **Proberen `Dnscache` handmatig te herstarten met `Restart-Service`**: Op moderne Windows 10/11-versies is `Dnscache` een beveiligde systeemservice die niet handmatig mag worden gestopt of herstart (`Access Denied`). Gebruik `Clear-DnsClientCache` of `ipconfig /flushdns` om de cache te legen.
- **Browser-DNS-cache en DNS-over-HTTPS (DoH) vergeten**: Edge, Chrome en Firefox onderhouden een eigen interne DNS-cache en kunnen via DoH de lokale `Dnscache`-service omzeilen. Leeg bij webproblemen ook de browsercache (bijv. `edge://net-internals/#dns`).
- **Het `hosts`-bestand niet controleren**: Vermeldingen in `C:\Windows\System32\drivers\etc\hosts` worden automatisch in `Get-DnsClientCache` geladen met een hoge TTL en overschrijven DNS-antwoorden. Test met `Resolve-DnsName -NoHostsFile` om dit verschil direct te zien.
- **Verkeerde DNS-servervolgorde bij VPN-verbindingen**: Als de fysieke Wi-Fi-adapter een lagere interfacemetriek heeft dan de VPN-adapter, gaan interne DNS-queries naar de publieke DNS-server en leveren daar direct een negatieve `9003`-cache op.

## Controle achteraf

Voer na `Clear-DnsClientCache` opnieuw een DNS-opzoeking uit en controleer of het record nu met `Status = 0` en het juiste IP-adres in de cache verschijnt.

```powershell safe
Resolve-DnsName -Name "erp.intern.bedrijf.local" -Type A
Get-DnsClientCache -Entry "erp.intern.bedrijf.local" | Select-Object Entry, Status, TimeToLive, Data
```

---
id: win-diag-windows-search-wsearch-rebuilding
title: Vastgelopen WSearch-service en beschadigde Windows.edb zoekdatabase op Windows 11 herstellen
category: windows
subcategory: Diagnostiek en Herstel
description: Herstel een vastgelopen Windows Search-service (WSearch) en bouw een corrupte of extreem gegroeide zoekdatabase (Windows.edb of Windows.db) op Windows 11 veilig opnieuw op.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Windows Search]
tags: [wsearch, windows-search, windows-edb, zoekindex, indexering, esentutl, startmenu, windows-11, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-search-index-diagnose, win-diag-eventlog-system-app-security-ids, win-diag-explorer-shell-extensions-shellexview]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer zoeken in het Startmenu, Windows Verkenner of Outlook geen resultaten meer teruggeeft — of wanneer het proces `SearchIndexer.exe` langdurig hoog CPU- en schijfgebruik veroorzaakt — is vaak de **Windows Search-service (`WSearch`)** vastgelopen of de onderliggende zoekdatabase beschadigd. Door de service gecontroleerd te stoppen, foutmeldingen uit het Application-logboek te lezen en de indexdatabase geforceerd opnieuw op te bouwen, herstel je de zoekfunctionaliteit blijvend.

## Belangrijkste onderdelen en parameters

Op Windows 10 en vroege Windows 11-builds gebruikt Windows Search een ESE-database (`Windows.edb`); vanaf Windows 11 22H2 wordt standaard een SQLite-database (`Windows.db`) gebruikt in dezelfde map.

| Onderdeel | Locatie / Waarde | Functie |
| --- | --- | --- |
| Service | `WSearch` (`SearchIndexer.exe`) | Verzorgt het indexeren van bestanden, e-mail en instellingen |
| Databasemap | `C:\ProgramData\Microsoft\Search\Data\Applications\Windows\` | Bevat `Windows.edb` (ESE) of `Windows.db` / `Windows-usn.db` (SQLite) |
| Registervlag | `HKLM:\SOFTWARE\Microsoft\Windows Search` -> `SetupCompletedSuccessfully` | Waarde `0` dwingt Windows Search om de index bij de volgende start opnieuw op te bouwen |
| Logboekbron | `Application` -> `Windows Search Service` / `ESENT` | Bevat databasefouten zoals corrupte pagina's of toegangsproblemen |
| Configuratiescherm | `control.exe srchadmin.dll` | Opent direct het venster **Opties voor indexeren** voor status en heropbouw |

## Stappenplan en commando's

Controleer eerst de status van `WSearch`, de grootte van de databasebestanden en recente fouten van `Windows Search Service` of `ESENT` in het Application-logboek.

```powershell safe
# 1. Service-status en databasegrootte controleren
Get-Service -Name WSearch | Select-Object Name, Status, StartType
Get-ChildItem -Path "C:\ProgramData\Microsoft\Search\Data\Applications\Windows" -File -ErrorAction SilentlyContinue |
    Select-Object Name, @{Name='GrootteMB'; Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime |
    Format-Table -AutoSize

# 2. Recente fouten van Windows Search of ESENT opvragen
Get-WinEvent -FilterHashtable @{
    LogName      = 'Application'
    ProviderName = 'Windows Search Service', 'ESENT'
    Level        = 1, 2, 3
} -MaxEvents 10 -ErrorAction SilentlyContinue | Select-Object TimeCreated, ProviderName, Id, Message | Format-List
```

Als de database beschadigd is of tientallen gigabytes groot is geworden, stop je de service, stel je `SetupCompletedSuccessfully` in op `0`, hernoem je de oude databasebestanden (zodat je een veilige terugval hebt) en start je `WSearch` opnieuw.

```powershell change admin
# 3. WSearch stoppen en tijdelijk blokkeren tegen herstart door triggers
Stop-Service -Name WSearch -Force
Set-Service -Name WSearch -StartupType Disabled

# 4. Oude databasebestanden verplaatsen naar een back-upmap
$pad = "C:\ProgramData\Microsoft\Search\Data\Applications\Windows"
$backup = "C:\ProgramData\Microsoft\Search\Data\Applications\Windows_OLD_$(Get-Date -Format 'yyyyMMdd_HHmm')"
New-Item -Path $backup -ItemType Directory -Force | Out-Null
Get-ChildItem -Path $pad -Include "Windows.edb", "Windows.db*", "*.log", "*.chk" -File -Recurse -ErrorAction SilentlyContinue |
    Move-Item -Destination $backup -Force

# 5. Heropbouw forceren via het register en WSearch weer starten
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows Search" -Name "SetupCompletedSuccessfully" -Value 0 -Type DWord
Set-Service -Name WSearch -StartupType Automatic
Start-Service -Name WSearch
```

## Voorbeeld

Hieronder zie je de uitvoer bij het inspecteren van een fors gegroeide zoekdatabase voordat de heropbouw wordt gestart.

```text output
Name              GrootteMB LastWriteTime
----              --------- -------------
Windows.edb        14820.54 14-12-2026 08:41:12
Windows.db             0.00 10-10-2026 11:02:05
```

Een `Windows.edb` van bijna 15 GB op een standaard werkstation wijst op langdurige fragmentatie of een vastgelopen indexeringscyclus (bijvoorbeeld door een grote PST- of OST-mailbox of een ontwikkelmap met miljoenen kleine bestanden).

## Veelvoorkomende fouten

- **Alleen `Stop-Service WSearch` uitvoeren zonder StartupType tijdelijk op `Disabled` te zetten**: Windows kan `WSearch` direct weer via een service-trigger starten terwijl je de bestanden verplaatst, wat een bestandsvergrendeling (`file in use`) oplevert.
- **Vergeten de oude back-upmap later op te ruimen**: De verplaatste `Windows_OLD_*`-map kan gigabytes aan schijfruimte blijven innemen. Verwijder deze map zodra de nieuwe indexering stabiel werkt.
- **Onnodige mappen in de index laten staan**: Grote code-repositories (`node_modules`, `.git`) of tijdelijke mappen zorgen ervoor dat de nieuwe database direct weer volloopt. Sluit deze mappen uit via `control.exe srchadmin.dll` -> **Wijzigen**.
- **Zoekresultaten verwachten binnen 30 seconden na heropbouw**: Het opnieuw indexeren van profielen en Outlook-bestanden duurt, afhankelijk van de hoeveelheid data en stroomstatus, vaak 15 tot 60 minuten (en pauzeert tijdelijk bij hoge gebruikersactiviteit).

## Controle achteraf

Controleer of `WSearch` draait, of een nieuwe database is aangemaakt en of `SetupCompletedSuccessfully` door Windows automatisch is teruggezet naar `1`.

```powershell safe
Get-Service -Name WSearch | Select-Object Name, Status, StartType
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows Search" -Name "SetupCompletedSuccessfully"
Get-ChildItem -Path "C:\ProgramData\Microsoft\Search\Data\Applications\Windows" -Filter "Windows.*" |
    Select-Object Name, @{Name='GrootteMB'; Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime
```

---
id: win-diag-explorer-shell-extensions-shellexview
title: Trage rechtermuisklik en crashes van Windows Verkenner opsporen door kapotte shell-extensies
category: windows
subcategory: Diagnostiek en Herstel
description: Identificeer en schakel problematische contextmenu- en shell-extensies van derden uit wanneer Windows Verkenner (explorer.exe) traag reageert of crasht bij een rechtermuisklik.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Register, Sysinternals]
tags: [explorer, shell-extensions, shellexview, contextmenu, rechtermuisklik, explorer-crash, autoruns, windows-verkenner, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-verkenner-snelkoppelingen-herstarten-explorer, win-diag-eventlog-system-app-security-ids, win-diag-windows-search-wsearch-rebuilding]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een plotseling bevriezende of crashende Windows Verkenner (`explorer.exe`) zodra een gebruiker met de rechtermuisklik op een bestand of map klikt, wordt in de praktijk bijna altijd veroorzaakt door een **shell-extensie van derden** (zoals cloudopslag-clients, archiveringstools, PDF-previewers of antivirus-plug-ins). Omdat deze DLL's rechtstreeks in het proces van `explorer.exe` worden geladen, trekt één defecte extensie de hele Verkenner mee. Met Event Viewer, registerinspectie en tools zoals **ShellExView** of **Sysinternals Autoruns** isoleer je de boosdoener zonder software lukraak te verwijderen.

## Belangrijkste onderdelen en parameters

Windows registreert contextmenu- en voorbeeldhandlers op vaste plaatsen in het register. Onderstaande overzichtstabel helpt je de relevante paden en hulpmiddelen te onderscheiden.

| Onderdeel | Pad / Hulpmiddel | Rol bij diagnose |
| --- | --- | --- |
| Bestands-contextmenu | `HKCR\*\shellex\ContextMenuHandlers` | Extensies die bij een rechtermuisklik op elk bestand worden geladen |
| Map-contextmenu | `HKCR\Directory\shellex\ContextMenuHandlers` | Extensies die bij een rechtermuisklik op een map worden geladen |
| Geblokkeerde extensies | `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Shell Extensions\Blocked` | Registerlocatie waar Windows (en ShellExView) uitgeschakelde CLSID's blokkeert |
| Event ID 1000 | `Application`-logboek (`explorer.exe`) | Vermeldt onder `Faulting module name` vaak direct de crashende DLL |
| ShellExView / Autoruns | `shexview.exe` / `Autoruns64.exe` (tabblad **Explorer**) | Filtert snel op niet-Microsoft shell-extensies en laat je ze veilig uitschakelen |

## Stappenplan en commando's

Controleer eerst in het `Application`-logboek of `explorer.exe` recent is gecrasht en welke DLL (`Faulting module name`) daarbij werd geladen.

```powershell safe
# 1. Recente crashes van explorer.exe opvragen uit het Application-logboek
Get-WinEvent -FilterHashtable @{
    LogName = 'Application'
    Id      = 1000
} -MaxEvents 20 -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match 'explorer\.exe' } |
    Select-Object TimeCreated, Message |
    Format-List
```

Inventariseer daarna welke contextmenu-handlers voor bestanden en mappen zijn geregistreerd, inclusief de bijbehorende CLSID en het DLL-pad.

```powershell safe
# 2. Geregistreerde ContextMenuHandlers voor alle bestanden (*) en bijbehorende DLL's tonen
$paden = @(
    "Registry::HKEY_CLASSES_ROOT\*\shellex\ContextMenuHandlers",
    "Registry::HKEY_CLASSES_ROOT\Directory\shellex\ContextMenuHandlers"
)

foreach ($pad in $paden) {
    Get-ChildItem -Path $pad -ErrorAction SilentlyContinue | ForEach-Object {
        $clsid = (Get-ItemProperty -Path $_.PSPath -ErrorAction SilentlyContinue).'(default)'
        $dll = $null
        if ($clsid -match '^\{.+\}$') {
            $dll = (Get-ItemProperty -Path "Registry::HKEY_CLASSES_ROOT\CLSID\$clsid\InprocServer32" -ErrorAction SilentlyContinue).'(default)'
        }
        [PSCustomObject]@{
            Handler = $_.PSChildName
            CLSID   = $clsid
            DLL     = $dll
        }
    }
} | Format-Table -AutoSize
```

Heb je een verdachte CLSID gevonden (of geïdentificeerd via ShellExView met de optie **Hide All Microsoft Extensions**), dan kun je deze zonder registerverwijdering veilig blokkeren via de officiële `Blocked`-sleutel en daarna `explorer.exe` herstarten.

```powershell change admin
# 3. Specifieke defecte shell-extensie (vervang CLSID door de gevonden waarde) blokkeren
$blockedKey = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Shell Extensions\Blocked"
if (-not (Test-Path $blockedKey)) {
    New-Item -Path $blockedKey -Force | Out-Null
}
$verdachteClsid = "{00000000-0000-0000-0000-000000000000}"
New-ItemProperty -Path $blockedKey -Name $verdachteClsid -Value "Uitgeschakeld tijdens Verkenner-diagnose" -PropertyType String -Force

# 4. Windows Verkenner herstarten zodat de wijziging direct actief wordt
Stop-Process -Name explorer -Force
Start-Process explorer.exe
```

## Voorbeeld

Hieronder zie je een fragment van een `Event ID 1000`-melding waarin de crashende shell-extensie direct herkenbaar is.

```text output
Faulting application name: explorer.exe, version: 10.0.26100.2454
Faulting module name: OldPdfShellExt64.dll, version: 4.2.1.0
Exception code: 0xc0000005
Faulting application path: C:\WINDOWS\explorer.exe
Faulting module path: C:\Program Files\VendorPDF\OldPdfShellExt64.dll
```

De uitzondering `0xc0000005` (Access Violation) in `OldPdfShellExt64.dll` bewijst dat de oorzaak bij de PDF-shell-extensie ligt en niet bij Windows zelf.

## Veelvoorkomende fouten

- **Verkenner niet herstarten na het uitschakelen van een extensie**: Zolang `explorer.exe` niet is herstart, blijft de eerder geladen DLL in het geheugen actief en merk je geen verschil.
- **Microsoft-extensies per ongeluk uitschakelen**: Schakel bij gebruik van ShellExView of Autoruns altijd eerst het filter **Hide All Microsoft Extensions** in, zodat standaard Windows-functies intact blijven.
- **32-bits versus 64-bits extensies verwarren**: Op 64-bits Windows 11 laadt Windows Verkenner 64-bits shell-extensies. Gebruik daarom altijd de 64-bits versie van ShellExView (`shexview.exe` x64) of `Autoruns64.exe`.
- **Vergeten dat ook preview- en icon-overlay-handlers vertraging geven**: Als contextmenu's schoon zijn maar het openen van mappen traag blijft, controleer dan ook `Preview Handlers` en `ShellIconOverlayIdentifiers` (bijvoorbeeld van meerdere cloud-sync clients).

## Controle achteraf

Verifieer dat de geblokkeerde CLSID in het register staat en test de rechtermuisklik op verschillende bestandstypen (`.txt`, `.pdf`, `.zip`) en mappen, terwijl je controleert of er geen nieuwe Event ID `1000` meer verschijnt.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Shell Extensions\Blocked" -ErrorAction SilentlyContinue
Get-WinEvent -FilterHashtable @{ LogName = 'Application'; Id = 1000; StartTime = (Get-Date).AddMinutes(-15) } -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match 'explorer\.exe' }
```

---
id: win-diag-print-spooler-driver-isolatie-client
title: Vastlopende lokale Print Spooler (Spooler) op Windows 11 isoleren en corrupte V3/V4-drivers verwijderen
category: windows
subcategory: Diagnostiek en Herstel
description: Los een herhaaldelijk crashende Print Spooler op Windows 11 op door vastgelopen spoolbestanden op te ruimen, driver-isolatie in te stellen en corrupte V3/V4-printerdrivers volledig te verwijderen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Print Management, PnPUtil]
tags: [print-spooler, spooler, printerdriver, driver-isolatie, v3-driver, v4-driver, pnputil, printui, windows-11, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-printspooler-cache-handmatig-legen-procedure, win-diag-eventlog-system-app-security-ids, win-diag-audio-service-audiosrv-herstellen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer de **Print Spooler-service (`Spooler`)** op een Windows 11-werkstation steeds opnieuw stopt of 100% CPU verbruikt, helpt het eenmalig herstarten van de service vaak maar enkele minuten. De diepere oorzaak is meestal een beschadigde afdruktaak in de wachtrij of een instabiele **V3-printerdriver** die binnen het hoofdspoolerproces (`spoolsv.exe`) draait. Met **Print Driver Isolation** scherm je instabiele drivers af in een apart sandboxproces (`PrintIsolationHost.exe`) en met PowerShell en `pnputil` verwijder je corrupte drivers grondig uit de Driver Store.

## Belangrijkste onderdelen en parameters

Het verschil tussen V3- en V4-drivers en de beschikbare isolatiemodi bepaalt hoe een driverfout het hele systeem beïnvloedt.

| Onderdeel | Waarde / Locatie | Werking op Windows 11 |
| --- | --- | --- |
| `V3`-driver (`MajorVersion 3`) | Oudere driverarchitectuur (nog veel gebruikt bij MFP's) | Kan `spoolsv.exe` laten crashen als deze niet geïsoleerd draait |
| `V4`-driver (`MajorVersion 4`) | Moderne Windows-driverarchitectuur | Draait standaard geïsoleerd en stabieler, minder afhankelijk van UI-DLL's |
| `DriverIsolation = 0` (`None`) | Registerwaarde onder `Version-3\<Driver>` | Driver draait direct in `spoolsv.exe` (hoogste crashrisico) |
| `DriverIsolation = 1` (`Shared`) | Registerwaarde onder `Version-3\<Driver>` | Driver draait in een gedeeld `PrintIsolationHost.exe`-proces |
| `DriverIsolation = 2` (`Isolated`) | Registerwaarde onder `Version-3\<Driver>` | Driver krijgt een eigen `PrintIsolationHost.exe`-proces; crash raakt andere printers niet |
| Spoolmap | `C:\Windows\System32\spool\PRINTERS` | Bevat tijdelijke `.SPL`- en `.SHD`-bestanden van wachtende afdruktaken |

## Stappenplan en commando's

Inventariseer eerst de status van de `Spooler`-service, de geïnstalleerde printers en de gebruikte driverversies (`MajorVersion` 3 of 4).

```powershell safe
# 1. Spooler-status, printers en driverversies controleren
Get-Service -Name Spooler | Select-Object Name, Status, StartType
Get-Printer | Select-Object Name, DriverName, PortName, PrinterStatus | Format-Table -AutoSize
Get-PrinterDriver | Select-Object Name, MajorVersion, Manufacturer, InfPath | Format-Table -AutoSize
```

Stop de Print Spooler, leeg vastgelopen spoolbestanden en stel driver-isolatie (`2` = Isolated) in voor een verdachte 64-bits V3-driver in het register voordat je de service weer start.

```powershell change admin
# 2. Spooler stoppen en vastgelopen wachtrijbestanden verwijderen
Stop-Service -Name Spooler -Force
Remove-Item -Path "C:\Windows\System32\spool\PRINTERS\*" -Force -ErrorAction SilentlyContinue

# 3. Specifieke V3-driver op 'Isolated' (2) zetten in het register
$driverNaam = "HP Universal Printing PCL 6"
$regPad = "HKLM:\SYSTEM\CurrentControlSet\Control\Print\Environments\Windows x64\Drivers\Version-3\$driverNaam"
if (Test-Path $regPad) {
    Set-ItemProperty -Path $regPad -Name "DriverIsolation" -Value 2 -Type DWord
}

Start-Service -Name Spooler
```

Blijft een driver onbruikbaar of corrupt, verwijder dan eerst de gekoppelde printer, verwijder daarna het driverobject inclusief het pakket uit de Driver Store en ruim zo nodig het achtergebleven `oem*.inf`-pakket op met `pnputil`.

```powershell change admin
# 4. Printer en corrupte printerdriver verwijderen
Remove-Printer -Name "Kantoor-MFP-2eVerdieping" -ErrorAction SilentlyContinue
Remove-PrinterDriver -Name "HP Universal Printing PCL 6" -RemoveFromDriverStore

# 5. Controleren op achtergebleven printer-INF-pakketten in de Driver Store
pnputil /enum-drivers /class Printer
# Indien nodig specifiek pakket verwijderen (vervang oem42.inf door het gevonden nummer):
# pnputil /delete-driver oem42.inf /uninstall /force
```

## Voorbeeld

Onderstaande uitvoer van `Get-PrinterDriver` toont direct welke drivers nog op de oudere `V3`-architectuur draaien en waar het bijbehorende INF-bestand staat.

```text output
Name                           MajorVersion Manufacturer InfPath
----                           ------------ ------------ -------
Microsoft Print To PDF                    4 Microsoft    C:\WINDOWS\System32\DriverStore\FileRepository\prnms009.inf_amd64_...
HP Universal Printing PCL 6               3 HP           C:\WINDOWS\System32\DriverStore\FileRepository\hpcu250u.inf_amd64_...
Brother Mono Universal Driver             3 Brother      C:\WINDOWS\System32\DriverStore\FileRepository\brpri19a.inf_amd64_...
```

## Veelvoorkomende fouten

- **`Remove-PrinterDriver` uitvoeren terwijl een printer de driver nog gebruikt**: PowerShell weigert de driver te verwijderen met de melding dat deze in gebruik is. Verwijder eerst alle wachtrijen (`Remove-Printer`) die aan die driver gekoppeld zijn en herstart desnoods `Spooler` één keer.
- **Alleen de printer verwijderen via Instellingen**: De beschadigde driver blijft dan in de Windows Driver Store achter, waardoor Windows bij opnieuw toevoegen exact dezelfde corrupte bestanden hergebruikt. Gebruik `-RemoveFromDriverStore` of `pnputil /delete-driver`.
- **Verkeerde registersleutel aanpassen voor V4-drivers**: V4-drivers staan onder `Version-4`, maar ondersteunen van nature al isolatie. Handmatige isolatie via `Version-3` is primair bedoeld voor oudere V3-drivers.
- **Eventlog `PrintService/Operational` vergeten**: Schakel bij lastige printstoringen het logboek `Microsoft-Windows-PrintService/Operational` in via Event Viewer om exact te zien welke afdruktaak of gebruiker de crash triggert.

## Controle achteraf

Controleer of `Spooler` stabiel draait, of een geïsoleerde driver daadwerkelijk `PrintIsolationHost.exe` start bij gebruik en of een testpagina foutloos wordt verwerkt.

```powershell safe
Get-Service -Name Spooler | Select-Object Name, Status
Get-Process -Name spoolsv, PrintIsolationHost -ErrorAction SilentlyContinue | Select-Object ProcessName, Id, CPU
Get-Printer | Select-Object Name, DriverName, PrinterStatus | Format-Table -AutoSize
```

---
id: win-diag-audio-service-audiosrv-herstellen
title: Windows Audio (Audiosrv) en Audio Endpoint Builder herstarten en driverconflicten oplossen
category: windows
subcategory: Diagnostiek en Herstel
description: Herstel uitgevallen geluid of een rood kruis bij het luidsprekerpictogram op Windows 11 door Audiosrv, AudioEndpointBuilder en conflicterende geluidsdrivers systematisch te controleren en te herstarten.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Audio, Apparaatbeheer]
tags: [audiosrv, audioendpointbuilder, geluid, windows-audio, driverconflict, pnpdevice, bluetooth-audio, windows-11, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-diag-eventlog-system-app-security-ids, win-diag-print-spooler-driver-isolatie-client, event-viewer-get-winevent-wevtutil]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows 11-werkstation plotseling geen geluid meer geeft, een rood kruis bij het volumepictogram toont ("Er is geen uitvoerapparaat gevonden") of vastloopt bij het wisselen tussen een USB-dock, Bluetooth-headset en interne luidsprekers, ligt de oorzaak vaak bij een vastgelopen **Windows Audio-service (`Audiosrv`)**, de **Windows Audio Endpoint Builder (`AudioEndpointBuilder`)** of een driverconflict na slaapstand. Met een gerichte controle in PowerShell los je het probleem snel op zonder het systeem direct te herstarten.

## Belangrijkste onderdelen en parameters

Het Windows-audiosubsysteem is afhankelijk van meerdere samenwerkende services en PnP-apparaten.

| Onderdeel | Naam / Klasse | Functie en afhankelijkheid |
| --- | --- | --- |
| `Audiosrv` | Windows Audio | Beheert alle audiostreams voor Windows-applicaties |
| `AudioEndpointBuilder` | Windows Audio Endpoint Builder | Detecteert en beheert audio-eindpunten (luidsprekers, microfoons, headsets); `Audiosrv` is hiervan afhankelijk |
| `RpcSs` | Remote Procedure Call (RPC) | Basisservice waarop beide audioservices leunen |
| `MEDIA`-klasse | `Get-PnpDevice -Class MEDIA` | Fysieke geluidskaarten, Realtek/Intel SST-controllers, HDMI/DisplayPort- en USB-audio |
| `AudioEndpoint`-klasse | `Get-PnpDevice -Class AudioEndpoint` | Logische uitvoer- en invoerapparaten zoals zichtbaar in `mmsys.cpl` |

## Stappenplan en commando's

Controleer eerst de status van de audioservices en bekijk of er audioapparaten in de foutstatus (`Error` of `Degraded`) staan.

```powershell safe
# 1. Status van audioservices en hun afhankelijkheden controleren
Get-Service -Name AudioEndpointBuilder, Audiosrv, RpcSs | Select-Object Name, Status, StartType | Format-Table -AutoSize

# 2. Alle audio-controllers en eindpunten opvragen
Get-PnpDevice -Class MEDIA, AudioEndpoint |
    Select-Object Class, Status, FriendlyName, InstanceId |
    Format-Table -AutoSize
```

Herstart daarna eerst `AudioEndpointBuilder` (met `-Force`, omdat `Audiosrv` ervan afhankelijk is) en start beide services weer op. Dit lost het merendeel van vastgelopen audio-endpoints direct op.

```powershell change admin
# 3. AudioEndpointBuilder en Audiosrv in de juiste volgorde herstarten
Restart-Service -Name AudioEndpointBuilder -Force
Start-Service -Name Audiosrv
Get-Service -Name AudioEndpointBuilder, Audiosrv | Select-Object Name, Status
```

Blijft een specifiek apparaat (zoals een USB-headset, Realtek-chip of Intel Smart Sound Technology-controller) in de foutstatus staan of weigert het geluid na slaapstand, herstart dan het specifieke PnP-apparaat met `Disable-PnpDevice` en `Enable-PnpDevice` of via `pnputil`.

```powershell change admin
# 4. Specifiek audioapparaat met status Error opnieuw initialiseren
$foutApparaat = Get-PnpDevice -Class MEDIA | Where-Object { $_.Status -ne 'OK' } | Select-Object -First 1
if ($foutApparaat) {
    Disable-PnpDevice -InstanceId $foutApparaat.InstanceId -Confirm:$false
    Start-Sleep -Seconds 2
    Enable-PnpDevice -InstanceId $foutApparaat.InstanceId -Confirm:$false
}
```

## Voorbeeld

Onderstaande voorbeelduitvoer van `Get-PnpDevice` toont een veelvoorkomend driverconflict waarbij de Intel Smart Sound-controller in de foutstatus staat terwijl HDMI-audio wel werkt.

```text output
Class         Status FriendlyName                                          InstanceId
-----         ------ ------------                                          ----------
MEDIA         Error  Intel(R) Smart Sound Technology for Digital Microph.. INTELAUDIO\CTLR_DEV_51C8&...
MEDIA         OK     NVIDIA High Definition Audio                          HDAUDIO\FUNC_01&VEN_10DE&...
AudioEndpoint OK     DELL U2723QE (NVIDIA High Definition Audio)           SWD\MMDEVAPI\{0.0.0.00000000}...
```

In dit geval werkt geluid via de monitor nog wel, maar zijn de interne laptopspeakers en microfoon verdwenen totdat de Intel SST-driver wordt herstart of bijgewerkt.

## Veelvoorkomende fouten

- **Alleen `Audiosrv` herstarten terwijl `AudioEndpointBuilder` vastzit**: Omdat `Audiosrv` leunt op `AudioEndpointBuilder`, moet je bij verdwenen uitvoerapparaten altijd `AudioEndpointBuilder` herstarten en daarna controleren of `Audiosrv` weer op `Running` staat.
- **Geluidsuitvoer naar een monitor zonder speakers over het hoofd zien**: Na het aansluiten van een USB-C-dock of HDMI-kabel schakelt Windows soms automatisch over naar het beeldscherm als standaardapparaat. Controleer dit snel via `mmsys.cpl`.
- **Audio Enhancements of exclusieve modus negeren**: Kraakgeluid of stilte in Teams/Zoom wordt vaak veroorzaakt door OEM-geluidsverbeteringen of een applicatie die exclusieve controle opeist. Schakel onder **Geluidseigenschappen -> Geavanceerd** tijdelijk *Audioverbeteringen* uit om dit uit te sluiten.
- **Bluetooth Hands-Free (HFP) versus Stereo (A2DP) verwarren**: Wanneer een microfoon actief wordt op een Bluetooth-headset, schakelt Windows naar het lagere kwaliteit Hands-Free-profiel. Controleer of het juiste uitvoer- én invoerapparaat geselecteerd is.

## Controle achteraf

Verifieer dat beide audioservices draaien, alle audioapparaten status `OK` hebben en open het klassieke geluidsvenster (`mmsys.cpl`) om het standaard uitvoerapparaat te testen.

```powershell safe
Get-Service -Name AudioEndpointBuilder, Audiosrv | Select-Object Name, Status, StartType
Get-PnpDevice -Class MEDIA, AudioEndpoint | Where-Object { $_.Status -ne 'OK' }
Start-Process mmsys.cpl
```

---
id: win-diag-windows-store-wsreset-appx-register
title: Beschadigde ingebouwde Windows-apps (Rekenmachine, Foto's, Store) herstellen met wsreset en Add-AppxPackage
category: windows
subcategory: Windows 11 Beheer
description: Herstel ingebouwde Windows 10/11-apps zoals Microsoft Store, Rekenmachine en Foto's die direct sluiten of niet starten met wsreset, Reset-AppxPackage en Add-AppxPackage.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Appx, Microsoft Store]
tags: [wsreset, add-appxpackage, get-appxpackage, microsoft-store, windows-apps, appx, rekenmachine, fotos, windows-11, herstel]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-store-app-foutonderzoek, win-diag-eventlog-system-app-security-ids, win-diag-windows-search-wsearch-rebuilding]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ingebouwde moderne Windows-applicaties (UWP/MSIX-pakketten zoals Microsoft Store, Rekenmachine, Foto's en Knipprogramma) kunnen na een profielmigratie, afgebroken update of beschadigde app-cache weigeren op te starten of direct na het splashscreen sluiten. In plaats van direct een heel gebruikersprofiel opnieuw aan te maken, kun je gericht de Store-cache legen met `wsreset.exe`, een individuele app resetten met `Reset-AppxPackage` of het manifest opnieuw registreren met `Add-AppxPackage`.

## Belangrijkste onderdelen en parameters

Werk bij voorkeur van licht naar zwaar: begin met het legen van de cache of het resetten van één app en registreer pas opnieuw als de app-registratie daadwerkelijk kapot is.

| Hulpmiddel / Cmdlet | Scope | Doel en effect |
| --- | --- | --- |
| `wsreset.exe` | Huidige gebruiker | Leegt de Microsoft Store-cache zonder geïnstalleerde apps te verwijderen en opent Store opnieuw |
| `Get-AppxPackage` | Gebruiker of `-AllUsers` | Toont geïnstalleerde Appx-pakketten, versies, `Status` en `InstallLocation` |
| `Reset-AppxPackage` | Huidige gebruiker | Wist lokale app-data en instellingen van één specifieke app (vergelijkbaar met *Opnieuw instellen* in Instellingen) |
| `Add-AppxPackage -DisableDevelopmentMode -Register` | Huidige gebruiker | Registreert het `AppXManifest.xml` van een bestaand pakket opnieuw in het gebruikersprofiel |
| `Get-AppxProvisionedPackage -Online` | Systeem (alle nieuwe gebruikers) | Controleert welke ingebouwde apps in de Windows-image zijn meegeleverd |

## Stappenplan en commando's

Controleer eerst de status van de problematische apps (bijvoorbeeld Store, Rekenmachine en Foto's) voor het huidige gebruikersaccount.

```powershell safe
# 1. Status en installatielocatie van ingebouwde apps controleren
Get-AppxPackage | Where-Object { $_.Name -match 'WindowsStore|WindowsCalculator|Windows\.Photos' } |
    Select-Object Name, Version, Status, InstallLocation |
    Format-Table -AutoSize
```

Leeg bij Store-downloadfouten of een wit scherm eerst de Microsoft Store-cache met `wsreset.exe` (uitvoeren in de context van de getroffen gebruiker).

```cmd safe
:: 2. Microsoft Store-cache legen (Store opent automatisch na enkele seconden)
wsreset.exe
```

Als een specifieke app zoals Rekenmachine of Foto's direct crasht, reset je eerst dat pakket. Werkt de app daarna nog steeds niet, registreer dan het manifest opnieuw vanuit `InstallLocation`.

```powershell change admin
# 3. Specifieke app resetten (voorbeeld: Rekenmachine)
Get-AppxPackage -Name "Microsoft.WindowsCalculator" | Reset-AppxPackage

# 4. Microsoft Store opnieuw registreren op basis van het aanwezige AppXManifest.xml
$store = Get-AppxPackage -AllUsers -Name "Microsoft.WindowsStore" | Select-Object -First 1
if ($store) {
    Add-AppxPackage -DisableDevelopmentMode -Register "$($store.InstallLocation)\AppXManifest.xml"
}
```

Wanneer meerdere ingebouwde apps ontbreken of beschadigd zijn, kun je gericht alle standaard systeem- en Windows-apps opnieuw registreren zonder bestaande gebruikersdata te wissen.

```powershell change admin
# 5. Alle aanwezige ingebouwde Windows-apps opnieuw registreren voor het huidige profiel
Get-AppxPackage -AllUsers | ForEach-Object {
    $manifest = Join-Path $_.InstallLocation "AppXManifest.xml"
    if (Test-Path $manifest) {
        Add-AppxPackage -DisableDevelopmentMode -Register $manifest -ErrorAction SilentlyContinue
    }
}
```

## Voorbeeld

Hieronder zie je een voorbeelduitvoer van `Get-AppxPackage` waarbij de status gezond (`Ok`) is en het exacte pad naar `InstallLocation` zichtbaar wordt.

```text output
Name                        Version         Status InstallLocation
----                        -------         ------ ---------------
Microsoft.WindowsCalculator 11.2405.2.0     Ok     C:\Program Files\WindowsApps\Microsoft.WindowsCalculator_11.2405.2.0_x64__8wekyb3d8bbwe
Microsoft.Windows.Photos    2024.11070.1500 Ok     C:\Program Files\WindowsApps\Microsoft.Windows.Photos_2024.11070.15001.0_x64__8wekyb3d8bbwe
Microsoft.WindowsStore      22408.1401.1.0  Ok     C:\Program Files\WindowsApps\Microsoft.WindowsStore_22408.1401.1.0_x64__8wekyb3d8bbwe
```

## Veelvoorkomende fouten

- **`Add-AppxPackage` uitvoeren onder een apart administratoraccount in plaats van de getroffen gebruiker**: Appx-registraties zijn per gebruikersprofiel. Als je een UAC-prompt bevestigt met een ander admin-account, registreer je de apps voor de admin en niet voor de eindgebruiker.
- **De map `C:\Program Files\WindowsApps` handmatig van rechten veranderen**: Het overnemen van eigenaarschap of wijzigen van NTFS-rechten op `WindowsApps` beschadigt de sandbox-beveiliging en breekt vaak álle moderne apps. Laat de machtigingen altijd intact.
- **Rode waarschuwingen tijdens bulk-herregistratie aanzien voor kritieke fouten**: Bij het herregistreren van alle pakketten geeft PowerShell foutmeldingen voor apps die momenteel geopend zijn (zoals `ShellExperienceHost`) of waarvan een hogere versie al actief is. Sluit open apps vooraf en negeer meldingen over geopende systeemhosts.
- **Vergeten dat de `AppX Deployment Service (AppXSvc)` nodig is**: Als `AppXSvc` is geblokkeerd of `SFC`/`DISM`-systeembestanden corrupt zijn, zal `Add-AppxPackage` blijven falen. Draai in dat geval eerst `DISM /Online /Cleanup-Image /RestoreHealth` en `sfc /scannow`.

## Controle achteraf

Controleer na het herstel of de status van de apps op `Ok` staat en start de getroffen applicatie direct vanuit PowerShell om te testen.

```powershell safe
Get-AppxPackage | Where-Object { $_.Name -match 'WindowsStore|WindowsCalculator|Windows\.Photos' } |
    Select-Object Name, Version, Status
Start-Process "ms-windows-store:"
Start-Process "calc.exe"
```

---
id: win-diag-kernel-power-41-hardware-vs-driver
title: Event ID 41 (Kernel-Power) systematisch onderscheiden: stroomuitval, oververhitting, RAM of GPU-driver
category: windows
subcategory: Diagnostiek en Herstel
description: Analyseer de XML-parameters van Event ID 41 (Kernel-Power) en gerelateerde crashdumps om op Windows 10/11 betrouwbaar onderscheid te maken tussen stroomuitval, hitte, RAM-fouten en drivercrashes.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Event Viewer, Hardware-diagnose]
tags: [kernel-power, event-id-41, bugcheckcode, bsod, minidump, ram, gpu-driver, oververhitting, voeding, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-client-eventlog-stroom-herstart-41-6008-1074, windows-geheugendiagnose-inplannen, win-diag-eventlog-system-app-security-ids]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

**Event ID 41 (`Microsoft-Windows-Kernel-Power`)** is een van de meest misbegrepen meldingen in Windows. De melding betekent alleen dat Windows na een herstart vaststelde dat het systeem niet netjes was afgesloten — niet automatisch dat de voeding defect is. Door de onderliggende XML-velden (`BugcheckCode`, `PowerButtonTimestamp`) te combineren met minidumps, thermische events en geheugentests, bepaal je gericht of de oorzaak bij een drivercrash (BSOD), RAM, GPU-driver, oververhitting of daadwerkelijke stroomuitval ligt.

## Belangrijkste onderdelen en parameters

Elke Event ID 41 bevat gestructureerde `EventData`-velden die direct richting geven aan het onderzoek.

| Scenario | `BugcheckCode` | `PowerButtonTimestamp` | Waarschijnlijke oorzaak en vervolgstap |
| --- | --- | --- | --- |
| Stopfout (BSOD) | Ongelijk aan `0` (bijv. `278` / `0x116`) | `0` | Kernel- of drivercrash (vaak GPU-driver, opslagdriver of defect RAM); analyseer `C:\Windows\Minidump` |
| Geforceerde reset door gebruiker | `0` | Ongelijk aan `0` | Gebruiker hield de aan/uit-knop 4+ seconden in, meestal na een vastloper (freeze) |
| Plotselinge stroomuitval / thermische trip | `0` | `0` | Voeding (PSU), accudefect, losse stekker, moederbord of directe thermische noodstop zonder BSOD |
| Slaapstand- of S0 Modern Standby-crash | `0` of niet-nul | `0` | `SleepInProgress` ongelijk aan `0`; controleer BIOS/UEFI, chipset- en netwerkdrivers |

## Stappenplan en commando's

Lees eerst de ruwe XML-velden van de meest recente Event ID 41-meldingen uit met PowerShell, zodat je `BugcheckCode` zowel decimaal als hexadecimaal ziet.

```powershell safe
# 1. XML-details van de laatste 10 Kernel-Power 41 gebeurtenissen uitlezen
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-Kernel-Power'
    Id           = 41
} -MaxEvents 10 -ErrorAction SilentlyContinue | ForEach-Object {
    $xml = [xml]$_.ToXml()
    $data = @{}
    foreach ($node in $xml.Event.EventData.Data) {
        $data[$node.Name] = $node.'#text'
    }
    $code = [int]$data['BugcheckCode']
    [PSCustomObject]@{
        Tijdstip             = $_.TimeCreated
        BugcheckDec          = $code
        BugcheckHex          = ('0x{0:X}' -f $code)
        PowerButtonTimestamp = $data['PowerButtonTimestamp']
        SleepInProgress      = $data['SleepInProgress']
    }
} | Format-Table -AutoSize
```

Controleer vervolgens of er crashdumps zijn aangemaakt, of er `BugCheck`-events (`1001`) of GPU-driverresets (`Display` Event ID `4101`) aanwezig zijn, en of Windows thermische waarschuwingen (`Kernel-Thermal` / `ACPI` / Event ID `86`) heeft gelogd.

```powershell safe
# 2. Aanwezige minidumps en volledige geheugendump controleren
Get-ChildItem -Path "C:\Windows\Minidump" -Filter "*.dmp" -ErrorAction SilentlyContinue |
    Select-Object Name, Length, LastWriteTime | Sort-Object LastWriteTime -Descending

# 3. Gerelateerde BugCheck (1001), GPU TDR-resets (4101) en thermische events (86) opzoeken
Get-WinEvent -FilterHashtable @{
    LogName   = 'System'
    Id        = 1001, 4101, 86
    StartTime = (Get-Date).AddDays(-7)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, ProviderName, Id, Message | Format-List
```

Staat `BugcheckCode` op `0x116` (`VIDEO_TDR_FAILURE`) of zie je herhaalde `4101`-events, update of herinstalleer dan de GPU-driver. Zie je wisselende bugcheckcodes zoals `0x1A` (`MEMORY_MANAGEMENT`) of `0x50` (`PAGE_FAULT_IN_NONPAGED_AREA`), plan dan direct een geheugentest in.

```cmd admin
:: 4. Windows Geheugendiagnose inplannen voor de volgende herstart
mdsched.exe
```

## Voorbeeld

Onderstaande uitvoer van het PowerShell-script laat direct het verschil zien tussen twee Kernel-Power 41-meldingen op hetzelfde systeem.

```text output
Tijdstip            BugcheckDec BugcheckHex PowerButtonTimestamp SleepInProgress
--------            ----------- ----------- -------------------- ---------------
14-12-2026 10:15:02         278 0x116       0                    0
12-12-2026 16:42:19           0 0x0         0                    0
```

De crash van `14-12-2026` heeft `BugcheckHex = 0x116` (`VIDEO_TDR_FAILURE`), wat rechtstreeks wijst op een GPU-driver- of videokaartprobleem. De melding van `12-12-2026` had `BugcheckHex = 0x0` en `PowerButtonTimestamp = 0`, wat past bij een plotselinge stroomonderbreking of thermische noodstop.

## Veelvoorkomende fouten

- **Alleen naar Event ID 41 kijken zonder `BugcheckCode` om te rekenen naar hexadecimaal**: In de standaardweergave toont Event Viewer `278` in plaats van `0x116`, waardoor de bekende stopcode niet direct opvalt.
- **Geen minidumps vinden omdat het wisselbestand (pagefile) is uitgeschakeld**: Zonder actief wisselbestand op `C:` kan Windows geen dump schrijven en blijft `BugcheckCode` soms leeg of ontbreekt het `.dmp`-bestand.
- **Fast Startup (Snel opstarten) negeren bij periodieke crashes**: Bij een corrupte hibernatie-sessie (`hiberfil.sys`) veroorzaakt Snel opstarten terugkerende Kernel-Power 41-meldingen bij het ontwaken. Test tijdelijk met `powercfg /h off` of een volledige herstart.
- **Overklokken of XMP-geheugenprofielen overslaan**: Instabiele XMP/EXPO-profielen in de UEFI veroorzaken willekeurige crashes die op een defecte voeding of corrupte Windows-installatie lijken.

## Controle achteraf

Controleer na een driverupdate, BIOS-aanpassing of hardwarevervanging of crashdump-logging correct is ingeschakeld en monitor het `System`-logboek gedurende enkele werkdagen op nieuwe Event ID `41`-meldingen.

```powershell safe
Get-CimInstance -ClassName Win32_OSRecoveryConfiguration | Select-Object DebugInfoType, MiniDumpDirectory, AutoReboot
Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Kernel-Power'; Id = 41; StartTime = (Get-Date).AddDays(-3) } -ErrorAction SilentlyContinue
```

---
id: win-diag-offline-herstel-notepad-regedit-winre
title: Vanuit WinRE Opdrachtprompt offline bestanden veiligstellen, register laden en problematische updates verwijderen
category: windows
subcategory: Diagnostiek en Herstel
description: Gebruik de Windows Recovery Environment (WinRE) Opdrachtprompt om bij een niet-startende Windows 11-pc offline bestanden te kopiëren, een offline registerhive te laden en problematische updates terug te draaien.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, WinRE, DISM, Robocopy, Register]
tags: [winre, offline-herstel, opdrachtprompt, notepad, regedit, reg-load, dism, robocopy, windows-update, herstel]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-winre-opstartherstel-opdrachtprompt, win-diag-kernel-power-41-hardware-vs-driver, win-diag-eventlog-system-app-security-ids]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Windows 10/11 na een foutieve update, driverwijziging of registerfout niet meer opstart en zelfs Veilige modus faalt, biedt de **Opdrachtprompt in Windows Recovery Environment (WinRE)** nog steeds volledige toegang tot de schijf. Vanuit deze minimale herstelomgeving (`X:\windows\system32`) kun je zonder extra reddingstools gebruikersbestanden veiligstellen naar USB, een offline registerhive (`SYSTEM` of `SOFTWARE`) bewerken en een problematische cumulatieve update of openstaande update-actie offline verwijderen met `DISM`.

## Belangrijkste onderdelen en parameters

In WinRE draait Windows vanuit een RAM-schijf (`X:`), waardoor de echte Windows-partitie vaak een andere stationsletter heeft (zoals `D:` of `E:`). Controleer dit altijd eerst.

| Hulpmiddel in WinRE | Commando | Praktische toepassing |
| --- | --- | --- |
| `diskpart` (`list volume`) | Partities en stationsletters opvragen | Vaststellen welke letter de echte Windows-partitie en de USB-schijf hebben |
| `notepad.exe` | Grafisch bestandsdialoog openen (`Bestand -> Openen`) | Snel bladeren door mappen en bestanden kopiëren/plakken naar USB zonder Verkenner |
| `robocopy` | Robuuste mapkopie met herpogingen | Grote gebruikersprofielen betrouwbaar veiligstellen naar een externe schijf |
| `reg load` / `reg unload` | Offline hive koppelen in `regedit.exe` | Defecte driver- of service-instellingen in `SYSTEM` of `SOFTWARE` offline aanpassen |
| `dism /Image:<letter>:\` | Offline image- en pakketbeheer | Openstaande update-acties terugdraaien (`/RevertPendingActions`) of pakket verwijderen |

## Stappenplan en commando's

Start het systeem op in WinRE (**Problemen oplossen -> Geavanceerde opties -> Opdrachtprompt**) en bepaal eerst de juiste stationsletters van de Windows-installatie en een eventueel aangesloten USB-schijf.

```cmd admin
:: 1. Stationsletters vaststellen (typ 'list volume' en daarna 'exit')
diskpart
:: Controleer daarna op de gevonden schijfletter (hier als voorbeeld D:) of \Windows bestaat
dir D:\Windows
```

Stel eerst kritieke gebruikersdata veilig voordat je wijzigingen aanbrengt. Je kunt `notepad.exe` starten en via **Bestand -> Openen** (met bestandstype **Alle bestanden**) grafisch door mappen bladeren, of `robocopy` gebruiken voor hele mappen.

```cmd admin
:: 2. Gebruikersbestanden veiligstellen van D: naar externe USB-schijf E:
robocopy "D:\Users\j.bakker\Documents" "E:\Backup_j.bakker\Documents" /E /R:1 /W:1 /XJ
```

Als een foutieve driver of service de opstart blokkeert, laad je de offline `SYSTEM`-registerhive tijdelijk onder `HKLM\OFFLINE_SYSTEM`, pas je de sleutel aan in `regedit.exe` (bijvoorbeeld `Start = 4` om een defecte driver uit te schakelen) en ontkoppel je de hive daarna verplicht weer.

```cmd admin
:: 3. Offline SYSTEM-registerhive laden, bewerken en weer netjes ontkoppelen
reg load HKLM\OFFLINE_SYSTEM D:\Windows\System32\config\SYSTEM
regedit.exe
:: Sluit regedit volledig voordat je de hive ontkoppelt:
reg unload HKLM\OFFLINE_SYSTEM
```

Begon het opstartprobleem direct na een Windows Update, draai dan eerst openstaande update-acties terug of verwijder het meest recente updatepakket met `DISM`.

```cmd admin
:: 4. Openstaande update-acties terugdraaien
dism /Image:D:\ /Cleanup-Image /RevertPendingActions

:: 5. Geïnstalleerde updatepakketten tonen en een problematisch pakket verwijderen
dism /Image:D:\ /Get-Packages /Format:Table
:: Vervang de pakketnaam door de exacte naam uit de lijst hierboven:
dism /Image:D:\ /Remove-Package /PackageName:Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.2605.1.1
```

## Voorbeeld

Onderstaande uitvoer van `dism /Image:D:\ /Get-Packages /Format:Table` laat zien hoe je het meest recent geïnstalleerde cumulatieve updatepakket herkent aan de installatiedatum.

```text output
Package Identity                                                                 | State     | Release Type    | Install Time
---------------------------------------------------------------------------------+-----------+-----------------+-------------------
Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.2314.1.1                     | Superseded| Security Update | 13-11-2026 08:12
Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.2605.1.1                     | Installed | Security Update | 14-12-2026 07:45
```

Het pakket met status `Installed` en de datum van de storing (`14-12-2026`) is de directe kandidaat voor `/Remove-Package`.

## Veelvoorkomende fouten

- **Blind aannemen dat Windows op `C:` staat in WinRE**: Vaak wijst WinRE `C:` toe aan de systeemgereserveerde partitie en `D:` aan de echte Windows-partitie. Controleer altijd met `diskpart` (`list volume`) en `dir D:\Windows`.
- **Vergeten een geladen registerhive te ontkoppelen met `reg unload`**: Als je herstart zonder `reg unload`, kan de hive beschadigd raken of niet correct worden weggeschreven. Sluit `regedit.exe` altijd eerst voordat je `reg unload` uitvoert.
- **BitLocker-versleuteling over het hoofd zien**: Als de Windows-partitie met BitLocker is vergrendeld en nog niet is ontgrendeld, kun je de bestanden niet lezen. Ontgrendel de schijf eerst vanuit WinRE met `manage-bde -unlock D: -RecoveryPassword <48-cijferige-herstelcode>`.
- **`/XJ` vergeten bij `robocopy` op een gebruikersprofiel**: Zonder `/XJ` (exclude junction points) kan `robocopy` vastlopen in oneindige lussen op Windows-knooppunten zoals `Application Data`.

## Controle achteraf

Verifieer dat alle geladen hives zijn ontkoppeld, dat de kopie op de USB-schijf compleet is en herstart het werkstation normaal via `wpeutil reboot` om te testen of Windows weer doorstart.

```cmd admin
dir E:\Backup_j.bakker\Documents
dism /Image:D:\ /Get-Packages /Format:Table
wpeutil reboot
```
