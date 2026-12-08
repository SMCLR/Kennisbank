---
id: pt-casus-1-klein-kantoor-soho
title: Packet Tracer Casus 1 (Beginner): Klein kantoor (SOHO) met VLAN's, ROAS, DHCP en Wi-Fi
category: cisco
subcategory: Packet Tracer
description: Complete praktijkcasus vanaf een leeg canvas in Packet Tracer: een klein kantoor bouwen met 2 VLAN's (Kantoor & Gasten), Router-on-a-Stick, automatische DHCP op de router, Wi-Fi AP en een gasten-ACL met volledige oplossing.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 + 2960 + AP-PT + PC + Laptop)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, VLAN, ROAS, DHCP, Wireless, ACL]
tags: [packet tracer, casus, praktijkopdracht, soho, kantoor, roas, vlan, dhcp, wifi, oplossing, beginner]
wp: [B1-K2-W1, P2-K1-W1]
related: [pt-basisconfiguratie-router-en-switch, pt-inter-vlan-router-on-a-stick, pt-dhcp-server-en-relay, pt-wireless-wlc-en-home-router, pt-casus-2-middelgroot-bedrijf-l3-switch]
status: practice
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Situatieschets en eisen

Een klein administratiekantoor wil een nieuw netwerk met één Cisco 1941-router, één 2960-switch en een Access Point (`AP-PT`):
1. **VLAN 10 (KANTOOR)**: `192.168.10.0/24` voor bekabelde werkplekken (`Fa0/1 - Fa0/12`).
2. **VLAN 20 (GASTEN)**: `192.168.20.0/24` voor draadloze gasten via `AP-PT` op `Fa0/13`, met WPA2-PSK.
3. **VLAN 99 (BEHEER)**: `192.168.99.0/24` voor switch-beheer en Native VLAN.
4. De router verzorgt **Inter-VLAN routing** én **DHCP** voor VLAN 10 en VLAN 20 (eerste 20 adressen gereserveerd).
5. **Beveiligingseis:** Gasten in VLAN 20 mogen het kantoornetwerk (`192.168.10.0/24`) en beheer (`192.168.99.0/24`) **niet** bereiken.

## Topologie

```text output
[PC-Kantoor] --(Fa0/1 VLAN10)--+
                               |
                            [SW1 2960] --(Gig0/1 Trunk)-- (Gig0/0) [R1 1941]
                               |
[Laptop-Gast] ~WiFi~ [AP-PT] --(Fa0/13 VLAN20)-+
```

## Volledige oplossing — Switch (`SW1`)

```cisco change
enable
configure terminal
hostname SW1
no ip domain-lookup
enable secret LabSecret2026!

vlan 10
 name KANTOOR
vlan 20
 name GASTEN
vlan 99
 name BEHEER
exit

interface range FastEthernet0/1 - 12
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
exit

interface FastEthernet0/13
 description Uplink-AP-Gasten
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
exit

interface GigabitEthernet0/1
 description Trunk-naar-R1
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
exit

interface Vlan99
 ip address 192.168.99.2 255.255.255.0
 no shutdown
exit
ip default-gateway 192.168.99.1
end
copy running-config startup-config
```

## Volledige oplossing — Router (`R1`)

```cisco change
enable
configure terminal
hostname R1
no ip domain-lookup
enable secret LabSecret2026!

interface GigabitEthernet0/0
 no ip address
 no shutdown
exit

interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
exit

interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
exit

interface GigabitEthernet0/0.99
 encapsulation dot1Q 99 native
 ip address 192.168.99.1 255.255.255.0
exit

ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp excluded-address 192.168.20.1 192.168.20.20

ip dhcp pool KANTOOR
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
exit

ip dhcp pool GASTEN
 network 192.168.20.0 255.255.255.0
 default-router 192.168.20.1
exit

ip access-list extended GASTEN-IN
 deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255
 deny ip 192.168.20.0 0.0.0.255 192.168.99.0 0.0.0.255
 permit ip 192.168.20.0 0.0.0.255 any
exit

interface GigabitEthernet0/0.20
 ip access-group GASTEN-IN in
exit
end
copy running-config startup-config
```

## Access Point en testmatrix

