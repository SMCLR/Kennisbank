---
id: pt-dhcp-server-en-relay
title: Packet Tracer: DHCP-server op Cisco IOS, Server-PT en DHCP Relay (ip helper-address)
category: cisco
subcategory: Packet Tracer
description: Automatische IP-uitgifte inrichten in Packet Tracer: DHCP-pools op een Cisco-router, een centrale DHCP-server met meerdere VLAN-pools en DHCP Relay (ip helper-address) over routers en L3-switches.
kind: procedure
platform: Cisco Packet Tracer 8.x (IOS 15.x en Server-PT)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, DHCP]
tags: [packet tracer, dhcp, ip dhcp pool, ip dhcp excluded-address, ip helper-address, dhcp relay, server-pt, apipa]
wp: [B1-K2-W1]
related: [pt-inter-vlan-router-on-a-stick, pt-layer3-switch-svi-routing, pt-storing-dhcp-en-apipa, pt-dns-http-mail-ntp-syslog-servers]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

In plaats van elke PC handmatig een IP-adres te geven, laat je **DHCP** automatisch IP-adres, subnetmasker, default gateway en DNS-server uitdelen. In Packet Tracer zijn er twee veelgebruikte opties: DHCP direct op een Cisco-router/L3-switch, of op een centrale **Server-PT** (met **DHCP Relay** voor andere VLAN's).

## Optie 1: DHCP-server op een Cisco IOS-router

Sluit altijd eerst de vaste adressen uit (`ip dhcp excluded-address`), zoals gateways, switches, servers en printers:

```cisco change
configure terminal
ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp excluded-address 192.168.20.1 192.168.20.20

ip dhcp pool VLAN10-PERSONEEL
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 192.168.30.10
 domain-name bedrijf.local
exit

ip dhcp pool VLAN20-GASTEN
 network 192.168.20.0 255.255.255.0
 default-router 192.168.20.1
 dns-server 8.8.8.8
exit
end
copy running-config startup-config
```

Verificatie op de router:

```cisco safe
show ip dhcp binding
show ip dhcp pool
```

## Optie 2: Centrale DHCP-server (Server-PT) met `ip helper-address`

Staat de **Server-PT** in VLAN 30 (`192.168.30.10/24`), dan kunnen DHCP Discover-broadcasts vanuit VLAN 10 en VLAN 20 de router niet oversteken.

### 1. Pools aanmaken op Server-PT

Open **Server-PT > Services > DHCP**:
- Zet **Service** op **On**.
- Maak een pool `VLAN10` aan: Default Gateway `192.168.10.1`, DNS `192.168.30.10`, Start IP `192.168.10.50`, Subnet Mask `255.255.255.0`, Max Users `150` → klik **Add**.
- Maak een pool `VLAN20` aan: Default Gateway `192.168.20.1`, DNS `192.168.30.10`, Start IP `192.168.20.50`, Subnet Mask `255.255.255.0`, Max Users `100` → klik **Add**.

### 2. DHCP Relay instellen op de gateway-interfaces

Zet `ip helper-address 192.168.30.10` op elke **inkomende client-gateway** (subinterface bij ROAS of SVI op een L3-switch):

```cisco change
configure terminal
interface GigabitEthernet0/0.10
 ip helper-address 192.168.30.10
exit
interface GigabitEthernet0/0.20
 ip helper-address 192.168.30.10
exit
end
```

Test op een PC in VLAN 10 via **Desktop > IP Configuration > DHCP** of via Command Prompt:

```cmd safe
ipconfig /release
ipconfig /renew
ipconfig /all
```

---
id: pt-dns-http-mail-ntp-syslog-servers
title: Packet Tracer: DNS, HTTP, E-mail, TFTP-backup, NTP en Syslog configureren
category: cisco
subcategory: Packet Tracer
description: Alle belangrijke netwerkdiensten van Server-PT inzetten in een Cisco-lab: DNS-records, websites testen, configuratie-backups naar TFTP, tijd synchroniseren met NTP en centrale logging naar Syslog.
kind: procedure
platform: Cisco Packet Tracer 8.x (Server-PT + Cisco IOS)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, DNS, HTTP, TFTP, NTP, Syslog]
tags: [packet tracer, server-pt, dns, http, tftp, backup, ntp, syslog, logging, e-mail]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-dhcp-server-en-relay, pt-casus-2-middelgroot-bedrijf-l3-switch, pt-storing-nat-acl-en-dns]
status: practice
errorcodes: []
source: Cisco Networking Academy – Packet Tracer | https://www.netacad.com/cisco-packet-tracer | official | 2026-12-08
---

