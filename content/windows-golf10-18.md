---
id: win-net-wireguard-openvpn-client-windows
title: WireGuard en OpenVPN op Windows 11 configureren als service-tunnel met DNS-lekpreventie
category: windows
subcategory: Netwerk op de client
description: Configureer WireGuard en OpenVPN als Windows-service op Windows 11 zodat de VPN-tunnel automatisch start en DNS-verzoeken niet buiten de tunnel lekken.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, WireGuard, OpenVPN, VPN, PowerShell]
tags: [wireguard, openvpn, vpn-service, dns-lek, block-outside-dns, wfp, kill-switch, windows-11, tunnel, netwerkbeveiliging]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-vpn-client-problemen-diagnose, win-net-always-on-vpn-device-user-tunnel, windows-powershell-get-netipconfiguration-client-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op zakelijke Windows 11-werkstations wil je een WireGuard- of OpenVPN-verbinding vaak als Windows-service draaien in plaats van via een gebruikers-GUI. Zo blijft de tunnel actief zonder beheerrechten voor de eindgebruiker en start de verbinding al vóór aanmelding. Daarnaast voorkom je met strikte DNS-lekpreventie dat Windows-clients via Smart Multi-Homed Name Resolution (SMHNR) alsnog DNS-aanvragen over de lokale wifi- of ethernetadapter sturen.

## Belangrijkste onderdelen en parameters

Beide VPN-clients gebruiken de Windows Filtering Platform (WFP) om verkeer buiten de tunnel te blokkeren, maar de configuratie verschilt per client.

| Client | Service-mechanisme | DNS-lekpreventie | Standaard configuratiepad |
| --- | --- | --- | --- |
| WireGuard | `wireguard.exe /installtunnelservice <pad>` | Automatische WFP-kill-switch bij `AllowedIPs = 0.0.0.0/0` en opgegeven `DNS` | `C:\Program Files\WireGuard\Data\Configurations\` |
| OpenVPN | Windows-service `OpenVPNService` | Richtlijn `block-outside-dns` in het `.ovpn`-profiel | `C:\Program Files\OpenVPN\config-auto\` |
| Windows DNS-client | Service `Dnscache` | Interface-metric en NRPT- of WFP-regels | Register en `Get-DnsClientServerAddress` |

Bij WireGuard activeert een `AllowedIPs = 0.0.0.0/0, ::/0`-configuratie automatisch firewallregels die al het overige uitgaande verkeer en externe DNS-aanvragen blokkeren. Bij OpenVPN moet je expliciet `block-outside-dns` opnemen in het `.ovpn`-bestand om de WFP-filterregel af te dwingen.

## Stappenplan en commando's

Maak eerst een WireGuard-configuratiebestand (bijvoorbeeld `kantoor.conf`) met een expliciete interne DNS-server en volledige routering.

```ini
[Interface]
PrivateKey = <client-private-key>
Address = 10.66.0.15/24
DNS = 10.66.0.1

[Peer]
PublicKey = <server-public-key>
Endpoint = vpn.bedrijf.nl:51820
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25
```

Installeer de WireGuard-tunnel vervolgens als Windows-service vanuit een verhoogde PowerShell-sessie.

```powershell change admin
# WireGuard-tunnel installeren en direct starten als Windows-service
& "C:\Program Files\WireGuard\wireguard.exe" /installtunnelservice "C:\Program Files\WireGuard\Data\Configurations\kantoor.conf"

# Controleren of de tunnelservice draait
Get-Service -Name "WireGuardTunnel*" | Format-Table Name, Status, StartType -AutoSize
```

Voor OpenVPN plaats je het `.ovpn`-profiel met `block-outside-dns` in de map `config-auto` en zet je `OpenVPNService` op automatisch starten.

```ini
client
dev tun
proto udp
remote vpn.bedrijf.nl 1194
resolv-retry infinite
nobind
persist-key
persist-tun
remote-cert-tls server
block-outside-dns
```

```powershell change admin
# OpenVPN-service op automatisch starten zetten en starten
Set-Service -Name "OpenVPNService" -StartupType Automatic
Start-Service -Name "OpenVPNService"

# Status van de OpenVPN-service en tunneladapter controleren
Get-Service -Name "OpenVPNService"
Get-NetAdapter | Where-Object { $_.InterfaceDescription -match "WireGuard|TAP-Windows|Wintun" }
```

## Voorbeeld

Na het starten van de WireGuard-service controleer je de service-status en de actieve DNS-servers op de client.

```text output
Name                     Status  StartType
====                     ======  =========
WireGuardTunnel$kantoor  Running Automatic

InterfaceAlias   InterfaceIndex AddressFamily ServerAddresses
==============   ============== ============= ===============
kantoor                      24 IPv4          {10.66.0.1}
Wi-Fi                        12 IPv4          {192.168.1.1}
```

Hoewel `Wi-Fi` nog een lokaal DNS-adres toont, blokkeert de WFP-regel van WireGuard (of `block-outside-dns` bij OpenVPN) uitgaand DNS-verkeer via interface 12 zolang de tunnel actief is.

## Veelvoorkomende fouten

- **Configuratiebestand in `config` in plaats van `config-auto` bij OpenVPN**: De nieuwere `OpenVPNService` leest alleen `.ovpn`-bestanden uit `C:\Program Files\OpenVPN\config-auto\`. Bestanden in `config` worden alleen door de OpenVPN GUI gebruikt.
- **Ontbrekende `block-outside-dns` bij OpenVPN**: Zonder deze regel stuurt Windows 11 door Smart Multi-Homed Name Resolution parallelle DNS-query's naar de lokale router, waardoor interne domeinnamen lekken of verkeerd worden opgelost.
- **Split-tunnel zonder aanvullende DNS-beveiliging bij WireGuard**: Als `AllowedIPs` alleen `10.66.0.0/24` bevat, schakelt WireGuard de ingebouwde kill-switch niet in. Voeg dan expliciete DNS-regels of NRPT-beleid toe voor interne domeinen.
- **Te ruime NTFS-rechten op de configuratiemap**: Een standaardgebruiker met schrijfrechten op `kantoor.conf` kan de privé-sleutel uitlezen of de tunnelconfiguratie manipuleren. Beperk toegang tot `SYSTEM` en `Administrators`.

## Controle achteraf

Verifieer dat naamresolutie uitsluitend via de VPN-DNS verloopt en dat standaardroutes via de tunneladapter lopen.

```powershell safe
# Controleren welke DNS-server antwoordt op een naamresolutie
Resolve-DnsName -Name "intranet.bedrijf.local" -DnsOnly

