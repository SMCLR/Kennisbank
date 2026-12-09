---
id: wsrv-dns-globalnames-zone-configureren
title: DNS GlobalNames Zone (GNZ) configureren als vervanging voor WINS
category: windows-server
subcategory: DNS
description: Configureer een Active Directory-geïntegreerde GlobalNames Zone om single-label hostnamen zonder WINS op te lossen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS, Active Directory]
tags: [dns, globalnames zone, gnz, wins, single-label names, cname, active directory, forest replication, windows server, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [dns-server-zones-records, dns-forwarders-conditional-reverse-lookup, wsrv-dns-block-list-query-filter]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In verouderde netwerken werden korte namen zonder domeinachtervoegsel (single-label names zoals `intranet` of `erp`) opgelost via WINS. Met een GlobalNames Zone (GNZ) op Windows Server DNS vervang je WINS voor statische, bedrijfskritische servers terwijl je volledig op moderne DNS-infrastructuur draait.

De GlobalNames Zone werkt op basis van `CNAME`-records die verwijzen naar de volledige FQDN van doelservers. Omdat de zone forest-breed in Active Directory kan worden gerepliceerd, hoeven clients in verschillende domeinen geen complexe DNS-suffixlijsten te beheren om centrale applicaties op korte naam te bereiken.

| Onderdeel | Functie binnen GNZ | Aanbeveling |
| --- | --- | --- |
| `GlobalNames`-zone | Primaire AD-geïntegreerde forward lookup-zone | Forest-wide replicatie (`Forest`) |
| `EnableGlobalNamesSupport` | Activeert GNZ-ondersteuning per DNS-server | Inschakelen op elke gezaghebbende DNS-server |
| `CNAME`-records | Koppelt korte naam aan bestaande FQDN | Alleen voor statische servers, geen dynamische clients |
| `BlockUpdates` | Voorkomt ongewenste dynamische registraties | Dynamische updates op `None` laten staan |

Gebruik GNZ uitsluitend voor een beperkt aantal statische bronnen zoals interne portals of gedeelde databaseservers. Dynamische werkstations horen niet in de GlobalNames Zone thuis, omdat GNZ geen automatische dynamische registratie zoals WINS ondersteunt.

## Stappenplan

Controleer eerst de huidige GNZ-status op de DNS-server en bekijk of er al een zone met de naam `GlobalNames` bestaat.

```powershell safe
Get-DnsServerGlobalNameZone -ComputerName "SRV-DC01.contoso.local"
Get-DnsServerZone -Name "GlobalNames" -ComputerName "SRV-DC01.contoso.local" -ErrorAction SilentlyContinue
```

Schakel daarna GlobalNames-ondersteuning in op alle gezaghebbende DNS-servers in het forest en maak de forest-breed gerepliceerde zone aan zonder dynamische updates.

```powershell change admin
# GNZ-ondersteuning inschakelen op de DNS-server
Set-DnsServerGlobalNameZone -ComputerName "SRV-DC01.contoso.local" -Enable $true -AlwaysQueryServer $false -BlockUpdates $true

# Forest-wide Active Directory-geïntegreerde zone aanmaken
Add-DnsServerPrimaryZone -Name "GlobalNames" `
    -ReplicationScope "Forest" `
    -DynamicUpdate "None" `
    -ComputerName "SRV-DC01.contoso.local"
```

Voeg vervolgens `CNAME`-records toe voor de korte namen die je wilt oplossen. Gebruik altijd de volledige FQDN met afsluitende punt als doel.

```powershell change admin
Add-DnsServerResourceRecordCName -ZoneName "GlobalNames" `
    -Name "intranet" `
    -HostNameAlias "srv-web01.contoso.local." `
    -ComputerName "SRV-DC01.contoso.local"

Add-DnsServerResourceRecordCName -ZoneName "GlobalNames" `
    -Name "files" `
    -HostNameAlias "srv-fs01.contoso.local." `
    -ComputerName "SRV-DC01.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe de GNZ-instellingen en de aangemaakte `CNAME`-records op `SRV-DC01.contoso.local` worden uitgelezen.

```text output
PS C:\> Get-DnsServerGlobalNameZone -ComputerName "SRV-DC01.contoso.local"

Enable                        : True
AlwaysQueryServer             : False
BlockUpdates                  : True
EnableEDnsProbes              : False
GlobalOverLocal               : False
PreferAaaa                    : False
SendTimeout                   : 00:00:03
ServerQueryInterval           : 00:06:00

PS C:\> Resolve-DnsName -Name "intranet" -Server "SRV-DC01.contoso.local"

Name                           Type   TTL   Section    NameHost
----                           ----   ---   -------    --------
intranet.contoso.local         CNAME  3600  Answer     srv-web01.contoso.local

Name       : srv-web01.contoso.local
QueryType  : A
TTL        : 3600
Section    : Answer
IP4Address : 10.10.2.25
```

## Veelvoorkomende fouten

- **GNZ niet op alle DNS-servers ingeschakeld:** De zone repliceert wel via Active Directory, maar DNS-servers raadplegen `GlobalNames` pas nadat `Set-DnsServerGlobalNameZone -Enable $true` ook op die specifieke server is uitgevoerd.
- **Lokale zone heeft voorrang boven GNZ:** Als in het lokale domein al een `A`-record met dezelfde naam bestaat, wint het lokale record tenzij je bewust `GlobalOverLocal` aanpast.
- **Dynamische updates toch aangezet:** GNZ is niet ontworpen voor duizenden clientrecords; dynamische updates zorgen voor naamconflicten en onnodige replicatielast.
- **Vergeten van een punt aan het eind van de FQDN:** Zonder geldige FQDN in `HostNameAlias` ontstaat een dubbele domeinsuffix en faalt de naamomzetting.

## Controle achteraf

Verifieer op een tweede DNS-server in het forest of de zone is gerepliceerd en test de naamomzetting vanaf een client zonder domeinsuffix op te geven.

```powershell safe
Get-DnsServerGlobalNameZone -ComputerName "SRV-DC02.contoso.local"
Get-DnsServerResourceRecord -ZoneName "GlobalNames" -RRType "CName" -ComputerName "SRV-DC01.contoso.local"
Resolve-DnsName -Name "intranet" -Server "SRV-DC02.contoso.local"
```

Controleer dat `Enable` op `True` staat op elke DNS-server, dat alle verwachte `CNAME`-records aanwezig zijn en dat `Resolve-DnsName` het juiste IPv4- of IPv6-adres teruggeeft.
---
id: wsrv-dns-block-list-query-filter
title: DNS Global Query Block List beheren (WPAD en ISATAP) tegen spoofing
category: windows-server
subcategory: DNS
description: Bescherm Windows DNS-servers tegen WPAD- en ISATAP-spoofing door de Global Query Block List gericht te beheren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS, Beveiliging]
tags: [dns, global query block list, wpad, isatap, spoofing, mitm, security, powershell, dns-beveiliging, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-dns-socket-pool-cache-locking-beveiliging, wsrv-dns-globalnames-zone-configureren, dns-dynamic-update-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Clients in Windows-netwerken zoeken automatisch naar hostnamen zoals `wpad` (Web Proxy Auto-Discovery) en `isatap` (IPv6-tunneling). Wanneer dynamische DNS-updates zijn ingeschakeld en deze namen niet legitiem in gebruik zijn, kan een kwaadwillende client zich onder de naam `wpad` registreren en HTTP-verkeer via een eigen proxy omleiden (Man-in-the-Middle).

De DNS Global Query Block List voorkomt dit door aanvragen voor specifieke hostnamen standaard te blokkeren, zelfs als er een record met die naam in de DNS-zone terechtkomt. Standaard staan `wpad` en `isatap` op deze blokkeerlijst, maar beheerders moeten de lijst soms uitbreiden of juist gericht aanpassen wanneer WPAD wel legitiem wordt gebruikt.

| Parameter / Instelling | Betekenis | Standaardwaarde |
| --- | --- | --- |
| `Enable` | Schakelt de Global Query Block List in of uit | `True` |
| `List` | Array met geblokkeerde hostnamen (zonder domein) | `wpad`, `isatap` |
| `wpad` | Blokkeert automatische proxy-ontdekking via DNS | Geblokkeerd |
| `isatap` | Blokkeert verouderde IPv6-over-IPv4 tunnelrouters | Geblokkeerd |

Verwijder `wpad` uitsluitend uit de blokkeerlijst wanneer jouw organisatie daadwerkelijk WPAD via DNS inzet én je het `wpad`-record statisch aanmaakt met strenge NTFS/AD-rechten zodat gewone gebruikers het niet kunnen overschrijven.

## Stappenplan

Controleer eerst de huidige configuratie van de Global Query Block List en zoek of er al `wpad`- of `isatap`-records in de zone aanwezig zijn.

```powershell safe
Get-DnsServerGlobalQueryBlockList -ComputerName "SRV-DC01.contoso.local"
Get-DnsServerResourceRecord -ZoneName "contoso.local" -ComputerName "SRV-DC01.contoso.local" |
    Where-Object { $_.HostName -in @("wpad", "isatap") }
```

Wil je de lijst actief houden en uitbreiden met extra risicovolle namen (bijvoorbeeld `wpad`, `isatap` en een legacy-naam zoals `autoproxy`), stel de lijst dan expliciet in. Let op: `-List` overschrijft de volledige lijst, dus neem bestaande vermeldingen altijd mee.

```powershell change admin
Set-DnsServerGlobalQueryBlockList -ComputerName "SRV-DC01.contoso.local" `
    -Enable $true `
    -List @("wpad", "isatap", "autoproxy")
```

Wanneer WPAD wel legitiem via DNS moet werken, verwijder je alleen `wpad` uit de lijst en maak je direct een statisch `A`-record aan voor de beheerde proxyserver.

```powershell change admin
Set-DnsServerGlobalQueryBlockList -ComputerName "SRV-DC01.contoso.local" `
    -Enable $true `
    -List @("isatap")

Add-DnsServerResourceRecordA -ZoneName "contoso.local" `
    -Name "wpad" `
    -IPv4Address "10.10.1.30" `
    -ComputerName "SRV-DC01.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van de blokkeerlijst en het resultaat van een DNS-query naar een geblokkeerde naam op `SRV-DC01.contoso.local`.

```text output
PS C:\> Get-DnsServerGlobalQueryBlockList -ComputerName "SRV-DC01.contoso.local"

Enable : True
List   : {wpad, isatap, autoproxy}

PS C:\> Resolve-DnsName -Name "wpad.contoso.local" -Server "SRV-DC01.contoso.local"
Resolve-DnsName : wpad.contoso.local : DNS name does not exist
```

## Veelvoorkomende fouten

- **Bestaande namen overschrijven met `-List`:** Als je `Set-DnsServerGlobalQueryBlockList -List @("autoproxy")` uitvoert zonder `wpad` en `isatap` opnieuw op te geven, worden de standaardblokkades gewist.
- **Vergeten van andere DNS-servers:** De Global Query Block List is een serverinstelling in het register en repliceert niet via Active Directory. Pas de instelling daarom op alle DNS-servers toe.
- **Onverwachte storing bij legitieme WPAD-omgeving:** Als de blokkeerlijst op één nieuwe DC nog actief is terwijl andere DC's `wpad` toestaan, krijgen clients wisselende proxyfouten afhankelijk van welke DNS-server antwoordt.
- **Alleen op DNS vertrouwen tegen LLMNR/NBT-NS-spoofing:** De DNS-blokkeerlijst stopt geen multicast-spoofing via LLMNR of NetBIOS; schakel die protocollen aanvullend uit via Group Policy.

## Controle achteraf

Controleer op alle domeincontrollers of de blokkeerlijst identiek is ingesteld en verifieer het verwachte antwoord met `Resolve-DnsName`.

```powershell safe
$servers = @("SRV-DC01.contoso.local", "SRV-DC02.contoso.local")
foreach ($srv in $servers) {
    $bl = Get-DnsServerGlobalQueryBlockList -ComputerName $srv
    [PSCustomObject]@{
        Server = $srv
        Enable = $bl.Enable
        List   = ($bl.List -join ", ")
    }
}
```

Verifieer dat `Enable` op elke server `True` is en dat de kolom `List` op alle DNS-servers exact dezelfde hostnamen bevat.
---
id: wsrv-dns-recursion-scopes-beveiligen
title: DNS-recursie beperken en Recursion Scopes configureren voor interne clients
category: windows-server
subcategory: DNS
description: Beperk DNS-recursie met Client Subnets, Recursion Scopes en Query Resolution Policies om open resolvers te voorkomen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DNS, Beveiliging]
tags: [dns, recursion scope, dns policies, client subnet, open resolver, ddos, query resolution policy, powershell, security, windows server]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-dns-response-policy-dns-policies, windows-server-dns-dnssec-response-rate-limiting, dns-forwarders-conditional-reverse-lookup]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een DNS-server waarop recursie voor iedereen openstaat (een open resolver) kan worden misbruikt voor DNS Amplification DDoS-aanvallen en cache poisoning. Toch hebben interne werkstations en servers wel recursie nodig om externe domeinnamen op te lossen, terwijl externe of onbekende netwerken alleen gezaghebbende (authoritative) antwoorden mogen krijgen.