## Doel

Een netwerk leeft pas echt als gebruikers websites op naam kunnen openen, routers dezelfde tijd hebben en configuraties veilig geback-upt worden. Met **Server-PT** (`192.168.30.10/24`) richt je in een paar minuten een complete serveromgeving in.

## 1. DNS- en HTTP-server

1. Geef **Server-PT** een vast IP (`192.168.30.10`, masker `255.255.255.0`, gateway `192.168.30.1`, DNS `192.168.30.10`).
2. **Services > HTTP**: zet HTTP en HTTPS op **On**. Je kunt `index.html` aanpassen om de naam van je bedrijf of casus te tonen.
3. **Services > DNS**: zet DNS op **On** en voeg A-records toe:
   - `intranet.bedrijf.local` → `192.168.30.10`
   - `www.bedrijf.nl` → `203.0.113.10`
4. Test vanaf een PC met **Desktop > Web Browser** (`http://intranet.bedrijf.local`) en in **Command Prompt** met `nslookup intranet.bedrijf.local`.

## 2. Configuratie-backup naar TFTP

Zet op Server-PT **Services > TFTP** op **On**. Maak vanaf elke router of switch een backup van de running-config:

```cisco safe
copy running-config tftp:
```

Vul bij de prompts in:
- `Address or name of remote host []?` → `192.168.30.10`
- `Destination filename [R1-confg]?` → `R1-backup.cfg`

Herstellen vanaf TFTP (bijvoorbeeld na een fout):

```cisco change
copy tftp: running-config
```

## 3. NTP (tijdsynchronisatie)

Zet op Server-PT **Services > NTP** op **On**. Laat routers en switches hun klok synchroniseren met de server:

```cisco change
configure terminal
ntp server 192.168.30.10
service timestamps log datetime msec
end
```

Controleer met:

```cisco safe
show clock
show ntp status
show ntp associations
```

## 4. Centrale Syslog-logging

Zet op Server-PT **Services > SYSLOG** op **On**. Stuur meldingen van routers en switches door naar de Syslog-server:

```cisco change
configure terminal
logging host 192.168.30.10
logging trap informational
end
```

Test door op de router een loopback-interface aan te maken (`interface loopback 0`); binnen een seconde verschijnt de `LINEPROTO-5-UPDOWN`-melding in het Syslog-venster van de server!

---
id: pt-nat-pat-en-port-forwarding
title: Packet Tracer: Static NAT, Dynamic NAT en PAT (Overload)
category: cisco
subcategory: Packet Tracer
description: Hoe je interne RFC 1918-netwerken internettoegang geeft met PAT/Overload, een interne server publiceert met Static NAT of port forwarding, en vertalingen controleert met show ip nat translations.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, NAT, PAT]
tags: [packet tracer, nat, pat, overload, static nat, dynamic nat, port forwarding, ip nat inside, ip nat outside, show ip nat translations]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-statische-en-default-routing, pt-standaard-en-uitgebreide-acl, pt-storing-nat-acl-en-dns, pt-casus-3-twee-vestigingen-ospf-nat]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Privé-adressen (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) zijn niet routeerbaar op internet. Met **NAT/PAT** vertaalt de edge-router interne adressen naar een publiek IP-adres (bijv. `203.0.113.2` op `Gig0/1`).

## Stap 1: `inside` en `outside` markeren op de interfaces

Dit is de meest vergeten stap! Markeer alle LAN-interfaces (of subinterfaces!) als `inside` en de ISP-uplink als `outside`:

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip nat inside
exit
interface GigabitEthernet0/1
 ip nat outside