# Actieve standaardroutes en interface-metrics bekijken
Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Select-Object InterfaceAlias, NextHop, RouteMetric, InterfaceMetric
```

---
id: win-net-always-on-vpn-device-user-tunnel
title: Always On VPN op een Windows-client controleren met PowerShell en rasphone
category: windows
subcategory: Netwerk op de client
description: Onderscheid Device Tunnel en User Tunnel bij Windows Always On VPN en controleer profielen, rasphone.pbk en gebeurtenislogboeken op een Windows 11-client.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Always On VPN, PowerShell, IKEv2]
tags: [always-on-vpn, aovpn, device-tunnel, user-tunnel, rasphone, get-vpnconnection, ikev2, nrpt, windows-11, vpn-diagnose]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-vpn-client-problemen-diagnose, win-net-wireguard-openvpn-client-windows, windows-powershell-get-netipconfiguration-client-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Always On VPN (AOVPN) gebruikt twee afzonderlijke tunneltypen: de Device Tunnel en de User Tunnel. Wanneer gebruikers melden dat interne applicaties niet bereikbaar zijn of dat de VPN niet automatisch verbindt vóór aanmelding, moet je snel kunnen vaststellen welk profiel actief is, of het juiste certificaat aanwezig is en welke foutcode `RasClient` rapporteert.

## Device Tunnel versus User Tunnel

De twee tunneltypen draaien in verschillende beveiligingscontexten en slaan hun configuratie op verschillende plekken op.

| Kenmerk | Device Tunnel | User Tunnel |
| --- | --- | --- |
| Context | Machinecontext (`SYSTEM`), actief vóór gebruikersaanmelding | Gebruikerscontext, actief na aanmelding |
| Protocol | Alleen IKEv2 | IKEv2 of SSTP |
| Authenticatie | Machinecertificaat | Gebruikerscertificaat (EAP-TLS) of Windows Hello for Business |
| PowerShell-parameter | `Get-VpnConnection -AllUserConnection` | `Get-VpnConnection` |
| Locatie `rasphone.pbk` | `C:\ProgramData\Microsoft\Network\Connections\Pbk\rasphone.pbk` | `%APPDATA%\Microsoft\Network\Connections\Pbk\rasphone.pbk` |
| Windows-editie | Windows 10/11 Enterprise of Education | Pro, Enterprise en Education |

## Stappenplan en commando's

Inspecteer eerst zowel de machine- als de gebruikersprofielen via PowerShell. Let op `ConnectionStatus`, `TunnelType`, `SplitTunneling` en `RememberCredential`.

```powershell safe
# Device Tunnel controleren (machinecontext)
Get-VpnConnection -AllUserConnection | Select-Object Name, ServerAddress, TunnelType, AuthenticationMethod, SplitTunneling, ConnectionStatus

# User Tunnel controleren (huidige aangemelde gebruiker)
Get-VpnConnection | Select-Object Name, ServerAddress, TunnelType, AuthenticationMethod, SplitTunneling, ConnectionStatus
```

Controleer daarna de Name Resolution Policy Table (NRPT) om te zien of interne DNS-suffixen correct naar de VPN-DNS worden geleid, en bekijk de meest recente `RasClient`-foutmeldingen.

```powershell safe
# Actieve NRPT-regels voor split-DNS bekijken
Get-DnsClientNrptPolicy | Format-Table Namespace, NameServers -AutoSize

# Laatste 10 RasClient-gebeurtenissen uit het Application-logboek ophalen
Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'RasClient' } -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List
```

Wil je een User Tunnel handmatig testen via het ingebouwde telefoonboek zonder de Instellingen-app te gebruiken, dan start je de verbinding met `rasphone.exe`.

```cmd safe
rasphone.exe -d "Bedrijf User Tunnel"
```

## Voorbeeld

Hieronder zie je de uitvoer van een goed functionerende Device Tunnel naast een niet-verbonden User Tunnel.

```text output
Name                 : Bedrijf Device Tunnel
ServerAddress        : aovpn.bedrijf.nl
TunnelType           : Ikev2
AuthenticationMethod : {MachineCertificate}
SplitTunneling       : True
ConnectionStatus     : Connected

Name                 : Bedrijf User Tunnel
ServerAddress        : aovpn.bedrijf.nl
TunnelType           : Ikev2
AuthenticationMethod : {Eap}
SplitTunneling       : True
ConnectionStatus     : Disconnected
```

In deze situatie werkt de machineverbinding naar de domeincontroller, maar is de User Tunnel nog niet opgebouwd. Een controle van het `RasClient`-logboek wijst dan vaak naar een verlopen gebruikerscertificaat of een geblokkeerde UDP-poort 500/4500.

## Veelvoorkomende fouten

- **Device Tunnel uitrollen op Windows 11 Pro**: De Device Tunnel wordt door Windows alleen ondersteund op Enterprise- en Education-edities. Op Pro-werkstations faalt het profiel zonder duidelijke melding in de gebruikersinterface.
- **`Get-VpnConnection` uitvoeren zonder `-AllUserConnection`**: Zonder deze schakeloptie toont PowerShell alleen profielen van de huidige gebruiker, waardoor de Device Tunnel onzichtbaar lijkt.
- **Onjuiste Trusted Network Detection (TND)**: Als de DNS-suffix van het bedrijfsnetwerk verkeerd is geconfigureerd in het AOVPN-profiel, denkt de client op kantoor dat hij extern is en blijft hij onnodig proberen een tunnel op te bouwen.
- **Ontbrekende EKU op het machinecertificaat**: Het machinecertificaat voor de Device Tunnel moet de Extended Key Usage `Client Authentication` (OID `1.3.6.1.5.5.7.3.2`) bevatten en uitgegeven zijn door een CA die de VPN-server vertrouwt.

## Controle achteraf

Controleer na het herstellen van het profiel of de tunnel een geldig IP-adres uit de VPN-pool heeft gekregen en of interne bronnen bereikbaar zijn.

```powershell safe
# IP-configuratie van de VPN-interface controleren
Get-NetIPConfiguration | Where-Object { $_.InterfaceAlias -match "VPN|Tunnel" }

# Bereikbaarheid van een interne domeincontroller testen
Test-NetConnection -ComputerName "dc01.bedrijf.local" -Port 389
```

---
id: win-net-wifi-6e-7-band-voorkeur-roaming
title: Wi-Fi 6E en Wi-Fi 7 adapterinstellingen op Windows 11 optimaliseren
category: windows
subcategory: Netwerk op de client
description: Bekijk en configureer geavanceerde Wi-Fi 6E/7-adapterinstellingen zoals Roaming Aggressiveness, voorkeursband (5/6 GHz) en kanaalbreedte op Windows 11.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Wi-Fi 6E, Wi-Fi 7, PowerShell, Netsh]
tags: [wifi-6e, wifi-7, roaming-aggressiveness, voorkeursband, 6-ghz, kanaalbreedte, netsh-wlan, get-netadapteradvancedproperty, draadloos, windows-11]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-netsh-wlan-interface, windows-powershell-get-netipconfiguration-client-netwerk, win-net-tcp-autotuning-mtu-netsh-int]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne kantooromgevingen met Wi-Fi 6E (6 GHz) of Wi-Fi 7 (802.11be) klagen gebruikers soms over "sticky clients" die te lang aan een zwak 2,4 GHz-toegangspunt blijven hangen, of juist over onstabiele verbindingen door te agressief roamen. Met `netsh wlan` en `Set-NetAdapterAdvancedProperty` controleer en stem je bandvoorkeur, roaming-gedrag en kanaalbreedte gericht af op de kantooromgeving.

## Belangrijkste onderdelen en parameters

De exacte weergavenamen van geavanceerde eigenschappen hangen af van de chipsetleverancier (zoals Intel, Qualcomm of MediaTek), maar de onderstaande kerninstellingen komen bij vrijwel elke Wi-Fi 6E/7-driver terug.

| Instelling | Typische waarden | Effect op de client |
| --- | --- | --- |
| `Roaming Aggressiveness` | `1. Lowest` t/m `5. Highest` (standaard `3. Medium`) | Bepaalt bij welk signaalverlies de adapter een ander toegangspunt zoekt |
| `Preferred Band` | `No Preference`, `Prefer 5GHz band`, `Prefer 6GHz band` | Geeft voorkeur aan minder drukke 5 GHz- of 6 GHz-kanalen |
| `Ultra High Band (6GHz)` | `Enabled` / `Disabled` | Schakelt ondersteuning voor de 6 GHz-band in of uit |
| `Channel Width for 5GHz` / `6GHz` | `Auto`, `20 MHz Only` | Bepaalt maximale bandbreedte (80/160/320 MHz bij `Auto`) |
| `802.11n/ac/ax Wireless Mode` | `802.11ax` / `802.11be` | Bepaalt de hoogste toegestane Wi-Fi-generatie |

## Stappenplan en commando's

Controleer eerst welke Wi-Fi-standaarden en frequentiebanden de huidige driver ondersteunt en met welke band de laptop momenteel verbonden is.

```cmd safe
netsh wlan show drivers
netsh wlan show interfaces
```

Vraag daarna alle geavanceerde eigenschappen van de draadloze adapter op met PowerShell, zodat je de exacte `DisplayName` en geldige `ValidDisplayValues` ziet voordat je iets aanpast.

```powershell safe
# Alle geavanceerde eigenschappen van de Wi-Fi-adapter tonen
Get-NetAdapterAdvancedProperty -Name "Wi-Fi" |
    Select-Object DisplayName, DisplayValue, RegistryKeyword, ValidDisplayValues |
    Format-Table -AutoSize
