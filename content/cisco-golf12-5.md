---
id: cisco-zbf-self-zone
title: De self zone in een Zone-Based Policy Firewall: verkeer van en naar de router zelf
category: cisco
subcategory: Beveiliging
description: Regel met een zone-pair naar de self zone welk beheer- en routingverkeer de router zelf mag ontvangen, en blokkeer de rest.
kind: procedure
platform: Cisco IOS XE-routers met Zone-Based Policy Firewall
difficulty: gevorderd
tech: [Cisco IOS XE, Zone-Based Policy Firewall, EIGRP, SSH]
tags: [zbf, self-zone, zone-pair, beheer, routing]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco IOS XE Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Zone-Based Policy Firewall (ZBF) zitten interfaces in zones en bepalen zone-pairs welk verkeer tussen twee zones mag. Verkeer dat naar de router zelf gaat, zoals SSH naar het beheeradres of EIGRP-updates, hoort ook in een zone: de self zone. Dit artikel laat zien hoe je dat verkeer met een zone-pair naar de self zone regelt, zodat alleen beheer en routing binnenkomen.

## Uitgangspunt

Het oefennetwerk heeft twee zones.

| Interface | Zone | Adres | Functie |
| --- | --- | --- | --- |
| GigabitEthernet0/0 | INSIDE | 10.10.10.1/24 | LAN met beheerders en de EIGRP-buur |
| GigabitEthernet0/1 | OUTSIDE | 203.0.113.2/30 | Verbinding naar de provider |

De self zone is een uitzondering op de gewone regels: verkeer van en naar de router zelf is standaard toegestaan. Pas als je een zone-pair met self maakt, wordt het verkeer in die richting beoordeeld. Regel dus ook OUTSIDE naar self, anders blijft de router vanaf de provider-kant bereikbaar.

## Configuratie

Eerst de matches: beheer via SSH en HTTPS vanaf het beheersubnet, en EIGRP van de buur. EIGRP gebruikt zowel multicast (224.0.0.10) als unicast naar het routeradres.

```text
ip access-list extended ACL-BEHEER
 permit tcp 10.10.10.0 0.0.0.255 host 10.10.10.1 eq 22
 permit tcp 10.10.10.0 0.0.0.255 host 10.10.10.1 eq 443
ip access-list extended ACL-EIGRP
 permit eigrp 10.10.10.0 0.0.0.255 host 224.0.0.10
 permit eigrp 10.10.10.0 0.0.0.255 host 10.10.10.1
!
class-map type inspect match-all CM-BEHEER
 match access-group name ACL-BEHEER
class-map type inspect match-all CM-EIGRP
 match access-group name ACL-EIGRP
!
policy-map type inspect POL-INSIDE-NAAR-SELF
 class type inspect CM-BEHEER
  inspect
 class type inspect CM-EIGRP
  pass
 class class-default
  drop
!
policy-map type inspect POL-OUTSIDE-NAAR-SELF
 class class-default
  drop
!
zone security INSIDE
zone security OUTSIDE
zone-pair security ZP-INSIDE-SELF source INSIDE destination self
 service-policy type inspect POL-INSIDE-NAAR-SELF
zone-pair security ZP-OUTSIDE-SELF source OUTSIDE destination self
 service-policy type inspect POL-OUTSIDE-NAAR-SELF
!
interface GigabitEthernet0/0
 zone-member security INSIDE
interface GigabitEthernet0/1
 zone-member security OUTSIDE
```

Waarschuwing: doe dit via de console of met een geplande `reload in 10`, want een fout sluit je eigen SSH-sessie buiten. De OUTSIDE-policy laat ook antwoorden aan de router zelf vallen (bijvoorbeeld op ping of NTP vanaf de router); heb je die nodig, maak daar aparte classes voor.

Zodra een interface in een zone zit, wordt verkeer tussen die interface en een interface zonder zone geblokkeerd. Ook verkeer tussen INSIDE en OUTSIDE is geblokkeerd tot je daarvoor een eigen zone-pair met policy maakt. Dat valt buiten dit voorbeeld.

## Verificatie

```text
show zone security
show zone-pair security
show policy-map type inspect zone-pair ZP-INSIDE-SELF
```

Verwacht: de zone-pair ZP-INSIDE-SELF staat met bron INSIDE en bestemming self. Na een SSH-verbinding vanaf 10.10.10.x groeien de tellers bij CM-BEHEER. Een verbinding vanaf een ander subnet moet mislukken.

## Veelgemaakte fouten

- **Geen zone-member**: de interface doet niet mee in de zone en het verkeer wordt niet gematcht.
- **Te ruime ACL**: `permit ip any any` in ACL-BEHEER laat alles naar de router toe. Houd de ACL smal.
- **Vergeten `pass` voor EIGRP**: EIGRP is geen stateful verkeer. Het hoort bij een pass-actie, niet bij inspect.
- **Zone-pair zonder service-policy**: de zone-pair bestaat, maar laat zonder policy niet door wat je bedoelde. Koppel altijd een policy-map.