Met DNS Policies in Windows Server maak je een onderscheid via Client Subnets en Recursion Scopes. Je schakelt recursie op de standaardscope (`.`) uit en staat recursie uitsluitend toe via een specifieke Recursion Scope voor vertrouwde interne subnetten, eventueel met eigen forwarders.

| DNS Policy-onderdeel | Functie | Voorbeeldwaarde |
| --- | --- | --- |
| `ClientSubnet` | Definieert IPv4/IPv6-reeksen van clients | `10.10.0.0/16`, `10.20.0.0/16` |
| Standaard Recursion Scope (`.`) | Geldt voor niet-gematchte aanvragen | `EnableRecursion = $false` |
| Aangepaste Recursion Scope | Bevat recursie-instellingen en forwarders | `InternalClients` (`EnableRecursion = $true`) |
| `QueryResolutionPolicy` | Koppelt Client Subnet aan Recursion Scope | `-ApplyOnRecursion` met actie `ALLOW` |

Deze aanpak is vooral krachtig bij DNS-servers in een DMZ of op multi-homed servers die zowel interne gebruikers als externe of gastnetwerken bedienen.

## Stappenplan

Controleer eerst de globale recursie-instelling, bestaande Recursion Scopes en eventuele bestaande Query Resolution Policies.

```powershell safe
Get-DnsServerRecursion -ComputerName "SRV-DNS01.contoso.local"
Get-DnsServerRecursionScope -ComputerName "SRV-DNS01.contoso.local"
Get-DnsServerQueryResolutionPolicy -ComputerName "SRV-DNS01.contoso.local"
```

Maak daarna het interne Client Subnet aan, schakel recursie op de standaardscope (`.`) uit en maak een aparte Recursion Scope voor interne clients inclusief optionele forwarders.

```powershell change admin
# 1. Intern subnet definiëren
Add-DnsServerClientSubnet -Name "InternalSubnet" `
    -IPv4Subnet "10.10.0.0/16", "10.20.0.0/16" `
    -ComputerName "SRV-DNS01.contoso.local"

# 2. Recursie op de standaardscope uitschakelen
Set-DnsServerRecursionScope -Name "." `
    -EnableRecursion $false `
    -ComputerName "SRV-DNS01.contoso.local"

# 3. Nieuwe Recursion Scope met recursie voor interne clients
Add-DnsServerRecursionScope -Name "InternalClients" `
    -EnableRecursion $true `
    -Forwarder "9.9.9.9", "1.1.1.1" `
    -ComputerName "SRV-DNS01.contoso.local"