```

Pas vervolgens de roaming-agressiviteit en de voorkeursband aan vanuit een verhoogde PowerShell-sessie. De adapter herstart hierbij kortstondig (1 tot 3 seconden verbindingsonderbreking).

```powershell change admin
# Roaming iets minder agressief of juist hoger instellen op basis van kantoordichtheid
Set-NetAdapterAdvancedProperty -Name "Wi-Fi" -DisplayName "Roaming Aggressiveness" -DisplayValue "4. Medium-High"

# Voorkeur instellen op de 5 GHz- of 6 GHz-band (gebruik de exacte waarde uit ValidDisplayValues)
Set-NetAdapterAdvancedProperty -Name "Wi-Fi" -DisplayName "Preferred Band" -DisplayValue "3. Prefer 5GHz band"
```

## Voorbeeld

Hieronder zie je een fragment uit `netsh wlan show interfaces` op een Windows 11-laptop die verbonden is via Wi-Fi 6E op de 6 GHz-band.

```text output
    Name                   : Wi-Fi
    Description            : Intel(R) Wi-Fi 6E AX211 160MHz
    State                  : connected
    SSID                   : Bedrijf-Corp
    Radio type             : 802.11ax
    Authentication         : WPA3-Enterprise 192-bit
    Band                   : 6 GHz
    Channel                : 37
    Receive rate (Mbps)    : 2402
    Transmit rate (Mbps)   : 2402
    Signal                 : 86%
```

De uitvoer bevestigt dat de adapter daadwerkelijk op 6 GHz (`Channel 37`) met `WPA3-Enterprise` en een linksnelheid van 2402 Mbps verbonden is.

## Veelvoorkomende fouten

- **WPA2 gebruiken op een 6 GHz-SSID**: De Wi-Fi 6E- en Wi-Fi 7-standaard verplichten WPA3 (of OWE) op de 6 GHz-band. Een Windows 11-client ziet het 6 GHz-netwerk niet als het toegangspunt alleen WPA2 aanbiedt.
- **`Roaming Aggressiveness` op `5. Highest` zetten in een open kantoor**: De client gaat dan continu scannen en schakelen tussen naburige access points, wat haperingen veroorzaakt tijdens Teams-vergaderingen.
- **Verouderde OEM-driver op Windows 11**: Voor Wi-Fi 7 (802.11be) zijn minimaal Windows 11 versie 24H2 en een gecertificeerde Wi-Fi 7-driver vereist; anders valt de adapter terug op 802.11ax.
- **Verkeerde `DisplayValue` doorgeven aan `Set-NetAdapterAdvancedProperty`**: De numerieke voorvoegsels (zoals `3. Prefer 5GHz band`) verschillen per driverversie. Controleer altijd eerst `ValidDisplayValues`.

## Controle achteraf

Controleer na het aanpassen van de adapterinstellingen of de waarden zijn vastgelegd en of de client op de gewenste band verbindt.

```powershell safe
# Aangepaste eigenschappen verifiëren
Get-NetAdapterAdvancedProperty -Name "Wi-Fi" |
    Where-Object { $_.DisplayName -match "Roaming|Band|Channel" } |
    Format-Table DisplayName, DisplayValue -AutoSize

# Actuele band en signaalsterkte controleren
netsh wlan show interfaces | Select-String "Radio type|Band|Channel|Signal"
```

---
id: win-net-ipv4-dhcp-release-renew-apipa
title: APIPA (169.254.x.x) en DHCP-clientproblemen op Windows 11 diagnosticeren
category: windows
subcategory: Netwerk op de client
description: Los APIPA-adressen (169.254.x.x) en falende DHCP-leases op Windows 11 op met ipconfig, PowerShell-netwerkcmdlets en het Dhcp-Client-gebeurtenislogboek.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, DHCP, TCP/IP, PowerShell]
tags: [apipa, dhcp, ipconfig, 169-254, dhcp-client, lease, event-log, netwerkproblemen, windows-11, ipv4]
wp: [B1-K1-W3, B1-K2-W2]
related: [ipconfig-ip-configuratie, windows-powershell-get-netipconfiguration-client-netwerk, win-net-network-location-awareness-nla]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows 11-werkstation een IPv4-adres in het bereik `169.254.0.0/16` (APIPA) krijgt, heeft de DHCP-client geen geldig aanbod van een DHCP-server ontvangen. Het systeem heeft dan geen standaardgateway en geen toegang tot het bedrijfsnetwerk of internet. Met een gerichte controle van de adapterstatus, `ipconfig` en het `Microsoft-Windows-Dhcp-Client`-logboek stel je vast of de oorzaak lokaal op de client zit of in het netwerk (VLAN, switchpoort of DHCP-scope).

## Belangrijkste onderdelen en parameters

Onderstaande hulpmiddelen gebruik je om stap voor stap de DHCP-status en foutmeldingen te achterhalen.

| Hulpmiddel / Commando | Functie | Waar let je op |
| --- | --- | --- |
| `ipconfig /all` | Toont volledige IPv4-, DHCP- en MAC-gegevens | `Autoconfiguration IPv4 Address` (`169.254.x.x`) en `DHCP Enabled: Yes` |
| `ipconfig /release` | Geeft de huidige DHCP-lease vrij | Verwijdert vastgelopen of verouderde lease |
| `ipconfig /renew` | Stuurt een nieuwe DHCP Discover uit | Time-outmelding wijst op onbereikbare DHCP-server |
| `Get-Service -Name Dhcp` | Controleert de lokale DHCP Client-service | Status moet `Running` en `Automatic` zijn |
| `Microsoft-Windows-Dhcp-Client/Admin` | Logt DHCP-fouten en lease-verlies | Event ID `1001` (geen adres toegewezen) of `1002` (IP-conflict) |

## Stappenplan en commando's

Controleer eerst of de client daadwerkelijk een APIPA-adres gebruikt en of de netwerkadapter een fysieke link (`Up`) heeft.

```powershell safe
# Linkstatus en IPv4-adres per actieve adapter controleren
Get-NetAdapter | Where-Object { $_.Status -eq "Up" } | Select-Object Name, Status, LinkSpeed, MacAddress
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixOrigin, SuffixOrigin
```

Controleer vervolgens of de lokale `Dhcp`-service draait en lees de meest recente foutmeldingen uit het DHCP-clientlogboek.

```powershell safe
# Status van de DHCP Client-service bekijken
Get-Service -Name Dhcp | Select-Object Name, Status, StartType