1. Open `AP-PT > Config > Port 1`: SSID `Kantoor-Gasten`, WPA2-PSK `GastWelkom2026!`.
2. Vervang op `Laptop-Gast` de bekabelde NIC door `WPC300N`, verbind met `Kantoor-Gasten` en zet IP op **DHCP**.
3. Controleer alle 4 eisen:
   - `PC-Kantoor` krijgt `192.168.10.21` via DHCP en pingt `192.168.99.2` (SW1) → **Slaagt**.
   - `Laptop-Gast` krijgt `192.168.20.21` via DHCP en pingt `192.168.20.1` → **Slaagt**.
   - `Laptop-Gast` pingt `192.168.10.21` → **Geblokkeerd** (controleer `show access-lists` op `R1`: tellers op de `deny`-regel lopen op!).

---
id: pt-casus-2-middelgroot-bedrijf-l3-switch
title: Packet Tracer Casus 2 (Gemiddeld): Middelgroot bedrijf met L3-switch, LACP, centrale DHCP/DNS en Port Security
category: cisco
subcategory: Packet Tracer
description: Uitgebreide praktijkcasus: een bedrijfsnetwerk met een 3560 Layer 3 core-switch, twee 2960 access-switches gekoppeld met LACP EtherChannel, 4 VLAN's, centrale Server-PT met DHCP Relay en DNS/HTTP, SSHv2 en Port Security.
kind: procedure
platform: Cisco Packet Tracer 8.x (Catalyst 3560 + 2× 2960 + Server-PT)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, Layer 3 Switch, EtherChannel, DHCP Relay, DNS, Port Security, SSH]
tags: [packet tracer, casus, bedrijfsnetwerk, 3560, l3 switch, lacp, etherchannel, dhcp relay, server-pt, port security, oplossing]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [pt-layer3-switch-svi-routing, pt-etherchannel-lacp-pagp, pt-dhcp-server-en-relay, pt-port-security-en-l2-beveiliging, pt-casus-3-twee-vestigingen-ospf-nat]
status: practice
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Situatieschets en eisen