## Controle achteraf

Test vanaf een beheerder-pc en vanaf een niet-beheerd subnet of SSH en HTTPS werken. Controleer met `show policy-map type inspect zone-pair ZP-INSIDE-SELF` of de juiste tellers oplopen. Controleer ook of de EIGRP-buur up blijft met `show ip eigrp neighbors`.

---
id: cisco-nat-virtual-interface-nvi
title: NAT Virtual Interface (ip nat enable) op Cisco IOS
category: cisco
subcategory: NAT
description: Stel NAT in met ip nat enable op elke interface, zonder inside- en outside-rollen, en zie wanneer dat beter werkt dan klassiek NAT.
kind: concept
platform: Cisco IOS-routers met NAT Virtual Interface (niet op IOS XE)
difficulty: gevorderd
tech: [Cisco IOS, NAT, NVI, PAT]
tags: [nat, nvi, pat, hairpinning, interfaces]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco IOS IP Addressing Services Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij klassiek NAT krijgt elke interface een vaste rol: `ip nat inside` of `ip nat outside`. Een NAT Virtual Interface (NVI) laat die rollen weg. Je zet `ip nat enable` op de interfaces die mee moeten doen, en de router vertaalt verkeer tussen elke twee van die interfaces. Dit artikel vergelijkt beide vormen en laat zien wanneer NVI handig is. NVI bestaat op klassiek IOS (zoals de ISR G2-reeks); IOS XE-routers zoals de ISR 4000 en ASR 1000 ondersteunen `ip nat enable` niet.

## Vergelijking

| Eigenschap | Klassiek NAT | NVI |
| --- | --- | --- |
| Activering per interface | `ip nat inside` of `ip nat outside` | `ip nat enable` |
| Rollen | Vast: binnen of buiten | Geen rollen |
| Regel voor PAT naar het internet | `ip nat inside source list ... interface ... overload` | `ip nat source list ... interface ... overload` |
| Verkeer tussen twee interne subnetten | Vertaalt niet, tenzij je er een regel voor maakt | Vertaalt als beide interfaces `ip nat enable` hebben |

## Configuratie

Het voorbeeld heeft een LAN op Gi0/0 en een WAN-verbinding op Gi0/1. Beide interfaces krijgen `ip nat enable`, en de PAT-regel wijst naar het WAN-adres.

```text
interface GigabitEthernet0/0
 description LAN
 ip address 10.10.10.1 255.255.255.0
 ip nat enable
!
interface GigabitEthernet0/1
 description WAN
 ip address 203.0.113.2 255.255.255.252
 ip nat enable
!
ip access-list standard ACL-NAT
 permit 10.10.10.0 0.0.0.255
!
ip nat source list ACL-NAT interface GigabitEthernet0/1 overload
```

Gebruik op één interface niet tegelijk `ip nat enable` en `ip nat inside` of `ip nat outside`. Kies per router één van de twee vormen.

## Hairpinning

Hairpinning betekent dat een client op het LAN een publiek adres gebruikt dat naar een server op hetzelfde LAN wijst. Het verkeer moet dan via dezelfde interface de router in en weer uit. Met NVI is dat mogelijk met een statische regel. In het voorbeeld routeert de provider 203.0.113.10 naar deze router. Test dit op je eigen IOS-versie:

```text
ip nat source static 10.10.10.10 203.0.113.10
```

Met klassiek NAT moet je voor zo'n geval extra regels bouwen. Hoeveel werk dat scheelt, hangt af van je topologie en je IOS XE-versie.

## Verificatie

```text
show ip nat nvi translations
show ip nat nvi statistics
```

Verwacht: vertalingen naar 203.0.113.2 met poortnummers voor PAT-sessies vanaf 10.10.10.0/24. Let op het woord `nvi`: de gewone `show ip nat translations` hoort bij klassiek NAT.

## Veelgemaakte fouten

- **Gemengde configuratie**: een interface met `ip nat enable` en `ip nat inside` werkt niet zoals bedoeld.
- **Vergeten `ip nat enable`**: de interface doet niet mee en het verkeer wordt niet vertaald.
- **`inside` in de NVI-regel**: de keywords `inside` en `outside` horen bij klassiek NAT.

## Controle achteraf

Start een verbinding vanaf een client naar internet en controleer dat `show ip nat nvi translations` de sessie toont. Test ook hairpinning als je die gebruikt. Sla de configuratie pas op als beide tests slagen.