# Recente fouten uit het Dhcp-Client/Admin-logboek ophalen
Get-WinEvent -LogName "Microsoft-Windows-Dhcp-Client/Admin" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List
```

Vernieuw daarna de lease voor de betreffende adapter via de opdrachtprompt.

```cmd admin
ipconfig /release "Ethernet"
ipconfig /renew "Ethernet"
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-NetIPAddress` wanneer een client op een APIPA-adres is teruggevallen (`PrefixOrigin: WellKnown`), gevolgd door een typische gebeurtenis uit het DHCP-logboek.

```text output
InterfaceAlias IPAddress     PrefixOrigin SuffixOrigin
============== =========     ============ ============
Ethernet       169.254.84.19 WellKnown    Link
Loopback       127.0.0.1     WellKnown    WellKnown

TimeCreated      : 15-12-2026 09:12:04
Id               : 1001
LevelDisplayName : Error
Message          : Your computer was not assigned an address from the network (by the DHCP Server)
                   for the Network Card with network address 0x00155D4A1208.
```

`PrefixOrigin: WellKnown` bevestigt dat Windows zelf een link-local adres heeft gekozen. Event ID `1001` toont dat de client wel een DHCP-verzoek heeft verzonden, maar geen antwoord ontving.

## Veelvoorkomende fouten

- **Uitgeschakelde Windows Firewall-regel voor DHCP-client**: Het blokkeren van inkomend UDP-verkeer op poort 68 voorkomt dat de client DHCP Offer- en ACK-pakketten accepteert.
- **802.1X-authenticatie op de switchpoort gefaald**: De fysieke link staat op `Up`, maar de switch houdt het verkeer tegen of plaatst de poort in een gast-VLAN zonder DHCP-server.
- **Volle DHCP-scope op de server**: De client krijgt geen `DHCP Offer` omdat alle adressen in het subnet zijn uitgegeven; controleer dit samen met de netwerkbeheerder.
- **Vergeten de adapternaam op te geven bij `ipconfig /release`**: Zonder adapternaam verbreekt `ipconfig /release` ook actieve VPN- of andere adapters, wat bij beheer op afstand de sessie direct afbreekt.

## Controle achteraf

Bevestig na `ipconfig /renew` dat `PrefixOrigin` op `Dhcp` staat en dat de standaardgateway bereikbaar is.

```powershell safe
# Controleren op geldig DHCP-adres en standaardgateway
Get-NetIPAddress -InterfaceAlias "Ethernet" -AddressFamily IPv4 | Select-Object IPAddress, PrefixOrigin
Get-NetIPConfiguration -InterfaceAlias "Ethernet" | Select-Object InterfaceAlias, IPv4DefaultGateway, DNSServer
```

---
id: win-net-smb-over-quic-client-toegang
title: SMB over QUIC vanaf een Windows 11-client verbinden zonder VPN
category: windows
subcategory: Netwerk op de client
description: Verbind vanaf een Windows 11-client veilig met een externe bestandsserver via SMB over QUIC op UDP-poort 443 zonder traditionele VPN-verbinding.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, SMB, QUIC, TLS 1.3, PowerShell]
tags: [smb-over-quic, quic, net-use, new-smbmapping, udp-443, tls-1-3, fileshare, zonder-vpn, windows-11, smb-3-1-1]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-net-always-on-vpn-device-user-tunnel, win-net-firewall-out-of-band-blokkades, windows-powershell-get-netipconfiguration-client-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SMB over QUIC verpakt SMB 3.1.1-verkeer in een met TLS 1.3 versleutelde QUIC-tunnel over UDP-poort 443. Hierdoor kunnen thuiswerkers op Windows 11 rechtstreeks en veilig met een bedrijfs-fileshare (op Windows Server 2022 Azure Edition of Windows Server 2025) verbinden zonder dat TCP-poort 445 op internet openstaat en zonder een aparte VPN op te bouwen.

## Belangrijkste onderdelen en parameters

Zowel `net use` als PowerShell ondersteunen het expliciet afdwingen van het QUIC-transport.

| Commando / Onderdeel | Parameter | Functie |
| --- | --- | --- |
| `net use` | `/TRANSPORT:QUIC` | Dwingt SMB over QUIC af zonder terugval naar TCP 445 |
| `New-SmbMapping` | `-TransportType QUIC` | PowerShell-equivalent voor het koppelen van een netwerkschijf via QUIC |
| `Get-SmbConnection` | (geen) | Toont actieve SMB-sessies inclusief dialect (`3.1.1`) en transportstatus |
| `Get-SmbClientConfiguration` | `RequireEncryption` | Controleert versleutelings- en beveiligingsinstellingen van de SMB-client |
| Poort en protocol | UDP 443 | Vereiste uitgaande poort op client-firewall en netwerk |

## Stappenplan en commando's

Controleer eerst of de client de FQDN van de bestandsserver via DNS kan oplossen en of het vertrouwde CA-certificaat op de Windows 11-client aanwezig is.

```powershell safe
# DNS-resolutie van de externe SMB-server controleren
Resolve-DnsName -Name "files.bedrijf.nl"

