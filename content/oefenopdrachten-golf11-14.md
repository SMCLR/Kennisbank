---
id: oefen-cisco-statische-nat-server
title: Oefenopdracht: Een interne webserver bereikbaar maken met statische NAT
category: oefenopdrachten
subcategory: nat
description: Koppel een publiek adres vast aan een interne webserver en test de verbinding van buitenaf.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, NAT, statische NAT]
tags: [oefenopdracht, cisco, nat, statische nat, webserver, dmz]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een interne server bereikbaar vanaf het externe netwerk met een vaste één-op-één vertaling, en je toont aan dat de vertaling werkt.

## Voorbereiding

Gebruik Packet Tracer of een lab met één router, een interne webserver (192.168.10.10/24), een externe testpc en een uitgangsnetwerk 203.0.113.0/24. De router heeft een binnenkant (Gi0/0, 192.168.10.1/24) en een buitenkant (Gi0/1, 203.0.113.1/24). Het publieke adres voor de server is 203.0.113.10.

## Opdracht

1. Markeer Gi0/0 als `ip nat inside` en Gi0/1 als `ip nat outside`.
2. Maak de statische koppeling tussen 192.168.10.10 en 203.0.113.10.
3. Open vanaf de externe pc de webpagina op 203.0.113.10.
4. Bekijk de vertaaltabel en de NAT-statistieken.
5. Leg uit waarom de koppeling er ook staat als er geen verkeer is.

## Voorbeeldcommando's

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip nat inside
interface GigabitEthernet0/1
 ip nat outside
