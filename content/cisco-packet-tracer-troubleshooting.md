---
id: pt-troubleshooting-stappenplan-osi
title: Packet Tracer: systematisch troubleshooten volgens het OSI-model (Laag 1 t/m 7)
category: cisco
subcategory: Packet Tracer
description: Een vast stappenplan om elke storing in Cisco Packet Tracer snel en gestructureerd op te sporen van fysieke kabel tot applicatie, met de exacte controlecommando's per OSI-laag.
kind: troubleshooting
platform: Cisco Packet Tracer 8.x (IOS / ASA / Eindapparaten)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, OSI-model, Troubleshooting]
tags: [packet tracer, troubleshooting, osi, diagnosepad, storing, show commando, ping, tracert, systematisch]
wp: [B1-K1-W1, B1-K2-W2]
related: [pt-simulatiemodus-pdu-analyse, pt-storing-geen-ping-en-arp, pt-storing-vlan-trunk-en-intervlan, pt-casus-6-storingscasus-kapot-netwerk-herstellen]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Troubleshooting Methodology | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Willekeurig instellingen aanpassen bij een storing kost veel tijd en maakt het netwerk vaak kapotter. Met dit **bottom-up OSI-stappenplan** vind je elke fout in Packet Tracer binnen enkele minuten.

## Het 7-lagen controleplan

| Laag | Wat controleer je? | Commando's / controles |
|---|---|---|
| **Laag 1 (Fysiek)** | Staat het apparaat aan (3650-voeding!)? Zit de juiste kabel op de juiste poort? Zijn de linklampjes groen? | `show ip interface brief` (Status = `up`), `show interfaces status` |
| **Laag 2 (Data Link)** | Zit de PC in het juiste VLAN? Is de uplink een trunk met het juiste allowed/native VLAN? Blokkeert Port Security (`err-disabled`) of STP? | `show vlan brief`, `show interfaces trunk`, `show mac address-table`, `show port-security`, `show spanning-tree` |
| **Laag 3 (Netwerk)** | Heeft de PC het juiste IP, subnetmasker én default gateway? Kent elke router onderweg zowel het doelnetwerk als het terugweg-netwerk? | `ipconfig /all` (PC), `ping <gateway>`, `tracert <doel>`, `show ip route`, `show ip ospf neighbor` |
| **Laag 4 (Transport)** | Blokkeert een Extended ACL of ASA-firewall de specifieke TCP/UDP-poort? Doet NAT/PAT zijn werk? | `show access-lists`, `show ip nat translations`, Complex PDU in Simulation Mode |
| **Laag 7 (Applicatie)** | Werkt een IP-adres wel maar een domeinnaam niet? Staat de service (HTTP/DNS/DHCP) op Server-PT wel op **On**? | `nslookup <naam>`, Web Browser op IP testen, Server-PT tab **Services** |

## De gouden "Divide-and-Conquer" ping-volgorde vanaf een PC

Voer bij een klacht *"ik kan de server niet bereiken"* altijd deze 4 pings in vaste volgorde uit:

1. `ping 127.0.0.1` → test de eigen TCP/IP-stack.
2. `ping <eigen default gateway>` → test Laag 1, 2 (VLAN/switch) en eigen IP/subnetmasker.
3. `ping <IP van het doel>` → test routing, ACL's en NAT tussen beide netwerken.
4. `ping <domeinnaam van het doel>` → test DNS.

Zodra stap 2 slaagt maar stap 3 faalt, weet je direct dat het probleem **achter de gateway** (routing, NAT, ACL of het doel-VLAN) zit en hoef je niet meer op de access-switch te zoeken!

---
id: pt-storing-geen-ping-en-arp
title: Packet Tracer troubleshooting: Ping mislukt (Request timed out vs. Destination host unreachable)
category: cisco
subcategory: Packet Tracer
description: Hoe je direct aan de foutmelding van ping ziet wat er mis is in Packet Tracer: het verschil tussen Request timed out, Destination host unreachable, eerste-ping timeout door ARP en asymmetrische routing.
kind: troubleshooting
platform: Cisco Packet Tracer 8.x
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, ICMP, ARP]
tags: [packet tracer, ping mislukt, request timed out, destination host unreachable, arp, gateway, tracert, troubleshooting]
wp: [B1-K1-W1, B1-K2-W2]
related: [pt-troubleshooting-stappenplan-osi, pt-simulatiemodus-pdu-analyse, pt-storing-ospf-en-routing]
status: practice
errorcodes: []
source: Cisco Networking Academy – CCNA Introduction to Networks | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

De exacte tekst die `ping` teruggeeft in Packet Tracer verraadt al de helft van de oorzaak. Leer het verschil lezen en los ping-problemen doelgericht op.

## Symptoom 1: Alleen de 1e ping geeft `Request timed out`, daarna 3× `Reply`

