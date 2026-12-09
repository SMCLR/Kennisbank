---
id: windows-rdp-3389-netwerk-troubleshooting
title: Extern bureaublad (RDP) werkt niet: netwerkkant stap voor stap controleren
category: netwerken
subcategory: Troubleshooting
description: Een diagnosepad voor RDP-verbindingen die niet tot stand komen: naamresolutie, poort 3389, firewallgroep, dienststatus, NLA en het veilig aanbieden van RDP via een gateway.
kind: troubleshooting
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Netwerken, Windows, RDP, Firewall]
tags: [rdp, extern-bureaublad, 3389, test-netconnection, termservice, nla, rd-gateway, firewall, remote-desktop]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Systematisch vinden waarom een RDP-sessie naar een server of werkplek niet lukt, beginnend bij het netwerk.

## Stappen

1. **Naam:** lost de naam op naar het juiste adres?

```powershell
Resolve-DnsName srv-app01.example.local
```

2. **Poort:** antwoordt de machine op TCP 3389?

```powershell
Test-NetConnection srv-app01.example.local -Port 3389
```

3. **Op de doelmachine zelf:** luistert de dienst en staat de firewallregel aan?

```powershell
Get-Service TermService
Get-NetTCPConnection -LocalPort 3389 -State Listen
Get-NetFirewallRule -DisplayGroup "Remote Desktop","Extern bureaublad" -ErrorAction SilentlyContinue |
  Format-Table DisplayName, Enabled, Profile
```

4. **Instelling:** staat Extern bureaublad aan in Instellingen > Systeem > Extern bureaublad, en is de gebruiker lid van de groep *Gebruikers van extern bureaublad*?

## Foutmeldingen en betekenis

| Melding | Waarschijnlijke oorzaak |
| --- | --- |
| "Kan geen verbinding maken met de externe computer" | Poort dicht, machine uit of verkeerd adres |
| Fout over Network Level Authentication (NLA) | Client kan geen domeincontroller bereiken of verouderde client |
| Verbinding valt direct weg | Certificaat- of licentieprobleem op de server |

## Beveiliging

Zet poort 3389 nooit rechtstreeks open naar internet. Gebruik een VPN of een RD Gateway (HTTPS op poort 443) met meervoudige authenticatie.

## Controle achteraf

- Test opnieuw met `Test-NetConnection` en log in met een testaccount.
- Controleer dat de poort vanaf internet niet bereikbaar is.
---
id: windows-vpn-verbinding-powershell-add-vpnconnection
title: Een Windows-VPN-verbinding aanmaken met PowerShell (Add-VpnConnection)
category: netwerken
subcategory: VPN
description: Laat zien hoe je met Add-VpnConnection een IKEv2-VPN-profiel met split tunneling en extra routes aanmaakt, controleert en verwijdert op Windows.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Netwerken, Windows, VPN, IKEv2, PowerShell]
tags: [add-vpnconnection, vpn, ikev2, split-tunneling, add-vpnconnectionroute, rasdial, powershell, windows, thuiswerken]
wp: [B1-K1-W3, P2-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ingebouwd Windows-VPN-profiel op dezelfde manier op meerdere laptops zetten, met alleen het bedrijfsverkeer door de tunnel.

## Profiel aanmaken

```powershell
Add-VpnConnection -Name "Kantoor" -ServerAddress vpn.example.com `
  -TunnelType Ikev2 -EncryptionLevel Required -AuthenticationMethod Eap `
  -SplitTunneling -RememberCredential
```

## Routes voor split tunneling

Met split tunneling gaat alleen verkeer naar opgegeven netwerken door de tunnel:

```powershell
Add-VpnConnectionRoute -ConnectionName "Kantoor" -DestinationPrefix 10.20.0.0/16
Add-VpnConnectionRoute -ConnectionName "Kantoor" -DestinationPrefix 10.30.0.0/16
```

## Verbinden en controleren

```powershell
rasdial "Kantoor"
Get-VpnConnection -Name "Kantoor" | Format-List Name, ServerAddress, TunnelType, SplitTunneling, ConnectionStatus
Get-NetRoute -DestinationPrefix 10.20.0.0/16
rasdial "Kantoor" /disconnect
```

## Verwijderen

```powershell
Remove-VpnConnection -Name "Kantoor" -Force
```

## Let op

- Het juiste tunneltype en de authenticatiemethode hangen af van de VPN-server. Neem die over uit de serverdocumentatie.
- Met `-AllUserConnection` maak je het profiel voor alle gebruikers aan; daarvoor zijn beheerrechten nodig.
- Interne namen werken alleen als ook DNS via de tunnel loopt. Stel daarvoor zo nodig een DNS-suffix of NRPT-regel in.

## Controle achteraf

- Controleer na verbinden dat een intern adres via de VPN-interface gaat (`Find-NetRoute -RemoteIPAddress 10.20.1.10`).
- Controleer dat gewoon internetverkeer niet door de tunnel gaat.
---
id: windows-netwerkdetectie-bestandsdeling-inschakelen
title: Netwerkdetectie en bestands- en printerdeling in Windows inschakelen en controleren
category: netwerken
subcategory: Windows-netwerk
description: Legt uit welke diensten, firewallgroepen en welk netwerkprofiel nodig zijn om andere computers en gedeelde mappen in de Verkenner te zien, en hoe je dat met PowerShell inschakelt.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Netwerken, Windows, SMB, Firewall]
tags: [netwerkdetectie, bestandsdeling, printerdeling, fdrespub, firewallgroep, prive-netwerk, smb, verkenner, windows]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zorgen dat computers in een klein netwerk elkaar en gedeelde mappen kunnen vinden, zonder de firewall verder open te zetten dan nodig.

