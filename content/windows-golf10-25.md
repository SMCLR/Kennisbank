---
id: win-ps-get-netroute-netneighbor-client
title: ARP-tabel en routeringstabel inspecteren met Get-NetNeighbor en Get-NetRoute
category: windows
subcategory: Netwerk op de client
description: Inspecteer de ARP-cache en IP-routeringstabel op een Windows-client met Get-NetNeighbor, Get-NetRoute en Find-NetRoute om verbindings- en gatewayproblemen op te lossen.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, NetTCPIP]
tags: [get-netneighbor, get-netroute, find-netroute, arp, routeringstabel, default-gateway, netwerkdiagnose, powershell]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-netadapter-dnsclient-beheer, windows-powershell-test-netconnection-client-diagnose, win-ps-resolve-dnsname-client-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation een server, printer of de standaardgateway niet kan bereiken, bieden `ping` en `ipconfig` niet altijd voldoende inzicht. Met de PowerShell-cmdlets `Get-NetNeighbor`, `Get-NetRoute` en `Find-NetRoute` uit de `NetTCPIP`-module bekijk je rechtstreeks de ARP-/NDP-burentabel (IP-naar-MAC-koppeling) en de actieve routeringstabel. Zo spoor je snel dubbele IP-adressen, ontbrekende default gateways, VPN-routeconflicten en onjuiste interfacemetrieken op.

## Belangrijkste onderdelen en parameters

De onderstaande cmdlets vervangen de oudere opdrachtprompt-tools `arp -a` en `route print` en leveren direct filterbare PowerShell-objecten.

| Cmdlet / Parameter | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Get-NetNeighbor` | Toont de ARP- (IPv4) en Neighbor Discovery-tabel (IPv6) | Controleren of een gateway of host een geldig MAC-adres heeft |
| `-AddressFamily IPv4` | Filtert uitvoer op alleen IPv4-regels | Voorkomt ruis van link-local IPv6- en multicast-regels |
| `-State Reachable,Stale` | Filtert op status van het buur-item | Alleen actieve of recent gebruikte ARP-vermeldingen tonen |
| `Get-NetRoute` | Toont alle IPv4- en IPv6-routes met metriek en next hop | Controleren van default gateway (`0.0.0.0/0`) en VPN-routes |
| `Find-NetRoute` | Berekent exact welke interface en route Windows kiest | Diagnose bij multi-homed clients (Wi-Fi + Ethernet + VPN) |
| `Remove-NetNeighbor` | Verwijdert verouderde vermeldingen uit de ARP-cache | Opschonen na wisseling van switch, router of netwerkkaart |

## Stappenplan en commando's

Controleer eerst welke default gateway en specifieke routes actief zijn op de client. Let vooral op meerdere `0.0.0.0/0`-routes en de bijbehorende `RouteMetric` en `InterfaceMetric`.

```powershell safe
# Alle IPv4-routes bekijken, gesorteerd op netwerkprefix en metriek
Get-NetRoute -AddressFamily IPv4 |
    Sort-Object -Property DestinationPrefix, RouteMetric |
    Format-Table InterfaceAlias, DestinationPrefix, NextHop, RouteMetric, InterfaceMetric -AutoSize

# Alleen de standaardgateway(s) opvragen
Get-NetRoute -AddressFamily IPv4 -DestinationPrefix "0.0.0.0/0" |
    Select-Object InterfaceAlias, NextHop, RouteMetric, InterfaceMetric
```

Controleer daarna de ARP-tabel om te zien of het IP-adres van de gateway of een doelapparaat in hetzelfde subnet correct naar een MAC-adres wordt vertaald.

```powershell safe
# Actieve IPv4 ARP-vermeldingen op een specifieke netwerkadapter bekijken
Get-NetNeighbor -AddressFamily IPv4 -InterfaceAlias "Ethernet" |
    Where-Object { $_.State -notin @("Permanent", "Unreachable") } |
    Format-Table IPAddress, LinkLayerAddress, State, InterfaceAlias -AutoSize

# Exact bepalen welke bron-IP, interface en next hop Windows kiest voor een doel-IP
Find-NetRoute -RemoteIPAddress "10.20.30.15"
```

Als een netwerkapparaat is vervangen en de client een oud MAC-adres blijft gebruiken, kun je de ARP-cache als administrator legen.

```powershell change admin
# Specifieke ARP-vermelding verwijderen (vereist Administrator)
Remove-NetNeighbor -IPAddress "192.168.10.1" -Confirm:$false

# Complete IPv4 ARP-cache opschonen op de Ethernet-adapter
Remove-NetNeighbor -AddressFamily IPv4 -InterfaceAlias "Ethernet" -Confirm:$false
```

## Voorbeeld

Onderstaande uitvoer toont een client met zowel een lokale default gateway via `Ethernet` als een specifieke VPN-route naar het bedrijfsnetwerk `10.20.0.0/16`, gevolgd door de ARP-vermelding van de gateway.

```text output
InterfaceAlias DestinationPrefix NextHop       RouteMetric InterfaceMetric
-------------- ----------------- -------       ----------- ---------------
Ethernet       0.0.0.0/0         192.168.10.1            0              25
VPN-Kantoor    10.20.0.0/16      10.99.0.1               5              15

IPAddress    LinkLayerAddress  State     InterfaceAlias
---------    ----------------  -----     --------------
192.168.10.1 00-1A-2B-3C-4D-5E Reachable Ethernet
192.168.10.5 00-00-00-00-00-00 Incomplete Ethernet
```

De vermelding `Incomplete` met `00-00-00-00-00-00` voor `192.168.10.5` geeft aan dat het doelapparaat niet op ARP-aanvragen reageert (uitgeschakeld, verkeerd VLAN of losse kabel).

## Veelvoorkomende fouten

- **ARP-vermelding blijft `Incomplete`**: de client stuurt ARP-requests uit, maar ontvangt geen antwoord. Controleer of het apparaat aan staat, in hetzelfde subnet zit en niet door een switchpoort-VLAN is geïsoleerd.
- **Twee default gateways met gelijke of verkeerde metriek**: wanneer Wi-Fi en Ethernet of een VPN tegelijk actief zijn, kiest Windows de route met de laagste som van `RouteMetric + InterfaceMetric`. Verifieer het werkelijke pad altijd met `Find-NetRoute`.
- **Vergeten `-AddressFamily IPv4` mee te geven**: zonder dit filter toont `Get-NetNeighbor` tientallen multicast- en IPv6-regels, waardoor relevante IPv4-conflicten lastig opvallen.
- **`Remove-NetNeighbor` geeft toegang geweigerd**: het aanpassen van de ARP-cache vereist een verhoogde PowerShell-sessie (Als administrator uitvoeren).

## Controle achteraf

Voer na het opschonen van de ARP-cache of het aanpassen van een route een gerichte verbindings- en padcontrole uit.

```powershell safe
# Route naar doel bevestigen en nieuw ARP-item controleren
Find-NetRoute -RemoteIPAddress "192.168.10.1"
Test-NetConnection -ComputerName "192.168.10.1" -InformationLevel Quiet
Get-NetNeighbor -IPAddress "192.168.10.1" | Select-Object IPAddress, LinkLayerAddress, State
```

---
id: win-ps-resolve-dnsname-client-diagnose
title: DNS-records testen op Windows met Resolve-DnsName in plaats van nslookup
category: windows
subcategory: Netwerk op de client
description: Test A-, AAAA-, MX-, TXT-, SRV- en PTR-records op Windows 10 en 11 met Resolve-DnsName en vergelijk de lokale DNS-cache met externe DNS-servers.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, DNS]
tags: [resolve-dnsname, dns, nslookup, mx-record, txt-record, srv-record, ptr-record, dns-cache]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-netadapter-dnsclient-beheer, windows-powershell-test-netconnection-client-diagnose, win-ps-get-netroute-netneighbor-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij naamomzettingsproblemen op een Windows-werkstation wordt vaak nog naar `nslookup` gegrepen, maar die tool levert platte tekst en houdt geen rekening met de lokale Windows-resolver en `hosts`-bestand. `Resolve-DnsName` uit de ingebouwde `DnsClient`-module geeft gestructureerde PowerShell-objecten terug, ondersteunt alle gangbare DNS-recordtypen en laat je expliciet kiezen of je de lokale cache, het `hosts`-bestand of een specifieke DNS-server wilt bevragen.

## Belangrijkste onderdelen en parameters

Met onderstaande parameters stuur je precies welk recordtype en welke bron `Resolve-DnsName` gebruikt.

| Parameter | Functie | Praktisch gebruik |
| --- | --- | --- |
| `-Name` | De domeinnaam of het IP-adres dat je wilt opzoeken | Hostnaam voor A/AAAA/MX/TXT/SRV of IP voor PTR |
| `-Type` | Specificeert het recordtype (`A`, `AAAA`, `MX`, `TXT`, `SRV`, `PTR`, `CNAME`) | Gericht testen van mail-, SPF-, Active Directory- of reverse-DNS-records |
| `-Server` | Stuurt de query rechtstreeks naar een opgegeven DNS-server | Vergelijken van interne DNS met bijvoorbeeld `1.1.1.1` of `8.8.8.8` |
| `-DnsOnly` | Slaat LLMNR en NetBIOS over en gebruikt uitsluitend DNS | Voorkomt misleidende lokale broadcast-antwoorden |
| `-NoHostsFile` | Negeert vermeldingen in `C:\Windows\System32\drivers\etc\hosts` | Testen of een probleem wordt veroorzaakt door een oude `hosts`-regel |
| `-CacheOnly` | Leest uitsluitend de lokale Windows DNS-clientcache | Controleren of de client een verouderd resultaat in cache heeft |

## Stappenplan en commando's

Test eerst standaard A- en AAAA-records en vergelijk de uitkomst met een externe DNS-server om split-brain DNS of interne DNS-fouten zichtbaar te maken.

```powershell safe
# A- en AAAA-records opvragen via de ingestelde DNS-server van de client
Resolve-DnsName -Name "portal.voorbeeld.nl" -Type A -DnsOnly
Resolve-DnsName -Name "portal.voorbeeld.nl" -Type AAAA -DnsOnly

