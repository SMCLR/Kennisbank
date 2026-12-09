---
id: wsrv-rras-ikev2-sstp-vpn-certificaten
title: Windows Server RRAS VPN met IKEv2 en SSTP: certificaatvereisten en protocolkeuze
category: windows-server
subcategory: Netwerkdiensten
description: Configureer IKEv2- en SSTP-VPN op Windows Server RRAS met de juiste TLS- en computer-certificaten en kies het passende protocol per scenario.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, RRAS, VPN, PKI, IKEv2, SSTP]
tags: [rras, vpn, ikev2, sstp, certificaten, pki, remoteaccess, ipsec, tls, windows server]
wp: [P2-K1-W1, P2-K1-W2]
related: [rras-vpn-server-concept-windows, always-on-vpn-directaccess-concept, wsrv-rras-nat-lan-routing-testlab, wsrv-nps-accounting-sql-logbestanden]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je externe gebruikers via Windows Server Routing and Remote Access (RRAS) veilig toegang geeft tot het bedrijfsnetwerk, vormen IKEv2 en SSTP de twee modernste ingebouwde VPN-protocollen. Beide vertrouwen sterk op een correct ingerichte Public Key Infrastructure (PKI), omdat zowel de VPN-server als optioneel de client zich met X.509-certificaten identificeert.

Een verkeerd gekozen protocol of een certificaat met ontbrekende Subject Alternative Name (SAN) of onbereikbare Certificate Revocation List (CRL) leidt direct tot verbindingsfouten bij thuiswerkers. Door vooraf de protocolkeuze en certificaatvereisten strak vast te leggen, voorkom je firewallproblemen en certificeringsfouten.

| Kenmerk | IKEv2 (IPsec) | SSTP (TLS) |
| --- | --- | --- |
| Transportpoorten | UDP 500, UDP 4500 (NAT-T), ESP (IP-proto 50) | TCP 443 (HTTPS) |
| Netwerkwissel (MOBIKE) | Ja, herstelt automatisch bij wissel wifi/4G | Nee, sessie valt weg bij IP-wissel |
| Firewall-vriendelijkheid | Gemiddeld (UDP 500/4500 vaak geblokkeerd op gastnetwerken) | Zeer hoog (passeert vrijwel elke HTTPS-firewall) |
| Servercertificaat EKU | Server Authentication (`1.3.6.1.5.5.7.3.1`) | Server Authentication (`1.3.6.1.5.5.7.3.1`) |
| CRL-controle door client | Aanbevolen via HTTP-CDP | Strikt vereist; zonder bereikbare CRL faalt verbinding |

In de praktijk wordt IKEv2 gebruikt als primair protocol vanwege de hoge doorvoersnelheid en MOBIKE-ondersteuning, met SSTP als terugvaloptie op poort 443 voor restrictieve netwerken.

## Stappenplan

Controleer eerst welke certificaten met een privésleutel aanwezig zijn in de lokale computer-store en of het gewenste certificaat de externe VPN-FQDN in de SAN-lijst bevat.

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.HasPrivateKey -eq $true } |
    Select-Object Subject, Thumbprint, NotAfter, @{Name='DNSNames';Expression={$_.DnsNameList.Unicode -join ', '}}
```

Installeer indien nodig de rol `DirectAccess-VPN` en `Routing`, en controleer de huidige RRAS- en VPN-configuratie.

```powershell change admin
Install-WindowsFeature -Name DirectAccess-VPN, Routing -IncludeManagementTools
Get-RemoteAccess
Get-VpnServerConfiguration
```

Bind het juiste servercertificaat aan zowel SSTP (`Set-RemoteAccess`) als IKEv2 (`Set-VpnAuthProtocol`) en dwing versleuteling af. Herstart daarna de RemoteAccess-service zodat de nieuwe TLS- en IPsec-bindingen actief worden.

```powershell change admin
$cert = Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.DnsNameList.Unicode -contains "vpn.contoso.com" } |
    Sort-Object NotAfter -Descending |
    Select-Object -First 1

# Certificaat binden voor SSTP (HTTPS poort 443)
Set-RemoteAccess -SslCertificate $cert

# Certificaat en authenticatie configureren voor IKEv2
Set-VpnAuthProtocol -UserAuthProtocolAccepted EAP, Certificate -CertificateAdvertised $cert
Set-VpnServerIPsecConfiguration -EncryptionType Required

Restart-Service -Name RemoteAccess
```

## Voorbeeld

Onderstaande uitvoer op `SRV-VPN01.contoso.local` toont de controle van het certificaat en de actieve SSTP- en IKEv2-configuratie.

```text output
PS C:\> Get-ChildItem Cert:\LocalMachine\My | Select-Object Subject, Thumbprint, NotAfter

Subject                 Thumbprint                               NotAfter
-------                 ----------                               --------
CN=vpn.contoso.com      8F3A19C04E7B21D9A55601B8E2C47109D33F4A12 15-11-2027 14:22:10

PS C:\> Get-VpnAuthProtocol | Format-List UserAuthProtocolAccepted, CertificateAdvertised

UserAuthProtocolAccepted : {EAP, Certificate}
CertificateAdvertised    : [Subject]
                             CN=vpn.contoso.com
                           [Thumbprint]
                             8F3A19C04E7B21D9A55601B8E2C47109D33F4A12
```

## Veelvoorkomende fouten

- **SSTP-fout `0x80092013` (revocation function unable to check revocation):** De externe client kan het HTTP-adres van de Certificate Revocation List (CRL) niet bereiken. Publiceer de CDP-URL extern op een bereikbare webserver of gebruik een publiek vertrouwd TLS-certificaat voor SSTP.
- **IKEv2-fout `13801` (IKE authentication credentials are unacceptable):** De externe DNS-naam waarmee de client verbindt ontbreekt in de Subject Alternative Name (SAN) van het servercertificaat, of de client vertrouwt de uitgevende Root CA niet.
- **Poortconflict op TCP 443 bij SSTP:** IIS of een andere reverse proxy luistert al op hetzelfde IP-adres op poort 443. Gebruik een dedicated IP-adres voor SSTP of controleer bindingen met `netsh http show sslcert`.
- **Vergeten privésleutel bij certificaatimport:** Wanneer een `.cer`-bestand in plaats van een `.pfx`-bestand is geïmporteerd, mislukt `Set-RemoteAccess -SslCertificate`.

## Controle achteraf

Verifieer de actieve HTTP-SSL-binding voor SSTP, de status van de RemoteAccess-service en eventuele actieve VPN-sessies.

```powershell safe
Get-Service -Name RemoteAccess | Select-Object Name, Status, StartType
Get-VpnAuthProtocol
Get-RemoteAccessConnectionStatistics
```

```cmd safe
netsh http show sslcert
```

Controleer in de uitvoer dat de service `RemoteAccess` de status `Running` heeft, dat `CertificateAdvertised` het verwachte certificaat toont en dat `netsh http show sslcert` de juiste thumbprint voor poort `443` vermeldt.
---
id: wsrv-rras-nat-lan-routing-testlab
title: Windows Server RRAS inrichten als NAT- en LAN-router in een gesegmenteerde labomgeving
category: windows-server
subcategory: Netwerkdiensten
description: Configureer een Windows Server met twee netwerkinterfaces als NAT- en LAN-router met RRAS voor gescheiden test- en labsubnetten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, RRAS, NAT, Netwerkbeheer]
tags: [rras, nat, lan routing, router, subnet, netsh, testlab, forwarding, routing, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [rras-vpn-server-concept-windows, wsrv-rras-ikev2-sstp-vpn-certificaten, dhcp-scope-beheren, wsrv-qos-policy-gpo-netqos]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een gesegmenteerde test- of labomgeving wil je interne servernetwerken isoleren van het productienetwerk, terwijl testmachines wel gecontroleerd updates kunnen ophalen of tussen interne VLAN's kunnen routeren. Met de Windows Server-rol Routing and Remote Access (RRAS) richt je een server met meerdere netwerkadapters snel in als softwarematige LAN-router en NAT-gateway.

LAN Routing stuurt IP-pakketten zonder adresvertaling door tussen interne subnetten op basis van de routeringstabel. Network Address Translation (NAT) vertaalt privé-IP-adressen van het interne labnetwerk naar het externe IP-adres van de WAN-interface, zodat het bovenliggende netwerk geen statische retourroutes hoeft te kennen.

| Component | Functie op RRAS-router | Voorbeeldinterface | Typische instelling |
| --- | --- | --- | --- |
| WAN-interface | Verbinding met extern netwerk / internet | `WAN-External` | DHCP of statisch IP met default gateway |
| LAN-interface | Default gateway voor interne labservers | `LAN-Internal` | Statisch IP (bijv. `10.20.0.1/24`), geen gateway |
| NAT-modus `full` | Voert uitgaande adresvertaling uit | `WAN-External` | Vereist op externe interface |
| NAT-modus `private` | Interne kant van NAT-vertaling | `LAN-Internal` | Vereist op interne interface |

Configureer op de interne netwerkinterface nooit een default gateway; alleen de externe interface mag een standaardroute (`0.0.0.0/0`) bezitten om asymmetrische routering te voorkomen.

## Stappenplan

Controleer eerst de namen en IP-configuratie van de aanwezige netwerkadapters op de toekomstige RRAS-router.

```powershell safe
Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed
Get-NetIPAddress -AddressFamily IPv4 | Format-Table InterfaceAlias, IPAddress, PrefixLength
Get-NetRoute -AddressFamily IPv4 -DestinationPrefix "0.0.0.0/0"
```

Installeer de RRAS-rol `Routing` inclusief beheertools en activeer de routeringsmodus `RoutingOnly` zonder VPN-componenten.

```powershell change admin
Install-WindowsFeature -Name Routing -IncludeManagementTools
Install-RemoteAccess -VpnType RoutingOnly
```

Configureer vervolgens IPv4 NAT via `netsh routing ip nat`, waarbij je de externe interface als `full` en de interne lab-interface als `private` toevoegt. Zorg ook dat IP-forwarding actief is.

```cmd admin
netsh routing ip nat install
netsh routing ip nat add interface "WAN-External" full
netsh routing ip nat add interface "LAN-Internal" private
```

```powershell change admin
Set-NetIPInterface -InterfaceAlias "WAN-External" -Forwarding Enabled -AddressFamily IPv4
Set-NetIPInterface -InterfaceAlias "LAN-Internal" -Forwarding Enabled -AddressFamily IPv4
Restart-Service -Name RemoteAccess
```

## Voorbeeld

Onderstaande uitvoer op router `SRV-RTR01` laat de actieve NAT-interfaces en de forwarding-status zien na configuratie.

```text output
C:\> netsh routing ip nat show interface