# Controleren of de SMB-clientconfiguratie SMB over QUIC toestaat
Get-SmbClientConfiguration | Select-Object EnableInsecureGuestLogons, RequireSecuritySignature, BlockNTLM
```

Koppel vervolgens de share expliciet over QUIC met `net use` of via `New-SmbMapping` in PowerShell.

```cmd safe
net use Z: \\files.bedrijf.nl\Projecten /TRANSPORT:QUIC
```

```powershell safe
# Netwerkschijf koppelen via PowerShell met expliciet QUIC-transport
New-SmbMapping -LocalPath "Z:" -RemotePath "\\files.bedrijf.nl\Projecten" -TransportType QUIC -Persistent $true
```

Inspecteer bij verbindingsproblemen het SMBClient-connectiviteitslogboek op de client.

```powershell safe
# Recente SMB-client verbindingsmeldingen opvragen
Get-WinEvent -LogName "Microsoft-Windows-SMBClient/Connectivity" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List
```

## Voorbeeld

Hieronder zie je een geslaagde verbinding met `Get-SmbConnection` nadat de share over QUIC is gekoppeld.

```text output
ServerName       ShareName UserName        Credential      Dialect NumOpens
==========       ========= ========        ==========      ======= ========
files.bedrijf.nl Projecten BEDRIJF\l.smit  BEDRIJF\l.smit  3.1.1   2
```

In het gebeurtenislogboek `Microsoft-Windows-SMBClient/Connectivity` verschijnt bij succes een melding dat het QUIC-transport naar `files.bedrijf.nl` tot stand is gebracht op UDP 443.

## Veelvoorkomende fouten

- **`Test-NetConnection -Port 443` gebruiken als bewijs voor QUIC**: `Test-NetConnection` test uitsluitend TCP. Een open TCP-poort 443 garandeert niet dat uitgaand UDP-verkeer op poort 443 door een hotel- of bedrijfsfirewall wordt doorgelaten.
- **Verbinding maken op IP-adres in plaats van FQDN**: Omdat SMB over QUIC een TLS 1.3-certificaat controleert, faalt de handshake wanneer je een IP-adres gebruikt dat niet als Subject Alternative Name (SAN) in het servercertificaat staat.
- **Niet-vertrouwde certificeringsinstantie (CA)**: Gebruikt de server een intern PKI-certificaat, dan moet het root-CA-certificaat in `Cert:\LocalMachine\Root` op de Windows 11-client staan.
- **Kerberos-authenticatie zonder bereikbare KDC**: Op een extern netwerk zonder directe lijn naar een domeincontroller moet de client kunnen terugvallen op Kerberos KDC Proxy of Microsoft Entra Kerberos; anders faalt de aanmelding.

## Controle achteraf

Verifieer dat de koppeling actief is en bestanden leesbaar zijn via de nieuwe stationsletter.

```powershell safe
# Actieve SMB-mappings en geopende verbindingen controleren
Get-SmbMapping | Format-Table LocalPath, RemotePath, Status -AutoSize
Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Encrypted
```

---
id: win-net-network-location-awareness-nla
title: Network Location Awareness (NlaSvc) diagnosticeren bij verkeerd firewallprofiel
category: windows
subcategory: Diagnostiek en Herstel
description: Los het probleem op waarbij een domein-lid Windows 11-pc vast blijft zitten in het Publieke netwerkprofiel door NlaSvc, DNS en domeincontroller-bereikbaarheid te controleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, NLA, Active Directory, PowerShell, Firewall]
tags: [nla, nlasvc, netprofm, firewallprofiel, domainauthenticated, publiek-netwerk, nltest, dns-srv, windows-11, diagnostiek]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-netwerkprofiel-openbaar-particulier-wijzigen, windows-firewall-profiel-verbinding-controleren, win-net-ipv4-dhcp-release-renew-apipa]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows-werkstation dat lid is van een Active Directory-domein hoort op het bedrijfsnetwerk automatisch het netwerkprofiel `DomainAuthenticated` te krijgen. Blijft de pc toch op `Public` staan, dan blokkeert Windows Defender Firewall vaak RDP, beheertools en bestandsdeling. De oorzaak ligt meestal bij de `NlaSvc`-service (Network Location Awareness) die tijdens het opstarten de domeincontroller niet tijdig kan verifiëren via DNS en LDAP.

## Belangrijkste onderdelen en parameters

NLA bepaalt de netwerkcategorie door eerst de DNS-suffix te vergelijken en daarna via LDAP (poort 389) een domeincontroller te benaderen.

| Onderdeel | Commando / Logboek | Doel van controle |
| --- | --- | --- |
| Netwerkcategorie | `Get-NetConnectionProfile` | Controleert of `NetworkCategory` op `DomainAuthenticated` of `Public` staat |
| NLA-services | `Get-Service NlaSvc, netprofm` | Verifieert dat Network Location Awareness en Network List Service draaien |
| DNS SRV-record | `Resolve-DnsName -Type SRV` | Controleert of `_ldap._tcp.dc._msdcs.<domein>` oplosbaar is |
| DC-verificatie | `nltest /dsgetdc:<domein>` | Test directe bereikbaarheid van een domeincontroller |
| Netwerkprofiel-logboek | `Microsoft-Windows-NetworkProfile/Operational` | Toont wanneer en waarom een netwerkcategorie is toegewezen |

## Stappenplan en commando's

Controleer eerst het huidige netwerkprofiel en de DNS-configuratie van de actieve adapter.

```powershell safe
# Huidige netwerkcategorie en adapter bekijken
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory, IPv4Connectivity

# Controleren of de DNS-server naar de interne AD-DNS wijst
Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.ServerAddresses.Count -gt 0 }
```

Test daarna of het werkstation de benodigde Active Directory SRV-records kan oplossen en een domeincontroller kan bereiken.

```powershell safe
# AD SRV-record voor domeincontrollers opvragen
Resolve-DnsName -Type SRV -Name "_ldap._tcp.dc._msdcs.bedrijf.local"

# Domeincontroller-locatie testen
nltest /dsgetdc:bedrijf.local
```

Als DNS en domeincontroller wel bereikbaar zijn maar het profiel op `Public` is blijven hangen (bijvoorbeeld door een race condition bij het opstarten), herstart je `NlaSvc` en inspecteer je het logboek.

```powershell change admin
# Network Location Awareness herstarten (herstart ook afhankelijke service netprofm)
Restart-Service -Name NlaSvc -Force

# Laatste gebeurtenissen van NetworkProfile bekijken
Get-WinEvent -LogName "Microsoft-Windows-NetworkProfile/Operational" -MaxEvents 10 |
    Select-Object TimeCreated, Id, Message | Format-List
```

## Voorbeeld

Na het oplossen van een verkeerde externe DNS-server en het herstarten van `NlaSvc` schakelt het profiel terug naar `DomainAuthenticated`.

```text output
Name          : bedrijf.local
InterfaceAlias: Ethernet
NetworkCategory: DomainAuthenticated
IPv4Connectivity: Internet
```

In het `NetworkProfile/Operational`-logboek geeft Event ID `10000` aan dat het netwerk is verbonden en herkend als domeinnetwerk.

## Veelvoorkomende fouten

- **Externe DNS (zoals `8.8.8.8`) als secundaire DNS-server ingesteld**: Zodra Windows even terugvalt op de publieke DNS-server, mislukt het opvragen van `_ldap._tcp.dc._msdcs.<domein>` en valt NLA terug op `Public`.
- **Snelle SSD-opstart vóór de netwerkstack gereed is**: Zonder het groepsbeleid *Always wait for the network at computer startup and logon* kan `NlaSvc` te vroeg draaien en het domein missen.
- **Handmatig profiel proberen te wijzigen naar `DomainAuthenticated`**: Met `Set-NetConnectionProfile` kun je alleen tussen `Public` en `Private` schakelen. `DomainAuthenticated` kan uitsluitend door `NlaSvc` na succesvolle DC-authenticatie worden toegekend.
- **Geblokkeerde TCP/UDP-poort 389 op een intern VLAN**: Zelfs als DNS werkt, heeft NLA een antwoord van de domeincontroller op LDAP (poort 389) nodig om het domein te verifiëren.

## Controle achteraf

Bevestig dat zowel het netwerkprofiel als het actieve Windows Defender Firewall-profiel weer op `Domain` staat.

```powershell safe
# Verifiëren dat het domeinprofiel actief is
Get-NetConnectionProfile | Format-Table InterfaceAlias, Name, NetworkCategory -AutoSize
Get-NetFirewallProfile -Name Domain | Select-Object Name, Enabled, DefaultInboundAction
```

---
id: win-net-llmnr-netbios-mdns-naamresolutie
title: Lokale naamresolutie (LLMNR, NetBIOS, mDNS) op Windows-clients veilig beperken
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe LLMNR, NetBIOS over TCP/IP en mDNS werken op Windows 11 en schakel deze fallback-protocollen veilig uit om credential-spoofing te voorkomen.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, LLMNR, NetBIOS, mDNS, PowerShell]
tags: [llmnr, netbios, mdns, naamresolutie, dns-client, hardening, spoofing, ntlmv2, register, windows-11]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-netwerk-arp-nbtstat-client-diagnose, win-net-firewall-out-of-band-blokkades, win-net-network-location-awareness-nla]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client een hostnaam niet via reguliere DNS kan vinden (bijvoorbeeld door een typefout in een UNC-pad zoals `\\fielserver\share`), valt Windows standaard terug op lokale broadcast- en multicast-protocollen: LLMNR, NetBIOS Name Service (NBT-NS) en mDNS. Een aanvaller op hetzelfde subnet kan deze aanvragen beantwoorden en zo NTLMv2-hashes onderscheppen. In een beheerde bedrijfsomgeving met werkende interne DNS schakel je deze fallback-protocollen daarom uit.

## Overzicht van lokale naamresolutieprotocollen

Elke techniek gebruikt een eigen poort en wordt op een andere plek in Windows geconfigureerd.

| Protocol | Poort / Type | Registerlocatie / Configuratie | Waarde om uit te schakelen |
| --- | --- | --- | --- |
| LLMNR | UDP 5355 (multicast `224.0.0.252`) | `HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient` | DWORD `EnableMulticast = 0` |
| NetBIOS (NBT-NS) | UDP 137 (broadcast) | Per adapter via `Win32_NetworkAdapterConfiguration` (`SetTcpipNetbios`) | `2` (Disable NetBIOS over TCP/IP) |
| mDNS | UDP 5353 (multicast `224.0.0.251`) | `HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters` | DWORD `EnableMDNS = 0` |

## Stappenplan en commando's

Controleer eerst de huidige status van NetBIOS op alle actieve netwerkadapters en bekijk of de registersleutels voor LLMNR en mDNS al bestaan.

```powershell safe
# Huidige NetBIOS-instelling per IP-adapter bekijken (0=DHCP, 1=Enabled, 2=Disabled)
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = True" |
    Select-Object Description, TcpipNetbiosOptions