---
id: cisco-nat-timeouts-limiet
title: NAT-timeouts en het maximum aantal vertalingen instellen op Cisco IOS
category: cisco
subcategory: NAT
description: Stel per protocol de levensduur van NAT-vertalingen in en begrens het aantal vertalingen per host, zodat één client de NAT-tabel niet vult.
kind: procedure
platform: Cisco IOS XE-routers met NAT
difficulty: gemiddeld
tech: [Cisco IOS XE, NAT, PAT, TCP, UDP]
tags: [nat, timeouts, max-entries, nat-tabel, sessies]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Cisco IOS XE IP Addressing Services Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een NAT-vertaling blijft in de tabel zolang de sessie actief is en daarna nog even, tot de timeout verloopt. Te lange timeouts houden de tabel vol. Te korte timeouts breken sessies die stil zijn, zoals een VPN of een SIP-verbinding. Daarnaast kan één client met veel verbindingen de hele tabel vullen. Dit artikel laat zien hoe je de timeouts per protocol instelt en hoe je het aantal vertalingen per host begrenst.

## Configuratie

De timeouts gelden voor alle vertalingen op de router. Stel alleen in wat je nodig hebt en laat de rest op de standaardwaarde staan.

```text
ip nat translation tcp-timeout 3600
ip nat translation udp-timeout 120
ip nat translation icmp-timeout 30
ip nat translation dns-timeout 10
```

Het maximum aantal vertalingen stel je in met twee vormen. `all-host` geldt voor elke host, en `host` geldt voor één adres. Een specifieke host-regel gaat voor op de algemene regel.

```text
ip nat translation max-entries all-host 500
ip nat translation max-entries host 10.10.10.50 200
```

Een host die bijvoorbeeld een peer-to-peer-programma draait, krijgt zo een eigen plafond. Andere hosts blijven onder de algemene limiet.

## Verificatie

```text
show ip nat translations total
show ip nat statistics
```

Verwacht: `show ip nat translations total` geeft het aantal actieve vertalingen. Een host die de limiet bereikt, krijgt geen nieuwe sessies meer tot er vertalingen verlopen. Controleer dat het aantal daalt nadat een sessie is gesloten.

## Waarschuwing: vertalingen leegmaken

Het commando hieronder wist alle NAT-vertalingen. Actieve sessies vallen daardoor weg en clients moeten opnieuw verbinden. Gebruik het alleen in een onderhoudsmoment.

```text
clear ip nat translation *
```

## Veelgemaakte fouten

- **UDP-timeout te kort**: VoIP en VPN-verkeer vallen dan steeds weg bij stilte. Verhoog de waarde, of laat de applicatie keepalives sturen.
- **Limiet te laag**: een kleine `all-host`-waarde blokkeert gewone gebruikers die tegelijk surfen.
- **Meteen effect verwachten**: bestaande vertalingen kunnen de oude timeout houden tot ze verlopen. Wacht of wis ze bewust.

## Controle achteraf

De timeouts gelden voor de hele router. Start na de wijziging een nieuwe sessie vanaf een testclient en controleer met `show ip nat translations` of die vertaling op het verwachte moment verdwijnt. Zet de limiet op een host die je bewust vult en controleer dat die host geen nieuwe vertalingen meer krijgt. Noteer de waarden in je documentatie.

---
id: cisco-nat-uitzondering-vpn
title: NAT-uitzondering voor site-to-site VPN-verkeer op Cisco IOS
category: cisco
subcategory: NAT
description: Sluit het verkeer naar de andere vestiging uit van PAT met een deny-regel in de NAT-ACL of met een route-map, zodat het VPN-verkeer intact blijft.
kind: procedure
platform: Cisco IOS XE-routers met site-to-site IPsec VPN en PAT
difficulty: gevorderd
tech: [Cisco IOS XE, NAT, PAT, IPsec, ACL, route-map]
tags: [nat, vpn, ipsec, uitzondering, acl]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco IOS XE Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een site-to-site VPN versleutelt verkeer tussen de subnetten van twee vestigingen. IOS voert NAT uit vóór de controle op de crypto-map. Wordt dit verkeer door PAT vertaald, dan matcht het bronadres de crypto-ACL niet meer en gaat het verkeer niet door de tunnel. Dit artikel laat zien hoe je het verkeer naar de andere vestiging van NAT uitsluit. Dat kan met een deny-regel in de NAT-ACL of met een route-map.

## Uitgangspunt

| Vestiging | LAN | Tunneladres |
| --- | --- | --- |
| A (deze router) | 10.10.10.0/24 | 203.0.113.2 |
| B (andere kant) | 10.20.20.0/24 | 198.51.100.2 |

PAT op het WAN-adres mag alleen het internetverkeer vertalen. Het verkeer van 10.10.10.0/24 naar 10.20.20.0/24 hoort ongewijzigd door de tunnel te gaan.

## Configuratie met een ACL

De NAT-ACL bevat eerst een deny-regel voor het VPN-verkeer en daarna een permit voor de rest. Een deny in de NAT-ACL betekent dat het verkeer niet wordt vertaald.