Een groeiend ICT-bedrijf heeft twee afdelingsvloeren (`SW-ACC1` en `SW-ACC2`) verbonden met één centrale Layer 3-switch (`SW-CORE`, Catalyst 3560):
1. **4 VLAN's:** `10` Directie (`10.10.10.0/24`), `20` Personeel (`10.10.20.0/24`), `30` Servers (`10.10.30.0/24`), `99` Beheer (`10.10.99.0/24`).
2. **Redundante uplinks:** tussen `SW-CORE` en `SW-ACC1` loopt een 2-kabels **LACP EtherChannel** (`Fa0/21-22`, Port-channel 1).
3. **Centrale server** (`SRV1` op `10.10.30.10/24` in VLAN 30) levert DHCP (voor VLAN 10 en 20 via `ip helper-address`), DNS (`intranet.ict.local`) en HTTP.
4. **Beveiliging:** alle switches zijn via **SSHv2** beheerbaar vanuit VLAN 99; clientpoorten op `SW-ACC1` hebben **Port Security** (max 2 MAC's, `sticky`, `violation restrict`) en **PortFast + BPDU Guard**.

## Topologie

```text output
                      [SRV1: 10.10.30.10/24]
                                | (Fa0/1 VLAN 30)
                          [SW-CORE 3560]
                         //            \
       (LACP Po1 Fa0/21-22)             (Gig0/2 Trunk)
                       //                \
               [SW-ACC1 2960]        [SW-ACC2 2960]
               /            \               |
      (Fa0/1 VLAN10)  (Fa0/2 VLAN20)  (Fa0/1 VLAN20)
       [PC-Directie]   [PC-Pers1]      [PC-Pers2]
```

## Volledige oplossing — Core Layer 3-switch (`SW-CORE`)

```cisco change
enable
configure terminal
hostname SW-CORE
no ip domain-lookup
ip routing
ip domain-name ict.local
username beheer privilege 15 secret BeheerCore2026!
crypto key generate rsa general-keys modulus 1024
ip ssh version 2

vlan 10
 name DIRECTIE
vlan 20
 name PERSONEEL
vlan 30
 name SERVERS
vlan 99
 name BEHEER
exit

spanning-tree mode rapid-pvst
spanning-tree vlan 10,20,30,99 root primary

interface Vlan10
 ip address 10.10.10.1 255.255.255.0
 ip helper-address 10.10.30.10
 no shutdown
exit
interface Vlan20
 ip address 10.10.20.1 255.255.255.0
 ip helper-address 10.10.30.10
 no shutdown
exit
interface Vlan30
 ip address 10.10.30.1 255.255.255.0
 no shutdown
exit
interface Vlan99
 ip address 10.10.99.1 255.255.255.0
 no shutdown
exit

interface FastEthernet0/1
 description SRV1-Centraal
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
exit

interface range FastEthernet0/21 - 22
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
 channel-group 1 mode active
exit
interface Port-channel 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
exit

interface GigabitEthernet0/2
 description Trunk-naar-SW-ACC2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
exit

line vty 0 15
 login local
 transport input ssh
exit
end
copy running-config startup-config
```

## Volledige oplossing — Access-switch (`SW-ACC1`)

```cisco change
enable
configure terminal
hostname SW-ACC1
no ip domain-lookup
spanning-tree mode rapid-pvst

vlan 10
 name DIRECTIE
vlan 20
 name PERSONEEL
vlan 30
 name SERVERS
vlan 99
 name BEHEER
exit

interface FastEthernet0/1
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 spanning-tree portfast
 spanning-tree bpduguard enable
exit

interface FastEthernet0/2
 switchport mode access
 switchport access vlan 20
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 spanning-tree portfast
 spanning-tree bpduguard enable
exit

interface range FastEthernet0/21 - 22
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
 channel-group 1 mode active
exit
interface Port-channel 1
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
exit

interface Vlan99
 ip address 10.10.99.11 255.255.255.0
 no shutdown
exit
ip default-gateway 10.10.99.1
end
copy running-config startup-config
```

## Centrale server (`SRV1`) en eindcontrole

1. Geef `SRV1` vast IP `10.10.30.10/24`, gateway `10.10.30.1`, DNS `10.10.30.10`.
2. **Services > DHCP**: zet aan en maak pools voor `10.10.10.0/24` (GW `10.10.10.1`, DNS `10.10.30.10`, start `10.10.10.50`) en `10.10.20.0/24` (GW `10.10.20.1`, DNS `10.10.30.10`, start `10.10.20.50`).
3. **Services > DNS**: zet aan, A-record `intranet.ict.local` → `10.10.30.10`. **Services > HTTP**: On.
4. Verificatie:
   - `show etherchannel summary` op `SW-CORE` en `SW-ACC1` toont `Po1(SU)` met `Fa0/21(P) Fa0/22(P)`.
   - `PC-Directie` krijgt `10.10.10.50`, opent `http://intranet.ict.local` in de browser en kan `ssh -l beheer 10.10.99.1` uitvoeren.

---
id: pt-casus-3-twee-vestigingen-ospf-nat
title: Packet Tracer Casus 3 (Gemiddeld): Hoofdkantoor, Nevenvestiging, OSPF, ISP en PAT
category: cisco
subcategory: Packet Tracer
description: Volledige multi-site casus in Packet Tracer: twee vestigingen gekoppeld via OSPF Area 0, een gesimuleerde ISP-router met externe webserver, PAT/Overload op het hoofdkantoor en automatische verspreiding van de default route.
kind: procedure
platform: Cisco Packet Tracer 8.x (3× 1941 + 2× 2960 + Server-PT)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, OSPF, NAT, PAT, ACL]
tags: [packet tracer, casus, multi-site, ospf, nat, pat, isp, default-information originate, oplossing]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [pt-ospf-single-en-multi-area, pt-nat-pat-en-port-forwarding, pt-storing-ospf-en-routing, pt-casus-4-redundant-bedrijfsnetwerk-hsrp-stp]
status: practice
errorcodes: []
source: Cisco Networking Academy – CCNA Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Situatieschets en topologie

Een bedrijf heeft een **Hoofdkantoor (`R-HQ`)** en een **Nevenvestiging (`R-BR`)**. Alleen het hoofdkantoor heeft een internetverbinding naar **`R-ISP`** (met daarachter publieke webserver `198.51.100.10`). Beide vestigingen moeten elkaar én internet kunnen bereiken.

