---
id: windows-firewall-regels-powershell-netfirewallrule
title: Windows Defender Firewall-regels beheren met PowerShell (NetSecurity)
category: netwerken
subcategory: Firewall
description: Laat zien hoe je met New-NetFirewallRule, Get-NetFirewallRule en Set-NetFirewallProfile firewallregels op Windows aanmaakt, controleert, beperkt en logt.
kind: command
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Netwerken, Windows, PowerShell, Firewall]
tags: [windows-firewall, new-netfirewallrule, get-netfirewallrule, powershell, netsecurity, firewallprofiel, poort, logging, remoteaddress]
wp: [B1-K1-W3, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Firewallregels op een Windows-machine reproduceerbaar beheren met PowerShell in plaats van door de grafische console te klikken. Zo kun je dezelfde regel op meerdere machines uitrollen en terugzien wat er is ingesteld.

## Regel aanmaken

Sta inkomend TCP-verkeer op poort 8080 toe, maar alleen vanuit het beheersubnet en alleen in de profielen Domain en Private:

```powershell
New-NetFirewallRule -DisplayName "Beheer-API 8080" `
  -Direction Inbound -Protocol TCP -LocalPort 8080 `
  -RemoteAddress 10.10.10.0/24 -Profile Domain,Private -Action Allow
```

Geef regels altijd een duidelijke naam. Je zoekt ze later op die naam terug.

## Regels opzoeken en controleren

```powershell
Get-NetFirewallRule -DisplayName "Beheer-API 8080" |
  Format-List DisplayName, Enabled, Direction, Action, Profile
Get-NetFirewallRule -DisplayName "Beheer-API 8080" | Get-NetFirewallPortFilter
Get-NetFirewallRule -DisplayName "Beheer-API 8080" | Get-NetFirewallAddressFilter
```

De poort en de adressen staan in aparte filterobjecten; daarom gebruik je de pipeline naar `Get-NetFirewallPortFilter` en `Get-NetFirewallAddressFilter`.

## Uitschakelen of verwijderen

```powershell
Disable-NetFirewallRule -DisplayName "Beheer-API 8080"
Remove-NetFirewallRule  -DisplayName "Beheer-API 8080"
```

Schakel bij twijfel eerst uit. Een uitgeschakelde regel kun je terugzetten, een verwijderde regel niet.

## Geblokkeerd verkeer loggen

```powershell
Set-NetFirewallProfile -Profile Domain,Private,Public -LogBlocked True `
  -LogFileName "%systemroot%\system32\LogFiles\Firewall\pfirewall.log"
Get-NetFirewallProfile | Format-Table Name, Enabled, DefaultInboundAction, LogBlocked
```

## Veelvoorkomende fouten

- De regel staat op profiel Domain, terwijl het netwerk als Public is herkend. Controleer met `Get-NetConnectionProfile`.
- Een Group Policy overschrijft lokale regels. Lokale wijzigingen lijken dan niet te werken.

## Controle achteraf

- Test vanaf een host in het beheersubnet met `Test-NetConnection <server> -Port 8080`.
- Test vanaf een ander subnet: de verbinding moet mislukken en in het log als `DROP` verschijnen.
---
id: powershell-bereikbaarheid-meerdere-hosts-script
title: PowerShell-script dat de bereikbaarheid van meerdere hosts en poorten controleert
category: netwerken
subcategory: Monitoring
description: Een leesbaar PowerShell-script dat een lijst hosts en poorten afloopt met Test-NetConnection en het resultaat als tabel en CSV-bestand oplevert.
kind: script
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Netwerken, Windows, PowerShell, TCP]
tags: [powershell, script, test-netconnection, bereikbaarheid, poortcheck, csv, monitoring, beschikbaarheid, automatisering]
wp: [B1-K2-W1, P2-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een wijziging of storing snel zien welke servers en diensten wel en niet bereikbaar zijn, zonder elke test met de hand te typen.

## Invoerbestand

Maak `doelen.csv`:

```text
Naam,Host,Poort
Webserver,web01.example.local,443
Mailserver,mail01.example.local,587
Fileserver,fs01.example.local,445
DNS,10.0.0.53,53
```

## Script

```powershell
# Controleert per regel of de host op de opgegeven TCP-poort antwoordt.
param(
  [string]$Bestand = ".\doelen.csv",
  [string]$Uitvoer = ".\bereikbaarheid-$(Get-Date -Format yyyyMMdd-HHmm).csv"
)

$resultaten = foreach ($doel in Import-Csv $Bestand) {
  $test = Test-NetConnection -ComputerName $doel.Host -Port ([int]$doel.Poort) `
            -WarningAction SilentlyContinue
  [pscustomobject]@{
    Naam      = $doel.Naam
    Host      = $doel.Host
    Poort     = $doel.Poort
    IP        = $test.RemoteAddress
    TcpOk     = $test.TcpTestSucceeded
    PingOk    = $test.PingSucceeded
    Tijdstip  = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  }
}

$resultaten | Format-Table -AutoSize
$resultaten | Export-Csv -Path $Uitvoer -NoTypeInformation -Encoding UTF8
Write-Host "Resultaat opgeslagen in $Uitvoer"
```

## Hoe lees je de uitvoer

| TcpOk | PingOk | Betekenis |
| --- | --- | --- |
| True | True | Host en dienst bereikbaar |
| True | False | Dienst bereikbaar, ICMP wordt gefilterd (normaal bij veel servers) |
| False | True | Host leeft, maar de poort is dicht of gefilterd |
| False | False | Host onbereikbaar, of naam niet opgelost (IP-kolom leeg) |

## Veelvoorkomende fouten

- `Test-NetConnection` is traag bij onbereikbare hosts (time-out per doel). Bij grote lijsten loont het om de lijst op te splitsen.
- Een lege IP-kolom betekent meestal een DNS-probleem, niet een netwerkprobleem.

## Controle achteraf

- Voeg bewust een niet-bestaande host toe en controleer dat die als `False` verschijnt.
- Bewaar het CSV-bestand bij de wijzigingsdocumentatie als bewijs van de situatie voor en na.
---
id: windows-pktmon-pakketten-vastleggen
title: Pakketten vastleggen op Windows zonder Wireshark met pktmon
category: netwerken
subcategory: Packetanalyse
description: Legt uit hoe je met de ingebouwde Windows-tool pktmon een packet capture maakt, filtert op poort of IP en omzet naar pcapng voor Wireshark.
kind: command
platform: Windows 10/11 en Windows Server 2019 of nieuwer
difficulty: gevorderd
tech: [Netwerken, Windows, Packet capture, Wireshark]
tags: [pktmon, packet-capture, pcapng, etl, windows, wireshark, filter, netwerkanalyse, server]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkverkeer vastleggen op een server waar je geen Wireshark of Npcap mag installeren. `pktmon` zit standaard in Windows 10 (vanaf 2004) en Windows Server 2019 en nieuwer.

## Stappen

Open een beheerdersprompt. Stel eerst een filter in, anders leg je al het verkeer vast en wordt het bestand snel groot:

```powershell
pktmon filter remove
pktmon filter add HTTPS -p 443
pktmon filter add DNS -p 53
pktmon filter list
```

Start de capture, reproduceer het probleem en stop daarna:

```powershell
pktmon start --capture --file-name C:\temp\capture.etl
# ... probleem reproduceren ...
pktmon stop
```

Zet het resultaat om naar een formaat dat Wireshark kan openen:

```powershell
pktmon etl2pcap C:\temp\capture.etl --out C:\temp\capture.pcapng
```

Op oudere builds werkt `pktmon format C:\temp\capture.etl -o C:\temp\capture.txt` voor een tekstweergave.

## Let op

- Een capture kan wachtwoorden, cookies en persoonsgegevens bevatten. Bewaar het bestand alleen zolang nodig en deel het niet zonder toestemming.
- Filters zijn een OR: een pakket wordt vastgelegd als het aan één van de filters voldoet.
- Vergeet `pktmon filter remove` niet na afloop, zodat een volgende capture niet onverwacht gefilterd is.

## Controle achteraf

- Open het `.pcapng`-bestand in Wireshark op een werkstation en controleer dat de verwachte poorten erin staan.
- Controleer met `pktmon status` dat er geen capture meer actief is.
---
id: windows-winhttp-wininet-proxy-instellingen
title: Proxy-instellingen op Windows: WinINET versus WinHTTP en netsh winhttp
category: netwerken
subcategory: Proxies en load balancers
description: Legt het verschil uit tussen de gebruikersproxy (WinINET) en de systeemproxy (WinHTTP), en hoe je de WinHTTP-proxy bekijkt, instelt en terugzet met netsh.
kind: troubleshooting
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Netwerken, Windows, Proxy, HTTP]
tags: [proxy, winhttp, wininet, netsh-winhttp, windows-update, services, bypass-list, systeemproxy, troubleshooting]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom de browser wel via de proxy naar internet kan, terwijl een Windows-dienst (bijvoorbeeld een update- of agentservice) dat niet kan.

## Twee proxy-stacks

| Stack | Wie gebruikt het | Waar ingesteld |
| --- | --- | --- |
| WinINET | Browsers, Office, apps van de ingelogde gebruiker | Instellingen > Netwerk > Proxy, of GPO per gebruiker |
| WinHTTP | Systeemdiensten en agents die zonder gebruiker draaien | `netsh winhttp` of GPO per computer |

Een proxy die alleen in WinINET staat, geldt dus niet voor diensten.

## WinHTTP bekijken en instellen

```powershell
netsh winhttp show proxy
netsh winhttp set proxy proxy-server="proxy.example.local:8080" bypass-list="*.example.local;<local>"
netsh winhttp import proxy source=ie
netsh winhttp reset proxy
```

- `import proxy source=ie` neemt de WinINET-instelling van de huidige gebruiker over. Doe dat alleen als die instelling klopt.
- `<local>` in de bypass-list betekent: namen zonder punt gaan niet via de proxy.
- `reset proxy` zet WinHTTP terug op directe verbinding.

## Veelvoorkomende fouten

- Een PAC-bestand of WPAD werkt in WinINET, maar WinHTTP gebruikt het niet automatisch. Daarom faalt de dienst wel en de browser niet.
- De bypass-list mist interne servers, waardoor intern verkeer onnodig via de proxy loopt en daar wordt geweigerd.

## Controle achteraf

- Controleer met `netsh winhttp show proxy` de nieuwe instelling.
- Start de betreffende dienst opnieuw en controleer in het proxylog of het verkeer van die server zichtbaar is.
---
id: windows-resolve-dnsname-dnsclientcache
title: DNS onderzoeken op Windows met Resolve-DnsName en de DNS-clientcache
category: netwerken
subcategory: DNS
description: Laat zien hoe je met Resolve-DnsName gericht DNS-records opvraagt, een specifieke server test, het hosts-bestand omzeilt en de Windows-DNS-cache bekijkt en leegt.
kind: command
platform: Windows 10/11 en Windows Server
difficulty: beginner
tech: [Netwerken, Windows, DNS, PowerShell]
tags: [resolve-dnsname, get-dnsclientcache, clear-dnsclientcache, dns, powershell, nslookup, hosts-bestand, dns-server, recordtype]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met PowerShell nagaan welk antwoord een DNS-server geeft, of dat antwoord uit de cache komt en welke DNS-servers de pc gebruikt.

## Commando's

```powershell
Get-DnsClientServerAddress -AddressFamily IPv4
Resolve-DnsName www.example.com
Resolve-DnsName example.com -Type MX
Resolve-DnsName www.example.com -Server 10.0.0.53
Resolve-DnsName www.example.com -DnsOnly -NoHostsFile
Get-DnsClientCache | Where-Object Entry -like "*example*"
Clear-DnsClientCache
```

- `-Server` stuurt de vraag naar één specifieke DNS-server. Zo vergelijk je de interne en de externe server.
- `-DnsOnly` gebruikt alleen DNS (geen LLMNR of NetBIOS), `-NoHostsFile` negeert het hosts-bestand.
- `Clear-DnsClientCache` doet hetzelfde als `ipconfig /flushdns`.

## Verschil met nslookup

`nslookup` gebruikt een eigen resolver en kijkt niet naar het hosts-bestand of de clientcache. `Resolve-DnsName` volgt standaard de echte Windows-resolver. Krijg je met de twee verschillende antwoorden, dan zit het verschil vaak in het hosts-bestand of de cache.

## Veelvoorkomende fouten

- Na een DNS-wijziging blijft het oude adres terugkomen: de TTL in de cache is nog niet verlopen. Leeg de cache of wacht de TTL af.
- De pc heeft als tweede DNS-server een externe server ingesteld. Interne namen werken dan soms wel en soms niet.

## Controle achteraf

- Vergelijk het antwoord van de interne DNS-server met dat van de pc zelf.
- Controleer met `Get-DnsClientCache` of na het legen het nieuwe adres in de cache staat.
---
id: windows-interfacemetric-adaptervolgorde
title: Netwerkadaptervolgorde op Windows bepalen met de interface-metric
category: netwerken
subcategory: Windows-netwerk
description: Legt uit hoe Windows met de interface-metric kiest tussen bekabeld, wifi en VPN, en hoe je die volgorde bekijkt en vast instelt met Get- en Set-NetIPInterface.
kind: procedure
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Netwerken, Windows, Routing, PowerShell]
tags: [interface-metric, get-netipinterface, set-netipinterface, adaptervolgorde, wifi, ethernet, vpn, routemetric, standaardroute]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zorgen dat een laptop met kabel en wifi tegelijk het juiste pad kiest, of dat verkeer via de VPN-adapter gaat in plaats van via het thuisnetwerk.