```text
ip access-list extended ACL-NAT-UITZONDERING
 deny ip 10.10.10.0 0.0.0.255 10.20.20.0 0.0.0.255
 permit ip 10.10.10.0 0.0.0.255 any
!
ip nat inside source list ACL-NAT-UITZONDERING interface GigabitEthernet0/1 overload
```

De LAN-interface heeft daarnaast `ip nat inside` en de WAN-interface `ip nat outside`. De crypto-ACL van de crypto-map noemt dezelfde subnetten, maar daar als `permit`: wat de NAT-ACL uitsluit, is voor de crypto-ACL het interessante verkeer.

## Configuratie met een route-map

Dit is het alternatief voor de vorige vorm; gebruik niet allebei. Sequentie 10 sluit het VPN-verkeer uit en sequentie 20 staat alleen PAT toe voor het eigen LAN.

```text
ip access-list extended VPN-VERKEER
 permit ip 10.10.10.0 0.0.0.255 10.20.20.0 0.0.0.255
ip access-list extended LAN-INTERNET
 permit ip 10.10.10.0 0.0.0.255 any
!
route-map NAT-VPN-UITZONDERING deny 10
 match ip address VPN-VERKEER
route-map NAT-VPN-UITZONDERING permit 20
 match ip address LAN-INTERNET
!
ip nat inside source route-map NAT-VPN-UITZONDERING interface GigabitEthernet0/1 overload
```

## Verificatie

```text
show ip nat translations
show ip access-lists ACL-NAT-UITZONDERING
show crypto ipsec sa
```

Verwacht: in `show ip nat translations` staan geen vertalingen van 10.10.10.x naar 10.20.20.x. In `show crypto ipsec sa` lopen de tellers `pkts encaps` en `pkts decaps` op.

## Veelgemaakte fouten

- **Deny en permit omgedraaid**: dan matcht de permit eerst, wordt het VPN-verkeer toch vertaald en gaat het niet door de tunnel.
- **ACL's die niet overeenkomen**: de NAT-ACL en de crypto-ACL moeten dezelfde subnetten noemen.
- **Bestaande vertalingen**: na een wijziging blijven oude vertalingen tot ze verlopen.

## Controle achteraf

Pingen van 10.10.10.10 naar 10.20.20.10 moet via de tunnel werken. Controleer dat `show ip nat translations` daarbij geen nieuwe vertaling toont. Test daarna internettoegang vanaf dezelfde client.

---
id: cisco-dhcp-database-agent
title: DHCP-bindingen bewaren na een herstart met ip dhcp database
category: cisco
subcategory: DHCP
description: Laat een Cisco DHCP-server zijn leases wegschrijven naar flash of een TFTP-server, zodat hij na een reload geen adressen dubbel uitgeeft.
kind: procedure
platform: Cisco IOS XE-routers met DHCP-serverfunctie
difficulty: gemiddeld
tech: [Cisco IOS XE, DHCP, TFTP, flash]
tags: [dhcp, bindings, lease, reload, tftp]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Cisco IOS XE IP Addressing Services Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een DHCP-server houdt zijn leases bij in het geheugen. Na een herstart is die lijst weg. De server kan dan adressen opnieuw uitgeven die al in gebruik zijn, en clients krijgen een adresconflict. Met `ip dhcp database` schrijft de server zijn bindingen regelmatig weg naar flash of naar een TFTP-server. Na een reload leest hij die bestanden terug.

## Configuratie naar flash

Het voorbeeld schrijft naar een bestand op flash. De optie `write-delay` hoort op dezelfde regel als de URL en bepaalt na hoeveel seconden wijzigingen worden weggeschreven (minimaal 60, standaard 300).

```text
ip dhcp database flash:dhcp-bindings write-delay 300
```

## Configuratie naar TFTP

Bij een TFTP-server zet je de URL van het bestand. De TFTP-server moet schrijven toestaan. Anders blijft de database leeg.

```text
ip dhcp database tftp://10.10.10.5/r1-dhcp-bindings
```

De database bewaart alleen dynamische gegevens. Vaste adressen van servers en printers binnen het pool-subnet sluit je nog steeds uit met `ip dhcp excluded-address`.

## Verificatie

```text
show ip dhcp database
show ip dhcp binding
```

Verwacht: `show ip dhcp database` toont de ingestelde URL, het tijdstip van de laatste geslaagde schrijfactie en geen foutmelding. `show ip dhcp binding` toont de actieve leases met het MAC-adres van de client.

Test de herstart in een onderhoudsmoment. Na een `reload` moet `show ip dhcp binding` dezelfde leases tonen als vóór de herstart.

## Veelgemaakte fouten

- **TFTP-server die schrijven weigert**: de database blijft leeg. `show ip dhcp database` toont dan mislukte schrijfpogingen.
- **Vol flash-geheugen**: de server kan het bestand niet bijwerken. Controleer de vrije ruimte met `dir flash:`.
- **Geen tijd voor schrijven**: wacht de write-delay af voordat je de router herstart. Anders zijn de laatste leases nog niet opgeslagen.
- **Pool die overlapt met statische adressen**: dat blijft een conflict, ook als de database goed werkt.