exit
ip nat inside source static 192.168.10.10 203.0.113.10
end
```

```cisco safe
show ip nat translations
show ip nat statistics
```

Een statische vertaling blijft in de tabel staan tot je haar verwijdert. Een dynamische vertaling verdwijnt na een time-out.

## Controle achteraf

- `show ip nat translations` toont de regel met 192.168.10.10 als inside local en 203.0.113.10 als inside global.
- De externe pc krijgt de webpagina te zien en de teller `Hits` in `show ip nat statistics` loopt op.
- De server zelf gebruikt 203.0.113.10 als bronadres bij uitgaand verkeer.
- Je kunt uitleggen waarom statische NAT geschikt is voor een server en PAT niet.

---
id: oefen-cisco-ios-upgrade-tftp
title: Oefenopdracht: Een IOS-image via TFTP bijwerken en de bootvolgorde instellen
category: oefenopdrachten
subcategory: beheer
description: Kopieer een nieuw image naar de flash, controleer de integriteit en stel het in als opstartimage.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, TFTP, flash]
tags: [oefenopdracht, cisco, ios, upgrade, tftp, bootvolgorde]
wp: [B1-K1-W3]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je werkt het besturingssysteem van een router of switch bij op een gecontroleerde manier: eerst een back-up, dan kopiëren, verifiëren en pas daarna de opstartvolgorde aanpassen.

## Voorbereiding

Je hebt een lab-apparaat met voldoende vrije flash, een TFTP-server (bijvoorbeeld 192.168.1.50) met een image en een bijbehorende MD5-waarde van de leverancier. Gebruik nooit een productieapparaat voor deze oefening.

## Opdracht

1. Noteer de huidige versie en de vrije ruimte in de flash.
2. Maak een back-up van de configuratie naar de TFTP-server.
3. Kopieer het nieuwe image naar de flash.
4. Controleer de MD5-waarde van het bestand.
5. Stel het nieuwe image in als opstartimage en sla de configuratie op.
6. Controleer de bootvariabele voordat je herstart.

## Voorbeeldcommando's

```cisco safe
show version
dir flash:
copy running-config tftp://192.168.1.50/lab-backup.cfg
copy tftp://192.168.1.50/<imagebestand>.bin flash:
verify /md5 flash:<imagebestand>.bin <md5-waarde>
```

```cisco change
configure terminal
boot system flash:<imagebestand>.bin
end
copy running-config startup-config
show bootvar
```

Op sommige switches heet het controlecommando `show boot`. Nieuwere modellen gebruiken soms een installatiemodus met eigen commando's. Raadpleeg dan de documentatie van het model.

## Herstarten

Een herstart onderbreekt alle verbindingen via dit apparaat.

```cisco danger
reload
```

## Controle achteraf

- `verify /md5` geeft dezelfde waarde als de leverancier publiceert.
- `show bootvar` toont het nieuwe image als eerste in de bootvolgorde.
- Na de herstart toont `show version` de nieuwe versie en is de configuratie intact.
- Je weet hoe je het oude image als terugvalpunt kunt opgeven.

---
id: oefen-cisco-dai
title: Oefenopdracht: Dynamic ARP Inspection instellen bovenop DHCP snooping
category: oefenopdrachten
subcategory: switchbeveiliging
description: Houd vervalste ARP-antwoorden tegen met DAI en zoek de geweigerde pakketten terug in de logs.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, DAI, DHCP snooping, ARP]
tags: [oefenopdracht, cisco, dai, dhcp snooping, arp spoofing, switchbeveiliging]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je beschermt een VLAN tegen ARP-spoofing. DAI vergelijkt ARP-pakketten met de DHCP-snoopingtabel en laat vervalste pakketten vallen.

## Voorbereiding

Je hebt een switch met VLAN 10, een uplink naar de DHCP-server (Gi0/1) en twee clientpoorten (Fa0/2 en Fa0/3). Een van de clients krijgt een adres via DHCP. Gebruik een lab, geen productienetwerk.

## Opdracht

1. Zet DHCP snooping aan voor VLAN 10 en markeer de uplink als trusted.
2. Controleer dat de snoopingtabel de DHCP-client bevat.
3. Zet DAI aan voor VLAN 10 en markeer de uplink ook voor ARP als trusted.
4. Geef een client met een vast adres een eigen toegestane ARP-regel, anders wordt zijn verkeer geweigerd.
5. Verstuur vanaf een testclient een ARP-antwoord met een verkeerd IP-MAC-paar.
6. Zoek de weigering terug in de statistieken en in de logs.

## Voorbeeldcommando's

```cisco change
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 10
interface GigabitEthernet0/1
 ip dhcp snooping trust
 ip arp inspection trust
exit
ip arp inspection vlan 10
end
```

```cisco safe
show ip dhcp snooping binding
show ip arp inspection vlan 10
show ip arp inspection statistics vlan 10
show logging
```

Een host met een vast IP-adres staat niet in de snoopingtabel. Geef hem een regel met `arp access-list` en koppel die met `ip arp inspection filter`.

## Controle achteraf

- De bindingtabel toont het MAC-adres, IP-adres, VLAN en de poort van de DHCP-client.
- De teller `Dropped` bij de statistieken loopt op na je test.
- In de logs staat een melding van DAI over het geweigerde pakket.
- Je kunt uitleggen waarom DAI zonder DHCP snooping of statische regels legitiem verkeer blokkeert.

---
id: oefen-cisco-privilege-levels
title: Oefenopdracht: Lokale gebruikers met verschillende privilegeniveaus instellen
category: oefenopdrachten
subcategory: toegangsbeheer
description: Geef een alleen-lezengebruiker en een beheerder elk passende rechten op een router of switch.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, privilege levels, SSH]
tags: [oefenopdracht, cisco, gebruikers, privilege, toegangsbeheer, vty]
wp: [B1-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je past het principe van minimale rechten toe op een netwerkapparaat: elke gebruiker mag alleen wat bij zijn taak hoort.

## Voorbereiding

Je hebt een router of switch met SSH-toegang vanaf een beheerpc. Gebruik wachtwoorden die je alleen voor deze oefening bedenkt en schrijf ze niet in je verslag.

## Opdracht

1. Maak de gebruiker `lezer` met privilegeniveau 1 en de gebruiker `beheer` met niveau 15.
2. Laat de vty-lijnen inloggen met de lokale gebruikersdatabase.
3. Geef niveau 5 het recht om `show ip interface brief` uit te voeren en maak daarvoor de gebruiker `helpdesk`.
4. Log in met elke gebruiker en vergelijk wat er wel en niet kan.
5. Controleer met `show privilege` op welk niveau je zit.

## Voorbeeldcommando's

```cisco change
configure terminal
username lezer privilege 1 secret <wachtwoord>
username helpdesk privilege 5 secret <wachtwoord>
username beheer privilege 15 secret <wachtwoord>
privilege exec level 5 show ip interface brief
line vty 0 4
 login local
 transport input ssh