# 4. Beleidsregel koppelen aan recursieve queries
Add-DnsServerQueryResolutionPolicy -Name "AllowInternalRecursion" `
    -Action ALLOW `
    -ApplyOnRecursion `
    -RecursionScope "InternalClients" `
    -ClientSubnet "EQ,InternalSubnet" `
    -ComputerName "SRV-DNS01.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe de geconfigureerde Recursion Scopes en de gekoppelde beleidsregel eruitzien op `SRV-DNS01.contoso.local`.

```text output
PS C:\> Get-DnsServerRecursionScope -ComputerName "SRV-DNS01.contoso.local"

Name            Forwarder          EnableRecursion
----            ---------          ---------------
.                                  False
InternalClients {9.9.9.9, 1.1.1.1} True

PS C:\> Get-DnsServerQueryResolutionPolicy -ComputerName "SRV-DNS01.contoso.local" | Format-Table Name, Action, ApplyOnRecursion, IsEnabled

Name                   Action ApplyOnRecursion IsEnabled
----                   ------ ---------------- ---------
AllowInternalRecursion ALLOW              True      True
```

## Veelvoorkomende fouten

- **Globale recursie volledig uitschakelen:** Als je `Set-DnsServerRecursion -Enable $false` uitvoert, blokkeert de server recursie voor alle scopes, inclusief `InternalClients`. Laat globale recursie op `True` staan en beperk via de standaardscope `.`.
- **Vergeten van localhost (`127.0.0.1` / `::1`) of beheer-VLAN:** Als de DNS-server zelf of een monitoringserver niet in `InternalSubnet` valt, mislukken lokale lookups naar externe domeinen. Voeg het server- en beheersubnet toe aan `ClientSubnet`.
- **Beleid niet gerepliceerd naar andere DNS-servers:** DNS Policies worden lokaal per server opgeslagen en niet via Active Directory gerepliceerd. Rol de configuratie daarom via een script uit naar alle DNS-servers.
- **Verkeerde verwerkingsvolgorde bij meerdere policies:** Policies worden op volgorde van `ProcessingOrder` geëvalueerd; controleer dat een bredere `DENY`-regel niet vóór `AllowInternalRecursion` staat.

## Controle achteraf

Controleer de volledige beleidsconfiguratie en test zowel vanaf een intern subnet als vanaf een niet-opgenomen IP-adres (bijvoorbeeld een gast-VLAN) of externe namen wel of niet worden opgelost.

```powershell safe
Get-DnsServerClientSubnet -ComputerName "SRV-DNS01.contoso.local"
Get-DnsServerRecursionScope -ComputerName "SRV-DNS01.contoso.local"
Get-DnsServerQueryResolutionPolicy -Name "AllowInternalRecursion" -ComputerName "SRV-DNS01.contoso.local" | Format-List *
```

Bevestig dat interne clients externe domeinen zoals `www.microsoft.com` normaal oplossen, terwijl een client buiten `InternalSubnet` een `REFUSED`- of niet-recursief antwoord krijgt voor externe domeinen.
---
id: wsrv-dns-doh-dot-windows-server
title: DNS over HTTPS (DoH) en DNS over TLS (DoT) configureren op Windows Server
category: windows-server
subcategory: DNS
description: Versleutel uitgaand DNS-verkeer op Windows Server met DNS over HTTPS (DoH) en controleer DoT- en DoH-ondersteuning.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS, TLS, Beveiliging]
tags: [dns, doh, dot, dns over https, dns over tls, versleuteling, privacy, netsh, powershell, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [dns-forwarders-conditional-reverse-lookup, windows-server-dns-dnssec-response-rate-limiting, wsrv-dns-edns0-udp-pakketgrootte]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard DNS-verkeer verloopt onversleuteld over UDP- of TCP-poort 53, waardoor tussenliggende netwerken queries kunnen meelezen of manipuleren. Met DNS over HTTPS (DoH, poort 443) en DNS over TLS (DoT, poort 853) wordt het DNS-verkeer versleuteld via TLS, wat afluisteren en spoofing op onvertrouwde netwerken voorkomt.

Op Windows Server 2022 en 2025 configureer je DoH-instellingen voor de ingebouwde DNS-client via PowerShell (`DnsClient`-module) of `netsh dns`. Bij het gebruik van externe resolvers in een DMZ of op standalone servers zorg je zo voor versleutelde naamomzetting met controle over UDP-fallback en automatische upgrade.

| Protocol | Poort | Transport | Beheer op Windows Server |
| --- | --- | --- | --- |
| Klassieke DNS | 53 | UDP / TCP (onversleuteld) | `Set-DnsClientServerAddress` |
| DNS over HTTPS (DoH) | 443 | HTTPS / TLS | `Add-DnsClientDohServerAddress`, `netsh dns` |
| DNS over TLS (DoT) | 853 | TCP / TLS | Ondersteuning afhankelijk van OS-versie/resolver |
| Auto-DoH beleid | 443 | Register / GPO (`EnableAutoDoh`) | Group Policy of PowerShell |

Let op in Active Directory-omgevingen: interne domeinleden moeten altijd eerst interne AD-DNS-servers gebruiken voor interne zones. Configureer DoH naar publieke resolvers dus nooit rechtstreeks op AD-clients, maar uitsluitend op standalone DMZ-servers of daar waar een interne DoH-compatibele resolver beschikbaar is.

## Stappenplan

Bekijk eerst welke DoH-resolvers al bekend zijn bij de Windows DNS-client en controleer de huidige DNS-serverinstellingen van de netwerkadapter.

```powershell safe
Get-DnsClientDohServerAddress
Get-DnsClientServerAddress -AddressFamily IPv4
netsh dns show encryption
```

Voeg daarna een vertrouwde DoH-server toe (of pas een bekende resolver aan) met `Add-DnsClientDohServerAddress`. Met `-AllowFallbackToUdp $false` dwing je versleuteling af zodat verkeer niet ongemerkt terugvalt op poort 53.

```powershell change admin
# DoH-sjabloon registreren voor Quad9 (vervang door eigen interne DoH-server indien aanwezig)
Add-DnsClientDohServerAddress -ServerAddress "9.9.9.9" `
    -DohTemplate "https://dns.quad9.net/dns-query" `
    -AllowFallbackToUdp $false `
    -AutoUpgrade $true

# DNS-server instellen op de gewenste netwerkadapter
Set-DnsClientServerAddress -InterfaceAlias "Ethernet0" -ServerAddresses ("9.9.9.9")
```

Wil je via `netsh` een aangepaste interne DoH-resolver toevoegen of de automatische upgrade via het register afdwingen, gebruik dan onderstaande opdrachten.

```cmd change admin
netsh dns add encryption server=1.1.1.1 dohtemplate=https://cloudflare-dns.com/dns-query autoupgrade=yes udpfallback=no
```

Controleer daarnaast voor DoT-compatibele resolvers of uitgaand verkeer op TCP-poort 853 en 443 door de firewall wordt toegestaan.

```powershell safe
Test-NetConnection -ComputerName "9.9.9.9" -Port 443
Test-NetConnection -ComputerName "9.9.9.9" -Port 853
```

## Voorbeeld

Onderstaande uitvoer toont de geregistreerde DoH-resolvers en de versleutelingsstatus op een standalone DMZ-server `SRV-DMZ01`.

```text output
PS C:\> Get-DnsClientDohServerAddress -ServerAddress "9.9.9.9"

ServerAddress : 9.9.9.9
DohTemplate   : https://dns.quad9.net/dns-query
AutoUpgrade   : True
AllowFallback : False

PS C:\> netsh dns show encryption server=9.9.9.9

Encryption settings for 9.9.9.9
----------------------------------------------------------------------
DNS-over-HTTPS template     : https://dns.quad9.net/dns-query
Auto-upgrade                : yes
UDP-fallback                : no
```

## Veelvoorkomende fouten