# Zelfde naam direct bij een publieke DNS-server testen zonder hosts-bestand
Resolve-DnsName -Name "portal.voorbeeld.nl" -Type A -Server "1.1.1.1" -NoHostsFile
```

Voor e-mailbeheer, Active Directory en reverse lookups gebruik je specifieke recordtypen zoals `MX`, `TXT`, `SRV` en `PTR`.

```powershell safe
# Mailservers (MX) en SPF/DMARC-beleid (TXT) controleren
Resolve-DnsName -Name "voorbeeld.nl" -Type MX | Select-Object NameExchange, Preference
Resolve-DnsName -Name "voorbeeld.nl" -Type TXT | Select-Object Name, Strings

# Active Directory LDAP SRV-records opvragen binnen een intern domein
Resolve-DnsName -Name "_ldap._tcp.dc._msdcs.intern.voorbeeld.nl" -Type SRV |
    Select-Object NameTarget, Port, Priority, Weight

# Reverse DNS (PTR) uitvoeren op basis van een IPv4-adres
Resolve-DnsName -Name "10.20.30.10" -Type PTR
```

Wanneer een record net is gewijzigd maar de client nog het oude IP-adres gebruikt, inspecteer en leeg je de lokale DNS-cache.

```powershell safe
# Lokale DNS-cache doorzoeken op een domeinnaam
Get-DnsClientCache | Where-Object { $_.Entry -like "*voorbeeld.nl*" } |
    Format-Table Entry, RecordName, Data, TimeToLive -AutoSize
```

```powershell change admin
# Lokale DNS-clientcache legen
Clear-DnsClientCache
```

## Voorbeeld

De onderstaande uitvoer laat het resultaat zien van een `MX`- en `TXT`-lookup en een `PTR`-query in PowerShell.

```text output
NameExchange                    Preference
------------                    ----------
voorbeeld-nl.mail.protection.outlook.com 0

Name         Strings
----         -------
voorbeeld.nl {v=spf1 include:spf.protection.outlook.com -all}

Name                      Type   TTL   Section    NameHost
----                      ----   ---   -------    --------
10.30.20.10.in-addr.arpa  PTR    1200  Answer     dc01.intern.voorbeeld.nl
```

Je ziet direct dat de MX-prioriteit, het SPF-record en de omgekeerde zone (`in-addr.arpa`) zonder extra tekstparsing beschikbaar zijn.

## Veelvoorkomende fouten

- **Verouderde vermelding in het `hosts`-bestand over het hoofd zien**: `Resolve-DnsName` leest standaard het `hosts`-bestand mee. Test altijd met `-NoHostsFile` als een client een ander IP krijgt dan collega's.
- **Alleen op `nslookup` vertrouwen bij VPN-problemen**: `nslookup` gebruikt de Windows Name Resolution Policy Table (NRPT) niet. `Resolve-DnsName` volgt wel het Windows-DNS-beleid en toont daarom het echte clientgedrag.
- **Verkeerd recordtype bij `CNAME`-ketens**: wanneer een naam een alias is, toont `Resolve-DnsName -Type A` zowel de `CNAME` als het uiteindelijke `A`-record. Filter zo nodig met `Where-Object { $_.QueryType -eq "A" }`.
- **Vergeten de DNS-cache te legen na een DNS-migratie**: zolang de TTL in de lokale cache nog niet is verlopen, blijft de client het oude IP gebruiken tot `Clear-DnsClientCache` wordt uitgevoerd.

## Controle achteraf

Verifieer na het legen van de cache of het aanpassen van de DNS-instellingen dat de client het verwachte record zonder waarschuwingen ophaalt.

```powershell safe
# Controleren welke DNS-servers op de actieve adapters staan en record opnieuw opvragen
Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.ServerAddresses.Count -gt 0 }
Resolve-DnsName -Name "portal.voorbeeld.nl" -Type A -DnsOnly -NoHostsFile
```

---
id: win-ps-get-acl-icacls-verschil-client
title: Verschil tussen Get-Acl/Set-Acl en icacls bij NTFS-rechten op werkstations
category: windows
subcategory: Opslag en Bestanden
description: Vergelijk Get-Acl/Set-Acl met icacls voor het uitlezen, aanpassen, back-uppen en herstellen van NTFS-machtigingen op Windows 10 en 11 clients.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, NTFS]
tags: [get-acl, set-acl, icacls, ntfs, machtigingen, permissies, acl, toegangsbeheer]
wp: [B1-K1-W3, P2-K2-W1]
related: [ntfs-rechten-icacls, win-ps-get-smbshare-client-verborgen-shares, lokale-gebruikers-groepen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows-werkstations kun je NTFS-machtigingen zowel via PowerShell (`Get-Acl` en `Set-Acl`) als via de opdrachtregeltool `icacls` beheren. In de praktijk kiezen beheerders vaak het verkeerde gereedschap voor de taak, wat leidt tot complexe .NET-objectfouten of onbedoeld verlies van overerving. Dit artikel legt het exacte verschil uit tussen beide methoden en laat zien wanneer je `Get-Acl`/`Set-Acl` of juist `icacls` inzet.

## Vergelijking tussen Get-Acl/Set-Acl en icacls

Beide methoden passen dezelfde onderliggende NTFS-toegangscontrolelijsten (DACL's) aan, maar verschillen sterk in syntax, prestaties en bruikbaarheid bij diepe mapstructuren.

| Kenmerk | `Get-Acl` / `Set-Acl` (PowerShell) | `icacls` (CLI) |
| --- | --- | --- |
| Uitvoerformaat | Gestructureerde .NET-objecten (`DirectorySecurity`) | Platte tekst, snel leesbaar op de console |
| Rechten toevoegen | Vereist `FileSystemAccessRule`-object en `SetAccessRule()` | Eén regel met `/grant Gebruiker:(OI)(CI)M` |
| Overerving uitschakelen | `$acl.SetAccessRuleProtection($true, $true)` | `/inheritance:d` (kopieert) of `/inheritance:r` (verwijdert) |
| Recursief op grote mappen | Langzamer en gevoeliger voor padlengte (>260 tekens) | Snel met `/T /C` en ondersteunt lange paden goed |
| Back-up en herstel van ACL's | Niet ingebouwd, vereist eigen exportscript | Ingebouwd via `/save` en `/restore` |
| Beste inzetgebied | Rapportage, auditing en objectvergelijking in scripts | Snelle aanpassingen, herstel en bulkbeheer |

## Stappenplan en commando's

Gebruik `Get-Acl` vooral wanneer je NTFS-rechten overzichtelijk wilt rapporteren of filteren over meerdere mappen.

```powershell safe
# Huidige NTFS-machtigingen en overervingsstatus van een map uitlezen
$acl = Get-Acl -Path "C:\Data\Projecten"
[PSCustomObject]@{
    Pad                = "C:\Data\Projecten"
    Eigenaar           = $acl.Owner
    OverervingGeblokk  = $acl.AreAccessRulesProtected
}
$acl.Access | Format-Table IdentityReference, FileSystemRights, AccessControlType, IsInherited -AutoSize
```

Wil je via PowerShell een wijzigingsrecht (`Modify`) toevoegen met overerving op submappen en bestanden, dan bouw je eerst een `FileSystemAccessRule`.

```powershell change admin
# Wijzigingsrecht toevoegen met Get-Acl en Set-Acl
$pad = "C:\Data\Projecten"
$acl = Get-Acl -Path $pad
$regel = New-Object System.Security.AccessControl.FileSystemAccessRule(
    "BUILTIN\Users",
    "Modify",
    "ContainerInherit,ObjectInherit",
    "None",
    "Allow"
)
$acl.SetAccessRule($regel)
Set-Acl -Path $pad -AclObject $acl
```

Voor snelle beheeracties, het veiligstellen van bestaande rechten en recursieve aanpassingen is `icacls` vaak compacter en minder foutgevoelig.

```cmd admin
:: Eerst een back-up maken van de bestaande NTFS-rechten
icacls "C:\Data\Projecten" /save "C:\Temp\projecten-acl.txt" /T /C

