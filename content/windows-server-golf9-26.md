---
id: wsrv-dns-zone-transfer-tsig-beperken
title: DNS Zone Transfer (AXFR/IXFR) beperken tot geautoriseerde secundaire servers en notificaties instellen
category: windows-server
subcategory: DNS
description: Beperk DNS-zoneoverdrachten tot geautoriseerde secundaire servers en configureer directe zonenotificaties in Windows DNS Server.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS]
tags: [dns, zone transfer, axfr, ixfr, secondaries, notify, beveiliging, dnsserver]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-dns-zone-transfer-diagnose, dns-zonetypen-ad-integrated-stub-secondary, wsrv-dns-ad-integrated-partition-scope, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onbeperkte DNS Zone Transfer (AXFR of IXFR) stelt elke willekeurige client in het netwerk in staat om alle records van een DNS-zone op te vragen via TCP-poort 53. Een aanvaller krijgt daarmee direct een complete kaart van interne hostnamen, IP-adressen, SRV-records en netwerksegmenten. Door zone transfers strikt te beperken tot vooraf gedefinieerde secundaire DNS-servers voorkom je deze informatielekkage.

In een zuivere Active Directory-omgeving gebruik je bij voorkeur AD-integrated zones, waarbij de replicatie versleuteld en geauthenticeerd via Active Directory verloopt en AXFR/IXFR helemaal uit kan. Wanneer je toch een niet-AD secundaire DNS-server moet bedienen (zoals een BIND-server in de DMZ), ondersteunt Windows DNS Server geen native TSIG op standaard zone transfers. Je beveiligt de overdracht dan met IP-beperking (`TransferToSecureServers`) in combinatie met firewallregels of een IPsec-tunnel, en stuurt directe notificaties zodat wijzigingen snel worden doorgegeven.

| Instelling (`-SecureSecondaries`) | Gedrag bij AXFR/IXFR-verzoek | Aanbevolen gebruik |
| --- | --- | --- |
| `NoTransfer` | Weigert alle zone transfers | Standaard voor AD-integrated zones zonder externe secondaries |
| `TransferToZoneNameServer` | Staat transfer alleen toe aan NS-records in de zone | Alleen als alle NS-servers betrouwbaar en intern zijn |
| `TransferToSecureServers` | Staat transfer alleen toe aan expliciete IP-lijst | Verplicht bij specifieke secundaire servers (bijv. BIND) |
| `TransferAnyServer` | Staat transfer toe aan elke host | Nooit gebruiken in productie (groot beveiligingsrisico) |

Gebruik naast `-SecureSecondaries` altijd de `-Notify`-instelling om geautoriseerde secundaire servers direct te waarschuwen zodra het SOA-serienummer van de primaire zone wordt verhoogd.

## Stappenplan

Controleer eerst de huidige instellingen voor zone transfers en notificaties van de doelzone op de primaire DNS-server.

```powershell safe
Get-DnsServerZone -Name "contoso.local" |
    Select-Object ZoneName, ZoneType, IsDsIntegrated, SecureSecondaries, Notify, SecondaryServers, NotifyServers
```

Beperk vervolgens de zone transfer tot de specifieke IP-adressen van de geautoriseerde secundaire servers en schakel directe notificaties uitsluitend naar diezelfde servers in.

```powershell change admin
$zoneNaam = "contoso.local"
$secondaries = @("10.10.20.11", "10.10.20.12")

Set-DnsServerPrimaryZone -Name $zoneNaam `
    -SecureSecondaries TransferToSecureServers `
    -SecondaryServers $secondaries `
    -Notify NotifyServers `
    -NotifyServers $secondaries
```

Heb je een AD-integrated zone zonder externe secundaire DNS-servers, schakel zone transfers en notificaties dan volledig uit zodat alle replicatie uitsluitend via Active Directory verloopt.

```powershell change admin
Set-DnsServerPrimaryZone -Name "contoso.local" `
    -SecureSecondaries NoTransfer `
    -Notify NoNotify
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont het beperken en verifiëren van de zone transfer voor `contoso.local` op `SRV-DC01.contoso.local`, gevolgd door een geweigerde AXFR-test vanaf een niet-geautoriseerde host.

```text output
PS C:\> Get-DnsServerZone -Name "contoso.local" | Format-List ZoneName, SecureSecondaries, SecondaryServers, Notify, NotifyServers

ZoneName          : contoso.local
SecureSecondaries : TransferToSecureServers
SecondaryServers  : {10.10.20.11, 10.10.20.12}
Notify            : NotifyServers
NotifyServers     : {10.10.20.11, 10.10.20.12}

PS C:\> nslookup
> server 10.10.10.10
Default Server:  SRV-DC01.contoso.local
Address:  10.10.10.10
> ls -d contoso.local
[SRV-DC01.contoso.local]
*** Can't list domain contoso.local: Query refused
```

## Veelvoorkomende fouten

- **TCP-poort 53 geblokkeerd door de firewall:** Normale DNS-queries gebruiken meestal UDP 53, maar zone transfers (AXFR/IXFR) verlopen over TCP 53. Sta TCP 53 alleen toe vanaf de IP-adressen van geautoriseerde secundaire servers.
- **Verkeerde bron-IP op multihomed secundaire server:** Als een secundaire server meerdere netwerkkaarten heeft, kan het AXFR-verzoek vanaf een ander IP-adres binnenkomen dan in `-SecondaryServers` staat vermeld. Controleer de DNS-serverlogboeken op Event ID 6001/6004.
- **Verwachten dat Windows DNS native TSIG ondersteunt voor AXFR:** Windows DNS gebruikt geen TSIG voor standaard zone transfers. Gebruik AD-integrated replicatie tussen Windows-DC's of beveilig het pad naar BIND-servers met IPsec.
- **Vergeten van reverse lookup zones:** Beheerders beveiligen vaak alleen de forward lookup zone en laten `in-addr.arpa`-zones op `TransferAnyServer` staan. Controleer alle primaire zones in één keer.

## Controle achteraf

Controleer over alle primaire zones op de server dat geen enkele zone op `TransferAnyServer` staat ingesteld.

```powershell safe
Get-DnsServerZone |
    Where-Object { $_.ZoneType -eq "Primary" -and -not $_.IsAutoCreated } |
    Select-Object ZoneName, SecureSecondaries, SecondaryServers, Notify |
    Format-Table -AutoSize
```

Verifieer dat in de kolom `SecureSecondaries` uitsluitend `NoTransfer` of `TransferToSecureServers` verschijnt. Test vanaf een niet-geautoriseerd werkstation met `nslookup` (`ls -d contoso.local`) dat de server `Query refused` teruggeeft.
---
id: wsrv-dns-wildcard-records-risicos
title: DNS Wildcard-records (*) in Windows DNS: werking, toepassingen en beveiligingsrisico's
category: windows-server
subcategory: DNS
description: Begrijp hoe DNS wildcard-records werken in Windows DNS Server, wanneer je ze veilig toepast en welke beveiligingsrisico's je voorkomt.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS]
tags: [dns, wildcard, dnsserver, rfc4592, wpad, beveiliging, subdomein, a-record]
wp: [B1-K2-W1, P2-K1-W2]
related: [dns-server-zones-records, wsrv-dns-zone-transfer-tsig-beperken, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een DNS wildcard-record (`*`) vangt naamresolutieverzoeken op voor niet-bestaande subdomeinen binnen een zone of delegatie en beantwoordt deze met een vooraf ingesteld record, meestal een `A`-, `AAAA`- of `CNAME`-record. Dit is praktisch voor omgevingen met een reverse proxy, containerplatformen (zoals Kubernetes Ingress) of multi-tenant webapplicaties waarbij dynamisch tientallen subdomeinen onder een vaste subzone zoals `*.apps.contoso.local` worden aangeboden.

Ondanks het gemak brengt een wildcard-record op het hoogste niveau van een intern Active Directory-domein (`*.contoso.local`) aanzienlijke risico's met zich mee. Volgens RFC 4592 matcht een wildcard elk niet-bestaand label, waardoor typefouten, oude hostnamen en automatische protocollen zoals WPAD (`wpad.contoso.local`) onbedoeld naar een webproxy of applicatieserver kunnen worden omgeleid. Bovendien verliest een wildcard zijn werking voor een specifieke naam zodra er enig ander recordtype (bijvoorbeeld een `TXT`- of `AAAA`-record) voor die exacte naam bestaat.

| Scenario | Wildcard aanbevolen? | Toelichting |
| --- | --- | --- |
| Root van AD-domein (`*.contoso.local`) | Nee | Risico op WPAD-hijacking, foutieve AD-resolutie en gemaskeerde typefouten |
| Geïsoleerde applicatie-subzone (`*.apps.contoso.local`) | Ja | Veilig te koppelen aan een reverse proxy of loadbalancer |
| Interne mail- of domeincontrollers | Nee | Vereisen expliciete `A`-, `AAAA`- en `SRV`-records |
| Externe marketing- of SaaS-subdomeinen | Voorzichtig | Alleen combineren met strikte TLS-certificaten en HTTP Host-headervalidatie |

Plaats wildcard-records daarom nooit rechtstreeks in de hoofdzone van je Active Directory-domein, maar altijd in een aparte subzone of onder een duidelijk gescheiden label zoals `*.apps`.

## Stappenplan

Controleer eerst of er al wildcard-records aanwezig zijn in de bestaande DNS-zones op de server.

```powershell safe
Get-DnsServerZone |
    Where-Object { $_.ZoneType -eq "Primary" -and -not $_.IsAutoCreated } |
    ForEach-Object {
        $zone = $_.ZoneName
        Get-DnsServerResourceRecord -ZoneName $zone |
            Where-Object { $_.HostName -like "*`*" } |
            Select-Object @{Name="Zone";Expression={$zone}}, HostName, RecordType, RecordData
    }