```text output
[LAN-BR: 192.168.20.0/24] -- [R-BR] ==(10.0.12.0/30)== [R-HQ] ==(203.0.113.0/30)== [R-ISP] -- [WEB-EXT: 198.51.100.10]
                                                          |
                                               [LAN-HQ: 192.168.10.0/24]
```

## Volledige oplossing — `R-ISP` (gesimuleerd internet)

De ISP heeft bewust **geen** routes naar interne `192.168.x.x`-netwerken — alleen naar het publieke `/30`-adres van `R-HQ` (daarom is PAT op `R-HQ` verplicht!):

```cisco change
enable
configure terminal
hostname R-ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.0
 no shutdown
exit
end
```

## Volledige oplossing — Hoofdkantoor (`R-HQ`)

```cisco change
enable
configure terminal
hostname R-HQ
no ip domain-lookup

interface GigabitEthernet0/0
 description LAN-HQ
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
 no shutdown
exit
interface GigabitEthernet0/1
 description WAN-naar-R-BR
 ip address 10.0.12.1 255.255.255.252
 ip nat inside
 no shutdown
exit
interface GigabitEthernet0/2
 description ISP-Uplink
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
exit

ip route 0.0.0.0 0.0.0.0 203.0.113.1

router ospf 1
 router-id 1.1.1.1
 passive-interface GigabitEthernet0/0
 network 192.168.10.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
 default-information originate
exit

access-list 10 permit 192.168.10.0 0.0.0.255
access-list 10 permit 192.168.20.0 0.0.0.255
ip nat inside source list 10 interface GigabitEthernet0/2 overload
end
copy running-config startup-config
```

*(Gebruik je een 2911-router voor `R-HQ`, dan heb je direct 3 Gigabit-poorten `G0/0`–`G0/2` zonder extra module!)*

## Volledige oplossing — Nevenvestiging (`R-BR`)

```cisco change
enable
configure terminal
hostname R-BR
no ip domain-lookup

interface GigabitEthernet0/0
 description LAN-BR
 ip address 192.168.20.1 255.255.255.0
 no shutdown
exit
interface GigabitEthernet0/1
 description WAN-naar-R-HQ
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit

router ospf 1
 router-id 2.2.2.2
 passive-interface GigabitEthernet0/0
 network 192.168.20.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
exit
end
copy running-config startup-config
```

## Verificatie

1. Op `R-BR`: `show ip route` toont zowel `O 192.168.10.0/24` als `O*E2 0.0.0.0/0 [110/1] via 10.0.12.1`.
2. Vanaf een PC in de nevenvestiging (`192.168.20.10`): open `http://198.51.100.10` → website opent!
3. Op `R-HQ`: `show ip nat translations` toont dat `192.168.20.10` vertaald is naar `203.0.113.2`.

---
id: pt-casus-4-redundant-bedrijfsnetwerk-hsrp-stp
title: Packet Tracer Casus 4 (Gevorderd): Hoogbeschikbaar netwerk (HSRP + RSTP + LACP failover)
category: cisco
subcategory: Packet Tracer
description: Gevorderde praktijkcasus voor hoge beschikbaarheid in Packet Tracer: dubbele core Layer 3-switches met HSRP Active/Standby per VLAN (load balancing), gesynchroniseerde RSTP Root Bridges, LACP en volledige failover-tests.
kind: procedure
platform: Cisco Packet Tracer 8.x (2× 3560/3650 + 2960 + 1941)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco IOS, HSRP, RSTP, EtherChannel, High Availability]
tags: [packet tracer, casus, high availability, redundantie, hsrp, rstp, root primary, load balancing, failover, oplossing]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [pt-hsrp-redundant-gateway, pt-stp-en-rstp-configuratie, pt-etherchannel-lacp-pagp, pt-casus-5-dmz-asa-firewall-en-beveiliging]
status: practice
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Situatieschets en ontwerpprincipe