:: Overerving verbreken met behoud van huidige rechten en Modify toekennen
icacls "C:\Data\Projecten" /inheritance:d
icacls "C:\Data\Projecten" /grant "BUILTIN\Users:(OI)(CI)M" /T /C
```

## Voorbeeld

Hieronder zie je de gestructureerde uitvoer van `Get-Acl` op een lokale projectmap.

```text output
IdentityReference            FileSystemRights AccessControlType IsInherited
-----------------            ---------------- ----------------- -----------
NT AUTHORITY\SYSTEM               FullControl             Allow       False
BUILTIN\Administrators            FullControl             Allow       False
BUILTIN\Users              Modify, Synchronize             Allow       False
```

De kolom `IsInherited` staat op `False`, wat bevestigt dat de rechten expliciet op deze map zijn gezet nadat de overerving is verbroken.

## Veelvoorkomende fouten

- **Vergeten `(OI)(CI)` of `ContainerInherit,ObjectInherit` op te geven**: zonder deze vlaggen geldt het nieuwe recht alleen op de map zelf en niet op onderliggende submappen en bestanden.
- **Met `Set-Acl` de eigenaar proberen te wijzigen zonder `SeRestorePrivilege`**: `Set-Acl` faalt vaak bij eigenaarschapswijzigingen op vergrendelde mappen; gebruik in dat geval eerst `takeown /F <pad> /A /R` gevolgd door `icacls`.
- **Overerving verwijderen zonder kopie (`/inheritance:r` of `$acl.SetAccessRuleProtection($true, $false)`)**: hierdoor verdwijnen ook `SYSTEM` en `Administrators` als je die niet handmatig terugzet, waardoor je jezelf buitensluit.
- **Geen back-up maken vóór recursieve wijzigingen**: bij een foutieve `/T`-actie op een grote mapstructuur kun je zonder `icacls /save` de oorspronkelijke uitzonderingen niet meer reconstrueren.

## Controle achteraf

Controleer na het aanpassen of de beoogde groep exact de juiste rechten en overervingsvlaggen heeft gekregen.

```powershell safe
# Resultaat verifiëren met zowel icacls als Get-Acl
icacls "C:\Data\Projecten"
(Get-Acl -Path "C:\Data\Projecten").Access |
    Where-Object { $_.IdentityReference -like "*Users*" } |
    Select-Object IdentityReference, FileSystemRights, InheritanceFlags, IsInherited
```

---
id: win-ps-get-smbshare-client-verborgen-shares
title: Administratieve shares op een Windows-client controleren met Get-SmbShare
category: windows
subcategory: Netwerk op de client
description: Controleer standaard administratieve shares zoals C$, ADMIN$ en IPC$, bekijk actieve SMB-sessies en schakel ze veilig uit of in met Get-SmbShare.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, SMB]
tags: [get-smbshare, admin-share, c-dollar, ipc-dollar, smb, get-smbsession, autosharewks, netwerkshares]
wp: [B1-K1-W3, P2-K2-W1]
related: [netwerkshares-net-use-smbshare, win-ps-get-acl-icacls-verschil-client, win-ps-get-netroute-netneighbor-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 10 en 11 maken standaard verborgen administratieve shares aan, zoals `C$`, `ADMIN$` en `IPC$`. Deze shares worden gebruikt door beheertools, software-uitrol en helpdeskmedewerkers, maar vormen bij verkeerde configuratie ook een aandachtspunt voor werkplekbeveiliging. Met `Get-SmbShare` en verwante SMB-cmdlets controleer je welke shares actief zijn, wie er verbinding mee maakt en of het beleid voor administratieve shares juist is ingesteld.

## Overzicht van administratieve shares en SMB-cmdlets

Verborgen shares eindigen op een dollarteken (`$`), waardoor ze niet in de standaard netwerkbladerlijst verschijnen, maar wel direct via UNC-pad (`\\pc-naam\C$`) bereikbaar zijn voor lokale administrators.

| Share / Cmdlet | Betekenis of functie | Beheercontext |
| --- | --- | --- |
| `C$` (en `D$`, enz.) | Standaard hoofdshare voor elke lokale vaste schijf | Gebruikt voor bestandsbeheer op afstand door beheerders |
| `ADMIN$` | Verwijst naar `C:\Windows` | Gebruikt door externe beheer- en installatietools |
| `IPC$` | Inter-Process Communication share (geen schijfpad) | Nodig voor named pipes, RPC-beheer en authenticatie |
| `Get-SmbShare` | Toont alle gedeelde mappen inclusief speciale (`Special`) shares | Snel overzicht van standaard én zelf aangemaakte shares |
| `Get-SmbShareAccess` | Toont de share-machtigingen per gebruiker of groep | Controleren of `Everyone` of `Users` onbedoeld toegang heeft |
| `Get-SmbSession` | Toont welke externe gebruikers of clients nu verbonden zijn | Live controle op actief gebruik van client-shares |

## Stappenplan en commando's

Inventariseer eerst alle shares op het werkstation en maak onderscheid tussen standaard Windows-shares (`Special = True`) en zelf gedeelde mappen.

```powershell safe
# Alle SMB-shares op het werkstation weergeven
Get-SmbShare | Format-Table Name, Path, Description, Special, ShareType -AutoSize