```

Maak een gecontroleerd wildcard A-record aan onder een gescheiden sublabel (`*.apps.contoso.local`) met een korte TTL, gericht op het IP-adres van de interne reverse proxy.

```powershell change admin
Add-DnsServerResourceRecordA -ZoneName "contoso.local" `
    -Name "*.apps" `
    -IPv4Address "10.10.30.50" `
    -TimeToLive (New-TimeSpan -Minutes 15)
```

Moet een ongewenst wildcard-record op domeinniveau worden verwijderd, haal dit dan gericht weg zodat normale `NXDOMAIN`-antwoorden weer worden teruggegeven.

```powershell change admin
Remove-DnsServerResourceRecord -ZoneName "contoso.local" `
    -RRType "A" `
    -Name "*" `
    -RecordData "10.10.30.50" `
    -Force
```

## Voorbeeld

De onderstaande uitvoer op `SRV-DC01.contoso.local` laat zien hoe een niet-bestaand subdomein onder `apps.contoso.local` wordt opgelost via de wildcard, terwijl een niet-bestaande host in de hoofdzone keurig `NXDOMAIN` teruggeeft.

```text output
PS C:\> Resolve-DnsName -Name "portaal.apps.contoso.local" -Server "SRV-DC01.contoso.local"

Name                                           Type   TTL   Section    IPAddress
----                                           ----   ---   -------    ---------
portaal.apps.contoso.local                     A      900   Answer     10.10.30.50

PS C:\> Resolve-DnsName -Name "onbekend.contoso.local" -Server "SRV-DC01.contoso.local"
Resolve-DnsName : onbekend.contoso.local : DNS name does not exist
```

## Veelvoorkomende fouten

- **Wildcard werkt plotseling niet voor één subdomein:** Zodra je voor `crm.apps.contoso.local` alleen een `TXT`-record (bijvoorbeeld voor domeinverificatie) aanmaakt, matcht `*.apps` volgens RFC 4592 niet meer voor `crm.apps.contoso.local` en geeft een `A`-query geen resultaat terug. Voeg dan expliciet het `A`-record toe.
- **WPAD- en ISATAP-verkeer opvangen met `*.contoso.local`:** Clients die via DNS naar `wpad` zoeken, worden bij een root-wildcard doorgestuurd naar de doelserver. Gebruik de Global Query Block List (`Get-DnsServerGlobalQueryBlockList`) en vermijd root-wildcards.
- **Verstoorde suffix-zoeklijst op clients:** Wanneer een client zoekt naar een korte hostnaam met meerdere DNS-suffixen en de eerste suffix een root-wildcard bevat, stopt de zoeklijst direct bij dat foutieve wildcard-antwoord.
- **Vergeten van reverse proxy Host-filtering:** Een wildcard stuurt alle mogelijke subdomeinen naar de proxy. Configureer de proxy zodat onbekende `Host`-headers worden geweigerd (HTTP 404/421).

## Controle achteraf

Controleer de aangemaakte wildcard-records en test zowel een naam binnen de wildcard-scope als een niet-bestaande naam buiten de scope.

```powershell safe
Get-DnsServerResourceRecord -ZoneName "contoso.local" -Name "*.apps"
Resolve-DnsName -Name "test123.apps.contoso.local" -Type A -Server "SRV-DC01.contoso.local"
Get-DnsServerGlobalQueryBlockList
```