Een bedrijf mag geen *single point of failure* hebben in de core. Daarom plaatsen we twee Layer 3 core-switches (`CORE1` en `CORE2`), met **slimme load balancing**:
- Voor **VLAN 10** (`192.168.10.0/24`, virtuele gateway `.1`): `CORE1` is zowel **RSTP Root Primary** als **HSRP Active** (`priority 150`).
- Voor **VLAN 20** (`192.168.20.0/24`, virtuele gateway `.1`): `CORE2` is zowel **RSTP Root Primary** als **HSRP Active** (`priority 150`).
- Zo loopt verkeer nooit via een omweg (geen suboptimale L2-routing) én neemt de andere core bij uitval direct beide VLAN's over!

## Configuratie `CORE1` (Catalyst 3560)

```cisco change
enable
configure terminal
hostname CORE1
ip routing
spanning-tree mode rapid-pvst
spanning-tree vlan 10 root primary
spanning-tree vlan 20 root secondary

vlan 10
 name VLAN10
vlan 20
 name VLAN20
exit

interface Vlan10
 ip address 192.168.10.2 255.255.255.0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 150
 standby 10 preempt
 no shutdown
exit

interface Vlan20
 ip address 192.168.20.2 255.255.255.0
 standby version 2
 standby 20 ip 192.168.20.1
 standby 20 priority 100
 standby 20 preempt
 no shutdown
exit

interface range FastEthernet0/21 - 22
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 channel-group 1 mode active
exit
interface GigabitEthernet0/1
 description Trunk-naar-ACC1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20
exit
end
copy running-config startup-config
```

## Configuratie `CORE2` (Catalyst 3560)

```cisco change
enable
configure terminal
hostname CORE2
ip routing
spanning-tree mode rapid-pvst
spanning-tree vlan 20 root primary
spanning-tree vlan 10 root secondary

vlan 10
 name VLAN10
vlan 20
 name VLAN20
exit

interface Vlan10
 ip address 192.168.10.3 255.255.255.0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 100
 standby 10 preempt
 no shutdown
exit

interface Vlan20
 ip address 192.168.20.3 255.255.255.0
 standby version 2
 standby 20 ip 192.168.20.1
 standby 20 priority 150
 standby 20 preempt
 no shutdown
exit

interface range FastEthernet0/21 - 22
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 channel-group 1 mode active
exit
interface GigabitEthernet0/1
 description Trunk-naar-ACC1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20
exit
end
copy running-config startup-config
```

## Failover-verificatie

1. Controleer `show standby brief` op beide cores: `CORE1` is Active voor Groep 10 / Standby voor Groep 20; `CORE2` precies andersom.
2. Start op een PC in VLAN 10 (`GW 192.168.10.1`) een ping naar een PC in VLAN 20 (`192.168.20.10`, `GW 192.168.20.1`).
3. Zet `CORE1` uit (of verwijder de uplink naar `ACC1`) en klik 1× op **Fast Forward (`Alt+D`)**: `CORE2` wordt direct **Active** voor zowel Groep 10 als Groep 20 én RSTP Root voor VLAN 10. De ping herstelt volledig!

---
id: pt-casus-5-dmz-asa-firewall-en-beveiliging
title: Packet Tracer Casus 5 (Gevorderd): Bedrijfsnetwerk met Cisco ASA 5506-X en DMZ
category: cisco
subcategory: Packet Tracer
description: Complete security-casus in Packet Tracer: een bedrijf beveiligen met een Cisco ASA 5506-X, drie zones (Inside, DMZ, Outside), publieke webserver in de DMZ via Static NAT, PAT voor medewerkers en strikte toegangsregels.
kind: procedure
platform: Cisco Packet Tracer 8.x (ASA 5506-X + 1941 ISP + 2× 2960 + Server-PT)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco ASA, Firewall, DMZ, NAT, ACL]
tags: [packet tracer, casus, security, asa 5506-x, dmz, firewall, static nat, pat, oplossing]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-asa-firewall-basis-en-dmz, pt-nat-pat-en-port-forwarding, pt-casus-6-storingscasus-kapot-netwerk-herstellen]
status: practice
errorcodes: []
source: Cisco – ASA 5506-X Configuration Guide | https://www.cisco.com/ | official | 2026-12-08
---

## Situatieschets en beveiligingseisen