# Alleen niet-standaard (handmatig aangemaakte) shares controleren inclusief machtigingen
Get-SmbShare -Special $false | ForEach-Object {
    Get-SmbShareAccess -Name $_.Name
} | Format-Table Name, AccountName, AccessControlType, AccessRight -AutoSize
```

Controleer vervolgens of er op dit moment externe sessies of geopende bestanden actief zijn via SMB op het werkstation.

```powershell safe
# Actieve SMB-sessies en geopende bestanden opvragen (vereist meestal adminrechten)
Get-SmbSession | Format-Table ClientComputerName, ClientUserName, NumOpens, Dialect -AutoSize
Get-SmbOpenFile | Format-Table Path, ClientUserName, ClientComputerName -AutoSize
```

Wil je controleren of Windows automatisch administratieve schijfshares (`C$`, `ADMIN$`) aanmaakt bij het opstarten, bekijk dan de eigenschap `AutoShareWks` in de SMB-serverconfiguratie.

```powershell safe
# Controleren of automatische werkstation-shares actief zijn
Get-SmbServerConfiguration | Select-Object AutoShareWks, EnableSMB1Protocol, EnableSMB2Protocol
```

Alleen als jouw beveiligingsbeleid expliciet vereist dat administratieve shares op standalone clients worden uitgeschakeld (houd rekening met impact op remote beheertools), kun je `AutoShareWks` op `$false` zetten.

```powershell change admin
# Automatische werkstation-shares uitschakelen en LanmanServer-service herstarten
Set-SmbServerConfiguration -AutoShareWks $false -Force
Restart-Service -Name "LanmanServer" -Force
```

## Voorbeeld

Hieronder zie je de standaard uitvoer van `Get-SmbShare` op een Windows 11-client met één extra handmatig gedeelde map.

```text output
Name     Path       Description    Special ShareType
----     ----       -----------    ------- ---------
ADMIN$   C:\Windows Remote Admin      True FileSystemDirectory
C$       C:\        Default share     True FileSystemDirectory
IPC$                Remote IPC        True IPC
Scans    C:\Scans   Netwerkscanner   False FileSystemDirectory
```

De share `Scans` heeft `Special = False` en verdient extra controle via `Get-SmbShareAccess -Name "Scans"` om te borgen dat alleen de scanneraccount en beheerders toegang hebben.

## Veelvoorkomende fouten

- **`C$` blijft tijdelijk verdwenen na het uitschakelen van de `Server`-service (`LanmanServer`)**: zonder deze service werken geen enkele SMB-shares of remote beheeracties meer.
- **Toegang geweigerd op `\\client\C$` met een lokale administratoraccount op een niet-domein-pc**: standaard blokkeert Windows UAC Remote Restrictions (`LocalAccountTokenFilterPolicy`) administratieve share-toegang voor lokale accounts in een werkgroep.
- **`AutoShareWks` uitschakelen terwijl beheertools zoals MECM/SCCM of remote scripts `ADMIN$` nodig hebben**: test altijd eerst op één pilot-werkstation voordat je dit breder uitrolt.
- **Verwarring tussen share-rechten en NTFS-rechten**: zelfs als `Get-SmbShareAccess` ruime rechten toont, bepaalt de strengste combinatie van share-rechten en NTFS-rechten de daadwerkelijke toegang.

## Controle achteraf

Controleer na het wijzigen van SMB-instellingen of de verwachte shares aanwezig zijn en of de `LanmanServer`-service gezond draait.

```powershell safe
Get-Service -Name "LanmanServer" | Select-Object Name, Status, StartType
Get-SmbShare | Select-Object Name, Path, Special
Get-SmbServerConfiguration | Select-Object AutoShareWks
```

---
id: win-ps-get-hotfix-installed-updates-wmi
title: Geïnstalleerde updates, installatiedatum en laatste reboot rapporteren met PowerShell
category: windows
subcategory: Windows 11 Beheer
description: Rapporteer geïnstalleerde Windows-updates, de volledige Windows Update-historie, een openstaande herstart en de laatste reboot op een client met PowerShell.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Windows Update]
tags: [get-hotfix, win32-quickfixengineering, windows-update, lastbootuptime, pending-reboot, patchbeheer, cim, updatehistorie]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-hotfix-updatehistorie-client, win-ps-windows-defender-scan-planning-client, win-ps-get-windowsoptionalfeature-hyperv-wsl]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij patchcontrole of incidentonderzoek op een Windows 10- of 11-werkstation moet je snel kunnen aantonen welke cumulatieve updates zijn geïnstalleerd, wanneer de pc voor het laatst opnieuw is opgestart en of er nog een herstart openstaat. `Get-HotFix` alleen toont lang niet alle updates (zoals stuurprogramma's, Defender-definities of Microsoft 365-updates). Door `Get-HotFix`, CIM-klassen (`Win32_OperatingSystem`) en het Windows Update COM-object te combineren, krijg je een compleet en betrouwbaar patchoverzicht.

## Belangrijkste bronnen en cmdlets

Elke methode op Windows leest een ander onderdeel van de update-administratie uit.

| Bron / Cmdlet | Wat wordt getoond | Aandachtspunt |
| --- | --- | --- |
| `Get-HotFix` / `Win32_QuickFixEngineering` | OS-hotfixes en cumulatieve Windows-updates (KB-nummers) | Toont geen stuurprogramma's, Defender-updates of feature-updates uit Store |
| `Microsoft.Update.Session` (COM) | Volledige Windows Update-geschiedenis inclusief mislukte pogingen | Geeft statuscodes (`ResultCode`) en exacte titels terug |
| `Win32_OperatingSystem` (`LastBootUpTime`) | Exact tijdstip van laatste volledige herstart en OS-buildnummer | Bij Snel opstarten (`Fast Startup`) blijft de uptime vaak langer lopen |
| `RebootRequired`-registersleutel | Geeft aan of Windows Update wacht op een herstart | Essentieel om te zien waarom een nieuwe KB nog niet actief is |

## Stappenplan en commando's

Begin met een compact statusoverzicht van het OS-buildnummer, de laatste herstart, de uptime in dagen en de meest recente KB-updates.

```powershell safe
# OS-versie, buildnummer en laatste herstart opvragen
$os = Get-CimInstance -ClassName Win32_OperatingSystem
$uptimeDagen = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalDays, 1)

[PSCustomObject]@{
    Computernaam   = $env:COMPUTERNAME
    OSVersie       = $os.Caption
    BuildNummer    = $os.BuildNumber
    LaatsteReboot  = $os.LastBootUpTime
    UptimeDagen    = $uptimeDagen
    HerstartNodig  = Test-Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired"
}

# Laatste 10 geïnstalleerde OS-hotfixes gesorteerd op datum
Get-HotFix | Sort-Object -Property InstalledOn -Descending |
    Select-Object -First 10 HotFixID, Description, InstalledOn, InstalledBy |
    Format-Table -AutoSize
```

Voor een completer beeld inclusief stuurprogramma-updates en eventueel mislukte installaties vraag je de geschiedenis op via het Windows Update Agent COM-object.

```powershell safe
# Laatste 15 gebeurtenissen uit de Windows Update-historie uitlezen
$sessie = New-Object -ComObject Microsoft.Update.Session
$zoeker = $sessie.CreateUpdateSearcher()
$aantal = [math]::Min(15, $zoeker.GetTotalHistoryCount())

$zoeker.QueryHistory(0, $aantal) | ForEach-Object {
    $status = switch ($_.ResultCode) {
        2 { "Geslaagd" }
        3 { "Geslaagd met fouten" }
        4 { "Mislukt" }
        5 { "Afgebroken" }
        default { "In behandeling ($($_.ResultCode))" }
    }
    [PSCustomObject]@{
        Datum  = $_.Date.ToLocalTime().ToString("yyyy-MM-dd HH:mm")
        Status = $status
        Titel  = $_.Title
    }
} | Format-Table -AutoSize
```

## Voorbeeld

Hieronder zie je een realistische uitvoer op een Windows 11-werkstation dat nog moet herstarten na een maandelijkse cumulatieve update.

```text output
Computernaam  : WKS-FIN-014
OSVersie      : Microsoft Windows 11 Pro
BuildNummer   : 26100
LaatsteReboot : 10-12-2026 08:14:22
UptimeDagen   : 5.1
HerstartNodig : True

HotFixID  Description     InstalledOn         InstalledBy
--------  -----------     -----------         -----------
KB5046617 Security Update 14-12-2026 00:00:00 NT AUTHORITY\SYSTEM
KB5045934 Update          12-11-2026 00:00:00 NT AUTHORITY\SYSTEM
```

Hoewel `KB5046617` al zichtbaar is, geeft `HerstartNodig : True` aan dat de wijzigingen pas volledig actief zijn na een herstart.

## Veelvoorkomende fouten

- **`InstalledOn` is leeg of niet goed te sorteren**: bij sommige systemen of oudere updates ontbreekt de datum in `Win32_QuickFixEngineering`. Filter lege waarden zo nodig uit met `Where-Object { $_.InstalledOn }` voordat je sorteert.
- **Verwarring door Windows Snel opstarten (`Fast Startup`)**: een gebruiker die kiest voor *Afsluiten* in plaats van *Opnieuw opstarten* reset de kernel-sessie niet volledig, waardoor `LastBootUpTime` weken oud kan blijven.
- **Alleen op `Get-HotFix` vertrouwen voor Defender- of driverpatches**: gebruik het `Microsoft.Update.Session` COM-object wanneer je ook wilt aantonen dat stuurprogramma's of .NET/Defender-updates zijn verwerkt.
- **Pending reboot vergeten te controleren**: Windows Update kan een nieuwe update blokkeren zolang een eerdere `RebootRequired`-vlag nog actief is.

## Controle achteraf

Na een herstart van het werkstation controleer je of de openstaande herstartvlag is verdwenen en het volledige buildnummer (UBR) is bijgewerkt.

```powershell safe
# Controleren of RebootRequired weg is en exacte UBR-revisie uitlezen
Test-Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired"
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" |
    Select-Object ProductName, DisplayVersion, CurrentBuild, UBR