# Huidige LLMNR- en mDNS-registerwaarden controleren
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient" -Name "EnableMulticast" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters" -Name "EnableMDNS" -ErrorAction SilentlyContinue
```

Schakel vervolgens LLMNR, mDNS en NetBIOS over TCP/IP uit vanuit een verhoogde PowerShell-sessie. In een domeinomgeving rol je LLMNR bij voorkeur ook uit via Groepsbeleid (*Turn off multicast name resolution*) en NetBIOS via DHCP-optie `001` (Microsoft Disable Netbios Option).

```powershell change admin
# 1. LLMNR uitschakelen via beleidsregisterwaarde
$dnsPolicyPath = "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient"
if (-not (Test-Path $dnsPolicyPath)) {
    New-Item -Path $dnsPolicyPath -Force | Out-Null
}
Set-ItemProperty -Path $dnsPolicyPath -Name "EnableMulticast" -Type DWord -Value 0

# 2. mDNS uitschakelen in de DNS Client-service
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters" -Name "EnableMDNS" -Type DWord -Value 0

# 3. NetBIOS over TCP/IP uitschakelen op alle actieve IP-adapters
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = True" |
    Invoke-CimMethod -MethodName SetTcpipNetbios -Arguments @{ TcpipNetbiosOptions = [uint32]2 }
```

## Voorbeeld

Na het uitvoeren van de wijzigingen toont `Get-CimInstance` waarde `2` voor alle actieve adapters en geeft `ipconfig /all` aan dat NetBIOS is uitgeschakeld.

```text output
Description                                TcpipNetbiosOptions
===========                                ===================
Intel(R) Ethernet Connection (14) I219-LM                    2
Intel(R) Wi-Fi 6E AX211 160MHz                               2

ReturnValue PSComputerName
=========== ==============
          0
```

Een `ReturnValue` van `0` bevestigt dat de WMI/CIM-methode `SetTcpipNetbios` zonder fouten is uitgevoerd.

## Veelvoorkomende fouten

- **Verouderde netwerkprinters of NAS-apparaten zonder DNS-record**: Apparaten die alleen via NetBIOS-naam of `.local` (mDNS) worden gevonden, zijn na het uitschakelen niet meer op naam bereikbaar. Maak vooraf reguliere DNS A-records aan.
- **Alleen lokale registersleutels aanpassen op een pc die DHCP-opties ontvangt**: Als `TcpipNetbiosOptions` op `0` blijft staan, bepaalt de DHCP-server het gedrag. Configureer daarom zowel de client als de DHCP-server consistent.
- **Vergeten dat `EnableMDNS = 0` een herstart van het systeem vereist**: De `Dnscache`-service leest de parameter tijdens het opstarten van Windows; herstart de client zodat de wijziging volledig actief wordt.
- **LLMNR uitschakelen maar NetBIOS aan laten staan**: Aanvallers luisteren op alle drie de protocollen tegelijk. Het uitschakelen van alleen LLMNR laat het risico via NBT-NS nog steeds open.

## Controle achteraf

Herstart het werkstation (of test na herstart) en verifieer dat alle drie de instellingen actief zijn.

```powershell safe
# Registerwaarden en adapterstatus controleren
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient" -Name "EnableMulticast"
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters" -Name "EnableMDNS"
ipconfig /all | Select-String "NetBIOS over Tcpip"
```

---
id: win-net-tcp-autotuning-mtu-netsh-int
title: Windows TCP Window Auto-Tuning, ECN en interface-MTU controleren
category: windows
subcategory: Netwerk op de client
description: Inspecteer en optimaliseer TCP Window Auto-Tuning, ECN en de interface-MTU op Windows 11 met netsh interface tcp, PowerShell en ping-fragmentatietests.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, TCP/IP, Netsh, PowerShell]
tags: [tcp-autotuning, mtu, ecn, netsh, fragmentatie, doorvoersnelheid, ping, netwerkprestaties, windows-11, subinterface]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-netipconfiguration-client-netwerk, win-net-wifi-6e-7-band-voorkeur-roaming, win-net-wireguard-openvpn-client-windows]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Trage bestandsoverdrachten over snelle gigabit- of VPN-verbindingen, of websites die half laden achter een VPN-tunnel, worden regelmatig veroorzaakt door een verkeerd ingestelde TCP Receive Window Auto-Tuning, problematische ECN-onderhandeling of een te hoge MTU waardoor pakketten worden gefragmenteerd of stilzwijgend wegvallen (Path MTU Black Hole). Met `netsh interface` en PowerShell controleer en herstel je deze instellingen nauwkeurig.

## Belangrijkste onderdelen en parameters

Onderstaande parameters bepalen hoe de Windows TCP/IP-stack de doorvoersnelheid en pakketgrootte beheert.

| Instelling | Commando | Aanbevolen standaardwaarde | Betekenis |
| --- | --- | --- | --- |
| Receive Window Auto-Tuning | `netsh interface tcp show global` | `normal` | Past de TCP-ontvangstbuffer dynamisch aan op bandbreedte en latentie |
| ECN Capability | `netsh interface tcp show global` | `disabled` | Explicit Congestion Notification; kan bij oude routers/firewalls verbindingsproblemen geven |
| Interface MTU | `netsh interface ipv4 show subinterfaces` | `1500` (LAN/Wi-Fi), `1380`-`1420` (VPN) | Maximale pakketgrootte in bytes per interface |
| Path MTU-test | `ping <doel> -f -l <grootte>` | `1472` voor MTU 1500 | `-f` verbiedt fragmentatie; tel 28 bytes (IP + ICMP) op bij de payload |

## Stappenplan en commando's

Bekijk eerst de huidige globale TCP-instellingen en de MTU per netwerkinterface.

```cmd safe
netsh interface tcp show global
netsh interface ipv4 show subinterfaces
```

Je kunt dezelfde MTU-informatie en TCP-instellingen ook overzichtelijk opvragen in PowerShell.

```powershell safe
# Interface-MTU per actieve IPv4-interface bekijken
Get-NetIPInterface -AddressFamily IPv4 |
    Where-Object { $_.ConnectionState -eq "Connected" } |
    Select-Object InterfaceAlias, NlMtu, InterfaceMetric | Format-Table -AutoSize