- **Publieke DoH-server instellen op AD-domeinlid:** Interne domeinnamen zoals `contoso.local` en SRV-records voor Active Directory kunnen dan niet meer worden opgelost, waardoor aanmeldingen en GPO's falen.
- **Uitgaande HTTPS-inspectie of proxy blokkeert DoH:** TLS-inspectie op een firewall met een niet-vertrouwd certificaat of een geblokkeerde poort 443/853 zorgt ervoor dat alle queries falen wanneer `AllowFallbackToUdp` op `$false` staat.
- **Verkeerde DoH-template URL:** Een ontbrekend pad zoals `/dns-query` levert HTTP 404-fouten op; controleer altijd de exacte URI van de resolver.
- **Verwachten dat bestaande UDP-capture direct leeg is:** De DNS-client gebruikt cache-entries en kan bij `AllowFallbackToUdp $true` stil terugvallen op UDP 53 als de TLS-handshake mislukt.

## Controle achteraf

Leeg de lokale DNS-cache, voer een naamomzetting uit en verifieer de actieve DoH-configuratie.

```powershell safe
Clear-DnsClientCache
Resolve-DnsName -Name "www.microsoft.com" -Server "9.9.9.9"
Get-DnsClientDohServerAddress | Where-Object { $_.ServerAddress -in @("9.9.9.9", "1.1.1.1") }
```

Controleer dat `Resolve-DnsName` slaagt zonder foutmelding, dat `AutoUpgrade` op `True` staat en dat `AllowFallback` overeenkomt met het gewenste beveiligingsbeleid.
---
id: wsrv-dns-edns0-udp-pakketgrootte
title: EDNS0 en UDP-pakketgrootte controleren en afstemmen op Windows DNS-servers
category: windows-server
subcategory: DNS
description: Stem EDNS0 en de maximale UDP-pakketgrootte op Windows DNS-servers af om IP-fragmentatie en DNSSEC-storingen te voorkomen.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DNS, Netwerk]
tags: [dns, edns0, udp, mtu, fragmentatie, dnssec, maxudppacketsize, dnscmd, powershell, troubleshooting]
wp: [B1-K2-W2, P2-K2-W2]
related: [windows-server-dns-dnssec-response-rate-limiting, wsrv-dns-doh-dot-windows-server, dns-forwarders-conditional-reverse-lookup]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klassieke DNS over UDP was beperkt tot 512 bytes per pakket. Met Extension Mechanisms for DNS (EDNS0) kunnen DNS-servers grotere antwoorden verzenden, wat onmisbaar is voor DNSSEC-handtekeningen en grote `TXT`-records zoals SPF en DKIM. Windows Server gebruikt standaard een maximale UDP-pakketgrootte van 4096 bytes.