## Controle achteraf

Vraag een DHCP-lease aan vanaf een client, wacht tot de write-delay voorbij is en controleer `show ip dhcp database`. Herstart daarna de router en controleer of de lease terug in `show ip dhcp binding` staat.

---
id: cisco-wan-provider-vlan-subinterface
title: Internetaansluiting met een provider-VLAN op een Cisco-router via een dot1q-subinterface
category: cisco
subcategory: WAN
description: Configureer een getagde WAN-verbinding op een dot1q-subinterface met DHCP of een vast IP-adres, zonder PPPoE.
kind: procedure
platform: Cisco IOS XE-routers met een getagde WAN-verbinding
difficulty: gemiddeld
tech: [Cisco IOS XE, 802.1Q, DHCP-client, subinterface, IPv4]
tags: [wan, vlan, dot1q, subinterface, provider]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco IOS XE Interface and Hardware Component Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige providers leveren internet op een eigen VLAN-ID, getagd op de verbinding van de klant. De router moet dan op die VLAN-ID luisteren. Met een dot1q-subinterface maak je dat mogelijk, zonder PPPoE. Dit artikel laat zien hoe je zo'n verbinding instelt met een adres van DHCP of met een vast adres.

## Uitgangspunt

Vraag de provider welke VLAN-ID je krijgt en of het adres via DHCP of vast wordt toegekend. Het voorbeeld gebruikt VLAN 100 op GigabitEthernet0/0/0.

| Onderdeel | Waarde |
| --- | --- |
| Fysieke interface | GigabitEthernet0/0/0 |
| Subinterface | GigabitEthernet0/0/0.100 |
| VLAN-ID | 100 |

## Configuratie met DHCP

De hoofdinterface krijgt geen adres. Alleen de subinterface draagt de tag en het adres.

```text
interface GigabitEthernet0/0/0
 no ip address
 no shutdown
!
interface GigabitEthernet0/0/0.100
 description WAN provider VLAN 100
 encapsulation dot1Q 100
 ip address dhcp
 ip nat outside
```

Geeft de provider via DHCP een gateway mee (optie 3), dan installeert de router zelf een default route met administratieve afstand 254. Een eigen `ip route` is dan niet nodig. `ip nat outside` is alleen nodig als je NAT gebruikt; de NAT-regel en `ip nat inside` op het LAN configureer je apart.

## Configuratie met een vast adres

Bij een vast adres vervang je de DHCP-regels door het adres en de gateway van de provider.

```text
interface GigabitEthernet0/0/0.100
 description WAN provider VLAN 100
 encapsulation dot1Q 100
 ip address 198.51.100.2 255.255.255.248
 ip nat outside
!
ip route 0.0.0.0 0.0.0.0 198.51.100.1
```

## Verificatie

```text
show ip interface brief
show interfaces GigabitEthernet0/0/0.100
show dhcp lease
show ip route 0.0.0.0
```

Verwacht: de subinterface staat op `up/up` met het verwachte adres. Bij DHCP toont `show dhcp lease` de ontvangen lease. `show ip route 0.0.0.0` wijst naar de gateway van de provider.

## Veelgemaakte fouten

- **Adres vóór encapsulation**: IOS weigert een IP-adres op een subinterface zolang `encapsulation dot1Q` ontbreekt. Zet eerst de encapsulation.
- **Verkeerde VLAN-ID**: de subinterface blijft zonder verbinding en `show interfaces` toont geen ontvangen pakketten.
- **Adres op de hoofdinterface**: de hoofdinterface verstuurt ongetagd. Een provider die een tag verwacht, ziet dat verkeer niet; het adres hoort op de subinterface.

## Controle achteraf

Ping vanaf de router naar een publiek adres met `ping 8.8.8.8 source GigabitEthernet0/0/0.100`. Controleer daarna met een client op het LAN of het internet werkt.

---
id: cisco-provider-ip-blok-routed-subnet
title: Een vast IP-blok van de provider gebruiken op een Cisco-router: transfernet en routed subnet
category: cisco
subcategory: WAN
description: Zet een routed blok van de provider achter een transfernet en gebruik de adressen voor servers en statische NAT.
kind: procedure
platform: Cisco IOS XE-routers met een provider-blok (/29 of groter)
difficulty: gevorderd
tech: [Cisco IOS XE, IPv4, transfernet, routed subnet, static NAT]
tags: [wan, transfernet, routed, nat, servers]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco IOS XE IP Addressing Services Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een provider kan een vast blok IPv4-adressen leveren dat achter één transferadres van de klant wordt gerouteerd. Het transfernet is het kleine subnet tussen de provider en de router, meestal een /30. Het blok zelf, bijvoorbeeld een /29, is het routed subnet. Dit artikel laat zien hoe je het blok op een router inricht, zodat servers echte publieke adressen krijgen.