```

---
id: win-ps-get-windowsoptionalfeature-hyperv-wsl
title: Windows-onderdelen beheren met Get-WindowsOptionalFeature
category: windows
subcategory: Windows 11 Beheer
description: Controleer, activeer en deactiveer optionele Windows-onderdelen zoals Hyper-V, WSL, Windows Sandbox en de Telnet-client met PowerShell.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, DISM]
tags: [get-windowsoptionalfeature, enable-windowsoptionalfeature, hyper-v, wsl, windows-sandbox, telnet, dism, optional-features]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-optional-features-in-uitschakelen, win-ps-get-hotfix-installed-updates-wmi, win-ps-get-netroute-netneighbor-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op beheerde Windows 10- en 11-werkstations moet je regelmatig optionele onderdelen zoals Hyper-V, Windows Subsystem for Linux (WSL), Windows Sandbox of de Telnet-client inventariseren of scriptmatig inschakelen. Via de grafische lijst *Windows-onderdelen in- of uitschakelen* is dit traag en foutgevoelig. Met `Get-WindowsOptionalFeature`, `Enable-WindowsOptionalFeature` en `Disable-WindowsOptionalFeature` (uit de DISM-module) voer je dit reproduceerbaar en geautomatiseerd uit.

## Veelgebruikte FeatureName-waarden en parameters

De onderstaande tabel toont de exacte interne functienamen (`FeatureName`) die je op Windows 10/11 Pro of Enterprise gebruikt.

| Onderdeel | Exacte `FeatureName` | Opmerking |
| --- | --- | --- |
| Hyper-V (volledig) | `Microsoft-Hyper-V-All` | Vereist Windows Pro/Enterprise en virtualisatie in BIOS/UEFI |
| Windows Subsystem for Linux | `Microsoft-Windows-Subsystem-Linux` | Combineer voor WSL 2 met `VirtualMachinePlatform` |
| Virtual Machine Platform | `VirtualMachinePlatform` | Benodigd voor WSL 2-ondersteuning op de client |
| Windows Sandbox | `Containers-DisposableClientVM` | Alleen beschikbaar op Windows 10/11 Pro en Enterprise |
| Telnet-client | `TelnetClient` | Handig voor basale TCP-tests; voorkeur blijft `Test-NetConnection` |
| `-Online` | Parameter voor alle 3 cmdlets | Voert de actie uit op het huidige draaiende Windows-OS |
| `-All -NoRestart` | Parameters voor `Enable-WindowsOptionalFeature` | Schakelt afhankelijkheden direct mee in en voorkomt abrupte reboot |

## Stappenplan en commando's

Start PowerShell als administrator en inventariseer eerst welke optionele onderdelen op het werkstation zijn ingeschakeld of beschikbaar zijn.

```powershell safe
# Alle momenteel ingeschakelde optionele Windows-onderdelen tonen (vereist Administrator)
Get-WindowsOptionalFeature -Online |
    Where-Object { $_.State -eq "Enabled" } |
    Sort-Object -Property FeatureName |
    Format-Table FeatureName, State -AutoSize

# Specifiek controleren op Hyper-V, WSL, Sandbox en Telnet
$features = @(
    "Microsoft-Hyper-V-All",
    "Microsoft-Windows-Subsystem-Linux",
    "VirtualMachinePlatform",
    "Containers-DisposableClientVM",
    "TelnetClient"
)
Get-WindowsOptionalFeature -Online |
    Where-Object { $_.FeatureName -in $features } |
    Format-Table FeatureName, State -AutoSize
```

Schakel daarna de gewenste onderdelen in met `-All` zodat benodigde bovenliggende onderdelen automatisch worden meegenomen, en gebruik `-NoRestart` als je meerdere onderdelen achter elkaar activeert.

```powershell change admin
# WSL 2-onderdelen inschakelen zonder directe herstart
Enable-WindowsOptionalFeature -Online -FeatureName "Microsoft-Windows-Subsystem-Linux" -All -NoRestart
Enable-WindowsOptionalFeature -Online -FeatureName "VirtualMachinePlatform" -All -NoRestart

# Windows Sandbox inschakelen op een Pro/Enterprise-werkstation
Enable-WindowsOptionalFeature -Online -FeatureName "Containers-DisposableClientVM" -All -NoRestart
```

Moet een overbodig onderdeel zoals `TelnetClient` uit beveiligingsoverwegingen weer worden verwijderd, gebruik dan `Disable-WindowsOptionalFeature`.

```powershell change admin
# Telnet-client uitschakelen
Disable-WindowsOptionalFeature -Online -FeatureName "TelnetClient" -NoRestart
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe `Enable-WindowsOptionalFeature` terugmeldt of een herstart vereist is.

```text output
Path          :
Online        : True
RestartNeeded : True
```

Wanneer `RestartNeeded : True` wordt getoond, blijft de status op `EnablePending` staan totdat het werkstation opnieuw is opgestart.

## Veelvoorkomende fouten

- **Uitvoeren zonder Administrator-rechten**: `Get-WindowsOptionalFeature -Online` geeft direct foutmelding `The requested operation requires elevation`. Open altijd een verhoogde PowerShell-sessie.
- **`Feature name is unknown` op Windows Home**: onderdelen zoals `Microsoft-Hyper-V-All` en `Containers-DisposableClientVM` (Windows Sandbox) bestaan niet op Windows 10/11 Home.
- **Virtualisatie uitgeschakeld in UEFI/BIOS**: het inschakelen van Hyper-V of Sandbox kan lukken, maar het starten van VM's faalt als Intel VT-x of AMD-V in de firmware uit staat. Controleer dit met `systeminfo` onder *Hyper-V Requirements*.
- **Vergeten `-All` mee te geven**: bij afhankelijke onderdelen mislukt de activering als de bovenliggende functie nog op `Disabled` staat.

## Controle achteraf

Controleer na het herstarten van het werkstation of alle gevraagde onderdelen daadwerkelijk op `Enabled` staan in plaats van `EnablePending`.

```powershell safe
# Definitieve status na herstart controleren
Get-WindowsOptionalFeature -Online -FeatureName "VirtualMachinePlatform" |
    Select-Object FeatureName, State, RestartNeeded
Get-WindowsOptionalFeature -Online -FeatureName "Containers-DisposableClientVM" |
    Select-Object FeatureName, State, RestartNeeded
```