Een webshop wil haar publieke webserver strikt scheiden van het interne bedrijfsnetwerk met een **Cisco ASA 5506-X**:
1. **Inside (`192.168.10.0/24`, security-level 100):** medewerkers mogen naar internet én naar de DMZ-webserver (HTTP/HTTPS en ping).
2. **DMZ (`172.16.10.0/24`, security-level 50):** webserver `172.16.10.10` is vanaf internet bereikbaar op publiek IP `203.0.113.10`, **uitsluitend** op poort 80 en 443. De DMZ mag **nooit** zelf verbinding maken met Inside!
3. **Outside (`203.0.113.0/24`, security-level 0):** gekoppeld aan `R-ISP` (`203.0.113.1`) met externe klant-PC (`198.51.100.10`).

## Topologie

```text output
[PC-Intern: 192.168.10.10] --(Inside G1/2)-- [ASA 5506-X] --(Outside G1/1)-- [R-ISP] -- [PC-Klant: 198.51.100.10]
                                                  |
                                             (DMZ G1/3)
                                                  |
                                      [WEB-DMZ: 172.16.10.10]
```

## Volledige oplossing — `ASA 5506-X`

```cisco change
enable
configure terminal
hostname ASA-WEBSHOP

interface GigabitEthernet1/1
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.0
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

policy-map global_policy
 class inspection_default
  inspect icmp
 exit
exit

object network INSIDE-LAN
 subnet 192.168.10.0 255.255.255.0
 nat (inside,outside) dynamic interface
exit

object network WEB-DMZ
 host 172.16.10.10
 nat (dmz,outside) static 203.0.113.10
exit

access-list OUTSIDE-TO-DMZ extended permit tcp any host 172.16.10.10 eq 80
access-list OUTSIDE-TO-DMZ extended permit tcp any host 172.16.10.10 eq 443
access-group OUTSIDE-TO-DMZ in interface outside
end
write memory
```

## Beveiligingstestmatrix

| Test | Verwacht resultaat |
|---|---|
| `PC-Klant` opent `http://203.0.113.10` in Web Browser | **Slaagt** (Static NAT + ACL poort 80) |
| `PC-Klant` pingt `203.0.113.10` of `192.168.10.10` | **Geblokkeerd** (geen ICMP toegestaan vanaf Outside) |
| `WEB-DMZ` pingt `192.168.10.10` (Inside) | **Geblokkeerd** (level 50 → level 100 wordt standaard geweigerd) |
| `PC-Intern` pingt `198.51.100.10` en `172.16.10.10` | **Slaagt** (level 100 → 0/50 + PAT + `inspect icmp`) |

---
id: pt-casus-6-storingscasus-kapot-netwerk-herstellen
title: Packet Tracer Casus 6 (Examen-troubleshooting): 8 storingen in een kapot bedrijfsnetwerk opsporen en oplossen
category: cisco
subcategory: Packet Tracer
description: Realistische examen-troubleshootingcasus: een bedrijfsnetwerk met 8 klassieke ingebouwde Cisco-fouten (VLAN, trunk, DHCP relay, OSPF wildcard, NAT inside/outside, ACL, Port Security en gateway), compleet met symptomen, show-uitvoer, diagnose en herstelcommando's.
kind: troubleshooting
platform: Cisco Packet Tracer 8.x (IOS 15.x)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco IOS, Troubleshooting, VLAN, OSPF, NAT, ACL, DHCP, Port Security]
tags: [packet tracer, casus, examen, troubleshooting, storingen, foutopsporing, oplossingen, praktijkexamen, diagnose]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W2]
related: [pt-troubleshooting-stappenplan-osi, pt-storing-vlan-trunk-en-intervlan, pt-storing-dhcp-en-apipa, pt-storing-ospf-en-routing, pt-storing-nat-acl-en-dns]
status: practice
errorcodes: []
source: Cisco Networking Academy – CCNA Troubleshooting Labs | https://www.netacad.com/ | official | 2026-12-08
---

## Situatieschets

Op maandagochtend na een migratie komen 5 storingsmeldingen tegelijk binnen op de servicedesk. Gebruik de symptomen en de `show`-commando's om alle **8 fouten** één voor één te diagnosticeren en te herstellen.