NAT WAN-External Configuration
---------------------------
Mode              : Address and Port Translation

NAT LAN-Internal Configuration
---------------------------
Mode              : Private Interface

PS C:\> Get-NetIPInterface -AddressFamily IPv4 | Select-Object InterfaceAlias, Forwarding

InterfaceAlias Forwarding
-------------- ----------
WAN-External      Enabled
LAN-Internal      Enabled
```

## Veelvoorkomende fouten

- **Default gateway op beide netwerkadapters:** Wanneer zowel `WAN-External` als `LAN-Internal` een default gateway heeft, kiest Windows soms het verkeerde pad en werkt NAT onbetrouwbaar. Verwijder de gateway van interne interfaces.
- **Windows Firewall blokkeert ICMP of labverkeer:** Standaard blokkeert het openbare firewallprofiel ping-verkeer. Controleer het actieve netwerkprofiel met `Get-NetConnectionProfile` en sta noodzakelijke ICMP- of testpoorten toe.
- **Interne clients gebruiken niet de RRAS-server als gateway:** Labmachines op `10.20.0.0/24` moeten `10.20.0.1` als default gateway en een bereikbare DNS-server geconfigureerd hebben.
- **RRAS-service staat op Disabled na rolinstallatie:** Als `Install-RemoteAccess -VpnType RoutingOnly` niet is uitgevoerd, blijft de service `RemoteAccess` op `Disabled` staan en worden `netsh routing`-opdrachten geweigerd.

## Controle achteraf

Controleer de NAT-statistieken, de routeringstabel en test vanaf een interne labmachine de bereikbaarheid van een extern doel.

```cmd safe
netsh routing ip nat show global
netsh routing ip nat show interface
```

```powershell safe
Get-NetRoute -AddressFamily IPv4 | Format-Table DestinationPrefix, NextHop, InterfaceAlias, RouteMetric
Test-NetConnection -ComputerName 10.20.0.10 -TraceRoute
```

Verifieer dat `WAN-External` in de uitvoer staat als `Address and Port Translation`, dat `LAN-Internal` als `Private Interface` is gemarkeerd en dat een client achter `LAN-Internal` via `SRV-RTR01` uitgaande verbindingen kan opbouwen.
---
id: wsrv-nps-accounting-sql-logbestanden
title: NPS RADIUS Accounting configureren naar tekstbestanden en SQL Server
category: windows-server
subcategory: Netwerkdiensten
description: Richt RADIUS Accounting op Network Policy Server in voor lokale logbestanden en SQL Server-rapportage en controleer authenticatiegebeurtenissen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, NPS, RADIUS, SQL Server]
tags: [nps, radius, accounting, sql server, logbestanden, dts, ias, audit, eventlog, windows server]
wp: [P2-K1-W2, P2-K2-W1]
related: [nps-radius-basis-windows, windows-server-nps-8021x-radius-policies, wsrv-nps-backup-sync-meerdere-servers, wsrv-rras-ikev2-sstp-vpn-certificaten]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Network Policy Server (NPS) verzorgt als RADIUS-server niet alleen authenticatie en autorisatie voor VPN, wifi (802.1X) en switches, maar ook Accounting. Met RADIUS Accounting leg je nauwkeurig vast welke gebruiker of machine wanneer heeft ingelogd, welk IP-adres is toegewezen, hoeveel data is verzonden en waarom een sessie is geweigerd.

NPS ondersteunt twee opslagdoelen die je ook gecombineerd kunt inzetten: lokale tekstlogbestanden (in IAS- of DTS-compliant XML-formaat) en een Microsoft SQL Server-database. Tekstbestanden zijn snel en onafhankelijk van netwerkbeschikbaarheid, terwijl SQL Server centrale rapportage en langdurige retentie over meerdere NPS-servers mogelijk maakt.

| Opslagdoel | Formaat / Tabel | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| Lokale logbestanden (DTS) | XML-regels in `C:\Windows\System32\LogFiles\IN*.log` | Makkelijk in te lezen met SIEM of PowerShell | Schijfruimte en logrotatie beheren |
| Lokale logbestanden (IAS) | Kommagescheiden (CSV) tekstregels | Compact en lichtgewicht | Minder leesbaar zonder velddefinities |
| SQL Server Accounting | Database met tabel `accounting_data` en SP `report_event` | Centraal doorzoekbaar voor meerdere NPS-nodes | Vereist TCP 1433 en SQL-rechten voor NPS-account |
| Windows Security Event Log | Event ID 6272, 6273, 6274, 6278 | Direct zichtbaar in Event Viewer en monitoring | Moet geactiveerd zijn via `auditpol` |

Door SQL Server te combineren met lokale tekstlogbestanden als failover blijft accounting beschikbaar wanneer de databaseserver tijdelijk in onderhoud is.

## Stappenplan

Controleer eerst of de NPS-service (`IAS`) draait, of de SQL Server bereikbaar is op poort 1433 en of de lokale logmap voldoende vrije schijfruimte heeft.

```powershell safe
Get-Service -Name IAS | Select-Object Name, Status, StartType
Test-NetConnection -ComputerName "SRV-SQL01.contoso.local" -Port 1433
Get-Volume -DriveLetter C | Select-Object DriveLetter, SizeRemaining, Size
```

Activeer geavanceerde auditing voor Network Policy Server zodat geslaagde en geweigerde RADIUS-aanvragen ook in het Windows Security-logboek worden geregistreerd.

```cmd admin
auditpol /set /subcategory:"Network Policy Server" /success:enable /failure:enable
auditpol /get /subcategory:"Network Policy Server"
```

Open daarna de NPS-console (`nps.msc`), navigeer naar **Accounting** en kies **Configure Accounting**:
1. Selecteer **Log to a text file and a SQL Server database** (voor failover naar tekstbestanden bij SQL-storing).
2. Configureer de SQL-verbinding via **Data Link Properties** naar `SRV-SQL01.contoso.local` met Windows Integrated Security (zorg dat het computeraccount `CONTOSO\SRV-NPS01$` rechten heeft op de doeldatabase) en klik op **Configure** om de NPS-tabellen automatisch te laten aanmaken.
3. Kies bij tekstbestanden het formaat **DTS Compliant**, map `C:\Windows\System32\LogFiles`, en stel automatische logrotatie in (bijvoorbeeld dagelijks of bij 100 MB).
4. Vink optioneel **If logging fails, discard connection requests** alleen aan als strikte compliance dit vereist.

Inspecteer na configuratie de gegenereerde DTS-logbestanden en Security-gebeurtenissen met PowerShell.

```powershell safe
Get-ChildItem -Path "C:\Windows\System32\LogFiles" -Filter "IN*.log" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 5 Name, Length, LastWriteTime