exit
```

*(Gebruik je Router-on-a-Stick? Zet `ip nat inside` dan op **elke subinterface** `G0/0.10`, `G0/0.20`, enz., niet alleen op de fysieke poort!)*

## Stap 2: PAT / Overload (alle interne clients delen één publiek IP)

```cisco change
configure terminal
access-list 1 permit 192.168.10.0 0.0.0.255
access-list 1 permit 192.168.20.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/1 overload
exit
```

## Stap 3: Static NAT (1-op-1 voor een publieke webserver)

Publiceer interne webserver `192.168.30.10` op publiek IP `203.0.113.10`:

```cisco change
configure terminal
ip nat inside source static 192.168.30.10 203.0.113.10
exit
```

Wil je alleen poort 80 (HTTP) doorsturen op het publieke interface-IP (**Port Forwarding / Static PAT**)?

```cisco change
configure terminal
ip nat inside source static tcp 192.168.30.10 80 interface GigabitEthernet0/1 80
exit
```

## Verificatie

Genereer eerst verkeer vanaf een interne PC naar een ISP-server (bijv. `ping 198.51.100.10` of open de webbrowser), en controleer daarna op de NAT-router:

```cisco safe
show ip nat translations
show ip nat statistics
```

Verwachte uitvoer:

```text output
Pro  Inside global     Inside local       Outside local      Outside global
icmp 203.0.113.2:1     192.168.10.50:1    198.51.100.10:1    198.51.100.10:1
tcp  203.0.113.2:1025  192.168.10.50:1025 198.51.100.10:80   198.51.100.10:80
```

Wil je oude vertalingen wissen tijdens het testen?

```cisco change
clear ip nat translation *
```

---
id: pt-standaard-en-uitgebreide-acl
title: Packet Tracer: Standard en Extended ACL's (inclusief Named ACL en VTY-filter)
category: cisco
subcategory: Packet Tracer
description: Verkeer filteren met Standard en Extended ACL's in Cisco Packet Tracer: plaatsingsregels, in vs. out, impliciete deny any, sequence numbers bewerken en SSH-beheer afschermen met access-class.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331 / 3560 / 3650)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, ACL]
tags: [packet tracer, acl, access-list, standard acl, extended acl, named acl, ip access-group, access-class, impliciete deny, wildcard]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-ssh-en-beheertoegang, pt-nat-pat-en-port-forwarding, pt-storing-nat-acl-en-dns, pt-casus-3-twee-vestigingen-ospf-nat]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Met **Access Control Lists (ACL's)** bepaal je welk verkeer een router of Layer 3-switch wel (`permit`) of niet (`deny`) doorlaat.

## De twee gouden plaatsingsregels

1. **Standard ACL (1–99 / 1300–1999)**: filtert **alleen op bron-IP**. Plaats deze zo **dicht mogelijk bij de bestemming** zodat je niet per ongeluk ook ander verkeer van die bron blokkeert.
2. **Extended ACL (100–199 / 2000–2699)**: filtert op **bron-IP, doel-IP, protocol en poortnummer**. Plaats deze zo **dicht mogelijk bij de bron** zodat geblokkeerd verkeer niet onnodig over het netwerk reist.

> [!WAARSCHUWING] Onderaan elke ACL staat een onzichtbare **`deny any`**. Bevat een ACL alleen een `deny`-regel zonder afsluitende `permit any`, dan blokkeert hij **al** het verkeer op die interface!

## Praktijkvoorbeeld 1: Extended Named ACL (Gasten mogen alleen internet, niet intern)

Gasten (`192.168.20.0/24`) mogen geen enkel privé-netwerk bereiken (`192.168.0.0/16`, `10.0.0.0/8`), behalve DNS naar `192.168.30.10`, en mogen wel alles naar internet:

```cisco change
configure terminal
ip access-list extended GASTEN-FILTER
 remark Sta DNS naar interne DNS-server toe
 permit udp 192.168.20.0 0.0.0.255 host 192.168.30.10 eq 53
 remark Blokkeer overig verkeer naar interne netwerken
 deny ip 192.168.20.0 0.0.0.255 192.168.0.0 0.0.255.255
 deny ip 192.168.20.0 0.0.0.255 10.0.0.0 0.255.255.255
 remark Sta internetverkeer toe
 permit ip 192.168.20.0 0.0.0.255 any
exit

interface GigabitEthernet0/0.20
 ip access-group GASTEN-FILTER in