end
```

```cisco safe
show privilege
show running-config | include username
```

Niveau 1 is de gewone gebruikersmodus. Een hoger niveau erft alle commando's van lagere niveaus. Een gebruiker met niveau 1 komt niet in de beheermodus zonder het enable-wachtwoord.

## Controle achteraf

- `lezer` kan wel `show`-commando's op niveau 1 uitvoeren maar de configuratie niet wijzigen.
- `helpdesk` kan `show ip interface brief` uitvoeren, maar geen `configure terminal`.
- `beheer` komt direct in de beheermodus (`show privilege` geeft 15).
- Geen wachtwoord staat leesbaar in de configuratie.

---
id: oefen-cisco-dualstack-statisch
title: Oefenopdracht: Dual-stack IPv4 en IPv6 met statische routes inrichten tussen twee routers
category: oefenopdrachten
subcategory: routing
description: Configureer IPv4 en IPv6 naast elkaar op twee routers en test de verbinding van pc tot pc.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, IPv4, IPv6, statische routes]
tags: [oefenopdracht, cisco, dual-stack, ipv6, statische route, ping]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt beide protocollen naast elkaar in en ziet dat IPv4 en IPv6 elk een eigen routeringstabel hebben.

## Voorbereiding

Twee routers (R1 en R2) zijn via Gi0/1 verbonden. Elke router heeft een LAN met een pc. Gebruik deze adressen:

| Netwerk | IPv4 | IPv6 |
|---|---|---|
| LAN R1 | 192.168.1.0/24 | 2001:db8:1::/64 |
| Link R1-R2 | 10.0.12.0/30 | 2001:db8:12::/64 |
| LAN R2 | 192.168.2.0/24 | 2001:db8:2::/64 |

## Opdracht

1. Zet IPv6-routering aan op beide routers.
2. Configureer op elke interface zowel een IPv4- als een IPv6-adres.
3. Maak op elke router een statische IPv4-route en een statische IPv6-route naar het LAN aan de andere kant.
4. Stel op de pc's IPv4 en IPv6 handmatig in.
5. Ping van pc naar pc over beide protocollen.

## Voorbeeldcommando's (R1)

```cisco change
configure terminal
ipv6 unicast-routing
interface GigabitEthernet0/1
 ip address 10.0.12.1 255.255.255.252
 ipv6 address 2001:db8:12::1/64
 no shutdown