Op moderne internetverbindingen en achter firewalls met een MTU van 1500 bytes (of lager bij VPN's en PPPoE) leiden UDP-pakketten boven 1232 bytes vaak tot IP-fragmentatie. Veel firewalls laten gefragmenteerde UDP-pakketten vallen, waardoor DNS-queries naar bepaalde externe domeinen traag worden of volledig falen met een time-out.

| Instelling | Standaardwaarde | Aanbevolen waarde | Effect |
| --- | --- | --- | --- |
| `MaxUdpPacketSize` | `4096` bytes | `1232` bytes (DNS Flag Day 2020) | Voorkomt IPv4/IPv6-fragmentatie en forceert nette TCP-fallback |
| `EnableReception` | `True` | `True` | DNS-server accepteert EDNS0-verzoeken van clients |
| `EnableProbes` | `True` | `True` | Server test EDNS0-ondersteuning bij externe servers |
| `CacheTimeout` | `01:00:00` (1 uur) | `01:00:00` | Bepaalt hoe lang EDNS0-status van remote servers wordt gecachet |

Door `MaxUdpPacketSize` op `1232` bytes in te stellen, passen UDP-antwoorden vrijwel altijd binnen één ethernet- of tunnelpakket. Grotere antwoorden schakelen dan direct via de `TC` (Truncated)-vlag netjes over op TCP-poort 53.

## Stappenplan

Controleer eerst de huidige EDNS0-instellingen met PowerShell en vraag de huidige maximale UDP-pakketgrootte op via `dnscmd`.

```powershell safe
Get-DnsServerEdns -ComputerName "SRV-DC01.contoso.local"
```

```cmd safe
dnscmd SRV-DC01.contoso.local /info /MaxUdpPacketSize
```

Stel daarna de maximale UDP-pakketgrootte in op `1232` bytes, controleer of EDNS0-ontvangst en probes actief zijn en herstart de DNS-service zodat de nieuwe bufferlimiet direct actief wordt.

```cmd change admin
dnscmd SRV-DC01.contoso.local /config /MaxUdpPacketSize 1232
```

```powershell change admin
Set-DnsServerEdns -ComputerName "SRV-DC01.contoso.local" `
    -EnableReception $true `
    -EnableProbes $true `
    -CacheTimeout (New-TimeSpan -Hours 1)

Restart-Service -Name "DNS"
```

Controleer vervolgens of uitgaand TCP-poort 53 naar je forwarders en root-servers niet door de firewall wordt geblokkeerd, want bij een lagere UDP-limiet wordt TCP-fallback vaker gebruikt.

```powershell safe
Test-NetConnection -ComputerName "9.9.9.9" -Port 53
```

## Voorbeeld

Onderstaande uitvoer toont de controle van EDNS0 en de aanpassing van `MaxUdpPacketSize` op `SRV-DC01.contoso.local`.

```text output
PS C:\> Get-DnsServerEdns -ComputerName "SRV-DC01.contoso.local"

CacheTimeout    : 01:00:00
EnableProbes    : True
EnableReception : True

C:\> dnscmd SRV-DC01.contoso.local /info /MaxUdpPacketSize
Query result:
Dword:  1232 (000004d0)
Command completed successfully.
```

## Veelvoorkomende fouten

- **TCP-poort 53 geblokkeerd op de perimeterfirewall:** Wanneer een groot DNSSEC-antwoord de limiet van 1232 bytes overschrijdt, schakelt DNS over naar TCP 53. Als alleen UDP 53 openstaat, mislukken deze lookups alsnog.
- **EDNS0 volledig uitschakelen als snelle workaround:** Het uitzetten van EDNS0 breekt DNSSEC-validatie en veroorzaakt problemen met moderne mail- en clouddomeinen. Verlaag liever `MaxUdpPacketSize` naar 1232.
- **Waarde onder 512 bytes instellen:** De minimale geldige waarde voor `MaxUdpPacketSize` is 512 bytes; een te lage waarde veroorzaakt onnodige TCP-overhead bij vrijwel elke query.
- **DNS-service niet herstart na wijziging:** Hoewel veel registerwaarden direct laden, zorgt een geplande herstart van de DNS-service ervoor dat alle luisterende sockets met de nieuwe maximale pakketgrootte werken.

## Controle achteraf

Test een groot DNSSEC-ondertekend antwoord met `-DnssecOk` en verifieer dat de waarde `1232` persistent is opgeslagen.

```powershell safe
Resolve-DnsName -Name "nlnetlabs.nl" -Type DNSKEY -DnssecOk -Server "SRV-DC01.contoso.local"
Get-DnsServerEdns -ComputerName "SRV-DC01.contoso.local"
```

```cmd safe
dnscmd SRV-DC01.contoso.local /info /MaxUdpPacketSize
```

Controleer dat de `DNSKEY`-records foutloos binnenkomen zonder time-out en dat `MaxUdpPacketSize` exact `1232` rapporteert.
---
id: wsrv-dns-zone-delegatie-subdomein
title: DNS-zonedelegatie voor een subdomein inrichten en glue-records controleren
category: windows-server
subcategory: DNS
description: Delegeer een subdomein naar aparte DNS-servers met Add-DnsServerZoneDelegation en verifieer NS- en glue-records.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS]
tags: [dns, zone delegatie, subdomein, glue record, ns record, authoritative, powershell, resolving, windows server, dns-beheer]
wp: [B1-K2-W1, P2-K1-W1]
related: [dns-server-zones-records, dns-forwarders-conditional-reverse-lookup, wsrv-dns-globalnames-zone-configureren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een afdeling, vestiging of testomgeving een eigen subdomein beheert (bijvoorbeeld `branch.contoso.local`), wil je het beheer vaak overdragen aan een eigen DNS-server zonder dat die beheerders schrijfrechten krijgen op de hoofdzone `contoso.local`. Met DNS-zonedelegatie verwijs je vragen voor het subdomein door naar de gezaghebbende naamservers van dat subdomein.

Een geldige delegatie bestaat in de bovenliggende zone uit één of meer `NS`-records voor het subdomein én bijbehorende `A`- of `AAAA`-records (glue-records) wanneer de naamserver zelf binnen het gedelegeerde subdomein valt. Zonder glue-records ontstaat een circulaire verwijzing waarbij een resolver het IP-adres van de gedelegeerde DNS-server nooit kan vinden.

| Onderdeel | Locatie | Functie |
| --- | --- | --- |
| Primaire subdomeinzone | Doel-DNS-server (`SRV-BR01`) | Bevat de echte records van `branch.contoso.local` |
| `NS`-delegatierecord | Bovenliggende zone (`contoso.local`) | Verwijst resolvers naar `ns1.branch.contoso.local` |
| Glue-record (`A`/`AAAA`) | Bovenliggende zone (`contoso.local`) | Koppelt `ns1.branch.contoso.local` aan IP `10.20.1.10` |
| SOA- en NS-records | Subdomeinzone (`branch.contoso.local`) | Bevestigt autoriteit op de doelserver |

Maak altijd eerst de primaire zone aan op de doel-DNS-server voordat je de delegatie in de hoofdzone aanmaakt, zodat directe queries niet in een `SERVFAIL` eindigen.

## Stappenplan

Maak eerst op de DNS-server van het subdomein (`SRV-BR01.branch.contoso.local`, IP `10.20.1.10`) de primaire zone `branch.contoso.local` en het bijbehorende `A`-record voor de naamserver aan.

```powershell change admin
Add-DnsServerPrimaryZone -Name "branch.contoso.local" `
    -ZoneFile "branch.contoso.local.dns" `
    -DynamicUpdate "None" `
    -ComputerName "10.20.1.10"

Add-DnsServerResourceRecordA -ZoneName "branch.contoso.local" `
    -Name "ns1" `
    -IPv4Address "10.20.1.10" `
    -ComputerName "10.20.1.10"

Add-DnsServerResourceRecordA -ZoneName "branch.contoso.local" `
    -Name "app" `
    -IPv4Address "10.20.1.50" `
    -ComputerName "10.20.1.10"
```

Configureer daarna op de bovenliggende DNS-server (`SRV-DC01.contoso.local`) de zonedelegatie inclusief glue-record.

```powershell change admin
Add-DnsServerZoneDelegation -Name "contoso.local" `
    -ChildZoneName "branch" `
    -NameServer "ns1.branch.contoso.local" `
    -IPAddress "10.20.1.10" `
    -ComputerName "SRV-DC01.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer toont de aangemaakte delegatie op `SRV-DC01.contoso.local` en een succesvolle naamomzetting van een host binnen het gedelegeerde subdomein.

```text output
PS C:\> Get-DnsServerZoneDelegation -Name "contoso.local" -ComputerName "SRV-DC01.contoso.local"

ZoneName      ChildZoneName           NameServer
--------      -------------           ----------
contoso.local branch.contoso.local.   ns1.branch.contoso.local.[10.20.1.10]

PS C:\> Resolve-DnsName -Name "app.branch.contoso.local" -Server "SRV-DC01.contoso.local"

Name                           Type   TTL   Section    IPAddress
----                           ----   ---   -------    ---------
app.branch.contoso.local       A      3600  Answer     10.20.1.50
```

## Veelvoorkomende fouten

- **Lame delegation (verwijzing naar niet-gezaghebbende server):** De delegatie wijst naar `10.20.1.10`, maar de zone `branch.contoso.local` bestaat daar niet of heeft een andere naam. Queries eindigen dan in `SERVFAIL`.
- **Verouderd glue-record na IP-wijziging:** Wanneer het IP-adres van `SRV-BR01` verandert, moet je zowel het `A`-record in `branch.contoso.local` als het glue-record in de delegatie van `contoso.local` bijwerken.
- **Firewall blokkeert DNS tussen parent en child DNS-server:** De bovenliggende DNS-server moet zelf UDP/TCP-poort 53 kunnen bereiken op `10.20.1.10` om recursief door te vragen.
- **Al bestaande submap in de bovenliggende zone:** Als er al handmatige records onder `branch.contoso.local` in de hoofdzone stonden, ontstaan er conflicten met de delegatie; verplaats die records eerst naar de nieuwe subdomeinzone.

## Controle achteraf

Controleer de delegatierecords in de hoofdzone en test zowel een directe query richting de subdomeinserver als een volledige lookup via de bovenliggende DNS-server.

```powershell safe
Get-DnsServerZoneDelegation -Name "contoso.local" -ComputerName "SRV-DC01.contoso.local"
Resolve-DnsName -Name "branch.contoso.local" -Type NS -Server "SRV-DC01.contoso.local"
Resolve-DnsName -Name "app.branch.contoso.local" -Type A -Server "SRV-DC01.contoso.local" -DnsOnly
```

Controleer dat het `NS`-record verwijst naar `ns1.branch.contoso.local`, dat het glue-adres `10.20.1.10` zichtbaar is en dat `app.branch.contoso.local` resolvet naar `10.20.1.50`.
---
id: wsrv-dhcp-relay-agent-ip-helper
title: DHCP Relay Agent (RRAS) en router IP Helper configureren tussen VLAN's
category: windows-server
subcategory: DHCP
description: Stuur DHCP-broadcasts tussen gescheiden VLAN's door met de Windows DHCP Relay Agent (RRAS) of een router IP Helper.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DHCP, RRAS, Netwerk]
tags: [dhcp, dhcp relay agent, ip helper, rras, vlan, broadcast, udp 67, udp 68, routing, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [dhcp-scope-beheren, dhcp-autorisatie-in-ad, wsrv-dhcp-split-scope-versus-failover]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een DHCP-aanvraag (`DHCPDISCOVER`) wordt door een client verzonden als Layer 2-broadcast (`255.255.255.255` op UDP-poort 67). Routers en Layer 3-switches sturen broadcasts standaard niet door naar andere VLAN's of subnetten. Zonder relay-mechanisme zou je in elk VLAN een aparte DHCP-server moeten plaatsen.

Met een DHCP Relay Agent — op een hardware-router meestal geconfigureerd als `ip helper-address`, of op een Windows Server-router via Routing and Remote Access (RRAS) — worden DHCP-broadcasts opgevangen en als unicast doorgestuurd naar de centrale DHCP-server. De relay vult daarbij het veld `giaddr` (Gateway IP Address) in, zodat de DHCP-server exact weet uit welke scope een IP-adres moet worden uitgedeeld.

| Onderdeel | Waarde / Instelling | Functie |
| --- | --- | --- |
| Client-naar-server poort | UDP `67` | Bestemmingspoort voor `DHCPDISCOVER` en relay-verkeer |
| Server-naar-client poort | UDP `68` | Antwoordpoort richting client |
| `giaddr`-veld | IP van relay-interface in client-VLAN | Bepaalt welke DHCP-scope wordt geselecteerd |
| `HopThreshold` | Standaard `4` | Maximaal aantal relay-hops om lussen te voorkomen |
| `BootThreshold` | Standaard `4` seconden (vaak `0` in LAN) | Wachttijd voordat relay een broadcast doorstuurt |

In productieomgevingen krijgt `ip helper-address` op de Layer 3-switch of router meestal de voorkeur vanwege prestaties. In lab- en virtuele omgevingen (zoals Hyper-V met een Windows-router) is de RRAS DHCP Relay Agent een betrouwbare, ingebouwde oplossing.

## Stappenplan

Controleer op de Windows-router (`SRV-RTR01`) eerst de netwerkinterfaces en of de rol `Routing` al is geïnstalleerd.

```powershell safe
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixLength
Get-WindowsFeature -Name Routing
```

Installeer de rol `Routing` en configureer RRAS in routeringsmodus. Voeg daarna via `netsh routing ip relay` de centrale DHCP-server (`10.10.1.20`) en de client-interface (`VLAN20-Clients`) toe.

```powershell change admin
Install-WindowsFeature -Name Routing -IncludeManagementTools
Install-RemoteAccess -VpnType RoutingOnly
```

```cmd change admin
netsh routing ip relay add dhcpserver 10.10.1.20
netsh routing ip relay add interface name="VLAN20-Clients"
netsh routing ip relay set interface name="VLAN20-Clients" relaymode=enable hopthreshold=4 bootthreshold=0
```

Controleer vervolgens op de centrale DHCP-server (`SRV-DHCP01`) of er een actieve scope bestaat die overeenkomt met het subnet van `VLAN20-Clients` (bijvoorbeeld `10.10.20.0/24`).

```powershell safe
Get-DhcpServerv4Scope -ComputerName "SRV-DHCP01.contoso.local" |
    Select-Object ScopeId, SubnetMask, StartRange, EndRange, State
```

## Voorbeeld

Onderstaande uitvoer toont de geconfigureerde DHCP Relay Agent en de tellerstatistieken op `SRV-RTR01` nadat een client in `VLAN20-Clients` een IP-adres heeft opgevraagd.

```text output
C:\> netsh routing ip relay show global

DHCP Relay Agent Global Configuration
----------------------------------------------------------------------
Logging Level : Log errors only
DHCP Servers  : 10.10.1.20

C:\> netsh routing ip relay show ifstats

Interface       Requests   Replies    Discards
--------------  ---------  ---------  ---------
VLAN20-Clients         12         12          0
```

## Veelvoorkomende fouten

- **Geen overeenkomende scope op de DHCP-server:** Als `giaddr` gelijk is aan `10.10.20.1`, maar er geen actieve scope voor `10.10.20.0/24` op de DHCP-server bestaat, worden alle doorgestuurde aanvragen genegeerd.
- **Relay ingesteld op de verkeerde interface:** Voeg de DHCP Relay Agent toe op de interface waar de clients zich bevinden (`VLAN20-Clients`), niet alleen op de interface richting de DHCP-server.
- **Vergeten van de tweede DHCP-server bij DHCP Failover:** Bij een DHCP Failover-opstelling moet je beide DHCP-servers als relay-doel (of twee `ip helper-address`-regels op de router) configureren, anders vallen nieuwe leases bij een storing alsnog stil.
- **Firewall blokkeert UDP-poort 67/68 tussen router en DHCP-server:** Tussen het router-IP en de DHCP-server loopt het verkeer als unicast over UDP 67; sta dit verkeer expliciet toe in de firewallregels.

## Controle achteraf

Controleer de relay-statistieken op de router en verifieer op de DHCP-server dat er daadwerkelijk leases worden uitgedeeld in de doelscope.

```cmd safe
netsh routing ip relay show global
netsh routing ip relay show ifstats
```

```powershell safe
Get-DhcpServerv4Lease -ScopeId 10.10.20.0 -ComputerName "SRV-DHCP01.contoso.local" |
    Select-Object IPAddress, HostName, ClientId, AddressState
```

Bevestig dat het aantal `Requests` en `Replies` oploopt zonder `Discards` en dat clients in `VLAN20-Clients` een actief IP-adres inclusief juiste default gateway ontvangen.
---
id: wsrv-dhcp-split-scope-versus-failover
title: DHCP Split-Scope versus DHCP Failover: migratie, voordelen en risico's
category: windows-server
subcategory: DHCP
description: Vergelijk DHCP Split-Scope met DHCP Failover en migreer bestaande split-scopes veilig naar een gesynchroniseerde Failover-relatie.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DHCP]
tags: [dhcp, split-scope, dhcp failover, load balance, hot standby, high availability, migratie, powershell, windows server, scope]
wp: [B1-K2-W1, P2-K1-W1]
related: [dhcp-failover-reservations-scopes, dhcp-scope-beheren, wsrv-dhcp-relay-agent-ip-helper]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor hoge beschikbaarheid van DHCP werden vroeger vaak Split-Scopes gebruikt (bijvoorbeeld de 80/20-regel), waarbij twee onafhankelijke DHCP-servers elk een deel van dezelfde IP-reeks uitdelen via uitsluitingsbereiken (exclusions). Omdat beide servers hun leasedatabase niet synchroniseren, kost een Split-Scope dubbel beheer voor reserveringen en opties, en raakt een 20%-bereik bij een langere storing snel uitgeput.

DHCP Failover op Windows Server lost dit op door twee DHCP-servers één gedeelde scope realtime te laten synchroniseren via TCP-poort 647. Je kiest daarbij tussen **Load Balance** (beide servers delen actief adressen uit, bijvoorbeeld 50/50) en **Hot Standby** (één actieve server en één stand-by partner, ideaal voor centrale failover naar een datacenter).

| Kenmerk | Split-Scope (80/20) | DHCP Failover (Load Balance / Hot Standby) |
| --- | --- | --- |
| Leasedatabase-synchronisatie | Nee (gescheiden databases) | Ja (realtime via TCP 647) |
| IP-adresbenutting | Inefficiënt (20% gereserveerd op server 2) | 100% van de scope beschikbaar |
| Reserveringen en scope-opties | Handmatig dubbel bijhouden | Replicatie via Failover-cmdlets |
| IP-adres behouden bij storing | Nee, client krijgt nieuw IP van server 2 | Ja, partner kent bestaande lease |
| Max. aantal partners per scope | Onbeperkt, maar onbeheersbaar | Precies 2 DHCP-servers |

Kies voor nieuwe en bestaande omgevingen vrijwel altijd voor DHCP Failover. Split-Scope is alleen nog relevant bij legacy-apparatuur of netwerken waarin geen TCP 647-communicatie tussen twee Windows DHCP-servers mogelijk is.

## Stappenplan

Inventariseer voor een migratie van Split-Scope naar DHCP Failover eerst de bestaande exclusions, leases en scope-opties op beide DHCP-servers (`SRV-DHCP01` en `SRV-DHCP02`).

```powershell safe
Get-DhcpServerv4ExclusionRange -ScopeId 10.10.20.0 -ComputerName "SRV-DHCP01.contoso.local"
Get-DhcpServerv4ExclusionRange -ScopeId 10.10.20.0 -ComputerName "SRV-DHCP02.contoso.local"
Get-DhcpServerv4ScopeStatistics -ScopeId 10.10.20.0 -ComputerName "SRV-DHCP01.contoso.local"
```

Maak een back-up van beide servers, deactiveer en verwijder de overlappende scope op de secundaire server (`SRV-DHCP02`), verwijder de oude split-scope exclusion op de primaire server (`SRV-DHCP01`) en richt daarna de DHCP Failover-relatie in.

```powershell change admin
# 1. Back-up op beide servers
Backup-DhcpServer -ComputerName "SRV-DHCP01.contoso.local" -Path "C:\Backups\DHCP-PreFailover"
Backup-DhcpServer -ComputerName "SRV-DHCP02.contoso.local" -Path "C:\Backups\DHCP-PreFailover"

# 2. Oude split-scope op secundaire server verwijderen
Remove-DhcpServerv4Scope -ScopeId 10.10.20.0 -ComputerName "SRV-DHCP02.contoso.local" -Force

# 3. Oude 20%-exclusion op primaire server opruimen
Remove-DhcpServerv4ExclusionRange -ScopeId 10.10.20.0 `
    -StartRange 10.10.20.201 -EndRange 10.10.20.250 `
    -ComputerName "SRV-DHCP01.contoso.local"

# 4. DHCP Failover (Load Balance 50/50) aanmaken
$secret = Read-Host -Prompt "Voer DHCP Failover Shared Secret in"
Add-DhcpServerv4Failover -ComputerName "SRV-DHCP01.contoso.local" `
    -Name "DHCP01-DHCP02-LB" `
    -PartnerServer "SRV-DHCP02.contoso.local" `
    -ScopeId 10.10.20.0 `
    -LoadBalancePercent 50 `
    -MaxClientLeadTime (New-TimeSpan -Hours 1) `
    -AutoStateTransition $true `
    -StateSwitchInterval (New-TimeSpan -Minutes 15) `
    -SharedSecret $secret
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde Load Balance Failover-relatie nadat de scope succesvol naar `SRV-DHCP02.contoso.local` is gerepliceerd.

```text output
PS C:\> Get-DhcpServerv4Failover -ComputerName "SRV-DHCP01.contoso.local"

Name                 : DHCP01-DHCP02-LB
PartnerServer        : SRV-DHCP02.contoso.local
Mode                 : LoadBalance
LoadBalancePercent   : 50
ServerRole           :
ReservePercent       :
MaxClientLeadTime    : 01:00:00
StateSwitchInterval  : 00:15:00
State                : Normal
AutoStateTransition  : True
EnableAuth           : True
ScopeId              : {10.10.20.0}
```

## Veelvoorkomende fouten

- **Tijdsverschil tussen beide DHCP-servers:** DHCP Failover vereist dat de systeemklokken minder dan 60 seconden uit elkaar lopen. Een groter tijdsverschil veroorzaakt mislukte synchronisatie en de status `CommunicationInterrupted`.
- **TCP-poort 647 geblokkeerd door firewall:** De Failover-synchronisatie gebruikt TCP 647 in beide richtingen. Zorg dat de ingebouwde Windows Firewall-regel voor DHCP Failover actief is.
- **Vergeten dat opties en reserveringen niet automatisch repliceren:** Leasegegevens synchroniseren realtime, maar nieuwe reserveringen of aangepaste scope-opties moet je expliciet doorzetten met `Invoke-DhcpServerv4FailoverReplication`.
- **Conflict met bestaande leases van server 2 tijdens migratie:** Als je server 2 te snel verwijdert terwijl clients daar nog actieve leases hebben, schakel dan tijdelijk Conflict Detection (`Set-DhcpServerv4Setting -ConflictDetectionAttempts 2`) in tijdens de migratie.

## Controle achteraf

Controleer de status van de Failover-relatie en forceer een testreplicatie van de scope-configuratie naar de partner.

```powershell safe
Get-DhcpServerv4Failover -ComputerName "SRV-DHCP01.contoso.local" | Select-Object Name, Mode, State, PartnerServer
Get-DhcpServerv4Scope -ScopeId 10.10.20.0 -ComputerName "SRV-DHCP02.contoso.local"
```

Verifieer dat `State` op `Normal` staat en dat scope `10.10.20.0` op `SRV-DHCP02.contoso.local` automatisch is aangemaakt met dezelfde IP-reeks.
---
id: wsrv-dhcp-opties-vendor-user-classes
title: DHCP Vendor Classes en User Classes gebruiken voor specifieke apparaatopties
category: windows-server
subcategory: DHCP
description: Deel apparaatspecifieke DHCP-opties uit aan VoIP-telefoons, access points of testclients met Vendor Classes en User Classes.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DHCP]
tags: [dhcp, vendor class, user class, option 60, option 77, voip, tftp, ipconfig, powershell, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-dhcp-policy-pxe-uefi-bios-opties, dhcp-scope-beheren, wsrv-dhcp-relay-agent-ip-helper]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een gedeeld subnet staan vaak verschillende soorten apparaten naast elkaar, zoals Windows-werkstations, VoIP-telefoons en draadloze access points. Niet elk apparaat heeft dezelfde DHCP-opties nodig: een VoIP-telefoon verwacht bijvoorbeeld een TFTP-provisioningserver (optie 66 of 150), terwijl een specifieke groep testwerkstations een eigen DNS-server moet gebruiken.