---
id: win-ps-get-eventlog-usb-apparaat-historie
title: Aangesloten USB-opslagapparaten terugvinden via register en Event Logs
category: windows
subcategory: Diagnostiek en Herstel
description: Achterhaal welke USB-sticks en externe schijven op een Windows-werkstation zijn aangesloten via het USBSTOR-registerpad en Windows Event Logs.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Register, Event Viewer]
tags: [usbstor, usb-historie, eventlog, get-winevent, forensics, apparaatbeheer, register, beveiliging]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-ps-get-acl-icacls-verschil-client, win-ps-windows-defender-scan-planning-client, win-ps-get-localuser-wachtwoord-verloop-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een beveiligingsincident, datalek-onderzoek of stuurprogrammaprobleem wil je kunnen nagaan welke USB-opslagapparaten (USB-sticks, externe SSD's) ooit op een Windows-werkstation zijn aangesloten en wanneer dat gebeurde. Windows legt apparaatgegevens blijvend vast in het register onder `USBSTOR` en schrijft aansluit- en koppelgebeurtenissen naar specifieke Event Logs. Met PowerShell lees je beide bronnen snel en zonder externe forensische tools uit.

## Belangrijkste bronnen en gebeurtenis-ID's

Een enkel registerpad geeft meestal het merk, model en serienummer, terwijl Event Logs de bijbehorende tijdstempels leveren.

| Bron | Locatie / Event ID | Welke informatie je vindt |
| --- | --- | --- |
| Register (`USBSTOR`) | `HKLM:\SYSTEM\CurrentControlSet\Enum\USBSTOR` | Fabrikant, productnaam (`FriendlyName`) en serienummer van USB-opslag |
| `Microsoft-Windows-Partition/Diagnostic` | Event ID `1006` | Tijdstip van aansluiten, fabrikant, model en serienummer van schijf/USB |
| `Microsoft-Windows-DriverFrameworks-UserMode/Operational` | Event ID `2003`, `2100`, `2101`, `2102` | Starten en loskoppelen van USB-stuurprogramma's (moet soms eerst ingeschakeld zijn) |
| `System`-logboek (`Microsoft-Windows-UserPnp`) | Event ID `20001` | Eerste installatie van een nieuw USB-apparaatstuurprogramma |

## Stappenplan en commando's

Lees eerst alle bekende USB-opslagapparaten uit het registerpad `USBSTOR` uit. Dit werkt op vrijwel elke Windows 10/11-client, zelfs als de Event Logs al zijn doorgerold.

```powershell safe
# Alle eerder aangesloten USB-opslagapparaten uit het register inventariseren
$usbstorPad = "HKLM:\SYSTEM\CurrentControlSet\Enum\USBSTOR"
if (Test-Path $usbstorPad) {
    Get-ChildItem -Path $usbstorPad | ForEach-Object {
        $apparaatType = $_.PSChildName
        Get-ChildItem -Path $_.PSPath | ForEach-Object {
            $props = Get-ItemProperty -Path $_.PSPath -ErrorAction SilentlyContinue
            [PSCustomObject]@{
                FriendlyName = $props.FriendlyName
                Serienummer  = $_.PSChildName
                ApparaatID   = $apparaatType
            }
        }
    } | Format-Table -AutoSize
}
```

Raadpleeg vervolgens het `Microsoft-Windows-Partition/Diagnostic`-logboek om de exacte tijdstippen van aankoppeling terug te vinden. Dit logboek is standaard actief op moderne Windows 10/11-systemen.

```powershell safe
# Recente USB- en schijfkoppelingen opvragen uit het Partition Diagnostic logboek (vereist Administrator)
Get-WinEvent -FilterHashtable @{
    LogName = "Microsoft-Windows-Partition/Diagnostic"
    Id      = 1006
} -MaxEvents 20 -ErrorAction SilentlyContinue | ForEach-Object {
    $xml = [xml]$_.ToXml()
    $data = @{}
    foreach ($item in $xml.Event.EventData.Data) {
        $data[$item.Name] = $item.'#text'
    }
    [PSCustomObject]@{
        Tijdstip    = $_.TimeCreated
        Fabrikant   = $data["Manufacturer"]
        Model       = $data["Model"]
        Serienummer = $data["SerialNumber"]
    }
} | Format-Table -AutoSize
```

Wil je voor toekomstige monitoring ook uitgebreide USB-aansluit- en ontkoppelgebeurtenissen vastleggen in `DriverFrameworks-UserMode/Operational`, controleer en activeer dat logboek dan expliciet.

```powershell change admin
# Controleren of het DriverFrameworks-logboek is ingeschakeld en zo nodig activeren
wevtutil gl "Microsoft-Windows-DriverFrameworks-UserMode/Operational" | Select-String "enabled"
wevtutil sl "Microsoft-Windows-DriverFrameworks-UserMode/Operational" /e:true
```

## Voorbeeld

De onderstaande uitvoer toont een gecombineerd resultaat van de registerinventarisatie en de meest recente `Event ID 1006`-gebeurtenissen.

```text output
FriendlyName              Serienummer          ApparaatID
------------              -----------          ----------
SanDisk Ultra USB Device  4C530001120914114231&0 Disk&Ven_SanDisk&Prod_Ultra&Rev_1.00
Samsung PSSD T7 USB Device S5TNNS0R401982A&0     Disk&Ven_Samsung&Prod_PSSD_T7&Rev_0

Tijdstip            Fabrikant Model      Serienummer
--------            --------- -----      -----------
14-12-2026 15:42:11 SanDisk   Ultra      4C530001120914114231
12-12-2026 09:18:04 Samsung   PSSD T7    S5TNNS0R401982A
```

Je koppelt het serienummer uit het register direct aan het exacte tijdstip in het logboek.

## Veelvoorkomende fouten

- **`DriverFrameworks-UserMode/Operational` is leeg**: dit logboek staat standaard uit op veel Windows 10/11-installaties. Gebruik voor historische data eerst `USBSTOR` en `Microsoft-Windows-Partition/Diagnostic`.
- **Serienummer bevat een `&` op de tweede positie (bijv. `7&1a2b3c4&0`)**: dit betekent dat de USB-stick geen uniek hardware-serienummer heeft en Windows zelf een lokaal ID heeft gegenereerd.
- **Onvoldoende rechten op diagnostische logboeken**: het lezen van `Microsoft-Windows-Partition/Diagnostic` vereist een PowerShell-sessie met administratorrechten.
- **MTP-apparaten (zoals smartphones) niet in `USBSTOR` terugvinden**: telefoons die via MTP verbinden verschijnen onder `HKLM:\SYSTEM\CurrentControlSet\Enum\USB` of `SWD\WPDBUSENUM`, niet onder `USBSTOR`.

## Controle achteraf

Verifieer dat de gebruikte logboeken actief zijn en bekijk of momenteel nog verwisselbare USB-schijven zijn gekoppeld.

```powershell safe
# Huidige aangesloten USB-schijven tonen en status van diagnostische logboeken controleren
Get-Disk | Where-Object { $_.BusType -eq "USB" } | Format-Table Number, FriendlyName, SerialNumber, Size -AutoSize
Get-WinEvent -ListLog "Microsoft-Windows-Partition/Diagnostic" | Select-Object LogName, IsEnabled, RecordCount
```

---
id: win-ps-get-localuser-wachtwoord-verloop-client
title: Lokale gebruikersaccounts, wachtwoordleeftijd en PasswordNeverExpires controleren
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer lokale gebruikersaccounts, wachtwoordleeftijd, PasswordExpires en het lokale wachtwoordbeleid op standalone Windows-clients met PowerShell.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Beveiliging]
tags: [get-localuser, set-localuser, lokale-accounts, wachtwoordleeftijd, passwordneverexpires, net-accounts, standalone-client, beveiliging]
wp: [B1-K1-W3, P2-K2-W1]
related: [lokale-gebruikers-groepen, win-ps-get-acl-icacls-verschil-client, win-ps-windows-defender-scan-planning-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op standalone Windows 10- en 11-werkstations (buiten Active Directory of Entra ID) vormen lokale gebruikersaccounts een bekend beveiligingsrisico wanneer wachtwoorden nooit verlopen, oude beheeraccounts ingeschakeld blijven of accounts jarenlang niet zijn gebruikt. Met `Get-LocalUser`, `Get-LocalGroupMember` en `net accounts` controleer je binnen enkele seconden de status, wachtwoordleeftijd en verloopinstellingen van alle lokale accounts.

## Belangrijkste eigenschappen en cmdlets

Let op een veelvoorkomend detail: `Get-LocalUser` toont geen eigenschap met de naam `PasswordNeverExpires`. In plaats daarvan kijk je naar `PasswordExpires`: wanneer die waarde leeg (`$null`) is, verloopt het wachtwoord nooit.

| Onderdeel | Cmdlet / Tool | Functie |
| --- | --- | --- |
| `Enabled` | `Get-LocalUser` | Geeft aan of het lokale account actief (`True`) of uitgeschakeld (`False`) is |
| `PasswordLastSet` | `Get-LocalUser` | Datum en tijd waarop het wachtwoord voor het laatst is gewijzigd |
| `PasswordExpires` | `Get-LocalUser` | Verloopdatum van het wachtwoord; `$null` betekent dat het wachtwoord nooit verloopt |
| `LastLogon` | `Get-LocalUser` | Laatste aanmeldtijdstip op het werkstation |
| `-PasswordNeverExpires` | `Set-LocalUser` | Schakelt wachtwoordverloop in (`$false`) of uit (`$true`) op een account |
| `net accounts` | Windows CLI | Toont de lokale maximale/minimale wachtwoordleeftijd en vergrendelingsdrempel |

## Stappenplan en commando's

Maak eerst een volledig rapport van alle lokale gebruikers met berekende wachtwoordleeftijd in dagen en een duidelijke indicatie voor `PasswordNeverExpires`.

```powershell safe
# Overzicht van alle lokale accounts met wachtwoordleeftijd en verloopstatus
Get-LocalUser | ForEach-Object {
    $leeftijdDagen = if ($_.PasswordLastSet) {
        [math]::Floor(((Get-Date) - $_.PasswordLastSet).TotalDays)
    } else {
        $null
    }
    [PSCustomObject]@{
        Naam                 = $_.Name
        Actief               = $_.Enabled
        LaatsteAanmelding    = $_.LastLogon
        WachtwoordLeeftijd   = $leeftijdDagen
        PasswordNeverExpires = ($null -eq $_.PasswordExpires)
        VerlooptOp           = $_.PasswordExpires
    }
} | Format-Table -AutoSize
```

Controleer vervolgens wie lid is van de lokale `Administrators`-groep en wat het huidige lokale wachtwoordbeleid op de pc is.

```powershell safe
# Leden van de lokale Administrators-groep controleren
Get-LocalGroupMember -Group "Administrators" | Format-Table Name, ObjectClass, PrincipalSource -AutoSize

# Lokaal wachtwoord- en vergrendelingsbeleid uitlezen
net accounts
```

Als een lokaal account ten onrechte op *wachtwoord verloopt nooit* staat, of als een oud account moet worden uitgeschakeld, pas je dat als administrator aan.

```powershell change admin
# Wachtwoordverloop inschakelen voor een lokaal account (volgt beleid uit net accounts)
Set-LocalUser -Name "balie-gebruiker" -PasswordNeverExpires $false

# Ongebruikt oud lokaal account uitschakelen
Disable-LocalUser -Name "oud-beheer"
```

## Voorbeeld

Hieronder zie je de uitvoer van het lokale accountoverzicht op een standalone Windows 11-werkstation.

```text output
Naam               Actief LaatsteAanmelding   WachtwoordLeeftijd PasswordNeverExpires VerlooptOp
----               ------ -----------------   ------------------ -------------------- ----------
Administrator       False                                                         True
balie-gebruiker      True 14-12-2026 08:30:12                245                 True
DefaultAccount      False                                                         True
Guest               False                                                         True
lokaal-beheer        True 10-12-2026 16:05:44                 38                False 25-01-2027 16:05:44
```

In dit voorbeeld is `balie-gebruiker` actief met een wachtwoord van 245 dagen oud en `PasswordNeverExpires = True`. Dat account moet worden bijgesteld volgens het beveiligingsbeleid.

## Veelvoorkomende fouten

- **Zoeken naar `$_.PasswordNeverExpires` op `Get-LocalUser`**: deze eigenschap bestaat niet op het object dat `Get-LocalUser` teruggeeft. Controleer altijd of `$_.PasswordExpires -eq $null`.
- **`Set-LocalUser -PasswordNeverExpires $false` geeft nog steeds geen verloopdatum**: controleer met `net accounts` of `Maximum password age` op `Unlimited` staat. Zonder maximale wachtwoordleeftijd blijft `PasswordExpires` leeg.
- **Taalafhankelijke groepsnaam bij `Get-LocalGroupMember`**: op Nederlandstalige Windows-installaties kan een ingebouwde groep een andere naam hebben (al blijft `Administrators` meestal Engels; voor `Users` is dat soms `Gebruikers`). Gebruik bij twijfel de vaste SID `S-1-5-32-544` via `Get-LocalGroup -SID "S-1-5-32-544"`.
- **Het enige lokale administratoraccount uitschakelen**: controleer altijd eerst of er een tweede werkend beheeraccount of LAPS-account actief is voordat je `Disable-LocalUser` uitvoert.

## Controle achteraf

Verifieer na het aanpassen van het account of de verloopdatum nu actief is en of het ongebruikte account echt is uitgeschakeld.

```powershell safe
Get-LocalUser -Name "balie-gebruiker", "oud-beheer" -ErrorAction SilentlyContinue |
    Select-Object Name, Enabled, PasswordLastSet, PasswordExpires
```

---
id: win-ps-get-printerdriver-poort-client-beheer
title: Lokale en netwerkprinterdrivers en TCP/IP-poorten opruimen en testen met PowerShell
category: windows
subcategory: Windows 11 Beheer
description: Inventariseer, test en ruim overbodige printerwachtrijen, TCP/IP-printerpoorten en vastgelopen printerdrivers op Windows-clients op met de PrintManagement-module.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, PrintManagement]
tags: [get-printer, get-printerdriver, get-printerport, print-spooler, tcp-ip-poort, printerbeheer, poort-9100, powershell]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-printerbeheer-powershell, windows-powershell-test-netconnection-client-diagnose, win-ps-get-netroute-netneighbor-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Oude printerdrivers, dubbele WSD-poorten en vastgelopen afdruktaken zijn een veelvoorkomende oorzaak van printstoringen en spooler-crashes op Windows 10 en 11. Via de grafische instellingen blijven verouderde drivers en TCP/IP-poorten vaak achter nadat een printer is verwijderd. Met de ingebouwde PowerShell-module `PrintManagement` controleer je de netwerkverbinding naar de printer, inspecteer je wachtrijen en ruim je ongebruikte poorten en drivers schoon op.