## Voorwaarden

1. **Netwerkprofiel Privé:** op een Openbaar netwerk staat detectie bewust uit.

```powershell
Get-NetConnectionProfile
Set-NetConnectionProfile -InterfaceAlias "Ethernet" -NetworkCategory Private
```

2. **Diensten:** *Function Discovery Resource Publication* (FDResPub) en *Function Discovery Provider Host* (fdPHost) moeten draaien.

```powershell
Get-Service FDResPub, fdPHost
Set-Service FDResPub -StartupType Automatic; Start-Service FDResPub
```

3. **Firewallgroepen** alleen voor het Privé-profiel. De groepsnamen verschillen per taal, daarom gebruik je de interne naam:

```powershell
Set-NetFirewallRule -Group "@FirewallAPI.dll,-32752" -Profile Private -Enabled True  # Netwerkdetectie
Set-NetFirewallRule -Group "@FirewallAPI.dll,-28502" -Profile Private -Enabled True  # Bestands- en printerdeling
```

## Veelvoorkomende fouten

- De computer verschijnt niet in Netwerk, maar `\\pc-naam\map` werkt wel. Detectie is dan het probleem, niet de deling zelf.
- In bedrijfsnetwerken staat detectie vaak bewust uit via beleid. Gebruik daar vaste paden of DFS in plaats van browsen.

## Controle achteraf

- Open `\\<andere-pc>` in de Verkenner.
- Test de SMB-poort met `Test-NetConnection <andere-pc> -Port 445`.
- Controleer dat op een openbaar netwerk de detectie uit blijft.
---
id: windows-ipv4-voorkeur-boven-ipv6-prefixbeleid
title: Voorkeur voor IPv4 of IPv6 op Windows: prefixbeleid en DisabledComponents
category: netwerken
subcategory: IPv6
description: Legt uit hoe Windows via de prefixbeleidstabel kiest tussen IPv4 en IPv6, hoe je die tabel leest en hoe je IPv4 voorrang geeft zonder IPv6 volledig uit te schakelen.
kind: reference
platform: Windows 10/11 en Windows Server
difficulty: gevorderd
tech: [Netwerken, Windows, IPv6, IPv4]
tags: [ipv6, ipv4, prefixpolicies, disabledcomponents, adresselectie, rfc6724, dual-stack, windows, register]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een dual-stack Windows-machine IPv6 gebruikt naar een server die ook een IPv4-adres heeft, en dat gedrag aanpassen als een IPv6-pad slecht werkt.

## De prefixbeleidstabel

```powershell
netsh interface ipv6 show prefixpolicies
```

Windows kiest het doeladres met de hoogste **precedence**. Standaard staat `::/0` (gewoon IPv6) hoger dan `::ffff:0:0/96` (IPv4 in IPv6-notatie). Daarom wint IPv6 als beide werken.

## IPv4 voorrang geven

Microsoft adviseert IPv6 niet volledig uit te schakelen. Wel kun je IPv4 voorrang geven met de registerwaarde `DisabledComponents`:

```powershell
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip6\Parameters" `
  -Name DisabledComponents -PropertyType DWord -Value 0x20 -Force