Verifieer dat `*.apps` het juiste IP-adres teruggeeft, dat `GlobalQueryBlockList` ingeschakeld is (`Enable : True`) met `wpad` en `isatap`, en dat namen direct onder `contoso.local` zonder eigen record niet worden opgelost.
---
id: wsrv-dns-round-robin-netmask-ordering
title: DNS Round Robin en Local Subnet Prioritization (Netmask Ordering) configureren en testen
category: windows-server
subcategory: DNS
description: Configureer DNS Round Robin en Local Subnet Prioritization in Windows DNS Server om clientverkeer te spreiden en naar lokale servers te sturen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS]
tags: [dns, round robin, netmask ordering, localnetpriority, load balancing, subnet, dnsserver]
wp: [B1-K2-W1, P2-K1-W1]
related: [dns-server-zones-records, wsrv-dns-ad-integrated-partition-scope, wsrv-netwerk-test-netconnection-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met DNS Round Robin verdeelt Windows DNS Server verzoeken over meerdere `A`- of `AAAA`-records met dezelfde hostnaam door de volgorde van de geretourneerde IP-adressen bij elke query te roteren. Dit biedt een eenvoudige vorm van belastingsspreiding voor stateless diensten zoals webservers of interne proxy's, maar let op: DNS voert geen health checks uit en blijft het IP-adres van een uitgevallen server teruggeven zolang het record bestaat.

Naast Round Robin beschikt Windows DNS standaard over Local Subnet Prioritization (ook wel Netmask Ordering genoemd). Wanneer een client een naam opvraagt met meerdere IP-adressen, plaatst de DNS-server automatisch het IP-adres dat binnen hetzelfde subnet valt als de client bovenaan het antwoord. Standaard vergelijkt Windows DNS op een `/24`-masker (`0x000000FF`), maar in netwerken met `/22`- of `/25`-subnetten moet je dit masker aanpassen voor correcte routering.

| Parameter / Eigenschap | Standaardwaarde | Functie |
| --- | --- | --- |
| `RoundRobin` | `True` | Roteert de volgorde van meerdere gelijke records bij elke query |
| `LocalNetPriority` | `True` | Geeft voorrang aan IP-adressen in hetzelfde subnet als de client |
| `LocalNetPriorityNetMask` | `255` (`0x000000FF`, `/24`) | Bepaalt het subnetmasker (in host-bytevolgorde) voor lokale prioriteit |
| `TTL` van de A-records | `3600` sec (1 uur) | Kortere TTL (bijv. 60–300 sec) voorkomt langdurige caching van één node |

Als zowel `RoundRobin` als `LocalNetPriority` ingeschakeld zijn, krijgt `LocalNetPriority` voorrang voor de bovenste positie; staan er meerdere servers in het lokale subnet van de client, dan roteert Round Robin tussen die lokale servers.

## Stappenplan

Controleer eerst de huidige instellingen voor Round Robin en Netmask Ordering op de DNS-server.

```powershell safe
Get-DnsServerSetting -All |
    Select-Object RoundRobin, LocalNetPriority, LocalNetPriorityNetMask
```

Pas de serverinstellingen aan via het instellingenobject van `Get-DnsServerSetting`. In onderstaand voorbeeld blijven Round Robin en Local Subnet Prioritization actief en wordt het netmasker ingesteld op `/24` (`0x000000FF`, decimaal `255`; voor een `/16`-netwerk gebruik je `0x0000FFFF`).

```powershell change admin
$dnsSetting = Get-DnsServerSetting -All
$dnsSetting.RoundRobin = $true
$dnsSetting.LocalNetPriority = $true
$dnsSetting.LocalNetPriorityNetMask = 0x000000FF

Set-DnsServerSetting -InputObject $dnsSetting
```

Maak vervolgens meerdere `A`-records met dezelfde hostnaam en een korte TTL aan voor de servers in verschillende subnetten (bijvoorbeeld vestiging A in `10.10.20.0/24` en vestiging B in `10.10.30.0/24`).

```powershell change admin
Add-DnsServerResourceRecordA -ZoneName "contoso.local" -Name "intranet" -IPv4Address "10.10.20.51" -TimeToLive (New-TimeSpan -Minutes 5)
Add-DnsServerResourceRecordA -ZoneName "contoso.local" -Name "intranet" -IPv4Address "10.10.20.52" -TimeToLive (New-TimeSpan -Minutes 5)
Add-DnsServerResourceRecordA -ZoneName "contoso.local" -Name "intranet" -IPv4Address "10.10.30.51" -TimeToLive (New-TimeSpan -Minutes 5)
```

## Voorbeeld

De voorbeelduitvoer toont twee opeenvolgende queries vanaf een client in subnet `10.10.20.0/24` tegen `SRV-DC01.contoso.local`. De twee lokale IP-adressen wisselen elkaar bovenaan af, terwijl het externe subnet `10.10.30.51` onderaan blijft staan.

```text output
PS C:\> Resolve-DnsName -Name "intranet.contoso.local" -Server "SRV-DC01.contoso.local" -DnsOnly | Select-Object Name, IPAddress

Name                   IPAddress
----                   ---------
intranet.contoso.local 10.10.20.51
intranet.contoso.local 10.10.20.52
intranet.contoso.local 10.10.30.51

PS C:\> Resolve-DnsName -Name "intranet.contoso.local" -Server "SRV-DC01.contoso.local" -DnsOnly | Select-Object Name, IPAddress

Name                   IPAddress
----                   ---------
intranet.contoso.local 10.10.20.52
intranet.contoso.local 10.10.20.51
intranet.contoso.local 10.10.30.51
```

## Veelvoorkomende fouten

- **Geen rotatie zichtbaar tijdens testen op de client:** De lokale DNS-clientcache houdt het eerste antwoord vast totdat de TTL verloopt. Gebruik `Resolve-DnsName -DnsOnly` of leeg tussentijds de cache met `Clear-DnsClientCache`.
- **Verkeerde verwachting van hoge beschikbaarheid (HA):** DNS Round Robin merkt niet wanneer een webserver offline gaat. Gebruik voor echte failover een loadbalancer of DNS Policies met gezondheidsbewaking.
- **Netmask Ordering werkt niet bij VLSM-subnetten:** Als je `/25`- of `/26`-subnetten gebruikt terwijl `LocalNetPriorityNetMask` nog op `/24` staat, beschouwt DNS aangrenzende `/25`-subnetten als lokaal. Pas het masker aan of gebruik DNS Policies (`Add-DnsServerClientSubnet`).
- **Tussenliggende DNS-forwarder verbergt client-IP:** Als clients via een centrale caching-forwarder in een ander subnet werken, ziet de autoritatieve DNS-server het IP-adres van de forwarder in plaats van de client.

## Controle achteraf

Verifieer de actieve serverinstellingen, de aangemaakte records en het rotatiegedrag over meerdere directe queries.

```powershell safe
Get-DnsServerSetting -All | Select-Object RoundRobin, LocalNetPriority, LocalNetPriorityNetMask
Get-DnsServerResourceRecord -ZoneName "contoso.local" -Name "intranet"
1..3 | ForEach-Object {
    (Resolve-DnsName -Name "intranet.contoso.local" -Server "SRV-DC01.contoso.local" -DnsOnly).IPAddress -join ", "
}
```

Controleer dat de volgorde van de IP-adressen per query roteert en dat het IP-adres uit het lokale subnet van de testclient steeds op de eerste positie verschijnt.
---
id: wsrv-dns-ad-integrated-partition-scope
title: DNS-applicatiepartities (DomainDnsZones vs ForestDnsZones) kiezen en replicatiescope wijzigen
category: windows-server
subcategory: DNS
description: Kies de juiste Active Directory-applicatiepartitie voor DNS-zones en wijzig de replicatiescope veilig met PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DNS, Active Directory]
tags: [dns, ad-integrated, domaindnszones, forestdnszones, replicatiescope, active directory, applicatiepartitie]
wp: [B1-K2-W1, P2-K1-W2]
related: [dns-zonetypen-ad-integrated-stub-secondary, wsrv-dns-zone-transfer-tsig-beperken, windows-dns-zone-transfer-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Active Directory-geïntegreerde DNS-zones worden opgeslagen in Active Directory-applicatiepartities zodat wijzigingen veilig, multi-master en zonder losse zone transfers tussen domeincontrollers worden gerepliceerd. Door de juiste replicatiescope te kiezen beperk je onnodig replicatieverkeer over WAN-verbindingen terwijl elke DNS-server precies de zones ontvangt die hij nodig heeft.

De twee standaardpartities zijn `DomainDnsZones` (alle DNS-servers binnen één domein) en `ForestDnsZones` (alle DNS-servers in het hele AD-forest). De zone `_msdcs.<forestroot>` hoort standaard in `ForestDnsZones` zodat elke domeincontroller in het forest andere DC's en FSMO-rollen kan vinden. Reguliere domeinzones horen meestal in `DomainDnsZones`, tenzij je in een multi-domain forest alle DNS-servers direct autoritatief wilt maken voor gedeelde zones.

| Replicatiescope (`-ReplicationScope`) | Doelpartitie in Active Directory | Waarheen gerepliceerd? | Typische toepassing |
| --- | --- | --- | --- |
| `Domain` | `DC=DomainDnsZones,DC=...` | Alle DNS-servers in dit domein | Standaard voor eigen domeinzone en lokale reverse zones |
| `Forest` | `DC=ForestDnsZones,DC=...` | Alle DNS-servers in het hele forest | `_msdcs.<root>` en forestbrede gedeelde zones |
| `Legacy` | Domeinpartitie (`CN=MicrosoftDNS,CN=System`) | Alle DC's in dit domein (ook zonder DNS-rol) | Verouderd (Windows 2000); vermijden in moderne omgevingen |
| `Custom` | Aangepaste applicatiepartitie | Alleen DNS-servers die lid zijn van deze partitie | Specifieke subset van DNS-servers (bijv. één regio) |

Het wijzigen van een replicatiescope verplaatst de zone in Active Directory naar een andere partitie. Voer deze wijziging altijd uit op één gezonde domeincontroller en laat AD-replicatie rustig voltooien voordat je vervolgstappen zet.

## Stappenplan

Inspecteer eerst alle bestaande DNS-applicatiepartities en de huidige replicatiescope van elke AD-integrated zone.

```powershell safe
Get-DnsServerDirectoryPartition | Select-Object DirectoryPartitionName, Flags, State, ZoneCount
Get-DnsServerZone |
    Where-Object { $_.IsDsIntegrated } |
    Select-Object ZoneName, ReplicationScope, DirectoryPartitionName |
    Format-Table -AutoSize
```

Wijzig de replicatiescope van een zone van `Domain` naar `Forest` (of omgekeerd) met `Set-DnsServerPrimaryZone`. Zorg dat je bent aangemeld als Enterprise Admin wanneer je wijzigingen in `ForestDnsZones` aanbrengt.

```powershell change admin
Set-DnsServerPrimaryZone -Name "gedeeld.contoso.local" -ReplicationScope "Forest"
```

Wil je een zone uitsluitend repliceren naar een geselecteerde groep DNS-servers, maak dan eerst een aangepaste applicatiepartitie aan en verplaats de zone daarna naar die partitie.

```powershell change admin
Add-DnsServerDirectoryPartition -Name "RegioWestDnsZones.contoso.local"
Set-DnsServerPrimaryZone -Name "west.contoso.local" `
    -ReplicationScope "Custom" `
    -DirectoryPartitionName "RegioWestDnsZones.contoso.local"
```

Voeg daarna op de overige DNS-servers die deze aangepaste partitie moeten ontvangen de server toe aan de partitie met `Register-DnsServerDirectoryPartition -Name "RegioWestDnsZones.contoso.local"`.

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont de controle van de applicatiepartities en het verplaatsen van `gedeeld.contoso.local` naar `ForestDnsZones`.

```text output
PS C:\> Get-DnsServerDirectoryPartition | Select-Object DirectoryPartitionName, State, ZoneCount

DirectoryPartitionName         State ZoneCount
----------------------         ----- ---------
DomainDnsZones.contoso.local       0         3
ForestDnsZones.contoso.local       0         2

PS C:\> Get-DnsServerZone -Name "gedeeld.contoso.local" | Select-Object ZoneName, ReplicationScope, DirectoryPartitionName

ZoneName              ReplicationScope DirectoryPartitionName
--------              ---------------- ----------------------
gedeeld.contoso.local Forest           ForestDnsZones.contoso.local
```

## Veelvoorkomende fouten

- **Dubbele zones (in zowel DomainDnsZones als ForestDnsZones):** Als een zone op twee DC's tegelijk wordt gewijzigd voordat replicatie klaar is, ontstaat soms een dubbele zonekopie. Controleer na wijzigingen de AD-replicatie met `repadmin /replsummary` en verwijder eventuele verweesde kopieën via ADSI Edit alleen na controle.
- **Onvoldoende rechten voor ForestDnsZones:** Een Domain Admin uit een child-domein kan geen zones naar `ForestDnsZones` verplaatsen. Gebruik een Enterprise Admin-account.
- **Zone blijft in `Legacy`-scope staan na migratie:** Oude domeinen hebben soms nog zones in de `System`-container van de domeinpartitie, waardoor ook DC's zonder DNS-rol alle DNS-data repliceren. Verplaats deze naar `Domain`.
- **`_msdcs`-zone per ongeluk naar `Domain` verplaatst:** In een multi-domain forest verliezen child-domeinen dan de naamresolutie voor forestbrede DC-records. Houd `_msdcs.<forestroot>` altijd op `Forest`.

## Controle achteraf

Controleer de nieuwe replicatiescope op meerdere domeincontrollers en verifieer dat de AD-replicatie foutloos verloopt.

```powershell safe
Get-DnsServerZone -ComputerName "SRV-DC01.contoso.local" -Name "gedeeld.contoso.local" |
    Select-Object ZoneName, ReplicationScope, DirectoryPartitionName
Get-DnsServerZone -ComputerName "SRV-DC02.contoso.local" -Name "gedeeld.contoso.local" |
    Select-Object ZoneName, ReplicationScope, DirectoryPartitionName
```

```cmd safe
repadmin /showrepl * /errorsonly
```

Controleer dat beide domeincontrollers exact dezelfde `ReplicationScope` en `DirectoryPartitionName` tonen en dat `repadmin` geen replicatiefouten meldt.
---
id: wsrv-dhcp-option-003-006-015-119
title: Veelgebruikte DHCP-scope- en serveropties (003, 006, 015, 042, 066/067, 119) configureren
category: windows-server
subcategory: DHCP
description: Configureer en beheer veelgebruikte DHCPv4-opties op server- en scopeniveau in Windows Server met PowerShell.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DHCP]
tags: [dhcp, scope options, server options, optie 003, optie 006, optie 015, optie 119, pxe]
wp: [B1-K2-W1, P2-K1-W1]
related: [dhcp-scope-beheren, dhcp-failover-reservations-scopes, wsrv-dhcp-lease-duur-berekenen-optimaliseren, wsrv-dhcp-reservation-bulk-csv-import]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Naast het uitdelen van IPv4-adressen voorziet Windows DHCP Server clients van essentiële netwerkparameters via DHCP-opties. Je kunt opties instellen op serverniveau (geldt voor alle scopes), op scopeniveau (geldt voor één subnet) of op reserveringsniveau (geldt voor één specifiek apparaat). Daarbij geldt een vaste hiërarchie: een reserveringsoptie overschrijft een scope-optie, en een scope-optie overschrijft een serveroptie.