## Belangrijkste cmdlets in PrintManagement

De onderstaande cmdlets vormen de vaste volgorde voor diagnose en opschoning: eerst afdruktaken en printer, daarna poort en driver.

| Cmdlet | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Get-Printer` | Toont geïnstalleerde printers, status, driver en gebruikte poort | Snel zien of een printer via WSD of een vaste TCP/IP-poort werkt |
| `Get-PrinterPort` | Toont alle lokale en Standard TCP/IP-poorten met IP-adres | Opsporen van dubbele of verouderde IP-poorten |
| `Get-PrinterDriver` | Toont alle geïnstalleerde printerdrivers op de client | Verouderde of conflicterende drivers identificeren |
| `Get-PrintJob` / `Remove-PrintJob` | Bekijkt en verwijdert vastgelopen afdruktaken | Voorkomt dat een printer geblokkeerd blijft staan |
| `Remove-Printer` / `Remove-PrinterPort` / `Remove-PrinterDriver` | Verwijdert printer, poort of driver in de juiste volgorde | Schoon opruimen zonder achterblijvende restanten |
| `Test-NetConnection -Port 9100` | Test of de netwerkprinter bereikbaar is op RAW-poort 9100 | Netwerkprobleem scheiden van driver- of spoolerprobleem |

## Stappenplan en commando's

Inventariseer eerst alle printers, gekoppelde poorten en eventuele vastgelopen afdruktaken, en test of de netwerkprinter zelf op TCP-poort 9100 bereikbaar is.

```powershell safe
# Alle printers met driver, poort en status tonen
Get-Printer | Format-Table Name, DriverName, PortName, PrinterStatus, Shared -AutoSize

# Alle TCP/IP-printerpoorten controleren
Get-PrinterPort | Where-Object { $_.PrinterHostAddress } |
    Format-Table Name, PrinterHostAddress, PortNumber, Description -AutoSize

# Bereikbaarheid van een netwerkprinter op poort 9100 testen
Test-NetConnection -ComputerName "192.168.10.50" -Port 9100 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

Wanneer een printer opnieuw moet worden geïnstalleerd of opgeruimd, verwijder je eerst eventuele openstaande taken, daarna de printer, herstart je de `Spooler`-service zodat vergrendelde driverbestanden vrijkomen, en verwijder je vervolgens de ongebruikte poort en driver.

```powershell change admin
# 1. Openstaande afdruktaken van de oude printer verwijderen
Get-PrintJob -PrinterName "HP-Receptie-Oud" -ErrorAction SilentlyContinue | Remove-PrintJob

# 2. Oude printer verwijderen en Print Spooler herstarten
Remove-Printer -Name "HP-Receptie-Oud"
Restart-Service -Name "Spooler" -Force

# 3. Nu ongebruikte TCP/IP-poort en oude driver opruimen
Remove-PrinterPort -Name "IP_192.168.10.50"
Remove-PrinterDriver -Name "HP Universal Printing PCL 6"
```

Moet je daarna een stabiele Standard TCP/IP-poort aanmaken (in plaats van een instabiele WSD-poort), dan doe je dat rechtstreeks met `Add-PrinterPort`.

```powershell change admin
# Nieuwe Standard TCP/IP-poort op poort 9100 aanmaken
Add-PrinterPort -Name "IP_192.168.10.51" -PrinterHostAddress "192.168.10.51" -PortNumber 9100
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-Printer` en `Get-PrinterPort` bij het opsporen van een printer die op een oude WSD-poort staat.