```

Een herstart is nodig. De waarde `0x20` betekent: IPv4 heeft voorrang in het prefixbeleid. De waarde `0xFF` schakelt bijna alle IPv6 uit; dat kan onderdelen van Windows en applicaties breken.

## Wanneer is dit zinvol

- Als tijdelijke maatregel wanneer het IPv6-pad van de provider of firewall problemen geeft, tot de oorzaak is opgelost.
- Niet als standaardinstelling: de echte oplossing is het IPv6-pad te repareren.

## Controle achteraf

- Controleer na de herstart met `netsh interface ipv6 show prefixpolicies` dat `::ffff:0:0/96` bovenaan staat.
- Test met `Test-NetConnection www.example.com` welk adres wordt gebruikt.
- Documenteer de wijziging en plan een moment om terug te gaan naar de standaard.
---
id: windows-netadapter-geavanceerde-eigenschappen
title: Geavanceerde netwerkkaartinstellingen beheren met Get-NetAdapterAdvancedProperty
category: netwerken
subcategory: Windows-netwerk
description: Laat zien hoe je snelheid en duplex, jumbo frames, energiebeheer en offloads van een netwerkkaart met PowerShell uitleest en aanpast, en welke instellingen vaak problemen geven.
kind: command
platform: Windows 10/11 en Windows Server
difficulty: gemiddeld
tech: [Netwerken, Windows, Ethernet, PowerShell]
tags: [get-netadapteradvancedproperty, netwerkkaart, speed-duplex, jumbo-frames, energiebeheer, offload, rss, stuurprogramma, ethernet]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De instellingen van een netwerkkaart bekijken en aanpassen zonder door Apparaatbeheer te klikken, bijvoorbeeld bij een link die steeds op 100 Mbit/s blijft hangen.

## Overzicht

```powershell
Get-NetAdapter | Format-Table Name, InterfaceDescription, Status, LinkSpeed, DriverVersion
Get-NetAdapterAdvancedProperty -Name "Ethernet" | Format-Table DisplayName, DisplayValue
```

De namen van eigenschappen (`DisplayName`) verschillen per fabrikant en stuurprogramma. Kijk dus eerst welke er zijn.

## Aanpassen

```powershell
Set-NetAdapterAdvancedProperty -Name "Ethernet" -DisplayName "Speed & Duplex" -DisplayValue "Auto Negotiation"
Set-NetAdapterAdvancedProperty -Name "Ethernet" -DisplayName "Jumbo Packet"  -DisplayValue "Disabled"
```

Een wijziging laat de adapter kort herstarten: de verbinding valt een paar seconden weg.

## Energiebeheer

```powershell
Get-NetAdapterPowerManagement -Name "Ethernet"
Set-NetAdapterPowerManagement -Name "Wi-Fi" -AllowComputerToTurnOffDevice Disabled
```

Dit helpt als de verbinding wegvalt na de slaapstand.

## Veelvoorkomende fouten

- Snelheid vast op 1 Gbit/s Full aan de pc-kant terwijl de switch op auto staat: duplex-mismatch. Zet beide kanten op auto.
- Jumbo frames alleen op de pc aan: pakketten worden op de switch of de andere kant weggegooid.

## Controle achteraf

- Controleer met `Get-NetAdapter` de linksnelheid.
- Controleer met `Get-NetAdapterStatistics` of het aantal ontvangstfouten niet meer oploopt.
---
id: netwerk-windows-server-nic-teaming-lbfo-set-switchkant
title: NIC Teaming op Windows Server: LBFO-team en Switch Embedded Teaming (SET)
category: netwerken
subcategory: Linkaggregatie
description: Legt uit hoe je op Windows Server twee netwerkkaarten bundelt voor redundantie, wanneer je een LBFO-team of SET gebruikt en hoe de switchkant daarop aansluit.
kind: procedure
platform: Windows Server 2019/2022/2025
difficulty: gevorderd
tech: [Netwerken, Windows Server, Linkaggregatie, Hyper-V]
tags: [nic-teaming, lbfo, set, switch-embedded-teaming, new-netlbfoteam, switch-independent, lacp, redundantie, hyper-v]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server laten doorwerken als één netwerkkaart, kabel of switchpoort uitvalt.

## Welke variant

| Variant | Wanneer |
| --- | --- |
| LBFO-team (`New-NetLbfoTeam`) | Fysieke server zonder Hyper-V-switch |
| Switch Embedded Teaming (SET) | Hyper-V-host; Microsoft raadt LBFO onder een virtuele switch af |

## LBFO-team aanmaken

```powershell
New-NetLbfoTeam -Name "Team-LAN" -TeamMembers "NIC1","NIC2" `
  -TeamingMode SwitchIndependent -LoadBalancingAlgorithm Dynamic
Get-NetLbfoTeam
Get-NetLbfoTeamMember
```

- **SwitchIndependent:** de switch hoeft niets te weten. De twee kaarten mogen op verschillende switches zitten. Dit is de veiligste keuze.
- **Lacp:** vereist een LACP-port-channel op de switch, beide kaarten op dezelfde switch of stack.

## SET op een Hyper-V-host

```powershell
New-VMSwitch -Name "vSwitch-LAN" -NetAdapterName "NIC1","NIC2" -EnableEmbeddedTeaming $true
Get-VMSwitchTeam -Name "vSwitch-LAN"
```

SET werkt altijd switch-onafhankelijk; maak op de switch dus geen port-channel.

## Veelvoorkomende fouten

- LACP-modus op de server, maar geen port-channel op de switch: het team komt niet of half op.
- Het IP-adres staat nog op de losse kaart in plaats van op de teaminterface.

## Controle achteraf

- Trek één kabel los tijdens een doorlopende `ping -t`. Er mag hooguit één pakket verloren gaan.
- Controleer met `Get-NetLbfoTeamMember` dat beide leden weer `Active` zijn na het terugplaatsen.