In de praktijk plaats je generieke instellingen zoals DNS-servers (optie 006), domeinnaam (optie 015) en NTP-servers (optie 042) op serverniveau wanneer ze voor alle VLAN's gelijk zijn, terwijl de standaardgateway (optie 003) altijd op scopeniveau thuishoort omdat elk subnet zijn eigen router heeft. Voor PXE-boot (opties 066 en 067) en extra DNS-zoekdomeinen (optie 119) is zorgvuldige configuratie per scope aan te raden.

| Optie-ID | Naam | Niveau | Praktijkgebruik |
| --- | --- | --- | --- |
| `003` | Router (Default Gateway) | Scope | Altijd per subnet instellen op het gateway-IP van het VLAN |
| `006` | DNS Servers | Server of Scope | Lijst van interne DNS-servers (bijv. domeincontrollers) |
| `015` | DNS Domain Name | Server of Scope | Primaire DNS-suffix voor de client (bijv. `contoso.local`) |
| `042` | NTP Servers | Server of Scope | Tijdsynchronisatie voor niet-domeinapparaten (switches, VoIP) |
| `066` / `067` | Boot Server / Bootfile Name | Scope of Policy | PXE-opstartserver en bootbestand (bijv. UEFI `wdsmgfw.efi`) |
| `119` | Domain Search List | Server of Scope | Extra DNS-suffixen in RFC 1035-byteformaat (vereist definitie) |

Let op dat Windows DHCP Server standaard geen optiedefinitie voor optie 119 bevat. Je moet deze eerst eenmalig als byte-array definiëren voordat je waarden kunt toewijzen; bovendien ondersteunen Windows-clients optie 119 vanaf Windows 10 versie 1809.

## Stappenplan

Controleer eerst welke opties momenteel op serverniveau en op een specifieke scope zijn ingesteld.

```powershell safe
Get-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local"
Get-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" -ScopeId 10.10.20.0
```

Configureer de standaardopties op serverniveau (DNS, domeinnaam en NTP) en de subnetspecifieke gateway en PXE-opties op scopeniveau.

```powershell change admin
# Serverniveau: DNS-servers (006), DNS-domein (015) en NTP-server (042)
Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -DnsServer 10.10.10.10, 10.10.10.11 `
    -DnsDomain "contoso.local"
Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -OptionId 42 -Value "10.10.10.10"

# Scopeniveau: Router (003) en PXE-boot (066/067) voor VLAN 20
Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.20.0 -Router 10.10.20.1
Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.20.0 -OptionId 66 -Value "10.10.10.50"
Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.20.0 -OptionId 67 -Value "boot\x64\wdsmgfw.efi"
```

Wil je optie 119 (DNS Domain Search List) toevoegen, definieer de optie dan eerst als `Byte`-array en geef de domeinen op in RFC 1035-labelformaat (elke label voorafgegaan door de lengte in bytes en afgesloten met `0x00`). Onderstaand voorbeeld codeert `contoso.local` en `apps.contoso.local`.

```powershell change admin
Add-DhcpServerv4OptionDefinition -ComputerName "SRV-DHCP01.contoso.local" `
    -Name "Domain Search List" `
    -OptionId 119 `
    -Type Byte `
    -MultiValued `
    -Description "RFC 3397 DNS Domain Search List"

# Bytes voor: 7,"contoso",5,"local",0 en 4,"apps",7,"contoso",5,"local",0
$opt119Bytes = @(
    0x07,0x63,0x6F,0x6E,0x74,0x6F,0x73,0x6F,0x05,0x6C,0x6F,0x63,0x61,0x6C,0x00,
    0x04,0x61,0x70,0x70,0x73,0x07,0x63,0x6F,0x6E,0x74,0x6F,0x73,0x6F,0x05,0x6C,0x6F,0x63,0x61,0x6C,0x00
)

Set-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.20.0 -OptionId 119 -Value $opt119Bytes
```

## Voorbeeld

Onderstaande voorbeelduitvoer op `SRV-DHCP01.contoso.local` toont alle effectieve opties voor scope `10.10.20.0`, inclusief de overgeërfde serveropties.

```text output
PS C:\> Get-DhcpServerv4OptionValue -ScopeId 10.10.20.0 -All | Select-Object OptionId, Name, Value

OptionId Name               Value
-------- ----               -----
3        Router             {10.10.20.1}
6        DNS Servers        {10.10.10.10, 10.10.10.11}
15       DNS Domain Name    {contoso.local}
42       NTP Servers        {10.10.10.10}
66       Boot Server Host   {10.10.10.50}
67       Bootfile Name      {boot\x64\wdsmgfw.efi}
119      Domain Search List {7, 99, 111, 110...}
```

## Veelvoorkomende fouten

- **Optie 003 per ongeluk op serverniveau ingesteld:** Als je een gateway op serverniveau zet, ontvangen clients in scopes zonder eigen optie 003 een onbereikbare gateway uit een ander VLAN. Stel optie 003 altijd uitsluitend op scopeniveau in.
- **Conflicterende PXE-opties bij IP Helper + DHCP-opties 66/67:** Wanneer je al een IP Helper naar een WDS/SCCM-server op de router hebt ingesteld, veroorzaken statische opties 66/67 vaak opstartproblemen tussen BIOS- en UEFI-clients. Gebruik bij voorkeur IP Helpers of DHCP-beleid op basis van vendor class.
- **Foutieve bytecodering bij optie 119:** Een vergeten lengtebyte of ontbrekende afsluitende `0x00` zorgt ervoor dat clients de hele zoeklijst negeren. Test het resultaat op een client met `ipconfig /all`.
- **Vergeten van failover-replicatie:** Na het aanpassen van scope-opties in een DHCP-failoverrelatie moet je de partner synchroniseren met `Invoke-DhcpServerv4FailoverReplication`, anders deelt de partner verouderde opties uit.

## Controle achteraf

Controleer met `-All` de gecombineerde server- en scope-opties en vernieuw de lease op een testclient om de ontvangen waarden te controleren.

```powershell safe
Get-DhcpServerv4OptionValue -ComputerName "SRV-DHCP01.contoso.local" -ScopeId 10.10.20.0 -All |
    Format-Table OptionId, Name, Type, Value -AutoSize
```

Controleer op een client in het betreffende VLAN met `ipconfig /renew` gevolgd door `ipconfig /all` dat de juiste gateway, DNS-servers en DNS-suffixzoeklijst actief zijn.
---
id: wsrv-dhcp-lease-duur-berekenen-optimaliseren
title: DHCP-leaseduur dimensioneren voor kantoornetwerken, gast-Wi-Fi en server-VLAN's
category: windows-server
subcategory: DHCP
description: Bereken en optimaliseer de DHCP-leaseduur per VLAN-type om IP-uitputting te voorkomen en netwerkverkeer beheersbaar te houden.
kind: concept
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, DHCP]
tags: [dhcp, leaseduur, lease duration, t1, t2, gast-wifi, vlan, ip-uitputting]
wp: [B1-K2-W1, P2-K1-W1]
related: [dhcp-scope-beheren, dhcp-audit-log-leases-controleren, wsrv-dhcp-option-003-006-015-119]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De DHCP-leaseduur bepaalt hoe lang een client een toegewezen IPv4-adres mag vasthouden voordat het adres terugkeert naar de beschikbare pool. De standaardinstelling van Windows DHCP Server is 8 dagen. Dat werkt prima voor vaste werkplekken, maar leidt op een druk gast-Wi-Fi-netwerk met een `/24`-subnet binnen enkele uren tot volledige IP-uitputting omdat vertrokken smartphones hun IP-adres acht dagen bezet houden.