```text output
Name                 DriverName                   PortName                             PrinterStatus Shared
----                 ----------                   --------                             ------------- ------
HP-Receptie-Oud      HP Universal Printing PCL 6  WSD-8a4f2c11-90b3-4e1a-8c21-12ab34cd Offline       False
Ricoh-Kantoor-2eVerd RICOH PCL6 UniversalDriver   IP_192.168.10.51                     Normal        False

Name             PrinterHostAddress PortNumber Description
----             ------------------ ---------- -----------
IP_192.168.10.50 192.168.10.50            9100 Standard TCP/IP Port
IP_192.168.10.51 192.168.10.51            9100 Standard TCP/IP Port
```

De printer `HP-Receptie-Oud` gebruikt een WSD-poort en staat `Offline`, terwijl de Ricoh op een vaste `Standard TCP/IP Port` probleemloos op `Normal` staat.

## Veelvoorkomende fouten

- **`The specified printer driver is currently in use`**: de Print Spooler houdt de driver-DLL vaak nog vast nadat je `Remove-Printer` hebt gedraaid. Herstart altijd eerst `Restart-Service Spooler -Force` en controleer of geen andere printer dezelfde driver gebruikt.
- **Poort proberen te verwijderen terwijl een andere wachtrij die nog gebruikt**: controleer vooraf met `Get-Printer | Where-Object PortName -eq "IP_192.168.10.50"` of de poort echt vrij is.
- **WSD-poorten laten staan na een IP-wijziging van de printer**: WSD-poorten raken regelmatig de verbinding kwijt in zakelijke VLAN's. Vervang ze door een vaste Standard TCP/IP-poort op basis van een DHCP-reservering.
- **Geen netwerktest op poort 9100 uitvoeren**: als `TcpTestSucceeded` op `False` staat, ligt de oorzaak bij de printer, firewall of het netwerk en lost het herinstalleren van de driver niets op.

## Controle achteraf

Controleer na het opruimen of de oude driver en poort verdwenen zijn en of de `Spooler`-service actief draait.

```powershell safe
Get-Service -Name "Spooler" | Select-Object Name, Status
Get-Printer | Format-Table Name, PortName, PrinterStatus -AutoSize
Get-PrinterDriver | Select-Object Name, MajorVersion, PrinterEnvironment
```

---
id: win-ps-windows-defender-scan-planning-client
title: Microsoft Defender-scans starten en uitsluitingen controleren met PowerShell
category: windows
subcategory: Beveiliging en Endpoint
description: Start snelle, volledige of aangepaste Microsoft Defender-scans, werk definities bij en controleer uitsluitingen en planning met PowerShell.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Microsoft Defender]
tags: [start-mpscan, get-mppreference, get-mpcomputerstatus, microsoft-defender, antivirus, uitsluitingen, malware-scan, beveiliging]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, win-ps-get-hotfix-installed-updates-wmi, win-ps-get-localuser-wachtwoord-verloop-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je vermoedt dat een Windows-werkstation besmet is, of tijdens een periodieke beveiligingscontrole, wil je snel de virusdefinities kunnen bijwerken, een scan starten en controleren of er verdachte uitsluitingen (`Exclusions`) zijn toegevoegd. Via de `Defender`-module in PowerShell voer je al deze controles uit zonder door de grafische interface van Windows-beveiliging te hoeven klikken.

## Belangrijkste Defender-cmdlets en parameters

Onderstaande cmdlets dekken de dagelijkse scan-, audit- en configuratietaken op Windows 10- en 11-clients.

| Cmdlet | Parameter / Eigenschap | Functie |
| --- | --- | --- |
| `Update-MpSignature` | (standaard) | Haalt direct de nieuwste malware-definities op |
| `Start-MpScan` | `-ScanType QuickScan \| FullScan \| CustomScan` | Start een snelle, volledige of gerichte mapscan (`-ScanPath`) |
| `Get-MpComputerStatus` | `QuickScanEndTime`, `AntivirusSignatureAge` | Toont status van realtime-beveiliging, definities en laatste scans |
| `Get-MpPreference` | `ExclusionPath`, `ExclusionProcess`, `ExclusionExtension` | Toont alle geconfigureerde uitsluitingen en scanplanning |
| `Get-MpThreatDetection` | `ThreatID`, `InitialDetectionTime`, `Resources` | Toont recent gedetecteerde dreigingen en getroffen paden |
| `Set-MpPreference` | `-ScanScheduleDay`, `-ScanScheduleTime` | Stelt het tijdstip en de dag van geplande scans in |

## Stappenplan en commando's

Controleer eerst de actuele beveiligingsstatus, de leeftijd van de definities en of er ongewenste uitsluitingen op paden, processen of extensies aanwezig zijn.

```powershell safe
# Beveiligingsstatus, leeftijd van definities en laatste scantijden opvragen
Get-MpComputerStatus | Select-Object `
    RealTimeProtectionEnabled,
    AntivirusSignatureVersion,
    AntivirusSignatureAge,
    QuickScanEndTime,
    FullScanEndTime

# Alle huidige uitsluitingen en de scanplanning controleren
Get-MpPreference | Select-Object `
    ExclusionPath,
    ExclusionProcess,
    ExclusionExtension,
    ScanParameters,
    ScanScheduleDay,
    ScanScheduleTime
```

Werk daarna de definities bij en start een snelle scan of een gerichte scan op bijvoorbeeld de map `Downloads` van een gebruiker.

```powershell change admin
# Virusdefinities direct bijwerken
Update-MpSignature

# Snelle systeemscan starten
Start-MpScan -ScanType QuickScan

# Gerichte scan op een verdachte map uitvoeren
Start-MpScan -ScanType CustomScan -ScanPath "C:\Users\j.bakker\Downloads"
```

Wil je een vaste dagelijkse snelle scan plannen (bijvoorbeeld elke dag om 12:30 uur, waarbij `ScanScheduleDay 0` staat voor elke dag en `ScanParameters 1` voor QuickScan), dan stel je dit in met `Set-MpPreference`.

```powershell change admin
# Dagelijkse snelle scan om 12:30 uur instellen
Set-MpPreference -ScanParameters 1 -ScanScheduleDay 0 -ScanScheduleTime (New-TimeSpan -Hours 12 -Minutes 30)
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-MpComputerStatus` en een controle van de uitsluitingen op een gezond beheerd werkstation.

```text output
RealTimeProtectionEnabled : True
AntivirusSignatureVersion : 1.421.812.0
AntivirusSignatureAge     : 0
QuickScanEndTime          : 15-12-2026 09:12:44
FullScanEndTime           : 08-12-2026 19:45:10

ExclusionPath      : {C:\ProgramData\Boekhouding\Temp}
ExclusionProcess   :
ExclusionExtension :
```

De definities zijn up-to-date (`AntivirusSignatureAge : 0`) en er is slechts één bekende, zakelijk gedocumenteerde mapuitsluiting aanwezig.

## Veelvoorkomende fouten

- **`ExclusionPath` lijkt leeg zonder administratorrechten**: op moderne Windows 10/11-versies verbergt Windows de inhoud van `ExclusionPath`, `ExclusionProcess` en `ExclusionExtension` voor standaardgebruikers. Draai `Get-MpPreference` altijd in een verhoogde PowerShell-sessie.
- **Wijzigingen met `Set-MpPreference` worden geblokkeerd door Tamper Protection of Intune**: op zakelijk beheerde endpoints overschrijft Intune/GPO lokale aanpassingen of blokkeert Manipulatiebeveiliging (Tamper Protection) lokale wijzigingen. Pas beleid daar centraal aan.
- **Brede uitsluitingen zoals `C:\` of `*.exe` laten staan**: aanvallers misbruiken te ruime uitsluitingen om malware ongezien te laten draaien. Controleer en verwijder onnodige uitsluitingen direct met `Remove-MpPreference`.
- **`FullScan` starten tijdens kantooruren op een laptop met volle schijf**: een volledige scan kan de CPU en schijf zwaar belasten. Gebruik overdag bij voorkeur `QuickScan` of `CustomScan` op de verdachte map.

## Controle achteraf

Controleer na het afronden van de scan of er dreigingen zijn gedetecteerd en of de nieuwe `QuickScanEndTime` is bijgewerkt.

```powershell safe
# Recent gedetecteerde dreigingen en laatste scantijd controleren
Get-MpThreatDetection | Select-Object -First 10 InitialDetectionTime, ActionSuccess, Resources
Get-MpComputerStatus | Select-Object QuickScanEndTime, FullScanEndTime, AntivirusSignatureAge
```