```

Test de maximale niet-gefragmenteerde pakketgrootte (Path MTU) richting een bestemming of VPN-gateway. Verlaag de waarde achter `-l` (bijvoorbeeld van `1472` naar `1372`) totdat je geen melding meer krijgt dat het pakket gefragmenteerd moet worden.

```cmd safe
ping 10.66.0.1 -f -l 1472
ping 10.66.0.1 -f -l 1372
```

Herstel indien nodig Auto-Tuning naar `normal`, schakel ECN uit of verlaag de MTU van een specifieke VPN- of netwerkinterface vanuit een verhoogde opdrachtprompt.

```cmd admin
netsh interface tcp set global autotuninglevel=normal
netsh interface tcp set global ecncapability=disabled
netsh interface ipv4 set subinterface "Ethernet" mtu=1400 store=persistent
```

## Voorbeeld

Hieronder zie je een fragment uit `netsh interface tcp show global` en de uitvoer van `netsh interface ipv4 show subinterfaces`.

```text output
TCP Global Parameters
==============================================
Receive-Side Scaling State          : enabled
Receive Window Auto-Tuning Level    : normal
Add-On Congestion Control Provider  : default
ECN Capability                      : disabled
RFC 1323 Timestamps                 : disabled

   MTU  MediaSenseState   Bytes In  Bytes Out  Interface
======  ===============  =========  =========  =============
  1500                1  482910440   91204882  Ethernet
  1420                1   34019284   12904112  kantoor
```

In dit voorbeeld gebruikt de WireGuard-interface `kantoor` netjes een verlaagde MTU van `1420` om ruimte te laten voor de VPN-headeroverhead.

## Veelvoorkomende fouten

- **Auto-Tuning permanent op `disabled` zetten als "tweak"**: Hierdoor blijft het TCP-ontvangstvenster beperkt tot 64 KB, waardoor downloads op snelle WAN- of glasvezelverbindingen drastisch vertragen.
- **28 bytes overhead vergeten bij de `ping -f -l`-test**: Een geslaagde ping met `-l 1372` betekent een werkende MTU van `1372 + 28 = 1400`, niet `1372`.
- **`store=persistent` vergeten bij `netsh interface ipv4 set subinterface`**: Zonder `store=persistent` (of als een VPN-client de adapter telkens opnieuw aanmaakt) verdwijnt de aangepaste MTU na een herstart.
- **ECN inschakelen in netwerken met verouderde firewalls**: Sommige oudere netwerkapparatuur laat TCP SYN-pakketten met ECN-vlaggen stilzwijgend vallen, wat leidt tot willekeurige time-outs.

## Controle achteraf

Controleer na eventuele aanpassingen dat de waarden zijn overgenomen en dat de verbinding zonder fragmentatie werkt.

```powershell safe
# Nieuwe MTU en TCP-profiel controleren
Get-NetIPInterface -InterfaceAlias "Ethernet" -AddressFamily IPv4 | Select-Object InterfaceAlias, NlMtu
netsh interface tcp show global | Select-String "Auto-Tuning|ECN"
```

---
id: win-net-firewall-out-of-band-blokkades
title: Inkomende en uitgaande firewallregels voor applicaties en poorten maken met New-NetFirewallRule
category: windows
subcategory: Beveiliging en Endpoint
description: Maak gerichte inkomende en uitgaande Windows Defender Firewall-regels voor specifieke executables en poorten met New-NetFirewallRule in PowerShell.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows Defender Firewall, PowerShell]
tags: [new-netfirewallrule, firewall, blokkeren, uitgaand, inkomend, executable, poorten, beveiliging, powershell, windows-11]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-powershell-get-netfirewallrule-client-inspectie, windows-firewall-profiel-verbinding-controleren, win-net-network-location-awareness-nla]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard staat Windows Defender Firewall al het uitgaande verkeer toe en blokkeert hij ongevraagd inkomend verkeer. In de praktijk moet je soms een specifieke applicatie (`.exe`) volledig blokkeren voor uitgaand internetverkeer, een bepaalde beheerpoort alleen op het domeinprofiel openen of een verdacht proces direct isoleren. Met `New-NetFirewallRule` maak je reproduceerbare en nauwkeurige regels vanuit PowerShell.

## Belangrijkste parameters

In Windows Defender Firewall hebben expliciete `Block`-regels altijd voorrang boven `Allow`-regels binnen hetzelfde profiel.

| Parameter | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| `-DisplayName` | `"Blokkeer LegacyTool uitgaand"` | Herkenbare naam in de Firewall-console en PowerShell |
| `-Direction` | `Inbound` of `Outbound` | Bepaalt de richting van het netwerkverkeer |
| `-Action` | `Block` of `Allow` | Blokkeert of staat het verkeer toe |
| `-Program` | `"C:\Program Files\App\tool.exe"` | Koppelt de regel aan een specifiek uitvoerbaar bestand |
| `-Protocol` | `TCP`, `UDP` of `Any` | Beperkt de regel tot een transportprotocol |
| `-LocalPort` / `-RemotePort` | `443`, `8443`, `8000-8010` | Filtert op lokale (inkomende) of externe (uitgaande) poorten |
| `-Profile` | `Domain`, `Private`, `Public`, `Any` | Bepaalt in welke netwerkprofielen de regel actief is |

## Stappenplan en commando's

Maak eerst een uitgaande blokkaderegel voor een specifieke executable over alle profielen heen.

```powershell change admin
# Uitgaand netwerkverkeer voor een specifieke applicatie volledig blokkeren
New-NetFirewallRule `
    -DisplayName "Blokkeer LegacyTool uitgaand" `
    -Direction Outbound `
    -Action Block `
    -Program "C:\Program Files\LegacyTool\legacy.exe" `
    -Profile Any `
    -Enabled True
```

Maak daarna een gerichte inkomende regel die TCP-poort `8443` uitsluitend toestaat op het domeinprofiel voor een specifieke applicatie en vanaf een intern subnet.

```powershell change admin
# Inkomende poort 8443 alleen toestaan op het Domain-profiel vanaf het beheersubnet
New-NetFirewallRule `
    -DisplayName "Sta BeheerAgent TCP 8443 toe (Domein)" `
    -Direction Inbound `
    -Action Allow `
    -Protocol TCP `
    -LocalPort 8443 `
    -RemoteAddress "10.20.0.0/24" `
    -Program "C:\Program Files\BeheerAgent\agent.exe" `
    -Profile Domain `
    -Enabled True
```

Wil je een regel tijdelijk uitschakelen of weer verwijderen, gebruik dan `Disable-NetFirewallRule` of `Remove-NetFirewallRule`.

```powershell change admin
# Regel tijdelijk uitschakelen
Disable-NetFirewallRule -DisplayName "Blokkeer LegacyTool uitgaand"

# Regel definitief verwijderen
Remove-NetFirewallRule -DisplayName "Blokkeer LegacyTool uitgaand"
```

## Voorbeeld

Na het aanmaken van de regels controleer je de eigenschappen en gekoppelde poort- en applicatiefilters.

```text output
DisplayName                              Direction Action Enabled Profile
===========                              ========= ====== ======= =======
Blokkeer LegacyTool uitgaand             Outbound  Block  True    Any
Sta BeheerAgent TCP 8443 toe (Domein)    Inbound   Allow  True    Domain

LocalPort Protocol
========= ========
8443      TCP
```

De uitvoer bevestigt dat de blokkaderegel actief is op alle profielen en dat poort `8443` strikt beperkt blijft tot `Domain`.

## Veelvoorkomende fouten