Elke DHCP-client probeert zijn lease automatisch te verlengen op tijdstip **T1 (50% van de leaseduur)** via unicast bij de oorspronkelijke DHCP-server. Lukt dat niet, dan stuurt de client op **T2 (87,5% van de leaseduur)** een broadcast om een beschikbare DHCP-server te vinden. Een te korte leaseduur op een groot kantoornetwerk veroorzaakt onnodig veel DHCP-verlengingen en extra druk bij een korte storing van de DHCP-server, terwijl een te lange leaseduur wijzigingen in opties (zoals DNS-servers) traag doorvoert.

| Netwerktype / VLAN | Aanbevolen leaseduur | T1 (50%) | Reden / praktijkadvies |
| --- | --- | --- | --- |
| Vast kantoornetwerk (desktops/laptops) | 8 dagen | 4 dagen | Stabiele apparaten, weinig DHCP-verkeer, hoge tolerantie bij serveronderhoud |
| Bedrijfs-Wi-Fi (mobiele medewerkers) | 8 tot 24 uur | 4 tot 12 uur | Voorkomt uitputting bij wisselende locaties en smartphones |
| Gast-Wi-Fi / conferentieruimtes | 2 tot 4 uur | 1 tot 2 uur | Snelle vrijgave van IP-adressen na vertrek van bezoekers |
| Server- of beheer-VLAN (indien DHCP) | 30 dagen + reservering | 15 dagen | Maximale stabiliteit; combineer bij voorkeur met DHCP-reserveringen |
| Migratie- of onderhoudsvenster | 1 tot 4 uur (tijdelijk) | 30 min tot 2 uur | Verlaag vooraf zodat nieuwe gateway/DNS-opties snel worden opgepikt |

Houd als vuistregel aan dat het aantal gelijktijdige unieke bezoekers binnen de gekozen leaseduur nooit meer dan 80% van de scopegrootte mag innemen. Gebruik `Get-DhcpServerv4ScopeStatistics` om het actuele verbruik te meten voordat je de leaseduur aanpast.

## Stappenplan

Controleer eerst de huidige leaseduur en het actuele adresverbruik van alle actieve DHCP-scopes op de server.

```powershell safe
Get-DhcpServerv4Scope -ComputerName "SRV-DHCP01.contoso.local" |
    Select-Object ScopeId, Name, StartRange, EndRange, LeaseDuration, State |
    Format-Table -AutoSize

Get-DhcpServerv4ScopeStatistics -ComputerName "SRV-DHCP01.contoso.local" |
    Select-Object ScopeId, AddressesFree, AddressesInUse, @{Name="BezetPct";Expression={[math]::Round($_.PercentageInUse, 1)}} |
    Format-Table -AutoSize
```

Pas de leaseduur per scope aan op basis van het netwerktype. Onderstaand voorbeeld zet gast-Wi-Fi (`10.10.40.0`) op 4 uur en het kantoor-VLAN (`10.10.20.0`) op 8 dagen.

```powershell change admin
# Gast-Wi-Fi: korte leaseduur van 4 uur
Set-DhcpServerv4Scope -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.40.0 `
    -LeaseDuration (New-TimeSpan -Hours 4)

# Kantoornetwerk: standaard 8 dagen
Set-DhcpServerv4Scope -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.20.0 `
    -LeaseDuration (New-TimeSpan -Days 8)
```

Gebruik je DHCP Failover, repliceer de gewijzigde scope-instellingen dan direct naar de failoverpartner.

```powershell change admin
Invoke-DhcpServerv4FailoverReplication -ComputerName "SRV-DHCP01.contoso.local" `
    -ScopeId 10.10.40.0 -Force
```

## Voorbeeld

De onderstaande uitvoer op `SRV-DHCP01.contoso.local` laat zien hoe het hoge bezettingspercentage op het gast-Wi-Fi-subnet wordt opgespoord en de nieuwe leaseduur van 4 uur wordt bevestigd.

```text output
PS C:\> Get-DhcpServerv4ScopeStatistics | Select-Object ScopeId, AddressesFree, AddressesInUse, @{Name="BezetPct";Expression={[math]::Round($_.PercentageInUse, 1)}}

ScopeId    AddressesFree AddressesInUse BezetPct
-------    ------------- -------------- --------
10.10.20.0           142             88     38,3
10.10.40.0            14            216     93,9

PS C:\> Get-DhcpServerv4Scope -ScopeId 10.10.40.0 | Select-Object ScopeId, Name, LeaseDuration

ScopeId    Name      LeaseDuration
-------    ----      -------------
10.10.40.0 Gast-WiFi 04:00:00
```

## Veelvoorkomende fouten

- **Verwachten dat bestaande leases direct korter worden:** Een aangepaste `LeaseDuration` geldt alleen voor nieuwe leases en bij de volgende verlenging (T1) van bestaande clients. Verlaag de leaseduur voor een netwerkmigratie daarom minstens een halve oude leaseduur van tevoren.
- **Te korte leaseduur op het kantoor-VLAN (< 1 uur):** Bij een korte herstart van de DHCP-server verliezen clients snel hun IP-adres zodra T2 en de eindtijd verstrijken, en het DHCP-auditlogboek loopt onnodig snel vol.
- **Alleen leaseduur verlagen terwijl het subnet te klein is:** Als er tegelijk 240 bezoekers op een `/24`-gastnetwerk zitten, helpt een leaseduur van 2 uur niet. Vergroot dan het subnet (bijvoorbeeld naar `/23` of `/22`).
- **Vergeten van DHCP Conflict Detection of BAD_ADDRESS-leases:** Statische apparaten binnen de DHCP-range veroorzaken `BAD_ADDRESS`-vermeldingen die adressen bezet houden totdat ze verlopen. Controleer dit met `Get-DhcpServerv4Lease`.

## Controle achteraf

Controleer de ingestelde leaseduur en bekijk na enkele uren of het percentage vrije adressen op het gastnetwerk is gestegen.

```powershell safe
Get-DhcpServerv4Scope -ComputerName "SRV-DHCP01.contoso.local" |
    Select-Object ScopeId, Name, LeaseDuration, State
Get-DhcpServerv4ScopeStatistics -ComputerName "SRV-DHCP01.contoso.local" -ScopeId 10.10.40.0 |
    Select-Object ScopeId, AddressesFree, AddressesInUse, PercentageInUse
```

Verifieer dat `LeaseDuration` overeenkomt met het ontwerp per VLAN en dat `PercentageInUse` structureel onder de 80% blijft.
---
id: wsrv-dhcp-reservation-bulk-csv-import
title: DHCP-reserveringen in bulk aanmaken en bijwerken vanuit een CSV-bestand met PowerShell
category: windows-server
subcategory: DHCP
description: Importeer, normaliseer en werk grote aantallen DHCPv4-reserveringen geautomatiseerd bij vanuit een CSV-bestand met PowerShell.
kind: script
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DHCP]
tags: [dhcp, reserveringen, csv, bulk import, powershell, mac-adres, automatisering]
wp: [B1-K2-W1, P2-K1-W1]
related: [dhcp-failover-reservations-scopes, dhcp-scope-beheren, wsrv-dhcp-option-003-006-015-119]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkprinters, toegangspunten, beveiligingscamera's en IoT-apparaten hebben vaak een vast IP-adres nodig, terwijl je ze toch centraal via DHCP wilt beheren. Het handmatig invoeren van tientallen of honderden DHCP-reserveringen in de DHCP-console is tijdrovend en foutgevoelig. Met PowerShell lees je een CSV-bestand in, normaliseer je afwijkende MAC-adresnotaties en maak je nieuwe reserveringen aan of werk je bestaande reserveringen idempotent bij.

Een goed importscript controleert vooraf of de doelscope bestaat, zet MAC-adressen met dubbele punten (`:`) of punten (`.`) om naar het door Windows DHCP verwachte formaat met koppeltekens (`AA-BB-CC-DD-EE-FF`), en vangt bestaande reserveringen af met `Set-DhcpServerv4Reservation` in plaats van te crashen op duplicaten.

| CSV-kolom | Verplicht | Voorbeeldwaarde | Opmerking |
| --- | --- | --- | --- |
| `ScopeId` | Ja | `10.10.20.0` | Moet overeenkomen met een bestaande DHCPv4-scope |
| `IPAddress` | Ja | `10.10.20.201` | Moet binnen het bereik van de opgegeven scope vallen |
| `ClientId` | Ja | `00:1A:2B:3C:4D:5E` | Wordt in het script genormaliseerd naar `00-1A-2B-3C-4D-5E` |
| `Name` | Ja | `PRN-KANTINE01.contoso.local` | Zichtbare naam in de DHCP-console |
| `Description` | Nee | `HP LaserJet begane grond` | Praktische documentatie voor beheer en locatie |

Bewaar het bron-CSV-bestand in versiebeheer of op een beheershare, zodat je wijzigingen eenvoudig kunt auditen en opnieuw kunt uitvoeren bij een herinstallatie.

## Stappenplan

Maak eerst een voorbeeldbestand `C:\Scripts\dhcp-reserveringen.csv` aan (of controleer de kolommen van je bestaande export) en bekijk de inhoud zonder wijzigingen door te voeren.

```powershell safe
Import-Csv -Path "C:\Scripts\dhcp-reserveringen.csv" -Delimiter ";" | Format-Table -AutoSize
```

Voer onderstaand script uit om elke rij uit het CSV-bestand te valideren, het MAC-adres te normaliseren en de reservering aan te maken of bij te werken op `SRV-DHCP01.contoso.local`.

```powershell change admin
$dhcpServer = "SRV-DHCP01.contoso.local"
$csvPad = "C:\Scripts\dhcp-reserveringen.csv"
$rijen = Import-Csv -Path $csvPad -Delimiter ";"