Met **Vendor Classes** (DHCP-optie 60) herkent de DHCP-server het merk of type apparaat op basis van de Vendor Class Identifier die het apparaat zelf meestuurt. Met **User Classes** (DHCP-optie 77) wijs je handmatig een tekstlabel toe op Windows-clients (via `ipconfig /setclassid`), zodat die groep afwijkende DHCP-opties ontvangt binnen dezelfde scope.

| Type klasse | DHCP-optie | Herkomst waarde | Typisch praktijkgebruik |
| --- | --- | --- | --- |
| `Vendor` Class | Optie 60 | Automatisch door firmware/OS van apparaat | VoIP-telefoons, PXE-clients, Wi-Fi AP's |
| `User` Class | Optie 77 | Handmatig ingesteld op client (`ipconfig /setclassid`) | Testwerkstations, tijdelijke uitzonderingsgroep |
| `OptionDefinition` | Aangepast (bijv. 150) | Gedefinieerd op DHCP-server per Vendor Class | Leverancierspecifieke configuratieserver |

Voor moderne, complexe voorwaarden (zoals MAC-prefixen of combinaties van criteria) kun je Vendor en User Classes ook combineren met DHCP Policies binnen Windows Server.

## Stappenplan

Bekijk eerst welke standaard Vendor en User Classes al op de DHCP-server aanwezig zijn.