- **Oorzaak:** Normaal gedrag! De eerste ping wacht totdat **ARP** het MAC-adres van de gateway en de bestemmingshost heeft opgelost; binnen de korte ICMP-timeout van Packet Tracer verloopt pakket 1.
- **Oplossing:** Geen fout. Ping nogmaals: alle 4 pakketten slagen nu (`0% loss`).

## Symptoom 2: `Reply from <router-ip>: Destination host unreachable`

- **Betekenis:** De router op `<router-ip>` heeft het pakket ontvangen, maar **weet niet waar het heen moet** (geen route in `show ip route`) óf krijgt geen ARP-antwoord van de eindhost in het doel-LAN.
- **Controleer:**
  1. Voer op de meldende router `show ip route <doel-ip>` uit. Ontbreekt de route → voeg een statische route of OSPF-netwerk toe.
  2. Bestaat de route wel als `Connected`? Controleer of het doel-apparaat aanstaat, in het juiste VLAN zit en het juiste IP-adres heeft.

## Symptoom 3: 4× `Request timed out` (stilte)

- **Betekenis:** Het pakket is onderweg **stilletjes gedropt** óf het **antwoordpakket kan de weg terug niet vinden**!
- **Top 5 oorzaken in Packet Tracer:**
  1. **Verkeerde of ontbrekende Default Gateway** op de bron-PC óf op de doel-PC/server (`ipconfig` op **beide** eindpunten controleren!).
  2. **Ontbrekende return-route**: Router 1 kent het netwerk van Router 2, maar Router 2 kent het netwerk van Router 1 niet.
  3. **Verkeerd subnetmasker**: bijv. `/24` op de PC terwijl de gateway `/25` is.
  4. **ACL of ASA-firewall** dropt ICMP (op een ASA zonder `inspect icmp` komt het antwoord nooit terug!).
  5. **Verkeerd VLAN of geblokkeerde trunk** tussen switch en router.

## Snel lokaliseren met `tracert` en `arp -a`

Op de bron-PC:

```cmd safe
ipconfig /all
arp -a
tracert 192.168.30.10
```

De laatste hop die in `tracert` wél antwoordt, is de plek waar je moet inloggen en `show ip route` + `show access-lists` moet controleren.

---
id: pt-storing-vlan-trunk-en-intervlan
title: Packet Tracer troubleshooting: geen verkeer binnen of tussen VLAN's
category: cisco
subcategory: Packet Tracer
description: Diagnosepad voor alle veelvoorkomende VLAN-, trunk-, Router-on-a-Stick- en Layer 3-switch-storingen in Cisco Packet Tracer, met directe herstelcommando's.
kind: troubleshooting
platform: Cisco Packet Tracer 8.x (2960 / 3560 / 3650 / 1941 / 4331)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, VLAN, Trunking, Inter-VLAN]
tags: [packet tracer, vlan storing, trunk werkt niet, inter-vlan, native vlan mismatch, subinterface, ip routing vergeten, troubleshooting]
wp: [B1-K1-W1, B1-K2-W2]
related: [pt-vlans-en-accesspoorten, pt-trunking-8021q-en-native-vlan, pt-inter-vlan-router-on-a-stick, pt-layer3-switch-svi-routing]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Checklist: 6 meest gemaakte VLAN/Inter-VLAN fouten

| # | Fout | Controlecommando | Directe oplossing |
|---|---|---|---|
| 1 | PC-poort zit nog in VLAN 1 of verkeerd VLAN | `show vlan brief` | `interface Fa0/x` → `switchport mode access` + `switchport access vlan 10` |
| 2 | Uplink tussen switches of naar router is geen trunk | `show interfaces trunk` (lijst is leeg!) | `switchport mode trunk` (op 3560 eerst `switchport trunk encapsulation dot1q`) |
| 3 | VLAN vergeten in `allowed vlan`-lijst of niet aangemaakt op tussenswitch | `show interfaces trunk` & `show vlan brief` | Maak het VLAN aan op **elke** switch op het pad + `switchport trunk allowed vlan add <id>` |
| 4 | Native VLAN mismatch (`%CDP-4-NATIVE_VLAN_MISMATCH`) | `show interfaces trunk` (kolom Native vlan) | Zet aan **beide** zijden (en bij ROAS op `encapsulation dot1Q <id> native`) hetzelfde Native VLAN |
| 5 | Fysieke hoofdinterface op ROAS-router staat nog `shutdown` | `show ip interface brief` (subinterfaces staan `admin down`) | `interface Gig0/0` → `no shutdown` |
| 6 | **`ip routing` vergeten op 3560/3650 Layer 3-switch** | `show ip route` (toont *"Default gateway is not set"* i.p.v. routingtabel) | Voer `ip routing` uit in global config mode! |

## Verificatie na herstel