exit
end
```

## Praktijkvoorbeeld 2: Beheer-SSH afschermen (Standard ACL op VTY)

Alleen het beheer-VLAN (`192.168.99.0/24`) mag via SSH inloggen op de router:

```cisco change
configure terminal
ip access-list standard BEHEER-SSH
 permit 192.168.99.0 0.0.0.255
exit
line vty 0 4
 access-class BEHEER-SSH in
exit
end
```

## Verificatie en een regel tussenvoegen

```cisco safe
show access-lists
show ip interface GigabitEthernet0/0.20
```

Kijk bij `show access-lists` naar de **match-tellers** (`(4 matches)`): zie je tellers oplopen bij een `deny`-regel, dan weet je direct welke regel het pakket tegenhoudt! Met Named ACL's kun je een regel op regelnummer `15` tussenvoegen of verwijderen zonder de hele ACL opnieuw te typen:

```cisco change
configure terminal
ip access-list extended GASTEN-FILTER
 15 permit tcp 192.168.20.0 0.0.0.255 host 192.168.30.10 eq 80
exit
```

---
id: pt-wireless-wlc-en-home-router
title: Packet Tracer: draadloze netwerken (Home Router, AP-PT en Enterprise WLC + LAP)
category: cisco
subcategory: Packet Tracer
description: Draadloze netwerken bouwen in Packet Tracer: van een eenvoudig Access Point met WPA2-PSK tot een centrale Cisco Wireless LAN Controller (WLC 2504/3504) met Lightweight AP's en VLAN-gescheiden SSID's.
kind: procedure
platform: Cisco Packet Tracer 8.x (AP-PT, Home Router, WLC-2504/3504, LAP-PT)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco WLC, Wireless, WPA2, CAPWAP]
tags: [packet tracer, wireless, wifi, wlc, 2504, 3504, lap, capwap, ssid, wpa2, ap-pt, wmp300n]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-apparaten-kiezen-en-modules, pt-vlans-en-accesspoorten, pt-dhcp-server-en-relay, pt-casus-1-klein-kantoor-soho]
status: practice
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

In Packet Tracer kun je zowel een simpel kantoor-Wi-Fi opzetten (met een **AP-PT** of **Home Router**) als een professioneel bedrijfsnetwerk met een **Wireless LAN Controller (WLC-2504 / WLC-3504)** en **Lightweight Access Points (LAP-PT / 3702i)**.

## Laptop of PC voorzien van Wi-Fi

Een standaard Laptop-PT of PC-PT heeft een bekabelde netwerkkaart:
1. Open het apparaat > tab **Physical** > zet het apparaat **uit** (kleine knop).
2. Sleep de bekabelde module weg uit het slot.
3. Sleep de Wi-Fi-module (**WPC300N** voor laptop, **WMP300N** voor PC) in het lege slot.
4. Zet het apparaat weer **aan**.

## Scenario 1: Snel en schoon met een AP-PT (Access Point)

Een **AP-PT** werkt als een transparante Layer 2-bridge naar een switchpoort:
1. Verbind `Port 0` van de AP-PT met een accesspoort op de switch (bijv. in VLAN 20 Gasten).
2. Open **AP-PT > Config > Port 1**:
   - **SSID**: `Bedrijf-Gasten`
   - **Authentication**: `WPA2-PSK`
   - **PSK Pass Phrase**: `WelkomGasten2026!`
3. Verbind de laptop via **Desktop > PC Wireless > Connect > Refresh**, selecteer `Bedrijf-Gasten` en vul de sleutel in. De laptop krijgt nu automatisch een IP uit de DHCP-pool van VLAN 20!

## Scenario 2: Enterprise Wi-Fi met WLC-2504/3504 en LAP-PT

Bij een enterprise-opstelling beheer je alle Access Points centraal vanaf een **WLC** via CAPWAP-tunnels:

1. **Switchpoort naar WLC (`Gig0/1`)**: configureer als **802.1Q trunk** met het Management-VLAN (bijv. VLAN 99) als **Native VLAN**, en de client-VLAN's (bijv. VLAN 10 en 20) als allowed VLAN's.
2. **Switchpoort naar LAP-PT**: configureer als **accesspoort** in het Management-VLAN (VLAN 99) met PoE (of sleep op de LAP-PT een voedingsadapter in het stopcontact op tab **Physical**!).
3. **DHCP voor de LAP**: geef de DHCP-pool van VLAN 99 het management-IP van de WLC mee (of stel de WLC-IP handmatig in op het tabblad Config van de LAP als de WLC in een ander subnet staat).
4. **WLC beheren via de webbrowser** van een beheer-PC in VLAN 99: open `https://<wlc-management-ip>`:
   - Maak onder **Controller > Interfaces** een nieuwe dynamische interface per client-VLAN aan (bijv. `VLAN10-WiFi`, VLAN ID `10`, eigen IP/masker/gateway/DHCP-server).
   - Maak onder **WLANs > Create New** een nieuwe SSID aan (bijv. `Bedrijf-Intern`), koppel die aan interface `VLAN10-WiFi`, stel onder **Security > Layer 2** `WPA+WPA2` met `WPA2 Policy` + `PSK` in, en vink **Status: Enabled** aan.