```powershell safe
Get-DhcpServerv4Class -ComputerName "SRV-DHCP01.contoso.local" | Select-Object Name, Type, Description
```

Maak daarna een Vendor Class aan voor VoIP-telefoons, definieer de bijbehorende optie (bijvoorbeeld optie `150` voor een TFTP-server) en koppel de waarde aan scope `10.10.30.0`.

```powershell change admin
# 1. Vendor Class aanmaken (ASCII-string exact zoals apparaat in optie 60 meestuurt)
Add-DhcpServerv4Class -ComputerName "SRV-DHCP01.contoso.local" `
    -Name "VoIP-Phones" `
    -Type Vendor `
    -Data "Cisco Systems, Inc. IP Phone" `
    -Description "Vendor class voor Cisco VoIP-toestellen"

# 2. Option Definition toevoegen voor deze Vendor Class
Add-DhcpServerv4OptionDefinition -ComputerName "SRV-DHCP01.contoso.local" `
    -Name "TFTP-Server-IP" `
    -OptionId 150 `
    -Type IPv4Address `
    -VendorClass "VoIP-Phones"

# 3. Optiewaarde instellen op scope-niveau
Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.30.0 `
    -VendorClass "VoIP-Phones" `
    -OptionId 150 `
    -Value "10.10.1.50"
```

Wil je een groep Windows-werkstations een alternatieve DNS-server geven via een User Class, maak dan de User Class op de server aan en stel de Class ID in op de betreffende client.

```powershell change admin
Add-DhcpServerv4Class -ComputerName "SRV-DHCP01.contoso.local" `
    -Name "LabClients" `
    -Type User `
    -Data "Lab-Workstations" `
    -Description "User class voor testwerkstations"

Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.30.0 `
    -UserClass "LabClients" `
    -DnsServer "10.10.1.12"
```

Voer op het testwerkstation vervolgens `ipconfig /setclassid` uit en vernieuw de DHCP-lease.

```cmd change admin
ipconfig /setclassid "Ethernet0" "Lab-Workstations"
ipconfig /renew "Ethernet0"
```

## Voorbeeld

Onderstaande uitvoer toont de geregistreerde klassen en de ingestelde scope-opties voor de Vendor en User Class op `SRV-DHCP01.contoso.local`.

```text output
PS C:\> Get-DhcpServerv4OptionValue -ScopeId 10.10.30.0 -VendorClass "VoIP-Phones" -ComputerName "SRV-DHCP01.contoso.local"

OptionId   Name                 Type             Value                VendorClass   UserClass
--------   ----                 ----             -----                -----------   ---------
150        TFTP-Server-IP       IPv4Address      {10.10.1.50}         VoIP-Phones

PS C:\> Get-DhcpServerv4OptionValue -ScopeId 10.10.30.0 -UserClass "LabClients" -ComputerName "SRV-DHCP01.contoso.local"