## Adresplan

| Onderdeel | Adres | Opmerking |
| --- | --- | --- |
| Transfernet provider | 198.51.100.0/30 | Provider 198.51.100.1, router 198.51.100.2 |
| Routed blok | 203.0.113.8/29 | Van de provider, achter 198.51.100.2 |
| Gateway LAN | 203.0.113.9 | Eerste bruikbare adres van het blok |
| Servers | 203.0.113.10 en 203.0.113.12 t/m 203.0.113.14 | Direct op de servers |
| Statische NAT | 203.0.113.11 | Gereserveerd; geen host krijgt dit adres |

Het netwerkadres 203.0.113.8 en het broadcastadres 203.0.113.15 zijn niet bruikbaar voor hosts. De provider routeert het blok naar het transferadres van de router. Jij hoeft voor het blok zelf geen statische route te maken, omdat het LAN-subnet direct aan de router hangt.

## Configuratie

```text
interface GigabitEthernet0/0/0.100
 description Transfernet provider
 encapsulation dot1Q 100
 ip address 198.51.100.2 255.255.255.252
 ip nat outside
!
interface GigabitEthernet0/0/1
 description LAN servers met publiek adres
 ip address 203.0.113.9 255.255.255.248
!
interface GigabitEthernet0/0/2
 description LAN servers met prive-adres
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
!
ip route 0.0.0.0 0.0.0.0 198.51.100.1
```

Voor een server die op een privé-adres draait, gebruik je een statische NAT-regel naar een adres uit het blok. Het voorbeeld hieronder koppelt 192.168.10.20 aan 203.0.113.11. Een statische regel maakt alle poorten van die server bereikbaar, dus beperk het inkomende verkeer met een ACL of firewall. Dat geldt ook voor de servers met een publiek adres.

```text
ip nat inside source static 192.168.10.20 203.0.113.11
```

## Verificatie

```text
show ip route 0.0.0.0
show ip nat translations
ping 198.51.100.1
```

Verwacht: de default route wijst naar 198.51.100.1. Vanaf een server op 203.0.113.10 is internet bereikbaar. `show ip nat translations` toont voor de statische regel een vaste vertaling van 192.168.10.20 naar 203.0.113.11.

## Veelgemaakte fouten

- **Transfernet en blok verwisseld**: het adres op de WAN-interface komt uit het transfernet, niet uit het routed blok.
- **Netwerk- of broadcastadres gebruiken**: die adressen werken niet voor hosts.
- **Statische NAT zonder `ip nat inside` en `ip nat outside`**: zonder die rollen op de interfaces wordt er niets vertaald.
- **Te krap blok**: een /30 heeft maar twee bruikbare adressen: de gateway en één server. Vraag een /29 of groter aan als je servers wilt routeren.

## Controle achteraf

Controleer vanaf buiten de vestiging of de servers op hun publieke adres bereikbaar zijn. Controleer ook dat een server op het LAN het juiste adres als bron gebruikt bij uitgaand verkeer. Noteer het adresplan in je documentatie.

---
id: cisco-ipv6-6in4-tunnel
title: IPv6 over een IPv4-netwerk met een handmatige 6in4-tunnel op Cisco IOS
category: cisco
subcategory: IPv6
description: Configureer een handmatige tunnel mode ipv6ip tussen twee routers en controleer of IPv6-verkeer over het IPv4-netwerk werkt.
kind: procedure
platform: Cisco IOS XE-routers met IPv6-routering
difficulty: gevorderd
tech: [Cisco IOS XE, IPv6, IPv4, tunnel, 6in4]
tags: [ipv6, tunnel, 6in4, ipv6ip, transitie]
wp: [B1-K3-W1, P2-K2-W2]
status: general
source: Cisco IOS XE IPv6 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een verbinding alleen IPv4 doorgeeft, kun je IPv6 toch laten werken door het IPv6-verkeer in IPv4-pakketten te verpakken. Dat heet 6in4. Met een handmatige tunnel bepaal je zelf de bron- en doeladressen. Dit artikel laat zien hoe je twee routers met een tunnel mode ipv6ip verbindt en hoe je controleert dat IPv6 tussen de LAN's werkt.

## Adresplan

| Onderdeel | Router A | Router B |
| --- | --- | --- |
| WAN (tunnelbron) | 203.0.113.2 | 198.51.100.2 |
| Tunneladres IPv6 | 2001:db8:ff::1/64 | 2001:db8:ff::2/64 |
| LAN IPv6 | 2001:db8:10:1::/64 | 2001:db8:20:1::/64 |

## Configuratie router A