exit
ip route 192.168.2.0 255.255.255.0 10.0.12.2
ipv6 route 2001:db8:2::/64 2001:db8:12::2
end
```

```cisco safe
show ipv6 interface brief
show ip route static
show ipv6 route static
ping ipv6 2001:db8:2::1
```

Zonder `ipv6 unicast-routing` stuurt een router geen IPv6-verkeer door, ook niet met een statische route.

## Controle achteraf

- Beide tabellen bevatten een route met code `S` naar het andere LAN.
- Een ping van pc naar pc lukt zowel over IPv4 als over IPv6.
- Je ziet in `show ipv6 interface brief` zowel het globale adres als het link-localadres.
- Je kunt uitleggen waarom een ontbrekende IPv6-route de IPv4-verbinding niet raakt.

---
id: oefen-cisco-ospf-passive-default
title: Oefenopdracht: Passive interfaces en een standaardroute verspreiden in OSPF
category: oefenopdrachten
subcategory: routing
description: Stop onnodige OSPF-hello's op LAN-poorten en adverteer een default route naar alle routers.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, OSPF, passive-interface, default route]
tags: [oefenopdracht, cisco, ospf, passive interface, default route, routing]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je beperkt OSPF tot de interfaces waar het nodig is en verspreidt een route naar het internet vanaf één router.

## Voorbereiding

Je hebt drie routers met OSPF-proces 1 in area 0. R1 is de randrouter met een uplink (203.0.113.1/30, de provider is 203.0.113.2). R2 en R3 hebben elk een LAN en onderling punt-tot-puntlinks. OSPF-buren werken al.

## Opdracht

1. Maak op R2 en R3 alle interfaces passive en haal de passive-instelling weg bij de links naar andere routers.
2. Controleer dat de LAN-netwerken nog steeds in OSPF staan.
3. Maak op R1 een statische default route naar de provider.
4. Laat R1 die route aan de andere routers adverteren.
5. Controleer de routeringstabel op R2 en R3.

## Voorbeeldcommando's (R2)

```cisco change
configure terminal
router ospf 1
 passive-interface default
 no passive-interface GigabitEthernet0/1
end
```

## Voorbeeldcommando's (R1)

```cisco change
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.2
router ospf 1
 default-information originate
end
```

```cisco safe
show ip ospf neighbor
show ip protocols
show ip route ospf
```

`default-information originate` adverteert de route alleen als R1 zelf al een default route heeft. Met het sleutelwoord `always` gebeurt dat ook zonder.

## Controle achteraf

- `show ip ospf neighbor` toont dat de buren aan de linkzijde nog steeds in de toestand `FULL` staan.
- Het LAN-netwerk staat nog in de routeringstabellen van de andere routers.
- R2 en R3 tonen `O*E2 0.0.0.0/0` als route.
- Op een LAN-poort worden geen OSPF-hello's meer verstuurd.

---
id: oefen-cisco-l3-switch-svi
title: Oefenopdracht: Inter-VLAN-routing met SVI's op een layer 3-switch
category: oefenopdrachten
subcategory: switching
description: Routeer verkeer tussen VLAN's via virtuele interfaces op een multilayer switch.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, SVI, layer 3-switch]
tags: [oefenopdracht, cisco, svi, inter-vlan routing, layer 3, vlan]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je laat een layer 3-switch zelf het verkeer tussen VLAN's routeren, zonder aparte router.

## Voorbereiding

Je hebt een multilayer switch (bijvoorbeeld een Catalyst 3560 of 3650 in Packet Tracer) met twee pc's: PC1 op poort 1 in VLAN 10 en PC2 op poort 2 in VLAN 20. Gebruik 192.168.10.0/24 en 192.168.20.0/24.

## Opdracht

1. Maak VLAN 10 en VLAN 20 aan en geef ze een naam.
2. Zet de twee poorten in de juiste VLAN's als toegangspoort.
3. Maak een SVI voor elk VLAN met het eerste adres van het subnet.
4. Zet routering aan.
5. Stel de pc's in met het SVI-adres als default gateway en ping tussen de pc's.

## Voorbeeldcommando's

```cisco change
configure terminal
vlan 10
 name VERKOOP
vlan 20
 name BEHEER
interface GigabitEthernet1/0/1
 switchport mode access
 switchport access vlan 10
interface GigabitEthernet1/0/2
 switchport mode access
 switchport access vlan 20
interface vlan 10
 ip address 192.168.10.1 255.255.255.0
 no shutdown
interface vlan 20
 ip address 192.168.20.1 255.255.255.0
 no shutdown