## Hoe Windows kiest

Bij meerdere standaardroutes telt Windows de **routemetric** en de **interface-metric** bij elkaar op. De laagste som wint. Standaard berekent Windows de interface-metric automatisch uit de snelheid: een snellere verbinding krijgt een lagere metric.

## Bekijken

```powershell
Get-NetIPInterface -AddressFamily IPv4 |
  Sort-Object InterfaceMetric |
  Format-Table InterfaceAlias, InterfaceMetric, AutomaticMetric, ConnectionState
Get-NetRoute -DestinationPrefix 0.0.0.0/0 |
  Format-Table InterfaceAlias, NextHop, RouteMetric
```

## Vast instellen

```powershell
Set-NetIPInterface -InterfaceAlias "Ethernet" -InterfaceMetric 10
Set-NetIPInterface -InterfaceAlias "Wi-Fi"    -InterfaceMetric 50
```

Terug naar automatisch:

```powershell
Set-NetIPInterface -InterfaceAlias "Wi-Fi" -AutomaticMetric Enabled
```

## Veelvoorkomende fouten

- De wifi-verbinding is sneller dan een oude 100 Mbit-kabel en krijgt daardoor voorrang.
- Een VPN-client zet zijn eigen metric. Pas die niet handmatig aan zonder te weten of de client hem bij elke verbinding opnieuw zet.

## Controle achteraf

- Controleer met `Find-NetRoute -RemoteIPAddress 8.8.8.8` welke interface en bronadres Windows voor dat doel kiest.
- Trek de kabel eruit en controleer dat het verkeer naar wifi overgaat.