```text
ipv6 unicast-routing
!
interface Tunnel0
 description 6in4 naar vestiging B
 no ip address
 ipv6 address 2001:db8:ff::1/64
 tunnel source 203.0.113.2
 tunnel destination 198.51.100.2
 tunnel mode ipv6ip
!
ipv6 route 2001:db8:20:1::/64 Tunnel0
```

## Configuratie router B

Router B spiegelt de instelling. De bron en het doel wisselen om.

```text
ipv6 unicast-routing
!
interface Tunnel0
 description 6in4 naar vestiging A
 no ip address
 ipv6 address 2001:db8:ff::2/64
 tunnel source 198.51.100.2
 tunnel destination 203.0.113.2
 tunnel mode ipv6ip
!
ipv6 route 2001:db8:10:1::/64 Tunnel0
```

## Verificatie

```text
show interfaces Tunnel0
ping ipv6 2001:db8:ff::2
ping ipv6 2001:db8:20:1::1
show ipv6 route
```

Verwacht: Tunnel0 staat op `up/up`. De ping naar het tunneladres van de andere router slaagt. Daarna werkt de ping naar het LAN van de andere vestiging.

## Veelgemaakte fouten

- **`ipv6 unicast-routing` vergeten**: de router stuurt dan geen IPv6-pakketten door.
- **Tunnel mode niet gelijk**: de ene kant gebruikt `ipv6ip` en de andere iets anders. Er komt dan geen verkeer door, ook al kan de interface `up/up` tonen (er zijn geen keepalives).
- **Firewall die IP-protocol 41 blokkeert**: 6in4 gebruikt dat protocol. Laat het toe op beide WAN-firewalls.
- **Te grote pakketten**: de IPv4-header kost 20 bytes, dus de tunnel-MTU is bij een WAN-MTU van 1500 nog 1480. Blokkeert iets onderweg ICMPv6 Packet Too Big, dan blijven grote pakketten hangen.
- **Aannemen dat de tunnel veilig is**: 6in4 versleutelt niets. Gebruik IPsec als het verkeer vertrouwelijk is.

## Controle achteraf

Test vanaf een client in het LAN van vestiging A een verbinding naar een host in het LAN van vestiging B met `ping -6` of `ping` op IPv6. Controleer daarna `show interfaces Tunnel0` op drops.