- **Omgevingsvariabelen in `-Program` verkeerd noteren in PowerShell**: Gebruik volledige paden (zoals `C:\Program Files\...`) of enkele aanhalingstekens bij `%ProgramFiles%`, omdat dubbele aanhalingstekens in PowerShell variabelen anders interpreteren.
- **Vergeten dat een `Block`-regel altijd wint van `Allow`**: Als een eerdere blokkaderegel op hetzelfde proces of dezelfde poort actief blijft, heeft een nieuwe `Allow`-regel geen effect.
- **`-LocalPort` en `-RemotePort` verwisselen**: Bij een uitgaande regel naar een externe webserver filter je op `-RemotePort 443`, niet op `-LocalPort 443` (de lokale bronpoort is dynamisch).
- **Regel alleen op `Private` testen terwijl de pc op `Public` staat**: Controleer altijd met `Get-NetConnectionProfile` welk profiel actief is op de werkplek.

## Controle achteraf

Verifieer dat de aangemaakte regels actief zijn en controleer het exacte applicatie- en poortfilter.

```powershell safe
# Aangemaakte regels inclusief applicatiepad controleren
Get-NetFirewallRule -DisplayName "*LegacyTool*","*BeheerAgent*" | ForEach-Object {
    [PSCustomObject]@{
        Naam      = $_.DisplayName
        Richting  = $_.Direction
        Actie     = $_.Action
        Profiel   = $_.Profile
        Programma = ($_ | Get-NetFirewallApplicationFilter).Program
    }
} | Format-Table -AutoSize
```

---
id: win-net-rdp-gateway-webclient-avd-client
title: Moderne Windows App gebruiken voor Azure Virtual Desktop en Windows 365
category: windows
subcategory: Windows 11 Beheer
description: Installeer, gebruik en diagnosticeer de moderne Windows App (opvolger van de Remote Desktop-client) voor Azure Virtual Desktop en Windows 365 op Windows 11.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows App, Azure Virtual Desktop, Windows 365, PowerShell]
tags: [windows-app, avd, windows-365, remote-desktop, rdp-shortpath, cloud-pc, webclient, entra-id, windows-11, connectiviteit]
wp: [B1-K1-W3, B1-K1-W1]
related: [remote-desktop-inschakelen-gebruiken, win-net-firewall-out-of-band-blokkades, windows-powershell-get-netipconfiguration-client-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft heeft de klassieke Remote Desktop-client (`msrdcw`) voor eindgebruikers opgevolgd door de moderne **Windows App**. Deze app biedt één centrale ingang voor Azure Virtual Desktop (AVD), Windows 365 Cloud PC's, Microsoft Dev Box en Remote Desktop Services. Als werkplekbeheerder moet je de Windows App kunnen installeren op Windows 11, de webclient als terugvaloptie kennen en netwerk- of aanmeldproblemen richting AVD/Windows 365 snel kunnen diagnosticeren.

## Belangrijkste onderdelen en verbindingspaden

De Windows App ondersteunt moderne Microsoft Entra ID-aanmelding (SSO), meervoudige beeldschermen, dynamische resolutie en RDP Shortpath (UDP) voor lagere latentie.

| Onderdeel | Locatie / Waarde | Functie |
| --- | --- | --- |
| Windows App (client) | Microsoft Store (`MicrosoftCorporationII.Windows365`) | Standaard desktopclient voor AVD en Windows 365 op Windows 11 |
| Webclient | `https://windows.cloud.microsoft` | Browsertoegang zonder lokale installatie |
| Primaire transportpoort | TCP 443 (TLS) | Vereist voor feeds, aanmelding en AVD-gateway |
| RDP Shortpath (optioneel) | UDP 3478 (STUN) / directe UDP-poort | Verbetert beeld- en audiokwaliteit via direct UDP-transport |
| Identiteitscontrole | `dsregcmd /status` | Controleert Entra ID-koppeling en Primary Refresh Token (PRT) voor SSO |

## Stappenplan en commando's

Controleer eerst of de Windows App al op het Windows 11-werkstation is geïnstalleerd of zoek het pakket op via `winget`.

```powershell safe
# Controleren of Windows App (MSIX-pakket) al aanwezig is
Get-AppxPackage -Name "*Windows365*" | Select-Object Name, Version, PackageFullName

# Beschikbaarheid van Windows App in winget controleren
winget search "Windows App" --source msstore
```

Installeer de Windows App via `winget` vanuit de Microsoft Store (of rol de app centraal uit via Microsoft Intune als Microsoft Store-app).

```powershell change admin
# Windows App installeren via winget (Microsoft Store-ID 9N1F85V9T8BN)
winget install --id 9N1F85V9T8BN --source msstore --accept-package-agreements --accept-source-agreements
```

Test bij verbindingsproblemen of de belangrijkste AVD-eindpunten op TCP-poort 443 bereikbaar zijn en controleer de Microsoft Entra ID-status voor Single Sign-On.

```powershell safe
# Bereikbaarheid van AVD-webfeed en gateway testen over TCP 443
Test-NetConnection -ComputerName "rdweb.wvd.microsoft.com" -Port 443
Test-NetConnection -ComputerName "windows.cloud.microsoft" -Port 443

# Entra ID-status en AzureAdPrt controleren voor SSO
dsregcmd /status | Select-String "AzureAdJoined|WorkplaceJoined|AzureAdPrt"
```

## Voorbeeld

Hieronder zie je de verwachte uitvoer wanneer de Windows App is geïnstalleerd en de netwerk- en SSO-controles slagen.

```text output
Name                            Version        PackageFullName
====                            =======        ===============
MicrosoftCorporationII.Windows365 2.0.289.0    MicrosoftCorporationII.Windows365_2.0.289.0_x64__8wekyb3d8bbwe

ComputerName     : rdweb.wvd.microsoft.com
RemotePort       : 443
TcpTestSucceeded : True

AzureAdJoined    : YES
AzureAdPrt       : YES
```

Met `TcpTestSucceeded : True` en `AzureAdPrt : YES` zijn zowel het netwerkpad over HTTPS als de voorwaarden voor naadloze Entra ID-aanmelding in orde.

## Veelvoorkomende fouten

- **Verwarring tussen `mstsc.exe` en de Windows App**: De ingebouwde `mstsc.exe` (Verbinding met extern bureaublad) blijft bedoeld voor directe RDP-verbindingen naar lokale servers of werkstations, terwijl de Windows App verplicht is voor moderne AVD- en Windows 365-feeds.
- **SSL-inspectie op AVD-gatewayverkeer**: Proxy's of firewalls die TLS-inspectie uitvoeren op `*.wvd.microsoft.com` of `*.cloud.microsoft` breken de WebSocket-verbinding of veroorzaken extreme vertraging. Sluit deze domeinen uit van SSL-inspectie.
- **Geblokkeerd UDP-verkeer veroorzaakt haperende Teams-audio**: Zonder UDP (RDP Shortpath) valt de sessie terug op TCP 443 via de gateway. Dat werkt wel, maar geeft hogere latentie bij video en spraak.
- **Verouderde feed-cache na licentiewijziging**: Ziet een gebruiker een nieuw toegewezen Cloud PC niet verschijnen, klik dan in de Windows App op de knop *Vernieuwen* (Refresh) of meld eenmalig af en opnieuw aan.

## Controle achteraf

Start de Windows App, meld aan met het zakelijke Microsoft Entra-account en controleer tijdens een actieve sessie via het verbindingsinformatie-icoon bovenaan de sessiebalk of het transport (`UDP` of `TCP`) en de round-trip time (RTT) binnen normale waarden vallen.

```powershell safe
# Controleren dat de geïnstalleerde Windows App up-to-date is
Get-AppxPackage -Name "*Windows365*" | Select-Object Name, Version, InstallLocation
```