Controleer op de switch én op de router/L3-switch:

```cisco safe
show vlan brief
show interfaces trunk
show ip interface brief
```

Alle benodigde VLAN's moeten in `show interfaces trunk` voorkomen onder **`Vlans in spanning tree forwarding state and not pruned`**, en elke SVI of subinterface moet `up / up` zijn.

---
id: pt-storing-dhcp-en-apipa
title: Packet Tracer troubleshooting: PC krijgt 169.254.x.x (APIPA) in plaats van DHCP
category: cisco
subcategory: Packet Tracer
description: Waarom een client in Packet Tracer "DHCP Failed. APIPA is being used" meldt en hoe je in 5 gerichte stappen de oorzaak (helper-address, pool, STP, DHCP Snooping of routing) vindt en oplost.
kind: troubleshooting
platform: Cisco Packet Tracer 8.x
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, DHCP, APIPA]
tags: [packet tracer, dhcp failed, apipa, 169.254, ip helper-address, portfast, dhcp snooping, troubleshooting]
wp: [B1-K1-W1, B1-K2-W2]
related: [pt-dhcp-server-en-relay, pt-stp-en-rstp-configuratie, pt-port-security-en-l2-beveiliging, pt-casus-6-storingscasus-kapot-netwerk-herstellen]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Symptoom

Op een PC verschijnt onder **Desktop > IP Configuration > DHCP** een adres beginnend met **`169.254.x.x`** en de melding `DHCP Failed. APIPA is being used.`

## Stappenplan (van meest naar minst voorkomend)

1. **Spanning Tree nog oranje (meest voorkomend bij nieuwe kabels!)**
   - Als de switchpoort nog oranje is, wordt de DHCP Discover geblokkeerd voordat de PC een adres krijgt.
   - **Oplossing:** Klik 2× op **Fast Forward Time (`Alt+D`)**, schakel op de PC even naar *Static* en terug naar *DHCP*, en zet `spanning-tree portfast` op accesspoorten.
2. **`ip helper-address` ontbreekt of staat op de verkeerde interface**
   - Staat de DHCP-server in een ander VLAN/subnet? Dan moet `ip helper-address <dhcp-server-ip>` op de **gateway-interface van het client-VLAN** staan (dus op `G0/0.10` of `interface Vlan10`, **niet** op het server-VLAN!).
   - Controleer met `show running-config interface GigabitEthernet0/0.10`.
3. **DHCP-server heeft geen route terug naar het client-VLAN**
   - Test vanaf de router of L3-switch een ping naar de DHCP-server: `ping 192.168.30.10`. Controleer of de DHCP-server (Server-PT) de juiste **Default Gateway** (`192.168.30.1`) heeft ingesteld!
4. **DHCP-pool klopt niet of service staat uit**
   - Op Server-PT: staat **Services > DHCP > Service** op **On**? Komt het netwerkadres van de pool overeen met het client-subnet?
   - Op IOS-router: controleer met `show ip dhcp pool` of `network` en masker exact kloppen en of de pool niet vol zit of volledig uitgesloten is door `ip dhcp excluded-address`.
5. **DHCP Snooping blokkeert de DHCP-server**
   - Controleer `show ip dhcp snooping`. De switchpoort richting de router of DHCP-server **moet** `ip dhcp snooping trust` hebben!

## Snelle test na reparatie

```cmd safe
ipconfig /renew
ipconfig /all
```

---
id: pt-storing-ospf-en-routing
title: Packet Tracer troubleshooting: OSPF-buren komen niet op of routes ontbreken
category: cisco
subcategory: Packet Tracer
description: Alle oorzaken waarom OSPF-routers in Packet Tracer geen FULL adjacency vormen of waarom netwerken niet in show ip route verschijnen, inclusief directe verificatie- en herstelcommando's.
kind: troubleshooting
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331 / 3560 / 3650)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, OSPF, Routing]
tags: [packet tracer, ospf storing, neighbor, adjacency, area mismatch, passive-interface, wildcard, router-id, default-information originate, troubleshooting]
wp: [B1-K1-W1, B1-K2-W2]
related: [pt-ospf-single-en-multi-area, pt-statische-en-default-routing, pt-casus-3-twee-vestigingen-ospf-nat, pt-casus-6-storingscasus-kapot-netwerk-herstellen]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Diagnostische startcommando's

Voer op beide aangrenzende routers altijd eerst deze drie commando's uit:

```cisco safe
show ip ospf neighbor
show ip ospf interface brief
show ip protocols
```

## De 7 klassieke OSPF-fouten in Packet Tracer