foreach ($rij in $rijen) {
    # Normaliseer MAC-adres naar formaat AA-BB-CC-DD-EE-FF
    $hexAlleen = ($rij.ClientId -replace '[^0-9A-Fa-f]', '').ToUpper()
    if ($hexAlleen.Length -ne 12) {
        Write-Warning "Ongeldig MAC-adres overgeslagen voor $($rij.Name): $($rij.ClientId)"
        continue
    }
    $mac = ($hexAlleen -replace '(.{2})(?=.)', '$1-')

    $bestaand = Get-DhcpServerv4Reservation -ComputerName $dhcpServer `
        -ScopeId $rij.ScopeId -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress.IPAddressToString -eq $rij.IPAddress }

    if ($bestaand) {
        Set-DhcpServerv4Reservation -ComputerName $dhcpServer `
            -IPAddress $rij.IPAddress `
            -ClientId $mac `
            -Name $rij.Name `
            -Description $rij.Description
        Write-Output "Bijgewerkt: $($rij.IPAddress) ($mac) - $($rij.Name)"
    }
    else {
        Add-DhcpServerv4Reservation -ComputerName $dhcpServer `
            -ScopeId $rij.ScopeId `
            -IPAddress $rij.IPAddress `
            -ClientId $mac `
            -Name $rij.Name `
            -Description $rij.Description
        Write-Output "Aangemaakt: $($rij.IPAddress) ($mac) - $($rij.Name)"
    }
}
```

Gebruik je DHCP Failover, synchroniseer de betrokken scopes na de bulkimport direct naar de partner.

```powershell change admin
$scopes = (Import-Csv -Path "C:\Scripts\dhcp-reserveringen.csv" -Delimiter ";" | Select-Object -ExpandProperty ScopeId -Unique)
foreach ($scope in $scopes) {
    Invoke-DhcpServerv4FailoverReplication -ComputerName "SRV-DHCP01.contoso.local" -ScopeId $scope -Force
}
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont de verwerking van drie apparaten uit `dhcp-reserveringen.csv` op `SRV-DHCP01.contoso.local`.

```text output
Aangemaakt: 10.10.20.201 (00-1A-2B-3C-4D-5E) - PRN-KANTINE01.contoso.local
Bijgewerkt: 10.10.20.202 (00-1A-2B-3C-4D-5F) - PRN-RECEPTIE01.contoso.local
Aangemaakt: 10.10.20.210 (B4-FB-E4-12-34-56) - AP-VERDIEPING2.contoso.local
```

## Veelvoorkomende fouten

- **Verkeerde delimiter in het CSV-bestand:** Excel in Nederlandse Windows-instellingen slaat CSV-bestanden standaard op met puntkomma (`;`), terwijl andere tools komma's (`,`) gebruiken. Pas `-Delimiter` aan op de werkelijke inhoud.
- **MAC-adres is al gereserveerd op een ander IP-adres:** `Add-DhcpServerv4Reservation` mislukt met een foutmelding als hetzelfde `ClientId` al in de scope voorkomt. Verwijder eerst de oude reservering met `Remove-DhcpServerv4Reservation` als een apparaat naar een ander IP verhuist.
- **IP-adres valt buiten de scope of in een actieve lease van een ander apparaat:** Controleer vooraf met `Get-DhcpServerv4Lease` of het beoogde IP niet in gebruik is door een andere client, anders ontstaat een IP-conflict totdat die lease verloopt.
- **Failover-partner niet gesynchroniseerd:** Zonder `Invoke-DhcpServerv4FailoverReplication` kent de secundaire DHCP-server de nieuwe reserveringen niet en kan hij het IP-adres aan een andere client uitdelen.

## Controle achteraf

Vraag alle reserveringen in de doelscope op en vergelijk het aantal en de MAC-adressen met het bron-CSV-bestand.

```powershell safe
Get-DhcpServerv4Reservation -ComputerName "SRV-DHCP01.contoso.local" -ScopeId 10.10.20.0 |
    Select-Object IPAddress, ClientId, Name, Description |
    Sort-Object IPAddress |
    Format-Table -AutoSize
```