exit
ip routing
end
```

```cisco safe
show vlan brief
show ip interface brief
show ip route connected
```

Een SVI komt pas op `up/up` als er minstens één actieve poort in het VLAN zit. Interfacenamen verschillen per model.

## Controle achteraf

- `show ip interface brief` toont beide SVI's met status `up/up`.
- De routeringstabel bevat twee `C`-routes, één per VLAN.
- PC1 kan PC2 pingen en omgekeerd.
- Zonder `ip routing` lukt de ping niet. Je kunt uitleggen waarom.

---
id: oefen-win-rdp-groep
title: Oefenopdracht: Extern bureaublad inschakelen en beperken tot een specifieke groep
category: oefenopdrachten
subcategory: toegang op afstand
description: Zet RDP aan met netwerkniveau-authenticatie en sta alleen een gekozen groep toe.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, RDP, PowerShell, NLA]
tags: [oefenopdracht, windows, rdp, extern bureaublad, nla, groep]
wp: [B1-K2-W1]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een computer bereikbaar via Extern bureaublad en beperkt wie mag verbinden tot leden van één groep.

## Voorbereiding

Je hebt een Windows 11 Pro-machine (Home kan geen RDP-verbindingen ontvangen), een beheerdersaccount en een tweede machine of gebruiker om mee te testen. Maak een lokale groep `RDP-Gebruikers` en een testgebruiker.

## Opdracht

1. Zet Extern bureaublad aan.
2. Vereis netwerkniveau-authenticatie (NLA).
3. Open de Windows-firewall voor de regelgroep van Extern bureaublad.
4. Voeg de groep `RDP-Gebruikers` toe aan de lokale groep Remote Desktop Users.
5. Test met een lid van de groep en met een gebruiker die er geen lid van is.

## Voorbeeldcommando's

Voer deze uit in een PowerShell-venster als beheerder.

```powershell change
Set-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server' -Name fDenyTSConnections -Value 0
Set-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name UserAuthentication -Value 1
Enable-NetFirewallRule -DisplayGroup 'Remote Desktop'
Add-LocalGroupMember -Group 'Remote Desktop Users' -Member 'RDP-Gebruikers'
```

```powershell safe
Get-LocalGroupMember -Group 'Remote Desktop Users'
Test-NetConnection -ComputerName <computernaam> -Port 3389
```

Op een Nederlandstalige Windows heet de firewallgroep mogelijk anders. Zoek de naam dan op met `Get-NetFirewallRule | Select-Object DisplayGroup -Unique`. Leden van de groep Administrators mogen altijd verbinden.

## Controle achteraf

- `Test-NetConnection` meldt `TcpTestSucceeded : True`.
- Een lid van `RDP-Gebruikers` komt binnen, een gewone gebruiker krijgt een melding dat hij niet mag verbinden.
- De firewallregel geldt alleen voor de profielen waarvoor je dat wilt.
- Je kunt uitleggen waarom poort 3389 niet rechtstreeks aan het internet hoort te hangen.

---
id: oefen-win-bitlocker-herstelsleutel
title: Oefenopdracht: Een BitLocker-herstelsleutel opzoeken en een vergrendelde laptop ontgrendelen
category: oefenopdrachten
subcategory: versleuteling
description: Zoek de herstelsleutel via het juiste beheerportaal en geef hem pas na identificatie van de gebruiker.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [BitLocker, Entra ID, Active Directory]
tags: [oefenopdracht, bitlocker, herstelsleutel, servicedesk, identificatie, versleuteling]
wp: [B1-K2-W2]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je lost een veelvoorkomende servicedeskmelding op: een laptop vraagt om de BitLocker-herstelsleutel. Je zoekt de juiste sleutel en let op identificatie en veiligheid.

## Voorbereiding

Gebruik een testlaptop die versleuteld is met BitLocker, waarvan de sleutel in Entra ID of Active Directory staat. De gebruiker belt je en zegt dat het scherm om een herstelsleutel vraagt.

## Opdracht

1. Controleer de identiteit van de beller via een tweede kanaal, zoals terugbellen op een bekend nummer, en leg dat vast in het ticket.
2. Vraag de beller het sleutel-ID voor te lezen dat op het blauwe scherm staat.
3. Zoek de sleutel op in het beheerportaal van de organisatie en vergelijk het sleutel-ID.
4. Lees de sleutel voor aan de gebruiker. Stuur hem nooit per e-mail of chat.
5. Vraag waarom de herstelmodus startte (bios-update, hardwarewijziging, verplaatsing) en leg dat vast.
6. Laat de beheerder de sleutel na gebruik vernieuwen.

## Voorbeeldcommando's

Zoeken in Active Directory (rechten nodig):

```powershell safe
Get-ADObject -Filter 'objectClass -eq "msFVE-RecoveryInformation"' -SearchBase '<DN van het computerobject>' -Properties msFVE-RecoveryPassword
```

Op de ontgrendelde laptop de beschermers bekijken:

```powershell safe
manage-bde -protectors -get C:
```

Sleutels die in Entra ID staan zoek je in het beheerportaal bij de apparaatgegevens van het toestel.

## Controle achteraf

- De laptop start na het invoeren van de sleutel gewoon op.
- Het ticket noemt hoe de identiteit is vastgesteld en dat het sleutel-ID overeenkwam.
- De oude sleutel is vervangen en de nieuwe staat in het beheerportaal.
- Je kunt uitleggen waarom een herstelsleutel net zo gevoelig is als een wachtwoord.

---
id: oefen-win-afdrukwachtrij
title: Oefenopdracht: Een vastgelopen afdrukwachtrij legen door de spooler te herstarten
category: oefenopdrachten
subcategory: printen
description: Verwijder hangende afdruktaken en start de afdrukservice opnieuw.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Print Spooler, PowerShell]
tags: [oefenopdracht, windows, printen, spooler, afdrukwachtrij, servicedesk]
wp: [B1-K1-W3]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je lost een vastgelopen afdrukwachtrij op en gebruikt eerst de mildste methode voordat je de spooler herstart.

## Voorbereiding

Gebruik een testprinter of een virtuele printer. Laat een afdruktaak vastlopen, bijvoorbeeld door de printer offline te zetten voor je afdrukt. Je hebt beheerdersrechten nodig.

## Opdracht

1. Bekijk de status van de printer en de taken in de wachtrij.
2. Probeer de taken eerst één voor één te verwijderen.
3. Lukt dat niet (taak blijft op Verwijderen staan), stop dan de spooler.
4. Verwijder de bestanden uit de spoolmap.
5. Start de spooler weer en druk een testpagina af.

## Voorbeeldcommando's

```powershell safe
Get-Printer | Select-Object Name, PrinterStatus
Get-PrintJob -PrinterName '<printernaam>'
Get-Service -Name Spooler
```

```powershell change
Get-PrintJob -PrinterName '<printernaam>' | Remove-PrintJob
Stop-Service -Name Spooler -Force
Start-Service -Name Spooler
```

## Waarschuwing: wachtrij leegmaken

Dit verwijdert alle wachtende afdruktaken van alle gebruikers op deze computer. Doe dit pas als de service gestopt is en overleg bij een printserver met de gebruikers.

```powershell danger
Remove-Item -Path "$env:SystemRoot\System32\spool\PRINTERS\*" -Force
```

Start daarna de spooler met `Start-Service -Name Spooler`.

## Controle achteraf

- `Get-Service -Name Spooler` toont de status `Running`.
- `Get-PrintJob` geeft geen openstaande taken meer voor de printer.
- Een testpagina komt zonder fout uit de printer.
- Je kunt uitleggen waarom je eerst de milde methode probeert en wat de gevolgen zijn voor de taken van anderen.