5. Controleer onder **Wireless > Access Points > All APs** of de LAP is gekoppeld. Verbind nu de laptop met `Bedrijf-Intern` — de laptop krijgt direct een IP uit VLAN 10!

---
id: pt-asa-firewall-basis-en-dmz
title: Packet Tracer: Cisco ASA 5506-X firewall configureren (Inside, Outside, DMZ en NAT)
category: cisco
subcategory: Packet Tracer
description: Complete basisconfiguratie van een Cisco ASA 5506-X firewall in Packet Tracer: beveiligingszones met security-levels, stateful ICMP-inspectie, PAT voor Inside, Static NAT naar een DMZ-webserver en inkomende ACL's.
kind: procedure
platform: Cisco Packet Tracer 8.x (ASA 5506-X / ASA 5505)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco ASA, Firewall, DMZ, NAT]
tags: [packet tracer, asa, 5506-x, firewall, dmz, security-level, nameif, object network, nat, inspect icmp, access-group]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-nat-pat-en-port-forwarding, pt-standaard-en-uitgebreide-acl, pt-casus-5-dmz-asa-firewall-en-beveiliging]
status: official
errorcodes: []
source: Cisco – ASA 5506-X Configuration Guide | https://www.cisco.com/ | official | 2026-12-08
---

## Doel

Een **Cisco ASA** is een stateful firewall met een eigen CLI-syntaxis (anders dan IOS!). Verkeer van een hoog **security-level** (`inside = 100`) naar een lager niveau (`dmz = 50`, `outside = 0`) mag standaard door; andersom (`outside -> dmz` of `outside -> inside`) wordt standaard **geblokkeerd** tenzij je het expliciet toestaat met een ACL.

## Topologie op ASA 5506-X

| Interface | Zone (`nameif`) | Security Level | IP-adres |
|---|---|---|---|
| `GigabitEthernet1/1` | `outside` | `0` | `203.0.113.2 /30` (ISP gateway `203.0.113.1`) |
| `GigabitEthernet1/2` | `inside` | `100` | `192.168.10.1 /24` (Intern LAN) |
| `GigabitEthernet1/3` | `dmz` | `50` | `172.16.10.1 /24` (Publieke Webserver `172.16.10.10`) |

## Stap 1: Interfaces, zones en default route

```cisco change
enable
configure terminal
hostname ASA-FW

interface GigabitEthernet1/1
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit

interface GigabitEthernet1/2
 nameif inside
 security-level 100
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit

interface GigabitEthernet1/3
 nameif dmz
 security-level 50
 ip address 172.16.10.1 255.255.255.0
 no shutdown
exit

route outside 0.0.0.0 0.0.0.0 203.0.113.1
```

## Stap 2: Stateful ICMP-inspectie aanzetten

Standaard inspecteert een ASA wel TCP en UDP, maar **geen ICMP** — waardoor pings naar buiten geen antwoord terugkrijgen! Zet `inspect icmp` aan in de globale policy-map:

```cisco change
configure terminal
policy-map global_policy
 class inspection_default
  inspect icmp
 exit
exit
```

## Stap 3: PAT voor Inside en Static NAT naar de DMZ-webserver