| # | Fout | Hoe herken je het? | Oplossing |
|---|---|---|---|
| 1 | **Area mismatch** | Geen buur; console toont soms mismatch of `show ip ospf interface brief` toont `Area 0` vs `Area 1` | Zet beide zijden van dezelfde link in exact dezelfde area |
| 2 | **`passive-interface` op een router-naar-router link** | `show ip protocols` toont de uplink onder *Passive Interface(s)* | Voer `no passive-interface <interface>` uit onder `router ospf 1` |
| 3 | **Verkeerd subnetmasker of verkeerde wildcard mask** | Interface ontbreekt in `show ip ospf interface brief` (bijv. `0.0.0.252` getypt i.p.v. `0.0.0.3`!) | Corrigeer het `network`-statement (`/30` = wildcard `0.0.0.3`, `/24` = `0.0.0.255`) |
| 4 | **Hello/Dead timer mismatch** | Buren komen niet op; controleer `show ip ospf interface <if>` | Zet op beide kanten dezelfde `ip ospf hello-interval` en `dead-interval` (standaard 10 / 40) |
| 5 | **Dubbele Router-ID** | Beide routers hebben bijv. `router-id 1.1.1.1` → adjacency klapt weg | Geef elke router een unieke `router-id` en voer `clear ip ospf process` (`yes`) uit |
| 6 | **Default route wordt niet verspreid** | Andere routers hebben geen `O*E2 0.0.0.0/0` | Edge-router moet zelf een statische `ip route 0.0.0.0 0.0.0.0 ...` hebben én `default-information originate` onder `router ospf 1` |
| 7 | **ACL blokkeert OSPF (protocol 89 / multicast `224.0.0.5`)** | Burenschap verbreekt direct na toepassen van een ACL | Voeg `permit ospf any any` toe aan de ACL op de router-uplink |

---
id: pt-storing-nat-acl-en-dns
title: Packet Tracer troubleshooting: internet of server onbereikbaar door NAT, ACL of DNS
category: cisco
subcategory: Packet Tracer
description: Hoe je snel onderscheid maakt tussen een NAT-fout, een blokkerende ACL en een DNS-storing in Packet Tracer, met concrete voorbeelden en herstelstappen.
kind: troubleshooting
platform: Cisco Packet Tracer 8.x
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, NAT, ACL, DNS]
tags: [packet tracer, nat werkt niet, acl blokkeert, dns fout, ip nat inside, ip nat outside, impliciete deny, troubleshooting]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W2]
related: [pt-nat-pat-en-port-forwarding, pt-standaard-en-uitgebreide-acl, pt-dns-http-mail-ntp-syslog-servers, pt-casus-6-storingscasus-kapot-netwerk-herstellen]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Snelle isolatietest

1. Werkt `http://198.51.100.10` (IP) wél, maar `http://www.bedrijf.nl` niet? → **DNS-storing**.
2. Werkt `ping 198.51.100.10` vanaf de **edge-router zelf** wél, maar vanaf een **interne PC** niet? → **NAT- of ACL-storing**.

## Top-fouten bij NAT/PAT

Controleer op de edge-router:

```cisco safe
show ip nat translations
show ip nat statistics
show access-lists
```

- **Lege `show ip nat translations` terwijl je pingt:**
  1. `ip nat inside` of `ip nat outside` vergeten of **omgedraaid**! Controleer `show ip nat statistics` onder *Outside interfaces* en *Inside interfaces*.
  2. Bij Router-on-a-Stick staat `ip nat inside` op `Gig0/0` i.p.v. op de subinterfaces `Gig0/0.10`, `Gig0/0.20`.
  3. De NAT-ACL (`access-list 1`) bevat het nieuwe subnet niet of heeft een verkeerde wildcard mask.
  4. `overload` vergeten achter `ip nat inside source list 1 interface Gig0/1 overload` (dan kan maar 1 host tegelijk naar buiten).

## Top-fouten bij ACL's

- **Alles is geblokkeerd na toevoegen van 1 `deny`-regel:** je bent de afsluitende `permit ip any any` (of `permit any`) vergeten, waardoor de impliciete `deny any` al het overige verkeer dropt.
- **Verkeerde richting (`in` vs. `out`):** denk altijd vanuit het perspectief van de **router zelf**: `in` = pakket komt de router-interface binnen; `out` = pakket verlaat de router-interface.
- **Volgorde fout:** een brede `deny` staat *boven* een specifieke `permit` (bijv. `deny ip ...` boven `permit udp ... eq 53`). IOS stopt bij de **eerste match**! Controleer regelnummers met `show access-lists`.

## Top-fouten bij DNS in Packet Tracer

- Op de PC staat onder `ipconfig /all` een verkeerd DNS-serveradres (of `0.0.0.0`).
- Op Server-PT staat **Services > DNS** nog op **Off** (standaard uit!).
- Typefout in het A-record (`www.bedrijf.nl` vs `bedrijf.nl`) of het A-record wijst naar een onbereikbaar intern IP in plaats van het publieke NAT-adres voor externe gebruikers.