***
### Melding 1: "PC-Verkoop krijgt een 169.254-adres en komt nergens bij"

- **Onderzoek op `SW1` (`show vlan brief`):** `Fa0/5` (waar `PC-Verkoop` op zit) staat in `VLAN 1` in plaats van `VLAN 10`.
- **Onderzoek op `R-HQ` (`show running-config interface Gig0/0.10`):** `ip helper-address` ontbreekt, terwijl de DHCP-server op `192.168.30.10` staat!
- **Oplossing (Fout 1 & Fout 2):**

```cisco change
! Op SW1:
configure terminal
interface FastEthernet0/5
 switchport mode access
 switchport access vlan 10
exit

! Op R-HQ:
configure terminal
interface GigabitEthernet0/0.10
 ip helper-address 192.168.30.10
exit
```

### Melding 2: "Niemand op de 2e verdieping (`SW2`) kan zijn gateway pingen"

- **Onderzoek op `SW1` en `SW2` (`show interfaces trunk`):** de uplink `Gig0/1` op `SW2` toont `Native vlan 1`, terwijl `SW1` op `Native vlan 99` staat én VLAN 20 ontbreekt in `allowed vlan`!
- **Oplossing (Fout 3):**

```cisco change
! Op SW2:
configure terminal
interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
exit
```

### Melding 3: "Nieuwe laptop op `Fa0/8` heeft een rood linklampje"

- **Onderzoek op `SW1` (`show interfaces status err-disabled` & `show port-security interface Fa0/8`):** `Port Status: Secure-shutdown`, `Security Violation Count: 1`. Een medewerker prikte zijn privé-laptop in op een poort met `violation shutdown`.
- **Oplossing (Fout 4):**

```cisco change
! Op SW1 (nadat de juiste werkplek weer is aangesloten):
configure terminal
interface FastEthernet0/8
 shutdown
 no shutdown
exit
```

### Melding 4: "Nevenvestiging (`R-BR`) kan het hoofdkantoor (`192.168.10.0/24`) niet bereiken"

- **Onderzoek op `R-BR` (`show ip ospf neighbor`):** lijst is helemaal leeg!
- **Onderzoek (`show running-config | section router ospf`):** er staat `network 10.0.12.0 0.0.0.252 area 0` (subnetmasker-notatie i.p.v. wildcard `0.0.0.3`!) én `passive-interface GigabitEthernet0/1` op de WAN-poort!
- **Oplossing (Fout 5):**

```cisco change
! Op R-BR:
configure terminal
router ospf 1
 no network 10.0.12.0 0.0.0.252 area 0
 network 10.0.12.0 0.0.0.3 area 0
 no passive-interface GigabitEthernet0/1
exit
```

### Melding 5: "Niemand heeft internet, maar `R-HQ` zelf kan de ISP-server `198.51.100.10` wél pingen"

- **Onderzoek op `R-HQ` (`show ip nat statistics`):** `Gig0/2` (ISP) staat op `inside` en `Gig0/0.10` staat op `outside` (omgedraaid!).
- **Onderzoek (`show access-lists`):** op `Gig0/0.10 in` hangt ACL `BLOK-GAST` met één `deny`-regel en **geen** afsluitende `permit ip any any` (impliciete `deny any` blokkeert alles!).
- **Onderzoek op de interne DNS-server (`192.168.30.10`):** Default Gateway was leeg gelaten (`0.0.0.0`), waardoor DNS-antwoorden buiten VLAN 30 nooit aankwamen.
- **Oplossing (Fout 6, 7 & 8):**

```cisco change
! Op R-HQ:
configure terminal
interface GigabitEthernet0/2
 no ip nat inside
 ip nat outside
exit
interface GigabitEthernet0/0.10
 no ip nat outside
 ip nat inside
exit
ip access-list extended BLOK-GAST
 permit ip any any
exit
end
copy running-config startup-config
```

Stel tot slot op Server-PT (`192.168.30.10`) de Default Gateway in op `192.168.30.1`. Controleer met `show ip ospf neighbor`, `show ip nat translations`, `ipconfig /renew` en een webbrowser-test op `http://198.51.100.10` dat alle 5 meldingen volledig zijn opgelost.