```cisco change
configure terminal
object network INSIDE-NET
 subnet 192.168.10.0 255.255.255.0
 nat (inside,outside) dynamic interface
exit

object network DMZ-WEB
 host 172.16.10.10
 nat (dmz,outside) static 203.0.113.10
exit
```

## Stap 4: Inkomende ACL vanaf Outside naar de DMZ-webserver

Let op: vanaf ASA 8.3+ gebruik je in de ACL het **echte (interne) DMZ-IP** (`172.16.10.10`), niet het publieke NAT-adres!

```cisco change
configure terminal
access-list OUTSIDE-IN extended permit tcp any host 172.16.10.10 eq 80
access-list OUTSIDE-IN extended permit tcp any host 172.16.10.10 eq 443
access-group OUTSIDE-IN in interface outside
end
write memory
```

## Verificatie

```cisco safe
show interface ip brief
show route
show xlate
show conn
```

---
id: pt-voip-ip-telefonie-basis
title: Packet Tracer: Cisco VoIP / IP-telefonie (CallManager Express op 2811)
category: cisco
subcategory: Packet Tracer
description: Werkende IP-telefonie opzetten in Packet Tracer met een Cisco 2811-router (telephony-service), een gescheiden Voice VLAN, DHCP Option 150 en IP-telefoons die elkaar kunnen bellen.
kind: procedure
platform: Cisco Packet Tracer 8.x (Router 2811 + Switch 2960 + IP Phone 7960)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco IOS, VoIP, CME, Voice VLAN]
tags: [packet tracer, voip, telefonie, 2811, telephony-service, option 150, voice vlan, ephone, ephone-dn, 7960]
wp: [B1-K2-W1]
related: [pt-apparaten-kiezen-en-modules, pt-vlans-en-accesspoorten, pt-dhcp-server-en-relay]
status: practice
errorcodes: []
source: Cisco Networking Academy – Packet Tracer | https://www.netacad.com/cisco-packet-tracer | official | 2026-12-08
---

## Doel

In Packet Tracer ondersteunt specifiek de **Cisco 2811-router** het commando `telephony-service` (Cisco Unified Communications Manager Express). Daarmee kun je een werkende telefooncentrale met echte beltonen tussen 7960 IP-telefoons simuleren.

> [!LET OP] Een **IP Phone 7960** op een 2960-switch heeft standaard geen PoE! Open elke IP-telefoon op tabblad **Physical** en sleep de **voedingsadapter** in het stopcontact onderaan de telefoon, anders blijft het scherm zwart.

## Stap 1: Switchpoorten met Data- én Voice-VLAN (`SW1`)

```cisco change
configure terminal
vlan 10
 name DATA
vlan 50
 name VOICE
exit

interface range FastEthernet0/1 - 5
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 50
 spanning-tree portfast
exit

interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk allowed vlan 10,50
exit
```

## Stap 2: Router `2811` — Voice-gateway, DHCP met Option 150 en `telephony-service`

**DHCP Option 150** vertelt elke IP-telefoon het IP-adres van de TFTP/CME-server (`192.168.50.1`) waar hij zijn telefoonnummer kan ophalen:

```cisco change
configure terminal
interface FastEthernet0/0
 no ip address
 no shutdown
exit
interface FastEthernet0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
exit
interface FastEthernet0/0.50
 encapsulation dot1Q 50
 ip address 192.168.50.1 255.255.255.0
exit

ip dhcp excluded-address 192.168.50.1 192.168.50.10
ip dhcp pool VOICE-POOL
 network 192.168.50.0 255.255.255.0
 default-router 192.168.50.1
 option 150 ip 192.168.50.1
exit

telephony-service
 max-dn 10
 max-ephones 10
 ip source-address 192.168.50.1 port 2000
 auto assign 1 to 10
exit

ephone-dn 1
 number 1001
ephone-dn 2
 number 1002
exit
end
copy running-config startup-config
```

## Stap 3: Verifiëren en bellen

Druk 2× op **Fast Forward Time (`Alt+D`)**. Controleer of de telefoons geregistreerd zijn:

```cisco safe
show ephone
```

Open op **Telefoon 1** het tabblad **GUI** (je ziet nummer `1001` rechtsboven), klik op de hoorn, kies `1002` en zie **Telefoon 2** rinkelen (`Ring Out` / `From 1001`)!