Controleer dat elk apparaat uit het CSV-bestand met het juiste IP-adres en genormaliseerde MAC-adres in de lijst staat.
---
id: wsrv-firewall-logging-pfirewall-log
title: Windows Defender Firewall packet logging (pfirewall.log) inschakelen en gedropte pakketten analyseren
category: windows-server
subcategory: Firewall
description: Schakel Windows Defender Firewall packet logging in voor alle profielen en analyseer geblokkeerde verbindingen snel met PowerShell.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Windows Defender Firewall]
tags: [firewall, pfirewall.log, logging, troubleshooting, netsecurity, gedropte pakketten, beveiliging]
wp: [B1-K2-W2, P2-K2-W2]
related: [windows-server-firewall-rolregels-beheernetwerk, wsrv-firewall-gpo-local-merge-regels, wsrv-netwerk-test-netconnection-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een applicatie of beheerverbinding op Windows Server onverwacht wordt geblokkeerd, staat packet logging in Windows Defender Firewall standaard uit. Zonder deze logbestanden moet je gissen welke poort of welk protocol wordt tegengehouden. Door het loggen van gedropte pakketten (`LogBlocked`) in te schakelen, schrijft de firewall elke geweigerde verbinding inclusief bron-IP, doel-IP, doelpoort en richting weg naar `pfirewall.log`.

Het is aan te raden om op productieservers standaard alleen gedropte pakketten te loggen (`LogBlocked True`) en toegestane pakketten uit te laten (`LogAllowed False`), tenzij je tijdelijk een specifieke verbinding onderzoekt. Het loggen van alle toegestane pakketten op een drukke bestands- of applicatieserver genereert enorm veel schijf-I/O en overschrijft het circulaire logbestand binnen enkele minuten.

| Parameter (`Set-NetFirewallProfile`) | Aanbevolen waarde | Functie |
| --- | --- | --- |
| `-LogBlocked` | `True` | Logt alle geblokkeerde (`DROP`) inkomende en uitgaande pakketten |
| `-LogAllowed` | `False` (of tijdelijk `True`) | Logt toegestane (`ALLOW`) pakketten; alleen kort aanzetten bij debuggen |
| `-LogMaxSizeKilobytes` | `16384` (16 MB, max `32767`) | Maximale grootte per logbestand voordat oude regels worden overschreven |
| `-LogFileName` | `%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log` | Locatie van het tekstlogboek (per profiel apart in te stellen) |

Let op dat je de firewallservice (`mpssvc`) niet hoeft te herstarten: wijzigingen via `Set-NetFirewallProfile` zijn direct actief.

## Stappenplan

Controleer eerst de huidige loginstellingen van alle drie de firewallprofielen (`Domain`, `Private`, `Public`).

```powershell safe
Get-NetFirewallProfile |
    Select-Object Name, Enabled, LogFileName, LogMaxSizeKilobytes, LogBlocked, LogAllowed |
    Format-Table -AutoSize
```

Schakel het loggen van gedropte pakketten in voor alle profielen en vergroot de maximale bestandsgrootte naar 16 MB.

```powershell change admin
Set-NetFirewallProfile -Profile Domain, Private, Public `
    -LogBlocked True `
    -LogAllowed False `
    -LogMaxSizeKilobytes 16384 `
    -LogFileName "%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log"
```

Reproduceer het verbindingsprobleem en lees daarna de meest recente gedropte pakketten uit en filter ze gestructureerd met PowerShell op doelpoort of bron-IP.

```powershell safe
$logPad = "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log"
$kolommen = @("date","time","action","protocol","src-ip","dst-ip","src-port","dst-port","size","tcpflags","tcpsyn","tcpack","tcpwin","icmptype","icmpcode","info","path")

Get-Content -Path $logPad -Tail 200 |
    Where-Object { $_ -notmatch '^#' -and $_ -match '\S' } |
    ConvertFrom-Csv -Delimiter ' ' -Header $kolommen |
    Where-Object { $_.action -eq "DROP" } |
    Select-Object date, time, protocol, 'src-ip', 'dst-ip', 'dst-port', path |
    Format-Table -AutoSize
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01.contoso.local` laat zien dat inkomend TCP-verkeer vanaf `10.10.20.45` naar poort `1433` (SQL Server) en `8443` wordt gedropt (`RECEIVE`).

```text output
date       time     protocol src-ip      dst-ip      dst-port path
----       ----     -------- ------      ------      -------- ----
2026-12-09 14:21:08 TCP      10.10.20.45 10.10.10.30 1433     RECEIVE
2026-12-09 14:21:11 TCP      10.10.20.45 10.10.10.30 1433     RECEIVE
2026-12-09 14:21:15 TCP      10.10.20.45 10.10.10.30 8443     RECEIVE
```

## Veelvoorkomende fouten

- **`pfirewall.log` bestaat niet of blijft leeg:** De map `C:\Windows\System32\LogFiles\Firewall` moet schrijfbaar zijn voor de service `NT SERVICE\MpsSvc`. Gebruik je een aangepast pad (zoals `D:\Logs\Firewall`), geef dan expliciet schrijfrechten aan `NT SERVICE\MpsSvc`.
- **Instelling wordt overschreven door een GPO:** Wanneer `LogBlocked` of `LogFileName` via Group Policy wordt beheerd, worden lokale aanpassingen bij de volgende `gpupdate` teruggedraaid. Controleer dit met `Get-NetFirewallProfile -PolicyStore ActiveStore`.
- **Verkeer staat niet in `pfirewall.log` terwijl verbinding toch faalt:** Als een tussenliggende netwerkfirewall of router het pakket blokkeert, bereikt het pakket de Windows-server nooit en verschijnt er niets in `pfirewall.log`.
- **Onjuiste kolomverschuiving bij parseren:** Sommige regels bevatten lege velden (`-`), maar spaties aan het begin of commentaarregels met `#` verstoren `ConvertFrom-Csv`. Filter commentaarregels altijd eerst weg.

## Controle achteraf

Controleer dat de loginstellingen actief zijn in de `ActiveStore` en dat het logbestand daadwerkelijk groeit bij nieuw verkeer.

```powershell safe
Get-NetFirewallProfile -PolicyStore ActiveStore |
    Select-Object Name, LogBlocked, LogAllowed, LogMaxSizeKilobytes, LogFileName
Get-Item -Path "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log" |
    Select-Object FullName, Length, LastWriteTime
```

Verifieer dat `LogBlocked` op `True` staat voor alle actieve profielen en dat `LastWriteTime` recent is bijgewerkt.
---
id: wsrv-firewall-gpo-local-merge-regels
title: Windows Firewall regelverwerking: GPO-regels versus lokale regels en LocalPolicyMerge uitschakelen
category: windows-server
subcategory: Firewall
description: Begrijp hoe Windows Defender Firewall GPO-regels en lokale regels samenvoegt en schakel LocalPolicyMerge veilig uit voor centraal beleid.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Windows Defender Firewall, Group Policy]
tags: [firewall, gpo, localpolicymerge, activestore, netsecurity, hardening, group policy]
wp: [B1-K2-W1, P2-K2-W1]
related: [windows-server-firewall-rolregels-beheernetwerk, wsrv-firewall-logging-pfirewall-log, gpo-beheer-powershell, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard voegt Windows Defender Firewall regels uit Group Policy (GPO) samen met lokaal aangemaakte firewallregels. Dit gedrag heet `LocalPolicyMerge` (in PowerShell de eigenschap `AllowLocalFirewallRules`). Hoewel dat handig lijkt bij het installeren van rollen en applicaties die zelf lokale firewallregels toevoegen, betekent het ook dat een lokale beheerder of geïnstalleerde software ongemerkt poorten kan openzetten buiten het centrale beveiligingsbeleid om.

Bij het evalueren van regels hanteert Windows Defender Firewall een strikte prioriteit: expliciete blokkeringsregels (`Block`) winnen altijd van toestaan-regels (`Allow`), ongeacht of ze uit een GPO of uit de lokale store komen. Wanneer je `AllowLocalFirewallRules` via een GPO op `False` zet, worden alle lokaal gedefinieerde firewallregels volledig genegeerd en zijn uitsluitend nog de regels uit GPO's actief. Let op: dit is een ingrijpende maatregel; zorg ervoor dat beheerpoorten zoals RDP (3389), WinRM (5985/5986) en rolpoorten eerst expliciet in de GPO zijn opgenomen voordat je lokale regels uitschakelt.

| PolicyStore (`-PolicyStore`) | Inhoud | Praktisch gebruik |
| --- | --- | --- |
| `PersistentStore` | Lokaal opgeslagen regels op de server | Inspecteren welke regels door lokale rollen/software zijn toegevoegd |
| `RSOP` | Alleen regels afkomstig uit toegepaste GPO's | Controleren wat het centrale domeinbeleid oplegt |
| `ActiveStore` | Het daadwerkelijk actieve eindresultaat in de firewall | Bepalen welke regels op dit moment echt verkeer filteren |

Vergelijk altijd eerst `PersistentStore` met `RSOP` op een representatieve testserver voordat je `LocalPolicyMerge` uitschakelt, zodat je precies ziet welke lokale rolregels nog naar de GPO moeten worden overgezet.

## Stappenplan

Controleer eerst op een doelserver of het samenvoegen van lokale regels momenteel is toegestaan en welke lokale toegestane regels er bestaan.

```powershell safe
Get-NetFirewallProfile -PolicyStore ActiveStore |
    Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction, AllowLocalFirewallRules, AllowLocalIPsecRules |
    Format-Table -AutoSize

# Inventariseer actieve lokale Allow-regels die verdwijnen als LocalPolicyMerge uitgaat
Get-NetFirewallRule -PolicyStore PersistentStore -Enabled True -Action Allow -Direction Inbound |
    Select-Object DisplayName, Profile, Group |
    Sort-Object Group, DisplayName |
    Format-Table -AutoSize
```

Configureer op een domeincontroller of beheerstation een GPO om `AllowLocalFirewallRules` op het `Domain`-profiel uit te schakelen. Voeg eerst de noodzakelijke beheerregels (zoals WinRM en RDP vanaf het beheernetwerk) toe aan diezelfde GPO voordat je het beleid koppelt aan een test-OU.

```powershell change admin
Import-Module GroupPolicy
Import-Module NetSecurity

$gpoNaam = "SRV-Firewall-Strict"
New-GPO -Name $gpoNaam -ErrorAction SilentlyContinue | Out-Null

$gpoSession = Open-NetGPO -PolicyStore "contoso.local\$gpoNaam"

# Voeg eerst verplichte beheerregels toe aan de GPO
New-NetFirewallRule -GPOSession $gpoSession `
    -DisplayName "GPO - Sta RDP toe vanaf Beheernetwerk" `
    -Direction Inbound -Protocol TCP -LocalPort 3389 `
    -RemoteAddress "10.10.99.0/24" -Action Allow -Profile Domain

New-NetFirewallRule -GPOSession $gpoSession `
    -DisplayName "GPO - Sta WinRM HTTP toe vanaf Beheernetwerk" `
    -Direction Inbound -Protocol TCP -LocalPort 5985 `
    -RemoteAddress "10.10.99.0/24" -Action Allow -Profile Domain

# Schakel lokale regel-merge uit op het Domain-profiel
Set-NetFirewallProfile -GPOSession $gpoSession `
    -Profile Domain `
    -Enabled True `
    -DefaultInboundAction Block `
    -AllowLocalFirewallRules False `
    -AllowLocalIPsecRules False

Save-NetGPO -GPOSession $gpoSession
```

## Voorbeeld

Onderstaande uitvoer op een testserver na het toepassen van de GPO met `gpupdate /force` bevestigt dat `AllowLocalFirewallRules` op `False` staat in de `ActiveStore` en dat alleen GPO-regels actief zijn.

```text output
PS C:\> Get-NetFirewallProfile -PolicyStore ActiveStore -Name Domain | Select-Object Name, Enabled, DefaultInboundAction, AllowLocalFirewallRules, AllowLocalIPsecRules

Name                    : Domain
Enabled                 : True
DefaultInboundAction    : Block
AllowLocalFirewallRules : False
AllowLocalIPsecRules    : False

PS C:\> (Get-NetFirewallRule -PolicyStore ActiveStore -Enabled True -Direction Inbound).Count
2
```

## Veelvoorkomende fouten

- **Jezelf buitensluiten van de server (RDP/WinRM kwijt):** Als je `AllowLocalFirewallRules` op `False` zet zonder eerst RDP, WinRM en eventuele monitoringpoorten in de GPO op te nemen, verlies je direct remote toegang. Test altijd eerst op één server met consoletoegang (iLO/iDRAC/VM-console).
- **Serverrollen werken niet meer na installatie:** Rollen zoals IIS, AD DS of DHCP maken bij installatie lokale firewallregels aan. Met `AllowLocalFirewallRules False` worden die genegeerd; je moet elke rolregel expliciet in een bijbehorende rol-GPO opnemen.
- **Verwarring tussen `PersistentStore` en `ActiveStore`:** Beheerders kijken in `Get-NetFirewallRule` zonder `-PolicyStore` en zien lokale regels staan, terwijl die in de `ActiveStore` genegeerd worden. Gebruik bij troubleshooting altijd `-PolicyStore ActiveStore`.
- **Vergeten van andere profielen (`Private`/`Public`):** Als een netwerkkaart door een tijdelijk DNS-probleem terugvalt naar het `Public`-profiel en daar nog andere instellingen gelden, gedraagt de firewall zich anders dan verwacht. Configureer alle profielen consistent.

## Controle achteraf

Controleer op de testserver na `gpupdate /force` de effectieve regels in `ActiveStore` en verifieer dat een lokaal aangemaakte testregel niet actief wordt.

```powershell safe
Get-NetFirewallProfile -PolicyStore ActiveStore |
    Select-Object Name, Enabled, AllowLocalFirewallRules, AllowLocalIPsecRules
Get-NetFirewallRule -PolicyStore ActiveStore -Enabled True -Direction Inbound |
    Select-Object DisplayName, Action, Profile |
    Format-Table -AutoSize
```

Controleer dat `AllowLocalFirewallRules` op `False` staat voor het `Domain`-profiel en dat uitsluitend de centraal goedgekeurde GPO-regels in `ActiveStore` verschijnen.
---
id: wsrv-netwerk-test-netconnection-diagnose
title: Netwerkconnectiviteit, TCP-poorten en routering op Windows Server testen met Test-NetConnection
category: windows-server
subcategory: Netwerk
description: Diagnosticeer TCP-poorten, ICMP-bereikbaarheid, traceroutes en bronroutering op Windows Server met Test-NetConnection.
kind: command
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Netwerk]
tags: [test-netconnection, tnc, netwerkdiagnose, tcp-poort, traceroute, routering, troubleshooting]
wp: [B1-K2-W2, P2-K2-W2]
related: [wsrv-firewall-logging-pfirewall-log, wsrv-dns-round-robin-netmask-ordering, windows-server-firewall-rolregels-beheernetwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`Test-NetConnection` (alias `tnc`) is de standaard PowerShell-cmdlet uit de `NetTCPIP`-module voor netwerkdiagnose op Windows Server. De cmdlet combineert de functionaliteit van klassieke tools zoals `ping`, `tracert` en `telnet` in één gestructureerd commando dat PowerShell-objecten teruggeeft. Daardoor kun je niet alleen snel interactief testen of een poort bereikbaar is, maar ook geautomatiseerd hele poortlijsten naar meerdere servers controleren.

Een groot voordeel ten opzichte van losse tools is de uitgebreide uitvoer via `-InformationLevel Detailed` en de routeringsdiagnose via `-DiagnoseRouting`. Hiermee zie je direct welk lokaal bron-IP-adres, welke netwerkinterface en welke next-hop gateway Windows kiest om het doel te bereiken — onmisbaar op servers met meerdere netwerkkaarten of VLAN-interfaces.

| Parameter | Voorbeeld | Wat wordt getest? |
| --- | --- | --- |
| `-Port` | `-Port 389` | Test een specifieke TCP-poort (geen UDP!) |
| `-CommonTCPPort` | `-CommonTCPPort RDP` | Snelkoppeling voor `HTTP` (80), `RDP` (3389), `SMB` (445) of `WINRM` (5985) |
| `-TraceRoute` | `-TraceRoute` | Toont alle tussenliggende router-hops naar het doel |
| `-DiagnoseRouting` | `-DiagnoseRouting` | Toont gekozen bron-IP, uitgaande interface en next-hop route |
| `-InformationLevel Detailed` | `-InformationLevel Detailed` | Geeft volledige details inclusief DNS-resolutie en route-informatie |

Houd er rekening mee dat `Test-NetConnection` uitsluitend ICMP en TCP test. Voor UDP-diensten zoals DNS (UDP 53), NTP (UDP 123) of Kerberos over UDP heb je protocolspecifieke tools nodig zoals `Resolve-DnsName` of `w32tm`.

## Stappenplan

Test een enkele TCP-poort met gedetailleerde uitvoer om zowel naamresolutie, bron-IP als de TCP-handshake in één keer te controleren.

```powershell safe
Test-NetConnection -ComputerName "SRV-DC01.contoso.local" -Port 389 -InformationLevel Detailed
```

Gebruik `-CommonTCPPort` voor veelgebruikte beheerpoorten of `-TraceRoute` en `-DiagnoseRouting` wanneer het verkeer via een onverwachte gateway of netwerkkaart lijkt te lopen.

```powershell safe
# Snelle test op SMB (poort 445) en RDP (poort 3389)
Test-NetConnection -ComputerName "SRV-FS01.contoso.local" -CommonTCPPort SMB
Test-NetConnection -ComputerName "SRV-APP01.contoso.local" -CommonTCPPort RDP

# Traceroute en routeringsdiagnose op een server met meerdere NIC's
Test-NetConnection -ComputerName "10.10.30.50" -TraceRoute
Test-NetConnection -ComputerName "10.10.30.50" -DiagnoseRouting
```

Test meerdere verplichte poorten (bijvoorbeeld voor Active Directory-connectiviteit naar een domeincontroller) in één overzichtelijke tabel.

```powershell safe
$doel = "SRV-DC01.contoso.local"
$poorten = @(53, 88, 135, 389, 445, 636, 3268)

$poorten | ForEach-Object {
    $res = Test-NetConnection -ComputerName $doel -Port $_ -WarningAction SilentlyContinue
    [PSCustomObject]@{
        Doel            = $res.ComputerName
        RemoteAddress   = $res.RemoteAddress
        Port            = $res.RemotePort
        TcpTestSucceeded = $res.TcpTestSucceeded
    }
} | Format-Table -AutoSize
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01.contoso.local` laat een geslaagde gedetailleerde LDAP-test zien naar `SRV-DC01.contoso.local` en het resultaat van de batch-poortcontrole.

```text output
PS C:\> Test-NetConnection -ComputerName "SRV-DC01.contoso.local" -Port 389 -InformationLevel Detailed

ComputerName            : SRV-DC01.contoso.local
RemoteAddress           : 10.10.10.10
RemotePort              : 389
NameResolutionResults   : 10.10.10.10
MatchingIPsecRules      : None
NetworkIsolationContext : Private Network
IsAdmin                 : True
InterfaceAlias          : Ethernet0
SourceAddress           : 10.10.10.30
NetRoute (NextHop)      : 0.0.0.0
TcpTestSucceeded        : True

Doel                   RemoteAddress Port TcpTestSucceeded
----                   ------------- ---- ----------------
SRV-DC01.contoso.local 10.10.10.10     53             True
SRV-DC01.contoso.local 10.10.10.10     88             True
SRV-DC01.contoso.local 10.10.10.10    135             True
SRV-DC01.contoso.local 10.10.10.10    389             True
SRV-DC01.contoso.local 10.10.10.10    445             True
SRV-DC01.contoso.local 10.10.10.10    636            False
SRV-DC01.contoso.local 10.10.10.10   3268             True
```

## Veelvoorkomende fouten

- **Veronderstellen dat `PingSucceeded : False` betekent dat de dienst down is:** Veel firewalls blokkeren ICMP (ping), terwijl de TCP-poort gewoon openstaat. Kijk bij poorttests altijd naar `TcpTestSucceeded`, niet naar het pingresultaat.
- **Lange wachttijd bij geblokkeerde poorten:** Wanneer een firewall pakketten stilzwijgend dropt in plaats van een TCP RST terug te sturen, wacht `Test-NetConnection` tot de TCP-time-out (circa 21 seconden) per poort. Houd hier rekening mee bij grote batch-scripts.
- **Proberen UDP-poorten te testen met `-Port`:** `Test-NetConnection -Port 53` test uitsluitend TCP 53, niet UDP 53. Voor UDP-DNS gebruik je `Resolve-DnsName`.
- **Verkeerde bron-interface op multihomed servers:** Als `-DiagnoseRouting` laat zien dat het verkeer via de verkeerde NIC vertrekt, controleer dan de statische routes en interface-metrieken met `Get-NetRoute` en `Get-NetIPInterface`.

## Controle achteraf

Combineer `Test-NetConnection` met een controle op de lokale luisterende poorten op de doelserver wanneer `TcpTestSucceeded` op `False` blijft staan.

```powershell safe
Test-NetConnection -ComputerName "SRV-DC01.contoso.local" -Port 636 -InformationLevel Detailed
Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Select-Object InterfaceAlias, NextHop, RouteMetric
```

Controleer in de uitvoer dat `NameResolutionResults` het juiste IP-adres toont, `SourceAddress` uit het verwachte subnet komt en `TcpTestSucceeded` op `True` staat nadat eventuele firewallregels of diensten zijn hersteld.