OptionId   Name                 Type             Value                VendorClass   UserClass
--------   ----                 ----             -----                -----------   ---------
6          DNS Servers          IPv4Address      {10.10.1.12}         Default       LabClients
```

## Veelvoorkomende fouten

- **Hoofdletter- of spatieverschil in `-Data`:** De waarde in `-Data` is exact en hoofdlettergevoelig. Controleer met een pakketopname (zoals Wireshark op optie 60) de precieze string die het apparaat verstuurt.
- **Verkeerde adapternaam bij `ipconfig /setclassid`:** Gebruik de exacte netwerkadapternaam zoals weergegeven door `ipconfig /all` (bijvoorbeeld `"Ethernet0"`), anders wordt de User Class niet opgeslagen.
- **Optie ingesteld op serverniveau in plaats van scopeniveau:** Een foutief ingestelde serveroptie zonder Vendor/User Class kan onbedoeld alle scopes beïnvloeden; koppel klasespecifieke opties bij voorkeur aan de relevante scope.
- **Vergeten de lease te vernieuwen:** Na het instellen van een User Class ontvangt de client de nieuwe opties pas na `ipconfig /renew` of het verlopen van T1.

## Controle achteraf

Verifieer op de DHCP-server de gedefinieerde klassen en controleer op een testclient of de User Class actief is en de juiste DNS-server is ontvangen.

```powershell safe
Get-DhcpServerv4Class -ComputerName "SRV-DHCP01.contoso.local" | Where-Object { $_.Name -in @("VoIP-Phones", "LabClients") }
Get-DhcpServerv4OptionValue -ScopeId 10.10.30.0 -UserClass "LabClients" -ComputerName "SRV-DHCP01.contoso.local"
```

```cmd safe
ipconfig /showclassid "Ethernet0"
ipconfig /all
```

Controleer dat `Lab-Workstations` wordt weergegeven bij `/showclassid` en dat `DNS Servers` op de client `10.10.1.12` toont.
---
id: wsrv-dhcp-database-jetpack-onderhoud
title: DHCP-database (dhcp.mdb) controleren, comprimeren en herstellen bij corruptie
category: windows-server
subcategory: DHCP
description: Inspecteer, comprimeer en herstel een beschadigde Windows DHCP-database (dhcp.mdb) veilig met esentutl, jetpack en Restore-DhcpServer.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DHCP, ESE]
tags: [dhcp, dhcp.mdb, jetpack, esentutl, database corruptie, backup-dhcpserver, restore-dhcpserver, troubleshooting, powershell, windows server]
wp: [B1-K2-W2, P2-K2-W2]
related: [dhcp-backup-restore-export-import, dhcp-failover-reservations-scopes, dhcp-scope-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Windows Server DHCP-service slaat alle scopes, leases, reserveringen en opties op in een Extensible Storage Engine (ESE)-database: `C:\Windows\System32\dhcp\dhcp.mdb`. Hoewel Windows deze database automatisch op de achtergrond opschoont en elk uur een back-up maakt in de submap `backup`, kunnen onverwachte stroomstoringen, volle schijven of schijffouten leiden tot databasecorruptie waardoor de DHCP-service niet meer wil starten.

Met `esentutl` controleer je de integriteit en transactielogs van `dhcp.mdb`, met `jetpack.exe` voer je offline compressie en defragmentatie uit, en met `Restore-DhcpServer` of de automatische back-upmap herstel je de database wanneer reparatie niet volstaat.

| Hulpprogramma / Cmdlet | Doel | DHCP-service status |
| --- | --- | --- |
| `Get-DhcpServerDatabase` | Toont pad, back-upinterval en opschooninterval | Online (actief) |
| `Backup-DhcpServer` / `Restore-DhcpServer` | Online back-up en herstel van configuratie + leases | Online (herstart service bij restore) |
| `esentutl /mh` en `esentutl /g` | Controleert database-header (`Clean/Dirty Shutdown`) en integriteit | Offline (gestopt) |
| `jetpack.exe dhcp.mdb tmp.mdb` | Offline comprimeren en heropbouwen van `dhcp.mdb` | Offline (gestopt) |

Maak altijd eerst een kopie van de volledige map `C:\Windows\System32\dhcp` voordat je `esentutl` of `jetpack.exe` op een beschadigde database uitvoert, zodat je altijd kunt terugvallen op de oorspronkelijke bestanden.

## Stappenplan

Controleer eerst de database-instellingen en bekijk recente DHCP-foutmeldingen in het Windows-gebeurtenislogboek (zoals Event ID 1014 of 1016 bij databasefouten).

```powershell safe
Get-DhcpServerDatabase
Get-WinEvent -LogName System -MaxEvents 20 |
    Where-Object { $_.ProviderName -like "*DHCP*" } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Maak (indien de service nog draait) een verse back-up, stop de DHCP-service en maak een volledige bestandskopie van de DHCP-map als vangnet.

```powershell change admin
Backup-DhcpServer -Path "C:\Backups\DHCP\PreMaintenance"
Stop-Service -Name "DHCPServer"
Copy-Item -Path "C:\Windows\System32\dhcp" -Destination "C:\Backups\DHCP\RawCopy" -Recurse -Force
```

Controleer daarna de header- en integriteitsstatus met `esentutl` en comprimeer de database met `jetpack.exe`. Voer dit uit vanuit de map `C:\Windows\System32\dhcp`.

```cmd change admin
cd /d C:\Windows\System32\dhcp
esentutl /mh dhcp.mdb
esentutl /g dhcp.mdb
jetpack.exe dhcp.mdb tmp.mdb
```

Start de DHCP-service weer op. Mocht `esentutl /g` onherstelbare corruptie melden en de service niet starten, herstel dan vanaf een gezonde back-up.

```powershell change admin
Start-Service -Name "DHCPServer"

# Alleen uitvoeren bij onherstelbare corruptie:
# Restore-DhcpServer -Path "C:\Backups\DHCP\PreMaintenance" -Force
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde integriteitscontrole en offline compressie van `dhcp.mdb` op `SRV-DHCP01.contoso.local`.

```text output
C:\Windows\System32\dhcp> esentutl /g dhcp.mdb

Extensible Storage Engine Utilities for Microsoft(R) Windows(R)
Initiating INTEGRITY mode...
        Database: dhcp.mdb
Checking database integrity.
Scanning Status (% complete)
0    10   20   30   40   50   60   70   80   90  100
|----|----|----|----|----|----|----|----|----|----|
...................................................

Integrity check successful.

C:\Windows\System32\dhcp> jetpack.exe dhcp.mdb tmp.mdb
jetpack completed successfully!
```

## Veelvoorkomende fouten

- **`esentutl` of `jetpack` uitvoeren terwijl de DHCP-service nog draait:** De database is dan vergrendeld (`JET_errFileAccessDenied`). Stop altijd eerst `DHCPServer`.
- **Onvoldoende vrije schijfruimte tijdens `jetpack.exe`:** `jetpack` maakt tijdelijk een nieuwe database (`tmp.mdb`) naast `dhcp.mdb`. Zorg voor minstens tweemaal de grootte van `dhcp.mdb` aan vrije ruimte op `C:`.
- **Automatische back-upmap overschreven door corrupte database:** De standaard back-up draait elk uur (`BackupInterval = 60`). Bewaar daarom altijd externe dagelijkse exports via `Export-DhcpServer` of `Backup-DhcpServer` op een andere schijf.
- **Vergeten om na herstel de database-consistentie in Failover te synchroniseren:** Als de herstelde server onderdeel is van een DHCP Failover-relatie, controleer dan de partnerstatus en start zo nodig een scope-replicatie.

## Controle achteraf

Controleer na het herstarten van de service of `DHCPServer` draait, of alle scopes weer zichtbaar zijn en of er geen nieuwe fouten in het System-logboek verschijnen.

```powershell safe
Get-Service -Name "DHCPServer"
Get-DhcpServerDatabase
Get-DhcpServerv4Scope | Select-Object ScopeId, Name, State
```

Bevestig dat de service de status `Running` heeft, dat alle verwachte scopes op `Active` staan en dat `dhcp.mdb` zonder foutmeldingen toegankelijk is.