Get-WinEvent -FilterHashtable @{LogName='Security'; Id=6272,6273} -MaxEvents 10 |
    Select-Object TimeCreated, Id, Message
```

## Voorbeeld

Onderstaande uitvoer op `SRV-NPS01.contoso.local` toont de verificatie van het auditbeleid, de aangemaakte DTS-logbestanden en een goedgekeurde RADIUS-sessie.

```text output
C:\> auditpol /get /subcategory:"Network Policy Server"
System audit policy
Category/Subcategory                      Setting
Logon/Logoff
  Network Policy Server                   Success and Failure

PS C:\> Get-ChildItem "C:\Windows\System32\LogFiles\IN*.log" | Select-Object Name, Length, LastWriteTime

Name          Length LastWriteTime
----          ------ -------------
IN261209.log  482190 9-12-2026 15:42:18
IN261208.log 1945210 8-12-2026 23:59:54
```

## Veelvoorkomende fouten

- **Authenticatie geweigerd bij SQL-storing:** Wanneer de optie *Discard connection requests if logging fails* aanstaat en SQL Server onbereikbaar is zonder tekstbestand-failover, weigert NPS alle VPN- en wifi-aanmeldingen.
- **Ontbrekende SQL-rechten voor het NPS-computeraccount:** De NPS-service draait standaard onder `Network Service` en meldt zich bij een externe SQL Server aan als `DOMEIN\SERVERNAAM$`. Geef dit computeraccount `db_owner` (tijdens setup) of uitvoeringsrechten op `report_event`.
- **Volgelopen `C:\`-schijf door onbeperkte logretentie:** Zonder periodieke archivering of verwijdering van oude `IN*.log`-bestanden loopt de systeemschijf vol. Plan een opruimtaak voor logbestanden ouder dan het retentiebeleid.
- **Geen events 6272/6273 in Security Log:** NPS-auditing is standaard soms uitgeschakeld of wordt overschreven door een GPO voor *Advanced Audit Policy Configuration*.

## Controle achteraf

Controleer of zowel nieuwe logregels in `C:\Windows\System32\LogFiles` worden weggeschreven als dat de NPS-configuratie foutloos kan worden uitgelezen.

```powershell safe
Get-ChildItem -Path "C:\Windows\System32\LogFiles\IN*.log" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1 |
    Get-Content -Tail 3

Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='NPS'} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer in de uitvoer dat de laatste regels in het `IN*.log`-bestand recente tijdstempels bevatten en dat het System-logboek geen foutmeldingen toont over mislukte SQL-verbindingen of schijftoegang.
---
id: wsrv-nps-backup-sync-meerdere-servers
title: NPS-configuratie exporteren, importeren en synchroniseren tussen primaire en secundaire server
category: windows-server
subcategory: Netwerkdiensten
description: Maak betrouwbare back-ups van Network Policy Server en houd primaire en secundaire NPS-servers synchroon met Export-NpsConfiguration en Import-NpsConfiguration.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, NPS, RADIUS, High Availability]
tags: [nps, radius, backup, sync, export-npsconfiguration, import-npsconfiguration, high availability, redundantie, xml, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [nps-radius-basis-windows, windows-server-nps-8021x-radius-policies, wsrv-nps-accounting-sql-logbestanden, wsrv-rras-ikev2-sstp-vpn-certificaten]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Network Policy Server (NPS) beschikt niet over een ingebouwde replicatiedienst zoals Active Directory of DHCP Failover. Wanneer je voor hoge beschikbaarheid twee of meer NPS-servers inzet voor 802.1X-wifi, switches of VPN-toegang, moet je beleidsregels, RADIUS-clients en netwerkbeleid zelf consistent houden tussen de primaire en secundaire server.

Met de PowerShell-cmdlets `Export-NpsConfiguration` en `Import-NpsConfiguration` leg je de volledige NPS-configuratie vast in één XML-bestand. Daarmee beschik je direct over zowel een betrouwbare disaster-recovery-back-up als een herhaalbare methode om wijzigingen vanaf de primaire server naar alle secundaire nodes door te voeren.

| Methode | Exporteert Shared Secrets | Geschikt voor automatisering | Aandachtspunt |
| --- | --- | --- | --- |
| `Export-NpsConfiguration` | Ja (onversleuteld in XML) | Ja, native PowerShell | Beveilig back-upmap strikt met NTFS-ACL |
| `Import-NpsConfiguration` | Importeert volledige XML | Ja, native PowerShell | Overschrijft bestaande configuratie op doelserver |
| `netsh nps export ... exportPSK=YES` | Ja (indien `exportPSK=YES`) | Ja, batch/CMD | Zonder `exportPSK=YES` ontbreken RADIUS-geheimen |
| NPS Console (GUI) | Alleen na bevestiging | Nee, handmatig | Foutgevoelig bij frequente wijzigingen |

Omdat het geëxporteerde XML-bestand alle RADIUS shared secrets in leesbare vorm bevat, mag je dit bestand uitsluitend opslaan op een afgeschermde locatie met minimale NTFS-rechten en bij voorkeur versleutelde SMB-overdracht.

## Stappenplan

Controleer eerst op de primaire NPS-server (`SRV-NPS01`) de aanwezige RADIUS-clients en maak een beveiligde exportmap aan.

```powershell safe
Get-Service -Name IAS | Select-Object Name, Status
Get-NpsRadiusClient | Select-Object Name, Address, Enabled
```

Exporteer de volledige NPS-configuratie naar een tijdgestempeld XML-bestand voor archivering en naar een vast synchronisatiebestand.

```powershell change admin
$backupDir = "C:\Backups\NPS"
New-Item -Path $backupDir -ItemType Directory -Force | Out-Null

$datum = Get-Date -Format "yyyyMMdd-HHmm"
$archiefBestand = Join-Path $backupDir "nps-backup-$datum.xml"
$syncBestand = Join-Path $backupDir "nps-sync.xml"

Export-NpsConfiguration -Path $archiefBestand
Copy-Item -Path $archiefBestand -Destination $syncBestand -Force
```

Kopieer het synchronisatiebestand via een beveiligde beheerverbinding naar de secundaire NPS-server (`SRV-NPS02`) en importeer de configuratie via PowerShell Remoting.

```powershell change admin
$doelServer = "SRV-NPS02.contoso.local"
$doelPad = "C:\Backups\NPS\nps-sync.xml"

Invoke-Command -ComputerName $doelServer -ScriptBlock {
    New-Item -Path "C:\Backups\NPS" -ItemType Directory -Force | Out-Null
}

Copy-Item -Path "C:\Backups\NPS\nps-sync.xml" -Destination "\\$doelServer\C$\Backups\NPS\nps-sync.xml" -Force

Invoke-Command -ComputerName $doelServer -ScriptBlock {
    param($pad)
    Import-NpsConfiguration -Path $pad
    Restart-Service -Name IAS
} -ArgumentList $doelPad
```

## Voorbeeld

Onderstaande uitvoer toont de controle van het aantal RADIUS-clients na synchronisatie tussen `SRV-NPS01` en `SRV-NPS02`.

```text output
PS C:\> Export-NpsConfiguration -Path "C:\Backups\NPS\nps-sync.xml"

PS C:\> Invoke-Command -ComputerName SRV-NPS01, SRV-NPS02 -ScriptBlock {
    [PSCustomObject]@{
        Server        = $env:COMPUTERNAME
        ServiceStatus = (Get-Service IAS).Status
        RadiusClients = (Get-NpsRadiusClient).Count
    }
} | Format-Table -AutoSize

Server    ServiceStatus RadiusClients
------    ------------- -------------
SRV-NPS01       Running            14
SRV-NPS02       Running            14
```

## Veelvoorkomende fouten

- **Certificaat-thumbprint voor PEAP/EAP-TLS ontbreekt op secundaire server:** Een NPS-export bevat de verwijzing naar het EAP-certificaat van de primaire server. Als de secundaire server een eigen certificaat met andere thumbprint heeft, moet elke NPS-server een eigen geldig certificaat uit dezelfde CA-template bezitten en de EAP-instelling hierop aansluiten.
- **SQL Accounting-verbindingsreeks verwijst naar lokale SQL Express:** Als op de primaire server een lokale database wordt gebruikt, faalt accounting op de secundaire server na import. Gebruik voor multi-server NPS altijd een centrale SQL Server of lokale tekstbestanden.
- **Onbeveiligde XML-bestanden met RADIUS shared secrets:** Het laten rondslingeren van `nps-sync.xml` op een open netwerkshare geeft aanvallers toegang tot alle RADIUS-geheimen. Verwijder tijdelijke kopieën en beperk rechten tot `Administrators` en `SYSTEM`.
- **Secundaire NPS-server niet geregistreerd in Active Directory:** Vergeet niet op de secundaire server `netsh nps add registeredserver` uit te voeren zodat de server lid is van de groep `RAS and IAS Servers` en gebruikersattributen in AD mag lezen.

## Controle achteraf

Vergelijk de RADIUS-clients en de registratie in Active Directory op beide NPS-servers om te bevestigen dat de synchronisatie is geslaagd.

```powershell safe
Invoke-Command -ComputerName SRV-NPS01, SRV-NPS02 -ScriptBlock {
    Get-NpsRadiusClient | Sort-Object Name | Select-Object PSComputerName, Name, Address, Enabled
} | Format-Table -AutoSize
```

```cmd safe
netsh nps show registeredserver
```

Controleer dat beide servers identieke aantallen en namen van RADIUS-clients tonen en dat beide servers als geregistreerde NPS-server in het domein bekend zijn.
---
id: wsrv-ipam-dhcp-dns-beheer-delegatie
title: IPAM gebruiken voor centraal IP-beheer, DHCP-leases en DNS-zoneoverzicht
category: windows-server
subcategory: Netwerkdiensten
description: Provisioneer Windows Server IPAM met GPO-gebaseerde toegang, ontdek DHCP- en DNS-servers en delegeer beheer via IPAM-rollen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, IPAM, DHCP, DNS, Active Directory]
tags: [ipam, dhcp, dns, ip-beheer, delegatie, rbac, gpo, provisioning, subnet, windows server]
wp: [P2-K1-W1, P2-K2-W1]
related: [ipam-concept-windows-server, windows-server-ipam-ip-adresbeheer-concept, dhcp-scope-beheren, wsrv-wins-uitfaseren-netbios-uitschakelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In middelgrote en grote Windows-netwerken zijn IP-adressen, DHCP-scopes en DNS-zones vaak verspreid over meerdere domeincontrollers en DHCP-servers. Met IP Address Management (IPAM) op Windows Server breng je al deze gegevens samen in één centraal beheerplatform waarmee je adresruimte bewaakt, DHCP-leases opzoekt en DNS-zones inzichtelijk houdt.

IPAM werkt zonder agents op de beheerde servers: via drie automatisch aangemaakte Group Policy Objects (GPO's) krijgt de IPAM-server lees- en beheerrechten op de DHCP-, DNS- en DC/NPS-servers. Daarnaast biedt IPAM fijnmazige rolgebaseerde toegang (RBAC) zodat helpdeskmedewerkers of netwerkbeheerders uitsluitend inzien of wijzigen wat bij hun taak past.

| Lokale IPAM-groep | Beheerbereik | Typische doelgroep |
| --- | --- | --- |
| `IPAM Users` | Alleen-lezen overzicht van IP-blokken, DHCP en DNS | Servicedesk en monitoring |
| `IPAM ASM Administrators` | Beheren van IP-adresruimte en subnetten | Netwerkbeheerders |
| `IPAM MSM Administrators` | Beheren van ontdekte DHCP- en DNS-servers | Systeembeheerders |
| `IPAM IP Audit Administrators` | Inzien van IP-adrestracking en gebruikerscorrelatie | Security- en auditmedewerkers |
| `IPAM Administrators` | Volledig beheer over IPAM-configuratie en RBAC | Senior beheerders |

Installeer IPAM altijd op een dedicated domeinlidserver en nooit op een domeincontroller, omdat de rol conflicteert met DC-beveiligingsinstellingen.

## Stappenplan

Installeer de IPAM-serverrol op de dedicated beheerserver (`SRV-IPAM01`) en provisioneer de interne Windows Internal Database (WID) met GPO-gebaseerde toegangsconfiguratie.

```powershell change admin
Install-WindowsFeature -Name IPAM -IncludeManagementTools

Invoke-IpamServerProvisioning -ProvisioningMethod Automatic -GpoPrefix "IPAM" -Force
```

Maak daarna vanuit een sessie met Domain Admin-rechten de drie vereiste IPAM-GPO's aan in Active Directory. Vervang domeinnaam en FQDN door die van je eigen omgeving.

```powershell change admin
Invoke-IpamGpoProvisioning -Domain "contoso.local" `
    -GpoPrefixName "IPAM" `
    -IpamServerFqdn "SRV-IPAM01.contoso.local" `
    -DelegatedGpoUser "CONTOSO\Domain Admins"
```

Voer serverontdekking uit, markeer de gevonden DHCP- en DNS-servers als `Managed` en voeg beheerders toe aan de juiste lokale IPAM-beveiligingsgroep voor delegatie.

```powershell change admin
Add-IpamDiscoveryDomain -Name "contoso.local" -DiscoverDc $true -DiscoverDhcp $true -DiscoverDns $true
Invoke-IpamServerDiscovery

# Ontdekte server op Managed zetten (na voltooide discovery en GPO-toepassing)
Set-IpamServerInventory -Name "SRV-DC01.contoso.local" -ManageabilityStatus Managed

# Delegatie: netwerkteam alleen-lezen toegang geven
Add-LocalGroupMember -Group "IPAM Users" -Member "CONTOSO\GRP-Servicedesk"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-IPAM01.contoso.local` toont de ontdekte infrastructuurservers en een overzicht van beheerde DHCP-scopes en DNS-zones.

```text output
PS C:\> Get-IpamServerInventory | Select-Object Name, ServerType, ManageabilityStatus, ServerAccessStatus

Name                    ServerType     ManageabilityStatus ServerAccessStatus
----                    ----------     ------------------- ------------------
SRV-DC01.contoso.local  {DC, DNS}      Managed             Unblocked
SRV-DHCP01.contoso.local {DHCP}        Managed             Unblocked

PS C:\> Get-IpamDhcpScope | Select-Object ServerName, ScopeId, ScopeName, PercentageUtilized

ServerName               ScopeId     ScopeName            PercentageUtilized
----------               -------     ---------            ------------------
SRV-DHCP01.contoso.local 10.10.20.0  Werkstations-VLAN20               64.2
SRV-DHCP01.contoso.local 10.10.30.0  Printers-VLAN30                   28.5
```

## Veelvoorkomende fouten

- **`ServerAccessStatus` blijft op `Blocked` staan:** De IPAM-GPO's zijn nog niet toegepast op de doelserver of het IPAM-computeraccount is nog niet verwerkt in de lokale groepen. Voer `gpupdate /force` uit op de beheerde DHCP/DNS-server en start de IPAM-taak `ServerAvailability` opnieuw.
- **IPAM geïnstalleerd op een domeincontroller:** Microsoft ondersteunt IPAM niet op domeincontrollers; de GPO-beveiligingsfilters en lokale groepen werken daar niet correct.
- **Vergeten beheerstatus op `Managed` te zetten:** Nieuw ontdekte servers hebben standaard de status `Unspecified` en worden pas door IPAM uitgelezen nadat je ze expliciet op `Managed` zet.
- **Geen data zichtbaar direct na configuratie:** IPAM verzamelt DHCP- en DNS-gegevens via Windows Scheduled Tasks (`\Microsoft\Windows\IPAM`). Trigger de taken handmatig in Task Scheduler of wacht op de eerste geplande run.

## Controle achteraf

Controleer de IPAM-configuratie, de bereikbaarheid van beheerde servers en de actuele DNS-zones die door IPAM zijn ingelezen.

```powershell safe
Get-IpamConfiguration
Get-IpamServerInventory | Format-Table Name, ServerType, ManageabilityStatus, ServerAccessStatus
Get-IpamDnsZone | Select-Object ZoneName, ZoneType, ServerName
Get-LocalGroupMember -Group "IPAM Users"
```

Controleer in de uitvoer dat alle gewenste DHCP- en DNS-servers de status `Managed` en `Unblocked` hebben en dat zowel DHCP-scopes als DNS-zones gevuld zijn.
---
id: wsrv-printserver-point-and-print-hardening
title: Point and Print-beveiliging (PrintNightmare-hardening) op Windows Printservers en clients
category: windows-server
subcategory: Printbeheer
description: Beveilig Windows-printservers en clients tegen kwetsbaarheden zoals PrintNightmare door Point and Print-beleid en stuurprogramma-installatie aan te scherpen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Print Services, Group Policy, Security]
tags: [printserver, point and print, printnightmare, hardening, spooler, gpo, register, drivers, security, windows server]
wp: [B1-K2-W2, P2-K2-W1]
related: [printserver-print-management-add-printer, windows-server-printserver-driver-isolation-gpo, wsrv-printserver-branch-office-direct-printing, wsrv-printserver-migratie-printbrm]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Via Point and Print downloaden Windows-clients automatisch printerstuurprogramma's vanaf een gedeelde printserver zodra een gebruiker een printer toevoegt. Kwetsbaarheden zoals PrintNightmare (CVE-2021-34527) toonden aan dat te ruime Point and Print-instellingen standaardgebruikers in staat kunnen stellen kwaadaardige DLL's met SYSTEM-rechten via de Print Spooler-service uit te voeren.

Een veilige printomgeving vereist daarom twee lagen: strikte beperking van driverinstallaties tot lokale administrators (gecombineerd met moderne v4-stuurprogramma's of vooraf gedistribueerde v3-drivers) en het volledig uitschakelen van de Print Spooler op servers die geen printtaak vervullen, zoals domeincontrollers.

| Registerwaarde (`PointAndPrint`) | Veilige waarde | Effect |
| --- | --- | --- |
| `RestrictDriverInstallationToAdministrators` | `1` (DWORD) | Alleen administrators mogen nieuwe printerdrivers installeren |
| `NoWarningNoElevationOnInstall` | `0` (DWORD) | Voorkomt stille installatie zonder UAC-prompt |
| `UpdatePromptSettings` | `0` (DWORD) | Toont waarschuwing en vereist verhoging bij driverupdates |
| `PackagePointAndPrintOnly` | `1` (DWORD) | Staat alleen ondertekende Package-aware drivers toe |

Werk je met gedeelde printers voor standaardgebruikers, migreer dan waar mogelijk naar **Type 4 (v4)** printerstuurprogramma's of installeer benodigde Type 3-stuurprogramma's vooraf via een softwarepakket op de werkstations.

## Stappenplan

Inventariseer eerst op de printserver (`SRV-PRT01`) welke stuurprogramma's actief zijn en welk versietype (`MajorVersion` 3 of 4) ze gebruiken.

```powershell safe
Get-PrinterDriver | Select-Object Name, MajorVersion, Manufacturer, PrinterEnvironment | Format-Table -AutoSize
```

Controleer vervolgens de huidige Point and Print-registerwaarden op een client of server.

```powershell safe
$regPad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Printers\PointAndPrint"
if (Test-Path $regPad) {
    Get-ItemProperty -Path $regPad | Select-Object RestrictDriverInstallationToAdministrators, NoWarningNoElevationOnInstall, UpdatePromptSettings
} else {
    Write-Output "Geen PointAndPrint-beleidssleutel aanwezig; standaardwaarden van Windows zijn actief."
}
```

Pas de verharde instellingen centraal toe via een Group Policy Object (`Werkstation-Print-Hardening`) met `Set-GPRegistryValue`, zodat werkstations uitsluitend vertrouwde printservers en veilige prompts gebruiken.

```powershell change admin
Import-Module GroupPolicy
$gpoNaam = "Werkstation-Print-Hardening"
$key = "HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Printers\PointAndPrint"

Set-GPRegistryValue -Name $gpoNaam -Key $key -ValueName "RestrictDriverInstallationToAdministrators" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoNaam -Key $key -ValueName "NoWarningNoElevationOnInstall" -Type DWord -Value 0
Set-GPRegistryValue -Name $gpoNaam -Key $key -ValueName "UpdatePromptSettings" -Type DWord -Value 0
Set-GPRegistryValue -Name $gpoNaam -Key $key -ValueName "Restricted" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoNaam -Key $key -ValueName "TrustedServers" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoNaam -Key $key -ValueName "ServerList" -Type String -Value "SRV-PRT01.contoso.local"
```

Schakel daarnaast op domeincontrollers en applicatieservers zonder printfunctie de Print Spooler-service uit om het aanvalsoppervlak te verkleinen.

```powershell danger admin
# Alleen uitvoeren op servers die NIET als printserver dienen (zoals domeincontrollers)
Stop-Service -Name Spooler -Force
Set-Service -Name Spooler -StartupType Disabled
```

## Voorbeeld

Onderstaande uitvoer toont de controle van driver-versies op `SRV-PRT01` en de geverifieerde GPO-registerwaarden.

```text output
PS C:\> Get-PrinterDriver | Select-Object Name, MajorVersion, PrinterEnvironment

Name                                  MajorVersion PrinterEnvironment
----                                  ------------ ------------------
HP Universal Printing PCL 6 (v4)                 4 Windows x64
Microsoft IPP Class Driver                       4 Windows x64
Ricoh PCL6 UniversalDriver V4.34                 3 Windows x64

PS C:\> Get-GPRegistryValue -Name "Werkstation-Print-Hardening" -Key "HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Printers\PointAndPrint" |
    Select-Object ValueName, Value

ValueName                                   Value
---------                                   -----
RestrictDriverInstallationToAdministrators  1
NoWarningNoElevationOnInstall               0
UpdatePromptSettings                        0
Restricted                                  1
TrustedServers                              1
ServerList                                  SRV-PRT01.contoso.local
```

## Veelvoorkomende fouten

- **Standaardgebruikers krijgen fout `0x0000011b` of UAC-prompt bij Type 3-printers:** Na het aanzetten van `RestrictDriverInstallationToAdministrators = 1` kunnen niet-admins geen nieuwe v3-drivers meer downloaden. Installeer de v3-driver vooraf in de Driver Store van werkstations (`pnputil /add-driver`) of stap over op v4-stuurprogramma's.
- **Onveilige workaround met `RestrictDriverInstallationToAdministrators = 0`:** Het wereldwijd op `0` zetten van deze waarde zet de deur voor PrintNightmare-achtige privilege escalation weer open. Gebruik dit nooit als permanente oplossing.
- **Spooler per ongeluk uitgeschakeld op RDS- of printserver:** Op Remote Desktop Session Hosts is de Spooler nodig voor printeromleiding en PDF-printers. Schakel de service uitsluitend uit op infrastructuurservers zoals DC's.
- **Verkeerde servernaam in `ServerList`:** Gebruik de exacte FQDN (`SRV-PRT01.contoso.local`) die overeenkomt met het UNC-pad waarmee gebruikers printers koppelen.

## Controle achteraf

Controleer op een werkstation na `gpupdate /force` of de registerwaarden zijn doorgekomen en op domeincontrollers of de Spooler-service uitgeschakeld is.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Printers\PointAndPrint" |
    Select-Object RestrictDriverInstallationToAdministrators, NoWarningNoElevationOnInstall, UpdatePromptSettings, ServerList

Invoke-Command -ComputerName SRV-DC01 -ScriptBlock {
    Get-Service -Name Spooler | Select-Object PSComputerName, Name, Status, StartType
}
```

Verifieer dat `RestrictDriverInstallationToAdministrators` op `1` staat, beide prompt-omzeilingen op `0` staan en dat `Spooler` op domeincontrollers de status `Stopped` en `Disabled` heeft.
---
id: wsrv-printserver-branch-office-direct-printing
title: Branch Office Direct Printing (BODP) configureren om WAN-verkeer te beperken
category: windows-server
subcategory: Printbeheer
description: Schakel Branch Office Direct Printing in op gedeelde printwachtrijen zodat clients op nevenvestigingen rechtstreeks naar lokale netwerkprinters printen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Print Services, Netwerkbeheer]
tags: [printserver, bodp, branch office direct printing, wan, set-printer, renderingmode, printmanagement, nevenvestiging, spooler, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [printserver-print-management-add-printer, windows-server-printserver-driver-isolation-gpo, wsrv-printserver-point-and-print-hardening, wsrv-printserver-migratie-printbrm]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In organisaties met nevenvestigingen leidt centraal printbeheer vaak tot onnodig WAN-verkeer: een printopdracht reist eerst van het werkstation over de WAN-link naar de centrale printserver op het hoofdkantoor en daarna weer terug over dezelfde lijn naar de printer op het filiaal. Met Branch Office Direct Printing (BODP) verwerk je printopdrachten lokaal op de client en stuur je de data rechtstreeks naar het IP-adres van de printer in het filiaal.

De centrale printserver blijft verantwoordelijk voor het beheer van wachtrijen, stuurprogramma's en auditlogging. Zelfs wanneer de WAN-verbinding met de centrale printserver tijdelijk wegvalt, kunnen gebruikers op het filiaal blijven printen en synchroniseert de client de gebruikslogs zodra de verbinding herstelt.

| RenderingMode | Waar vindt rendering plaats | Pad van printdata | Gedrag bij WAN-uitval |
| --- | --- | --- | --- |
| `SSR` (Server-Side) | Centrale printserver | Client -> Printserver -> Printer | Printen stopt direct |
| `CSR` (Client-Side) | Client-werkstation | Client -> Printserver -> Printer | Printen stopt direct |
| `BranchOffice` (BODP) | Client-werkstation | Client -> Printer (rechtstreeks) | Printen gaat door met lokale logbuffer |

Voor BODP is een Standard TCP/IP-printerpoort (RAW of LPR) of WSD-poort vereist en moeten clients op de nevenvestiging netwerktoegang hebben tot het IP-adres van de printer (meestal TCP 9100).

## Stappenplan

Controleer eerst de bestaande wachtrijen, poorten en huidige `RenderingMode` op de centrale printserver (`SRV-PRT01`).

```powershell safe
Get-Printer -ComputerName "SRV-PRT01" |
    Select-Object Name, PortName, DriverName, RenderingMode, BranchOfficeOfflineLogSizeMB |
    Format-Table -AutoSize
```

Controleer of de printer een Standard TCP/IP-poort gebruikt en dat het IP-adres vanuit het filiaal bereikbaar is.

```powershell safe
Get-PrinterPort -ComputerName "SRV-PRT01" -Name "IP_10.30.10.50" |
    Select-Object Name, PrinterHostAddress, PortNumber, Protocol
```

Schakel Branch Office Direct Printing in voor de betreffende filiaalprinter en stel een geschikte offline logbuffer (in MB) in.

```powershell change admin
Set-Printer -Name "PRN-Filiaal-Utrecht-01" `
    -ComputerName "SRV-PRT01" `
    -RenderingMode BranchOffice `
    -BranchOfficeOfflineLogSizeMB 50
```

Wil je alle printers van één vestiging (herkenbaar aan een naamvoorvoegsel) in één keer omzetten naar BODP, gebruik dan een pijplijn:

```powershell change admin
Get-Printer -ComputerName "SRV-PRT01" -Name "PRN-Filiaal-*" |
    Set-Printer -RenderingMode BranchOffice -BranchOfficeOfflineLogSizeMB 50
```

## Voorbeeld

Onderstaande uitvoer op `SRV-PRT01` toont het activeren en verifiëren van BODP op twee filiaalprinters.

```text output
PS C:\> Get-Printer -ComputerName "SRV-PRT01" -Name "PRN-Filiaal-*" |
    Select-Object Name, PortName, RenderingMode, BranchOfficeOfflineLogSizeMB

Name                   PortName      RenderingMode BranchOfficeOfflineLogSizeMB
----                   --------      ------------- ----------------------------
PRN-Filiaal-Utrecht-01 IP_10.30.10.50 BranchOffice                           50
PRN-Filiaal-Utrecht-02 IP_10.30.10.51 BranchOffice                           50
```

## Veelvoorkomende fouten

- **Firewall blokkeert rechtstreeks verkeer tussen client en printer:** Bij klassiek printen had alleen de printserver toegang tot het printer-VLAN op TCP 9100. Voor BODP moeten de werkstations op het filiaal rechtstreeks verbinding mogen maken met het printer-IP.
- **Aangepaste fabrikantpoort in plaats van Standard TCP/IP-poort:** Sommige leverancierspecifieke poortmonitors ondersteunen geen BODP. Zet de wachtrij over op een Standard TCP/IP-poort (`Add-PrinterPort`).
- **Printaccounting-software mist printjobs:** Omdat printdata de centrale printserver omzeilt, werken third-party pull-printing- of teloplossingen die server-side spooling vereisen niet samen met BODP. Gebruik BODP daarom alleen op wachtrijen zonder server-side accounting-hook.
- **Client neemt wijziging niet direct over:** Bestaande verbonden clients controleren periodiek de wachtrijeigenschappen. Laat een gebruiker zich opnieuw aanmelden of herstart de client-Spooler om de BODP-modus direct te activeren.

## Controle achteraf

Verifieer op de printserver de `RenderingMode` en controleer in het operationele PrintService-logboek of printopdrachten (Event ID `307`) correct worden geregistreerd.

```powershell safe
Get-Printer -ComputerName "SRV-PRT01" -Name "PRN-Filiaal-*" |
    Select-Object Name, Shared, RenderingMode, BranchOfficeOfflineLogSizeMB

Get-WinEvent -ComputerName "SRV-PRT01" -FilterHashtable @{
    LogName = "Microsoft-Windows-PrintService/Operational"
    Id      = 307
} -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Controleer dat `RenderingMode` op `BranchOffice` staat en dat een testafdruk vanaf een filiaalwerkstation snel uit de printer komt zonder meetbare WAN-piek richting `SRV-PRT01`.
---
id: wsrv-printserver-migratie-printbrm
title: Printserver-wachtrijen, poorten en stuurprogramma's migreren met Printbrm.exe
category: windows-server
subcategory: Printbeheer
description: Exporteer en importeer complete Windows-printservers inclusief wachtrijen, poorten, drivers en formulieren met Printbrm.exe.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Print Services, PrintBRM, Migratie]
tags: [printserver, migratie, printbrm, backup, restore, wachtrijen, printerpoorten, drivers, spooler, windows server]
wp: [B1-K2-W2, P2-K1-W1]
related: [printserver-print-management-add-printer, windows-server-printserver-driver-isolation-gpo, wsrv-printserver-point-and-print-hardening, wsrv-printserver-branch-office-direct-printing]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het vervangen van een verouderde Windows-printserver wil je tientallen of honderden printwachtrijen, Standard TCP/IP-poorten, aangepaste papierformaten en stuurprogramma's foutloos overzetten naar een nieuwe server. Met het ingebouwde hulpprogramma `PrintBrm.exe` (Print Backup, Recovery, and Migration) verpak je de volledige printconfiguratie in één `.printerExport`-archief en zet je die gecontroleerd terug op de doelserver.

In tegenstelling tot handmatig opnieuw aanmaken behoudt `PrintBrm.exe` ook printerinstellingen zoals standaard duplex, kleurenpreset, gedeelde namen en beveiligingsmachtigingen (ACL's). Bovendien kun je het archief vooraf inspecteren voordat je de import uitvoert.

| Switch van `PrintBrm.exe` | Functie | Toepassing |
| --- | --- | --- |
| `-B` | Backup (exporteren) | Maakt `.printerExport`-bestand vanaf bronserver |
| `-R` | Restore (importeren) | Herstelt configuratie op doelserver |
| `-Q` | Query (inspecteren) | Toont lijst van drivers, poorten en wachtrijen in archief |
| `-S \\Server` | Doel- of bronserver | Specificeert remote printserver |
| `-F pad` | Bestandsnaam | Pad naar het `.printerExport`-bestand |
| `-O FORCE` | Overschrijven | Overschrijft bestaande objecten met dezelfde naam |

Zorg dat op de nieuwe server eerst de rol `Print-Server` is geïnstalleerd en dat eventuele verouderde 32-bits of niet-ondersteunde drivers op de bronserver vooraf zijn opgeschoond.

## Stappenplan

Controleer eerst op de bronserver (`SRV-PRT01`) hoeveel wachtrijen, poorten en stuurprogramma's aanwezig zijn, zodat je na de migratie exact kunt vergelijken.

```powershell safe
[PSCustomObject]@{
    Printers = (Get-Printer -ComputerName "SRV-PRT01").Count
    Ports    = (Get-PrinterPort -ComputerName "SRV-PRT01").Count
    Drivers  = (Get-PrinterDriver -ComputerName "SRV-PRT01").Count
}
```

Installeer de printserver-rol op de nieuwe server (`SRV-PRT02`) indien deze nog niet aanwezig is.

```powershell change admin
Install-WindowsFeature -Name Print-Server -IncludeManagementTools
```

Maak met `PrintBrm.exe` (in `C:\Windows\System32\spool\tools`) een volledige export van `SRV-PRT01` en inspecteer daarna de inhoud van het archief.

```cmd admin
mkdir C:\Migration
C:\Windows\System32\spool\tools\PrintBrm.exe -B -S \\SRV-PRT01 -F C:\Migration\SRV-PRT01.printerExport
C:\Windows\System32\spool\tools\PrintBrm.exe -Q -F C:\Migration\SRV-PRT01.printerExport
```

Importeer het archief op de nieuwe printserver `SRV-PRT02`. Gebruik `-O FORCE` alleen wanneer eventuele bestaande testwachtrijen met dezelfde naam mogen worden overschreven.

```cmd admin
C:\Windows\System32\spool\tools\PrintBrm.exe -R -S \\SRV-PRT02 -F C:\Migration\SRV-PRT01.printerExport -O FORCE
```

## Voorbeeld

Onderstaande uitvoer toont de export van `SRV-PRT01` en de daaropvolgende telling op de gemigreerde server `SRV-PRT02`.

```text output
C:\> C:\Windows\System32\spool\tools\PrintBrm.exe -B -S \\SRV-PRT01 -F C:\Migration\SRV-PRT01.printerExport
Operation mode: backup
Target server: \\SRV-PRT01
Target file path: C:\Migration\SRV-PRT01.printerExport
Queue publish mode: none
Overwrite mode: keep existing settings
...
Successfully finished operation.

PS C:\> [PSCustomObject]@{
    Printers = (Get-Printer -ComputerName "SRV-PRT02").Count
    Ports    = (Get-PrinterPort -ComputerName "SRV-PRT02").Count
    Drivers  = (Get-PrinterDriver -ComputerName "SRV-PRT02").Count
}

Printers Ports Drivers
-------- ----- -------
      42    44      11
```

## Veelvoorkomende fouten

- **Import faalt door niet-ondertekende of verouderde drivers:** Nieuwere Windows Server-versies weigeren soms oude v3-stuurprogramma's die niet voldoen aan moderne handtekeningseisen. Vervang problematische drivers op de bronserver of installeer de nieuwste driver vooraf op `SRV-PRT02`.
- **Gedeelde printers niet zichtbaar in Active Directory:** Gebruik `-P ALL` tijdens de restore of publiceer de wachtrijen na controle opnieuw met `Set-Printer -Published $true`.
- **Onvoldoende schijfruimte in `%TEMP%`:** `PrintBrm.exe` pakt het `.printerExport`-CAB-archief tijdelijk uit in de temp-map. Bij grote driverpakketten kan dit meerdere gigabytes vereisen.
- **Vergeten CNAME of GPO-verwijzingen aan te passen:** Werkstations verwijzen na migratie nog naar `\\SRV-PRT01\Printernaam`. Pas je Group Policy Preferences voor printerkoppelingen aan naar `\\SRV-PRT02` of gebruik een voorbereide DNS-alias met correcte SPN-registratie.

## Controle achteraf

Vergelijk alle wachtrijen en controleer het `PrintBRM/Admin`-logboek op waarschuwingen of overgeslagen objecten.

```powershell safe
Get-Printer -ComputerName "SRV-PRT02" | Select-Object Name, ShareName, PortName, DriverName, Shared | Format-Table -AutoSize

Get-WinEvent -ComputerName "SRV-PRT02" -LogName "Microsoft-Windows-PrintBRM/Admin" -MaxEvents 20 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer dat het aantal printers en poorten op `SRV-PRT02` overeenkomt met `SRV-PRT01` en dat het `PrintBRM/Admin`-logboek geen rode fouten (Error) over mislukte drivers of wachtrijen bevat.
---
id: wsrv-wins-uitfaseren-netbios-uitschakelen
title: WINS en NetBIOS over TCP/IP gecontroleerd uitfaseren via DHCP en PowerShell
category: windows-server
subcategory: Netwerkdiensten
description: Faseer WINS en NetBIOS over TCP/IP veilig uit via DHCP-opties en PowerShell om NBT-NS poisoning te voorkomen en naamomzetting volledig op DNS te baseren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DHCP, DNS, Security]
tags: [wins, netbios, nbt-ns, dhcp, dns, hardening, poisoning, responder, tcpip, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [dhcp-scope-beheren, wsrv-ipam-dhcp-dns-beheer-delegatie, wsrv-qos-policy-gpo-netqos, wsrv-rras-nat-lan-routing-testlab]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Internet Name Service (WINS) en NetBIOS over TCP/IP (NBT-NS) stammen uit het tijdperk vóór Active Directory-geïntegreerde DNS. In moderne Windows-netwerken zijn beide overbodig voor domeincommunicatie, maar ze vormen wél een bekend aanvalsoppervlak: wanneer DNS-omzetting faalt, valt Windows terug op NetBIOS-broadcasts (UDP 137), die door aanvallers kunnen worden misbruikt voor NBT-NS poisoning en het onderscheppen van NTLM-hashes.

Een gecontroleerde uitfasering verloopt in vaste stappen: eerst inventariseer je of verouderde applicaties nog op WINS of NetBIOS-namen leunen, vervolgens schakel je NetBIOS uit voor DHCP-clients via Microsoft Vendor Option `001` en tot slot schakel je NetBIOS uit op statisch geadresseerde servers via CIM/PowerShell.

| `TcpipNetbiosOptions` | Betekenis | Aanbeveling |
| --- | --- | --- |
| `0` | Standaard (gebruik DHCP-instelling; zonder DHCP ingeschakeld) | Alleen veilig in combinatie met DHCP Vendor Option `001 = 2` |
| `1` | NetBIOS over TCP/IP geforceerd ingeschakeld | Vermijden; verhoogt risico op NBT-NS poisoning |
| `2` | NetBIOS over TCP/IP uitgeschakeld | Aanbevolen voor alle statische servers |

Controleer vooraf dat alle interne domeinen en zoekachtervoegsels (DNS search suffixes) correct via DHCP (optie 015) of GPO worden uitgedeeld, zodat korte hostnamen altijd via DNS worden opgelost.

## Stappenplan

Controleer eerst de huidige NetBIOS- en WINS-instellingen op je servers en bekijk eventuele gecachte NetBIOS-namen.

```powershell safe
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = True" |
    Select-Object Description, IPAddress, TcpipNetbiosOptions, WINSPrimaryServer, WINSSecondaryServer
```

```cmd safe
nbtstat -c
```

Verwijder op de DHCP-server eerst de verouderde WINS-scopeopties (`44` voor WINS-servers en `46` voor Node Type) en stel Microsoft Vendor Option `001` in op waarde `2` (Disable NetBIOS over TCP/IP) voor de gewenste scope.

```powershell change admin
$scopeId = "10.10.20.0"

# Verouderde WINS-opties verwijderen (indien aanwezig)
Remove-DhcpServerv4OptionValue -ScopeId $scopeId -OptionId 44 -ErrorAction SilentlyContinue
Remove-DhcpServerv4OptionValue -ScopeId $scopeId -OptionId 46 -ErrorAction SilentlyContinue

# NetBIOS over TCP/IP uitschakelen voor Windows DHCP-clients
Set-DhcpServerv4OptionValue -ScopeId $scopeId `
    -VendorClass "Microsoft Windows 2000 Options" `
    -OptionId 1 `
    -Value 2
```

Schakel op servers met een statisch IP-adres NetBIOS over TCP/IP rechtstreeks uit via CIM en leeg eventuele statische WINS-vermeldingen.

```powershell change admin
$adapters = Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = True"
foreach ($nic in $adapters) {
    Invoke-CimMethod -InputObject $nic -MethodName SetTcpipNetbios -Arguments @{ TcpipNetbiosOptions = [uint32]2 } | Out-Null
    Invoke-CimMethod -InputObject $nic -MethodName SetWINSServer -Arguments @{ WINSPrimaryServer = ""; WINSSecondaryServer = "" } | Out-Null
}
```

## Voorbeeld

Onderstaande uitvoer toont de DHCP-vendoroptie op `SRV-DHCP01` en het resultaat op een statisch geconfigureerde server `SRV-FS01`.

```text output
PS C:\> Get-DhcpServerv4OptionValue -ScopeId 10.10.20.0 -VendorClass "Microsoft Windows 2000 Options"

OptionId   Name                             Type       Value      VendorClass
--------   ----                             ----       -----      -----------
1          Microsoft Disable Netbios Option Byte       {2}        Microsoft Windows 2000 Options

PS C:\> Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "IPEnabled=True" |
    Select-Object Description, TcpipNetbiosOptions, WINSPrimaryServer

Description                          TcpipNetbiosOptions WINSPrimaryServer
-----------                          ------------------- -----------------
vmxnet3 Ethernet Adapter                               2
```

## Veelvoorkomende fouten

- **Korte hostnamen werken niet meer na uitschakelen NetBIOS:** Dit duidt op een ontbrekend DNS-zoekachtervoegsel (`contoso.local`) of een ontbrekend A-record in DNS. Voeg het ontbrekende DNS-record toe en controleer DHCP-optie `015` (DNS Domain Name).
- **DHCP-clients houden NetBIOS actief tot leasevernieuwing:** De nieuwe vendoroptie wordt pas toegepast zodra de client zijn DHCP-lease vernieuwt (`ipconfig /renew`). Houd rekening met de helft van de leasetijd (T1).
- **Statische servers over het hoofd gezien:** Servers met een handmatig IP-adres negeren DHCP-opties. Inventariseer daarom alle servers centraal met PowerShell en stel `TcpipNetbiosOptions = 2` expliciet in.
- **Legacy-netwerkapparaten of NAS-shares gebruiken nog SMBv1/NetBIOS:** Test eerst in een pilot-VLAN of oude scanners, ERP-koppelingen of Linux-Samba-servers volledig op DNS en SMBv2/v3 werken voordat je de WINS-server definitief uitschakelt.

## Controle achteraf

Verifieer op zowel een DHCP-client (na `ipconfig /renew`) als op een statische server dat NetBIOS over TCP/IP is uitgeschakeld en dat DNS-naamomzetting normaal functioneert.

```powershell safe
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = True" |
    Select-Object Description, TcpipNetbiosOptions, WINSPrimaryServer

Resolve-DnsName -Name "SRV-DC01.contoso.local" -Type A
```

```cmd safe
ipconfig /all | findstr /I "NetBIOS WINS"
```

Controleer dat `TcpipNetbiosOptions` op statische servers gelijk is aan `2` en dat `ipconfig /all` de melding `NetBIOS over Tcpip . . . . . . . . : Disabled` weergeeft zonder actieve WINS-servers.
---
id: wsrv-qos-policy-gpo-netqos
title: Policy-based QoS en DSCP-markering op Windows Server configureren met New-NetQosPolicy
category: windows-server
subcategory: Netwerkdiensten
description: Configureer Policy-based QoS met DSCP-markering en bandbreedtebeperking op Windows Server via PowerShell en Group Policy.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, NetQoS, Group Policy, Netwerkbeheer]
tags: [qos, dscp, netqos, new-netqospolicy, bandbreedte, throttling, gpo, smb, netwerk, windows server]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-rras-nat-lan-routing-testlab, wsrv-wins-uitfaseren-netbios-uitschakelen, wsrv-printserver-branch-office-direct-printing, wsrv-ipam-dhcp-dns-beheer-delegatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer back-ups, bestandsreplicatie en realtime spraak- of applicatieverkeer dezelfde netwerkverbinding delen, kan één grote kopieeractie de volledige bandbreedte verzadigen. Met Policy-based Quality of Service (QoS) op Windows Server markeer je uitgaande IP-pakketten met een Differentiated Services Code Point (DSCP)-waarde en begrens je desgewenst de maximale doorvoersnelheid per applicatie, poort of protocol.

De DSCP-markering in de IP-header stelt netwerkswitches en routers in staat om kritisch verkeer voorrang te geven bij congestie. Via de PowerShell-module `NetQoS` beheer je deze beleidsregels zowel lokaal op een server als direct in een Active Directory Group Policy Object (GPO) voor consistente uitrol over meerdere servers.

| Verkeerstype | Aanbevolen DSCP | PHB-klasse | Toepassing |
| --- | --- | --- | --- |
| Spraak / VoIP (realtime) | `46` | EF (Expedited Forwarding) | Laagste vertraging en jitter |
| Interactieve video | `34` | AF41 | Videovergaderingen |
| Kritisch SMB- / opslagverkeer | `24` | CS3 | Bestands- en applicatieservers |
| Back-up en bulkreplicatie | `8` | CS1 (Scavenger) | Lage prioriteit, optioneel met bandbreedtelimiet |

Houd er rekening mee dat DSCP-markering pas end-to-end effect heeft wanneer je netwerkswitches en routers zijn geconfigureerd om DSCP-waarden van Windows-servers te vertrouwen (*trust DSCP*) en niet te resetten naar `0`.

## Stappenplan

Bekijk eerst welke QoS-beleidsregels momenteel actief zijn op de server in zowel de lokale store als via Group Policy (`ActiveStore`).

```powershell safe
Get-NetQosPolicy -PolicyStore ActiveStore |
    Format-Table Name, Owner, NetworkProfile, DSCPAction, ThrottleRateActionBitsPerSecond -AutoSize
```

Maak een lokaal QoS-beleid aan dat uitgaand Windows Server Backup-verkeer (`wbengine.exe`) markeert met DSCP `8` en begrenst op 200 Mbps (`200MB` in bits/sec of expliciet `200000000` bits/sec) binnen het domeinprofiel.

```powershell change admin
New-NetQosPolicy -Name "QoS-Backup-Throttle" `
    -AppPathNameMatchCondition "wbengine.exe" `
    -DSCPAction 8 `
    -ThrottleRateActionBitsPerSecond 200000000 `
    -NetworkProfile Domain
```

Wil je SMB-verkeer op meerdere bestandsservers centraal voorzien van DSCP-markering via een bestaande GPO (`GPO-Server-QoS`), geef dan `-PolicyStore` op met het formaat `Domein\GPONaam`.

```powershell change admin
New-NetQosPolicy -Name "QoS-SMB-Priority" `
    -SMB `
    -DSCPAction 24 `
    -NetworkProfile Domain `
    -PolicyStore "contoso.local\GPO-Server-QoS"
```

Moet je een bestaand beleid aanpassen of verwijderen, gebruik dan `Set-NetQosPolicy` of `Remove-NetQosPolicy`.

```powershell change admin
Set-NetQosPolicy -Name "QoS-Backup-Throttle" -ThrottleRateActionBitsPerSecond 150000000
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont de actieve QoS-regels na het toepassen van het lokale beleid en de GPO.

```text output
PS C:\> Get-NetQosPolicy -PolicyStore ActiveStore |
    Select-Object Name, AppPathNameMatchCondition, SMB, DSCPAction, ThrottleRateActionBitsPerSecond |
    Format-Table -AutoSize

Name                AppPathNameMatchCondition SMB   DSCPAction ThrottleRateActionBitsPerSecond
----                ------------------------- ---   ---------- -------------------------------
QoS-Backup-Throttle wbengine.exe              False          8                       150000000
QoS-SMB-Priority                              True          24
```

## Veelvoorkomende fouten

- **Verwarring tussen bits en bytes bij `ThrottleRateActionBitsPerSecond`:** Deze parameter werkt in **bits per seconde** (niet bytes). PowerShell vertaalt `100MB` naar `104857600` (ongeveer 105 Mbps), wat vaak anders is dan 100 MB/s. Noteer de waarde bij voorkeur expliciet in bits per seconde (bijvoorbeeld `200000000` voor 200 Mbps).
- **DSCP-waarden worden door de switch op `0` teruggezet:** Veel enterprise-switches markeren inkomende pakketten van access-poorten standaard opnieuw naar DSCP 0 (*untrusted*). Stem het QoS-vertrouwensbeleid af met de netwerkbeheerder.
- **Verkeerde procesnaam in `-AppPathNameMatchCondition`:** De voorwaarde moet overeenkomen met het daadwerkelijke uitvoerbare bestand (zoals `wbengine.exe`) en niet met de servicenaam. Controleer het exacte pad met `Get-Process`.
- **Beleid niet actief door verkeerd `-NetworkProfile`:** Wanneer de server tijdelijk in het profiel `Private` of `Public` staat terwijl het beleid op `Domain` is ingesteld, wordt de regel overgeslagen.

## Controle achteraf

Controleer met `Get-NetQosPolicy` of de beleidsregels in de `ActiveStore` staan en verifieer op een GPO-gestuurde server dat de GPO is toegepast.

```powershell safe
Get-NetQosPolicy -PolicyStore ActiveStore | Format-List Name, Owner, NetworkProfile, DSCPAction, ThrottleRateActionBitsPerSecond, PolicyStore
```

```cmd safe
gpresult /r /scope computer
```

Controleer in de uitvoer dat alle gewenste beleidsregels met de juiste `DSCPAction` en `ThrottleRateActionBitsPerSecond` in `ActiveStore` verschijnen en dat de GPO `GPO-Server-QoS` bij de toegepaste computer-GPO's staat vermeld.