---
id: cisco-ipv6-ra-afstemmen-nd
title: Router advertisements op Cisco IOS afstemmen: ipv6 nd prefix, ra suppress en ra-interval
category: cisco
subcategory: IPv6
description: Bepaal welke prefixen, vlaggen en intervallen de router aan clients adverteert en onderdruk de RA op interfaces waar hosts niet horen.
kind: reference
platform: Cisco IOS XE-routers met IPv6-routering
difficulty: gemiddeld
tech: [Cisco IOS XE, IPv6, ICMPv6, SLAAC, DHCPv6]
tags: [ipv6, router-advertisement, nd, slaac, prefix]
wp: [B1-K1-W3, P2-K2-W1]
status: general
source: Cisco IOS XE IPv6 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een IPv6-router stuurt router advertisements (RA's) naar het LAN. Daarin staan de prefixen waarmee clients een adres maken, en de vlaggen die zeggen of ze DHCPv6 moeten gebruiken. Standaard adverteert een router op elke IPv6-interface. Dit artikel laat zien welke instellingen je aanpast en hoe je de RA op interfaces onderdrukt waar geen hosts horen.

## Belangrijke instellingen

| Commando | Wat het doet |
| --- | --- |
| `ipv6 nd prefix <prefix> <geldig> <voorkeur>` | Adverteert het prefix met de levensduur in seconden. |
| `ipv6 nd prefix <prefix> <geldig> <voorkeur> no-autoconfig` | Zet de autonome adresvorming (SLAAC) uit voor dit prefix. |
| `ipv6 nd managed-config-flag` | Zet de M-vlag: clients halen hun adres bij DHCPv6. |
| `ipv6 nd other-config-flag` | Zet de O-vlag: clients halen overige opties bij DHCPv6. |
| `ipv6 nd ra lifetime <seconden>` | Bepaalt hoe lang de router als default gateway geldt. |
| `ipv6 nd ra interval <seconden>` | Bepaalt hoe vaak de router een RA stuurt. |
| `ipv6 nd ra suppress all` | Stopt het adverteren op de interface. |

## Configuratie

De LAN-interface adverteert het prefix met de O-vlag (daarvoor is een stateless DHCPv6-server nodig). Op de WAN-interface verstuurt de router geen RA's. RA's werken alleen met `ipv6 unicast-routing` ingeschakeld.

```text
interface GigabitEthernet0/2
 description LAN
 ipv6 address 2001:db8:10:1::1/64
 ipv6 nd prefix 2001:db8:10:1::/64 2592000 604800
 ipv6 nd ra lifetime 1800
 ipv6 nd ra interval 200
 ipv6 nd other-config-flag
!
interface GigabitEthernet0/1
 description WAN
 ipv6 address 2001:db8:ff::1/64
 ipv6 nd ra suppress all
```

Een prefix dat je niet wilt adverteren, zet je op `no-advertise`. Let op: een RA die je niet bedoelde, kan clients een verkeerde gateway of verkeerd prefix geven.

## Verificatie

```text
show ipv6 interface GigabitEthernet0/2
show ipv6 interface GigabitEthernet0/1
```

Verwacht: bij het LAN staan het geadverteerde prefix en de vlagmeldingen in de uitvoer. Bij het WAN staat aangegeven dat RA's worden onderdrukt.

Op een Windows-client controleer je met `ipconfig /all` of het IPv6-adres uit het prefix komt en of de gateway het link-local-adres van de router is.

## Veelgemaakte fouten

- **RA op het WAN**: dan krijgt de provider-kant RA's van je router. Onderdruk de RA op die interface.
- **Te korte lifetime**: clients verliezen de default route te snel bij een korte herstart van de router.
- **M-vlag zonder DHCPv6-server**: clients vragen tevergeefs een adres aan. Staat ook `no-autoconfig` op het prefix, dan krijgen ze helemaal geen globaal adres; zonder die optie maken ze nog wel een SLAAC-adres.

## Controle achteraf

Verbind een client op het LAN en controleer het IPv6-adres en de default gateway. Controleer met `show ipv6 interface` of de instellingen zijn doorgevoerd.

---
id: cisco-dhcpv6-guard
title: DHCPv6 Guard op Catalyst-switches: ongeautoriseerde DHCPv6-servers blokkeren
category: cisco
subcategory: IPv6
description: Laat alleen DHCPv6-antwoorden van vertrouwde poorten door met een DHCPv6 Guard-policy en blokkeer rogue DHCPv6-servers op toegangspoorten.
kind: procedure
platform: Cisco Catalyst-switches met IOS XE en IPv6-beveiliging
difficulty: gevorderd
tech: [Cisco IOS XE, Catalyst, DHCPv6, IPv6 snooping, DHCPv6 Guard]
tags: [dhcpv6, beveiliging, rogue-server, snooping, switch]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOS XE Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ongeautoriseerde DHCPv6-server op het netwerk kan clients voorzien van verkeerde DNS-servers of adressen. Een DHCPv6 Guard-policy op de switch laat DHCPv6-antwoorden alleen door van poorten die je als server markeert. Op toegangspoorten, waar clients zitten, blokkeert de switch die antwoorden. Dit artikel laat zien hoe je die policy opzet.

## Uitgangspunt

| Poort | Rol | Policy |
| --- | --- | --- |
| Gi1/0/1 | Uplink naar de DHCPv6-server | Server (vertrouwd) |
| Gi1/0/10 t/m Gi1/0/20 | Toegangspoorten voor clients | Client |

## Configuratie

Maak twee policy's: één voor clients en één voor de vertrouwde server-poort.

```text
ipv6 dhcp guard policy DHCPV6-GUARD-CLIENT
 device-role client
!
ipv6 dhcp guard policy DHCPV6-GUARD-SERVER
 device-role server
!
interface GigabitEthernet1/0/1
 description Uplink DHCPv6-server
 ipv6 dhcp guard attach-policy DHCPV6-GUARD-SERVER
!
interface range GigabitEthernet1/0/10 - 20
 description Toegangspoorten clients
 ipv6 dhcp guard attach-policy DHCPV6-GUARD-CLIENT
```

Een policy kan ook aan een heel VLAN hangen, met `vlan configuration <vlan-id>` en daaronder `ipv6 dhcp guard attach-policy <naam>`. Controleer in de documentatie van je platform en versie wat wordt ondersteund. In dit voorbeeld zijn alleen de genoemde poorten beschermd: koppel de client-policy aan alle poorten waar eindapparaten zitten.

## Verificatie

```text
show ipv6 dhcp guard policy
show ipv6 dhcp guard policy DHCPV6-GUARD-CLIENT
```

Verwacht: beide policy's staan met de juiste device-role, en de poorten tonen de policy die erop is gekoppeld. Een DHCPv6-advertise van een client-poort wordt geblokkeerd en de teller loopt op.

## Veelgemaakte fouten

- **Server-poort als client**: dan blokkeert de switch de echte DHCPv6-server.
- **Client-policy op het hele VLAN zonder uitzondering voor de uplink**: ook de antwoorden van de echte server worden geblokkeerd en clients krijgen geen adres. Geef de uplink de server-policy.
- **Policy niet gekoppeld**: een policy die niet aan een poort hangt, doet niets.
- **Overgeslagen test**: controleer met een client dat die een adres van de echte server krijgt.

## Controle achteraf

Start een client op een toegangspoort en controleer met `ipconfig /all` of hij een DHCPv6-adres krijgt. Controleer daarna de tellers van de policy. Een rogue server op een client-poort moet worden geblokkeerd.
