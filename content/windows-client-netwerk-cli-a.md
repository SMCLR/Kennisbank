---
id: windows-hosts-bestand-aanpassen-testen
title: Windows hosts-bestand aanpassen en testen
category: windows
subcategory: Clientnetwerk en CLI
description: Legt uit hoe je op Windows lokale naamresolutie instelt via het hosts-bestand en de werking betrouwbaar test.
kind: procedure
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: beginner
tech: [Windows, DNS, PowerShell, CMD]
tags: [hosts, hosts-bestand, naamresolutie, dns, etc, drivers, ipconfig, flushdns, resolve-dnsname, ping, netwerk, windows]
wp: [B1-K1-W2, B1-K2-W1, P2-K2-W1]
related: [ipconfig-ip-configuratie, windows-ipv6-client-configuratie-testen, cmd-basiscommandos-naslag, windows-route-print-statische-route-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows Networking Documentation | https://learn.microsoft.com/en-us/windows-server/networking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Windows `hosts`-bestand koppelt lokaal hostnamen aan IP-adressen nog voordat een DNS-server wordt geraadpleegd. Je gebruikt dit vooral bij migraties, testomgevingen, tijdelijke omleidingen of troubleshooting wanneer een DNS-record nog niet bestaat of nog niet publiek actief mag zijn.

## Werking en overzicht

Windows leest het bestand `C:\Windows\System32\drivers\etc\hosts` als tekstbestand zonder extensie. Elke regel bevat een IPv4- of IPv6-adres gevolgd door een of meer hostnamen, gescheiden door spaties of tabs. Regels die beginnen met `#` zijn commentaar.

| Onderdeel | Waarde of gedrag | Opmerking |
| :--- | :--- | :--- |
| Bestandspad | `C:\Windows\System32\drivers\etc\hosts` | Vereist administratorrechten om te wijzigen |
| Prioriteit | Vóór externe DNS-queries | Wordt geladen in de lokale DNS-clientcache |
| IP-versies | IPv4 en IPv6 | Beide notaties mogen in hetzelfde bestand staan |
| Testtool `ping` / `Resolve-DnsName` | Gebruikt `hosts`-bestand | Geschikt om lokale omleiding te verifiëren |
| Testtool `nslookup` | Negeert `hosts`-bestand | Vraagt rechtstreeks aan de ingestelde DNS-server |

> [!VERIFIEER] Endpointbeveiliging (zoals Microsoft Defender of EDR-agents) en bedrijfsbeleid kunnen schrijfacties op het `hosts`-bestand blokkeren of automatisch terugdraaien. Controleer bij beheerde clients of uitzonderingen zijn toegestaan.

## Aanpassen via PowerShell en Kladblok

Maak eerst een back-up van het huidige bestand, bekijk de inhoud en voeg daarna de gewenste regel toe vanuit een PowerShell-sessie met administratorrechten.

```powershell safe
$hostsPath = "$env:SystemRoot\System32\drivers\etc\hosts"
Get-Content -Path $hostsPath
```

```powershell change admin
$hostsPath = "$env:SystemRoot\System32\drivers\etc\hosts"
Copy-Item -Path $hostsPath -Destination "$hostsPath.bak" -Force
Add-Content -Path $hostsPath -Value "`r`n10.20.10.5`tsrv-01.contoso.local srv-01"
ipconfig /flushdns
```

Wil je het bestand handmatig bewerken met een editor, start Kladblok dan verhoogd vanaf de opdrachtregel:

```cmd change admin
notepad C:\Windows\System32\drivers\etc\hosts
```

## Voorbeeld

Hieronder zie je het resultaat van een controle nadat `srv-01.contoso.local` lokaal naar `10.20.10.5` is verwezen en de DNS-cache is geleegd.

```powershell safe
Resolve-DnsName -Name srv-01.contoso.local
Test-Connection -ComputerName srv-01.contoso.local -Count 2
```

```text output
Name                           Type   TTL   Section    IPAddress
----                           ----   ---   -------    ---------
srv-01.contoso.local           A      86400 Answer     10.20.10.5

Source        Destination     IPV4Address      IPV6Address   Bytes    Time(ms)
------        -----------     -----------      -----------   -----    --------
WS-01         srv-01.contoso… 10.20.10.5                     32       1
WS-01         srv-01.contoso… 10.20.10.5                     32       1
```

## Veelvoorkomende fouten

- **Opgeslagen als `hosts.txt`**: Kladblok voegt soms automatisch `.txt` toe als je bij Opslaan als niet kiest voor Alle bestanden. Windows negeert `hosts.txt` volledig.
- **Testen met `nslookup`**: `nslookup` bevraagt direct de DNS-server en slaat het `hosts`-bestand over. Gebruik `Resolve-DnsName`, `ping` of een browsertest.
- **Oude DNS- of browsercache**: Na een aanpassing kunnen Windows of browsers het vorige IP-adres vasthouden. Voer `ipconfig /flushdns` uit en herstart zo nodig de browser.
- **Tijdelijke regel vergeten weg te halen**: Na een migratie blijft een vergeten `hosts`-regel verkeer naar een oude of testserver sturen, wat lastige storingen veroorzaakt.

## Controle achteraf

Controleer of de juiste naam in de lokale resolvercache staat en of er geen dubbele of onbedoelde regels meer aanwezig zijn.

```powershell safe
Get-Content -Path "$env:SystemRoot\System32\drivers\etc\hosts" | Where-Object { $_ -and $_ -notmatch '^\s*#' }
ipconfig /displaydns | Select-String -Pattern "srv-01.contoso.local" -Context 0,5
```
---
id: windows-netwerkprofiel-openbaar-particulier-wijzigen
title: Windows netwerkprofiel wijzigen tussen Openbaar en Particulier
category: windows
subcategory: Clientnetwerk en CLI
description: Behandelt het controleren en aanpassen van Windows-netwerkcategorieen via PowerShell voor juiste firewallregels.
kind: procedure
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: beginner
tech: [Windows, PowerShell, Windows Firewall, NetConnection]
tags: [netwerkprofiel, public, private, domain, openbaar, particulier, firewall, get-netconnectionprofile, set-netconnectionprofile, nla, netwerkcategorie, windows]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [ipconfig-ip-configuratie, gpupdate-gpresult, services-processen-beheren, windows-wifi-profielen-exporteren-importeren-netsh]
status: practice
errorcodes: []
source: Microsoft Learn NetConnection Module | https://learn.microsoft.com/en-us/powershell/module/netconnection/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Defender Firewall koppelt regels aan het actieve netwerkprofiel van elke netwerkverbinding. Als een intern bedrijfs- of labnetwerk onterecht op `Public` staat, werken functies zoals bestandsdeling, RDP, WinRM of ping vaak niet. Met PowerShell controleer en wijzig je het profiel snel en reproduceerbaar.

## Overzicht van netwerkprofielen

De Network Location Awareness-service (`NlaSvc`) bepaalt bij het verbinden welk profiel actief wordt.

| Profielnaam | Nederlandse benaming | Typische toepassing | Firewallgedrag |
| :--- | :--- | :--- | :--- |
| `Public` | Openbaar | Gast-wifi, hotel, niet-vertrouwd netwerk | Streng; netwerkdetectie en delen standaard uit |
| `Private` | Particulier | Thuisnetwerk, losse test- of beheeromgeving | Soepeler; interne services en delen toegestaan |
| `DomainAuthenticated` | Domein | Active Directory-domein met bereikbare DC | Automatisch gekozen via AD-authenticatie en GPO |

> [!VERIFIEER] Een `DomainAuthenticated`-profiel kun je niet handmatig met `Set-NetConnectionProfile` afdwingen. De precieze opties in Instellingen verschillen per Windows 10/11-versie, maar de PowerShell-cmdlets in de module `NetConnection` zijn op alle ondersteunde versies beschikbaar.

## Netwerkprofiel bekijken en wijzigen

Vraag eerst alle actieve netwerkprofielen op om de juiste `InterfaceIndex` of `InterfaceAlias` te bepalen.

```powershell safe
Get-NetConnectionProfile
```

Wijzig vervolgens het profiel naar `Private` (of terug naar `Public`) in een PowerShell-venster met administratorrechten.

```powershell change admin
Set-NetConnectionProfile -InterfaceIndex 12 -NetworkCategory Private
```

Je kunt ook op adapternaam filteren, wat handig is in beheerscripts:

```powershell change admin
Set-NetConnectionProfile -InterfaceAlias "Ethernet0" -NetworkCategory Private
```

Wil je alle actieve verbindingen op een geïsoleerde testmachine direct op `Private` zetten:

```powershell change admin
Get-NetConnectionProfile | Set-NetConnectionProfile -NetworkCategory Private
```

## Voorbeeld

Op een werkstation in een testlab staat `Ethernet0` na een eerste installatie op `Public`, waardoor WinRM weigert. Na aanpassing naar `Private` wordt het nieuwe profiel direct actief.

```powershell safe
Get-NetConnectionProfile -InterfaceAlias "Ethernet0"
```

```text output
Name                     : contoso.local
InterfaceAlias           : Ethernet0
InterfaceIndex           : 12
NetworkCategory          : Private
DomainAuthenticationKind : None
IPv4Connectivity         : Internet
IPv6Connectivity         : LocalNetwork
```

## Veelvoorkomende fouten

- **Geen administratorrechten**: `Set-NetConnectionProfile` geeft `Access is denied` wanneer PowerShell niet als administrator is gestart.
- **Verkeerde netwerkadapter aangepast**: Op systemen met Hyper-V, VPN of meerdere NIC's moet je altijd vooraf de exacte `InterfaceIndex` controleren.
- **Domein-pc blijft hangen op `Public`**: Probeer dit niet met `Set-NetConnectionProfile` op `DomainAuthenticated` te forceren. Controleer liever de DNS-instellingen, de bereikbaarheid van de domeincontroller en herstart zo nodig de service `NlaSvc`.
- **Onveilige wifi op `Private` zetten**: Zet een openbaar netwerk buiten het bedrijf nooit op `Private`, omdat daarmee poorten voor lokale netwerkdiensten open gaan staan.

## Controle achteraf

Verifieer dat de juiste netwerkcategorie actief is en dat de Windows Firewall het bijbehorende profiel gebruikt.

```powershell safe
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, InterfaceIndex, NetworkCategory
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction
```
---
id: windows-ipv6-client-configuratie-testen
title: IPv6 op een Windows-client configureren en testen
category: windows
subcategory: Clientnetwerk en CLI
description: Toont hoe je IPv6-adressen, buren en routes op Windows uitleest, configureert en de bereikbaarheid test.
kind: command
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, IPv6, PowerShell, NetTCPIP]
tags: [ipv6, slaac, link-local, fe80, ping, test-netconnection, get-netipaddress, get-netneighbor, netsh, ipconfig, dns, windows]
wp: [B1-K1-W2, B1-K2-W1, P2-K2-W1]
related: [ipconfig-ip-configuratie, windows-hosts-bestand-aanpassen-testen, windows-route-print-statische-route-client, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn IPv6 for Windows | https://learn.microsoft.com/en-us/windows-server/networking/technologies/ipv6/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne Windows-clients gebruiken IPv6 standaard naast IPv4 (dual-stack). Wanneer een netwerk SLAAC, DHCPv6 of statische IPv6-adressen gebruikt, moet je adressen, standaardgateways, DNS-servers en bereikbaarheid gericht kunnen uitlezen en testen via de opdrachtregel.

## Veelvoorkomende IPv6-adrestypen op Windows

Een Windows-interface heeft bijna altijd meerdere IPv6-adressen tegelijk.

| Prefix | Adrestype | Doel op de client |
| :--- | :--- | :--- |
| `fe80::/10` | Link-Local | Communicatie binnen hetzelfde lokale subnet en Neighbor Discovery |
| `fd00::/8` | Unique Local (ULA) | Interne bedrijfs- en labnetwerken, niet routeerbaar op internet |
| `2000::/3` | Global Unicast | Publiek routeerbaar IPv6-adres via SLAAC of DHCPv6 |
| `::1/128` | Loopback | Lokale test van de eigen IPv6-stack |

> [!VERIFIEER] Microsoft raadt af om IPv6 volledig uit te schakelen op Windows-netwerkadapters, omdat interne Windows-componenten afhankelijk kunnen zijn van loopback- en IPv6-ondersteuning. Gebruik bij voorkeur IPv4-voorkeur via het register (`DisabledComponents`) als IPv4 tijdelijk voorrang moet krijgen.

## Inspecteren, configureren en testen

Bekijk eerst de actieve IPv6-adressen, gateway, DNS-servers en de Neighbor Discovery-tabel (de IPv6-tegenhanger van ARP).

```powershell safe
Get-NetIPAddress -AddressFamily IPv6 | Select-Object InterfaceAlias, IPAddress, PrefixLength, PrefixOrigin, AddressState
Get-NetRoute -AddressFamily IPv6 -DestinationPrefix "::/0"
Get-NetNeighbor -AddressFamily IPv6 | Select-Object InterfaceAlias, IPAddress, LinkLayerAddress, State
```

Stel indien nodig handmatig een statisch IPv6-adres en DNS-server in op een testinterface (met administratorrechten):

```powershell change admin
New-NetIPAddress -InterfaceAlias "Ethernet0" -IPAddress "fd20:10:10::25" -PrefixLength 64 -DefaultGateway "fd20:10:10::1"
Set-DnsClientServerAddress -InterfaceAlias "Ethernet0" -ServerAddresses ("fd20:10:10::5")
```

Test vervolgens naamresolutie (AAAA-record) en netwerkconnectiviteit over IPv6:

```powershell safe
Resolve-DnsName -Name srv-01.contoso.local -Type AAAA
ping -6 srv-01.contoso.local -n 2
Test-NetConnection -ComputerName fd20:10:10::5 -Port 443
```

## Voorbeeld

Hieronder zie je een typische uitvoer bij het opvragen van IPv6-adressen en het testen van verbinding naar server `srv-01.contoso.local` (`fd20:10:10::5`).

```text output
InterfaceAlias IPAddress             PrefixLength PrefixOrigin AddressState
-------------- ---------             ------------ ------------ ------------
Ethernet0      fd20:10:10::25                  64 Manual       Preferred
Ethernet0      fe80::4a21:9cff:fe10            64 WellKnown    Preferred

Pinging srv-01.contoso.local [fd20:10:10::5] with 32 bytes of data:
Reply from fd20:10:10::5: time<1ms
Reply from fd20:10:10::5: time<1ms

Ping statistics for fd20:10:10::5:
    Packets: Sent = 2, Received = 2, Lost = 0 (0% loss)
```

## Veelvoorkomende fouten

- **Zone-ID vergeten bij link-local ping**: Bij het pingen van een `fe80::`-adres moet je de interface-index meegeven, bijvoorbeeld `ping -6 fe80::1%12`, anders weet Windows niet via welke adapter het pakket weg moet.
- **IPv6-vinkje uitzetten in adaptereigenschappen**: Dit kan onverwachte problemen geven met diensten en oplostijden. Controleer liever de routeradvertenties (RA) en firewallregels.
- **ICMPv6 te streng geblokkeerd**: Als een firewall alle ICMPv6-berichten blokkeert, werkt Neighbor Discovery niet meer en valt de volledige IPv6-communicatie uit.
- **Geen AAAA-record in DNS**: `ping -6 hostnaam` mislukt als de DNS-server alleen een A-record (IPv4) bevat en geen AAAA-record voor het doel.

## Controle achteraf

Controleer de volledige IPv6-configuratie inclusief DNS-resolutie en standaardroute in een overzicht.

```powershell safe
Get-NetIPConfiguration -InterfaceAlias "Ethernet0"
Get-DnsClientServerAddress -InterfaceAlias "Ethernet0" -AddressFamily IPv6
```
---
id: windows-wifi-profielen-exporteren-importeren-netsh
title: Wifi-profielen beheren, exporteren en importeren met netsh wlan
category: windows
subcategory: Clientnetwerk en CLI
description: Legt uit hoe je op Windows draadloze netwerkprofielen uitleest, exporteert naar XML en importeert op andere clients.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Wi-Fi, netsh, WLAN]
tags: [wifi, wlan, netsh, profiel, exporteren, importeren, xml, sleutel, ssid, wachtwoord, uitrol, windows]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-netwerkprofiel-openbaar-particulier-wijzigen, cmd-basiscommandos-naslag, ipconfig-ip-configuratie, gpupdate-gpresult]
status: practice
errorcodes: []
source: Microsoft Learn Netsh Commands for Wireless Local Area Network | https://learn.microsoft.com/en-us/windows-server/networking/technologies/netsh/netsh-wlan | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `netsh wlan` beheer je opgeslagen wifi-profielen op Windows-clients vanaf de opdrachtregel. Dit is nuttig om draadloze instellingen snel over te zetten naar nieuwe werkstations, opgeslagen profielen te controleren tijdens storingen of verouderde SSID's op te schonen.

## Belangrijkste netsh wlan-commando's

| Commando | Werking | Rechten |
| :--- | :--- | :--- |
| `netsh wlan show profiles` | Toont alle opgeslagen wifi-profielen | Standaardgebruiker |
| `netsh wlan show profile name="SSID" key=clear` | Toont details en het opgeslagen wachtwoord | Administrator |
| `netsh wlan export profile` | Exporteert een of alle profielen naar XML | Administrator voor `key=clear` |
| `netsh wlan add profile` | Importeert een XML-profiel op de client | Administrator voor `user=all` |
| `netsh wlan delete profile name="SSID"` | Verwijdert een opgeslagen wifi-profiel | Administrator |
| `netsh wlan show interfaces` | Toont actieve verbinding, signaalsterkte en kanaal | Standaardgebruiker |

> [!VERIFIEER] Op recente Windows 11-builds kunnen privacy-instellingen voor locatie (Location Services) vereist zijn om wifi-informatie via sommige tools uit te lezen. Voor bedrijfsnetwerken met WPA2/WPA3-Enterprise worden wifi-profielen bij voorkeur via GPO of Intune uitgerold in plaats van losse XML-bestanden.

## Profielen inspecteren, exporteren en importeren

Bekijk eerst welke profielen aanwezig zijn en exporteer het gewenste profiel naar een bestaande map. Gebruik `key=clear` alleen wanneer je het profiel op een andere pc wilt importeren.

```cmd safe
netsh wlan show profiles
netsh wlan show interfaces
```

```cmd change admin
mkdir C:\Temp\WifiExport
netsh wlan export profile name="Contoso-Lab" folder="C:\Temp\WifiExport" key=clear
```

Importeer het geëxporteerde XML-bestand daarna op de doelcomputer voor alle gebruikers en verwijder eventueel een oud profiel:

```cmd change admin
netsh wlan add profile filename="C:\Temp\WifiExport\Wi-Fi-Contoso-Lab.xml" user=all
netsh wlan delete profile name="Contoso-Oud"
```

## Voorbeeld

Hieronder zie je de uitvoer bij het opvragen van profielen en het exporteren van het profiel `Contoso-Lab` op werkstation `WS-01`.

```text output
Profiles on interface Wi-Fi:

Group policy profiles (read only)
---------------------------------
    <None>

User profiles
-------------
    All User Profile     : Contoso-Lab
    All User Profile     : Contoso-Guest

Interface profile "Contoso-Lab" is saved in file "C:\Temp\WifiExport\Wi-Fi-Contoso-Lab.xml" successfully.
```

## Veelvoorkomende fouten

- **`key=clear` vergeten bij export naar een andere pc**: Zonder `key=clear` versleutelt Windows de sleutel met DPAPI voor de oorspronkelijke machine, waardoor de doel-pc het wachtwoord niet kan lezen.
- **XML met platte-tekstsleutel laten slingeren**: Een export met `key=clear` bevat het wifi-wachtwoord leesbaar in het XML-bestand. Verwijder het bestand direct na de import.
- **Doelmap bestaat niet**: `netsh wlan export profile` maakt de opgegeven map niet automatisch aan en geeft dan een foutmelding. Maak de map eerst aan met `mkdir`.
- **Verkeerde gebruikersscope bij import**: Zonder `user=all` (en zonder administratorrechten) is het profiel mogelijk niet beschikbaar vóór het aanmelden of voor andere gebruikers op dezelfde pc.

## Controle achteraf

Controleer op de doelcomputer of het nieuwe wifi-profiel is geladen en of tijdelijke XML-bestanden met sleutels weer zijn verwijderd.

```cmd safe
netsh wlan show profiles
netsh wlan show profile name="Contoso-Lab"
```

```powershell change admin
Remove-Item -Path "C:\Temp\WifiExport" -Recurse -Force
```
---
id: windows-route-print-statische-route-client
title: Routeringstabel bekijken met route print en statische routes beheren
category: windows
subcategory: Clientnetwerk en CLI
description: Behandelt het lezen van de Windows-routeringstabel en het toevoegen, testen en verwijderen van statische routes.
kind: command
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, TCP/IP, Routing, PowerShell]
tags: [route, route-print, statische-route, gateway, routingtabel, metric, persistent, new-netroute, get-netroute, tracert, netwerk, windows]
wp: [B1-K1-W2, B1-K2-W1, P2-K2-W1]
related: [ipconfig-ip-configuratie, windows-ipv6-client-configuratie-testen, windows-hosts-bestand-aanpassen-testen, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn Windows Route Command | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/route_ws2008 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke Windows-client beslist aan de hand van zijn lokale routeringstabel via welke interface en gateway netwerkverkeer wordt verstuurd. Wanneer een client meerdere netwerken bereikt (bijvoorbeeld een beheer-VLAN, testsubnet of VPN) moet je de routeringstabel kunnen lezen en gericht een statische route kunnen toevoegen of verwijderen.

## Overzicht van commando's

Windows ondersteunt zowel het klassieke `route`-commando als moderne PowerShell-cmdlets uit de module `NetTCPIP`.

| Actie | CMD-commando | PowerShell-equivalent |
| :--- | :--- | :--- |
| IPv4-routetabel tonen | `route print -4` | `Get-NetRoute -AddressFamily IPv4` |
| Tijdelijke route toevoegen | `route add 10.20.10.0 mask 255.255.255.0 10.10.0.254` | `New-NetRoute ... -PolicyStore ActiveStore` |
| Blijvende route toevoegen | `route -p add 10.20.10.0 mask 255.255.255.0 10.10.0.254` | `New-NetRoute` (standaard persistent) |
| Route verwijderen | `route delete 10.20.10.0` | `Remove-NetRoute -DestinationPrefix 10.20.10.0/24` |
| Route-pad testen | `tracert -d 10.20.10.5` | `Test-NetConnection 10.20.10.5 -TraceRoute` |

> [!VERIFIEER] Windows kiest routes eerst op basis van het meest specifieke prefix (longest prefix match) en daarna op de laagste gecombineerde metric (interface-metric plus route-metric). Automatische metric-berekening kan verschillen per interfacesnelheid en Windows-versie.

## Routeringstabel uitlezen en statische route beheren

Bekijk eerst de huidige IPv4-routeringstabel en controleer de interface-index en gateway-adressen.

```cmd safe
route print -4
```

Voeg een blijvende statische route toe naar het subnet `10.20.10.0/24` via gateway `10.10.0.254` met een expliciete metric en interface-index (administratorrechten vereist):

```cmd change admin
route -p add 10.20.10.0 mask 255.255.255.0 10.10.0.254 metric 20 if 12
```

Met PowerShell voeg je dezelfde persistente route als volgt toe of verwijder je deze later weer:

```powershell change admin
New-NetRoute -DestinationPrefix "10.20.10.0/24" -InterfaceIndex 12 -NextHop "10.10.0.254" -RouteMetric 20
Remove-NetRoute -DestinationPrefix "10.20.10.0/24" -NextHop "10.10.0.254" -Confirm:$false
```

## Voorbeeld

Hieronder zie je een ingekorte uitvoer van `route print -4` en `tracert` nadat de statische route naar `SRV-01` (`10.20.10.5`) is toegevoegd.

```text output
IPv4 Route Table
===========================================================================
Active Routes:
Network Destination        Netmask          Gateway       Interface  Metric
          0.0.0.0          0.0.0.0       10.10.0.1      10.10.0.50     25
       10.20.10.0    255.255.255.0     10.10.0.254      10.10.0.50     45
===========================================================================
Persistent Routes:
  Network Address          Netmask  Gateway Address  Metric
       10.20.10.0    255.255.255.0      10.10.0.254      20

Tracing route to 10.20.10.5 over a maximum of 30 hops
  1    <1 ms    <1 ms    <1 ms  10.10.0.254
  2     1 ms     1 ms     1 ms  10.20.10.5
```

## Veelvoorkomende fouten

- **Optie `-p` vergeten bij `route add`**: Zonder `-p` verdwijnt de statische route direct na een herstart van Windows.
- **Gateway ligt niet in het eigen subnet**: De opgegeven next-hop moet rechtstreeks bereikbaar zijn via de gekozen netwerkadapter, anders weigert Windows de route of blijft het verkeer hangen.
- **Meerdere standaardgateways instellen**: Twee default gateways (`0.0.0.0/0`) op een client met meerdere NIC's veroorzaken asymmetrische routering en onvoorspelbare uitval. Gebruik een default gateway en voeg voor aparte netwerken gerichte statische routes toe.
- **Subnetmasker komt niet overeen met het netwerkadres**: Een hostadres zoals `10.20.10.5` met masker `255.255.255.0` is ongeldig; gebruik `10.20.10.0` voor het subnet of `255.255.255.255` voor een enkele hostroute.

## Controle achteraf

Verifieer welke exacte route Windows kiest voor het doeladres `10.20.10.5` en controleer het pad met een traceroute.

```powershell safe
Find-NetRoute -RemoteIPAddress "10.20.10.5"
Get-NetRoute -DestinationPrefix "10.20.10.0/24"
```
