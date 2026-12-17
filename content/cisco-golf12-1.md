---
id: cisco-eigrp-stuck-in-active-query-bereik
title: EIGRP stuck-in-active (SIA): queries, de active timer en het querybereik beperken
category: cisco
subcategory: EIGRP
description: Leg uit hoe EIGRP-queries tot SIA-meldingen leiden en beperk het querybereik met stub en summarization.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EIGRP, Routing]
tags: [eigrp, stuck-in-active, query, stub, summarization]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verdwijnt een route in EIGRP, dan zoekt de router eerst naar een feasible successor: een backuproute via een buur die zelf een kleinere afstand tot het doel meldt (reported distance) dan de feasible distance van deze router. Heeft hij die niet, dan wordt de route *active* en stuurt hij queries naar al zijn buren. Antwoordt een buur niet binnen de active timer (standaard 3 minuten), dan staat de route *stuck-in-active* (SIA). De router verbreekt dan de buurrelatie met de buur die niet reageerde. Je merkt dat aan wegvallende routes en logmeldingen over SIA. Dit artikel laat zien hoe je het aantal routers dat queries ontvangt verkleint.

## Topologie

Vier routers in een keten. R4 is een vestiging met twee LAN's en geen doorvoerfunctie.

| Verbinding | Subnet | Interfaces |
| --- | --- | --- |
| R1 - R2 | 10.0.12.0/30 | R1 Gi0/0, R2 Gi0/0 |
| R2 - R3 | 10.0.23.0/30 | R2 Gi0/1, R3 Gi0/0 |
| R3 - R4 | 10.0.34.0/30 | R3 Gi0/1, R4 Gi0/0 |
| LAN A op R4 | 10.4.0.0/24 | R4 Gi0/1 |
| LAN B op R4 | 10.4.1.0/24 | R4 Gi0/2 |

## Configuratie

Op R4 maak je de router een stub. Hij adverteert dan alleen verbonden en samengevatte routes, en R3 stuurt hem in principe geen queries meer. Daarnaast vat je de twee LAN's samen naar één route richting R3. Vraagt een router verder weg later naar een van de losse /24's, dan antwoordt de eerste router die alleen de samenvatting kent direct en stopt de query daar. Doe dit in een onderhoudsvenster: het wijzigen van stub of summary kan buurrelaties opnieuw laten opbouwen.

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip summary-address eigrp 100 10.4.0.0 255.255.254.0
 exit
router eigrp 100
 eigrp stub connected summary
 end
write memory
```

Op R3 en R2 hoeft niets te veranderen. Zij ontvangen nu één route voor de vestiging.

## Veelgemaakte fouten

- **Stub vergeten:** zonder `eigrp stub` stuurt R3 ook queries naar R4 en moet hij op diens antwoord wachten, terwijl R4 nooit een alternatief pad heeft. Elke extra router is een kans op een trage reactie.
- **Summary op de verkeerde interface:** de samenvatting werkt alleen op de interface waarover je de route verspreidt. Op de LAN-interfaces van R4 heeft ze geen effect.
- **Te brede samenvatting:** een summary als `10.0.0.0/8` trekt verkeer aan voor subnetten die niet bestaan.
- **Active timer verhogen of uitschakelen:** dit verbergt het symptoom. De queries blijven, en de route blijft traag of onbereikbaar.

## Controle achteraf

Controleer op R4 en R3 de volgende commando's.

```cisco safe
show ip eigrp topology active
show ip eigrp neighbors detail
show ip route eigrp
```

Verwacht resultaat: `show ip eigrp topology active` toont geen routes met status *Active* en geen lopende queries. De buren in `show ip eigrp neighbors` hebben een stabiele uptime. Op R3 staat de vestiging als één route, `10.4.0.0/23`, in `show ip route eigrp`. Op R3 toont `show ip eigrp neighbors detail` bij R4 dat het een stub-buur is die *connected* en *summary* routes adverteert.

Sluit op R4 Gi0/1 kort af met `shutdown`. Controleer op R3 dat `10.4.0.0/23` blijft staan en dat `show ip eigrp topology active` leeg blijft. Zet daarna de interface weer aan met `no shutdown`.

---
id: cisco-eigrp-hello-hold-timers
title: EIGRP hello- en hold-timers aanpassen en controleren
category: cisco
subcategory: EIGRP
description: Stel hello-interval en hold-time per interface in en leg uit waarom buren niet dezelfde timers hoeven te hebben.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, EIGRP, Routing]
tags: [eigrp, hello interval, hold time, buurrelatie, timers]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

EIGRP-routers houden hun buren in de gaten met hello-pakketten. Komt er binnen de hold-time geen hello meer binnen, dan ziet de router de buur als weggevallen. De standaardwaarden hangen af van het type verbinding. Op een LAN of een snelle verbinding is de hello-interval 5 seconden en de hold-time 15 seconden. Op multipoint NBMA-verbindingen van T1-snelheid of trager zijn dat 60 en 180 seconden. Een seriële point-to-point-verbinding houdt 5 en 15 seconden. In dit artikel pas je de timers op één interface aan en controleer je welke waarden echt gelden.

## Topologie

Twee routers zijn via een point-to-point-verbinding gekoppeld, AS 100.

| Router | Interface | IP-adres |
| --- | --- | --- |
| R1 | Gi0/0 | 10.0.12.1/30 |
| R2 | Gi0/0 | 10.0.12.2/30 |

R1 krijgt een hello-interval van 10 seconden en een hold-time van 30 seconden. R2 houdt de standaardwaarden.

## Configuratie

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip hello-interval eigrp 100 10
 ip hold-time eigrp 100 30
 end
write memory
```

De wijziging reset de buurrelatie normaal niet, maar een verkeerde waarde kan de buur laten wegvallen. Doe dit daarom in een onderhoudsvenster.

## Veelgemaakte fouten

- **Het AS-nummer ontbreekt of klopt niet:** de commando's `ip hello-interval eigrp` en `ip hold-time eigrp` vragen om het AS-nummer. Verkeerd nummer, geen effect.
- **Gelijke timers verwachten:** buren hoeven niet dezelfde hello-interval te hebben. Elke router gebruikt de hold-time die de buur in zijn hello's adverteert.
- **Hold-time korter dan de hello-interval:** de buur valt dan steeds weg en komt weer terug.
- **Timers verhogen om flapping te verbergen:** een echt linkprobleem blijft bestaan. Zoek eerst naar de oorzaak in `show interfaces` en de logging.

## Controle achteraf

```cisco safe
show ip eigrp interfaces detail GigabitEthernet0/0
show ip eigrp neighbors
show running-config interface GigabitEthernet0/0
```

Verwacht resultaat: op R1 toont `show ip eigrp interfaces detail` een hello-interval van 10 seconden en een hold-time van 30 seconden. `show ip eigrp neighbors` toont op beide routers de andere router als buur met een stabiele uptime. In de kolom Hold telt R2 af vanaf 30 (de waarde van R1) en R1 vanaf 15 (de waarde van R2). `show running-config interface GigabitEthernet0/0` op R1 bevat de twee regels `ip hello-interval eigrp 100 10` en `ip hold-time eigrp 100 30`.

---
id: cisco-eigrp-default-route-verspreiden
title: Een default route verspreiden in EIGRP: redistribute static, summary 0.0.0.0 en ip default-network
category: cisco
subcategory: EIGRP
description: Vergelijk de drie manieren om een standaardroute via EIGRP naar andere routers te sturen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, EIGRP, Routing, Static routing]
tags: [eigrp, default route, redistribute static, summary, ip default-network]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een router die verkeer naar onbekende netwerken of het internet moet sturen, heeft een standaardroute `0.0.0.0/0` nodig. Die route moet je via EIGRP naar de andere routers sturen, zodat ook zij buiten het eigen netwerk kunnen. Er zijn drie manieren; `ip default-network` is de oudste en kom je vooral in bestaande netwerken tegen.

| Methode | Instelling op de grensrouter | Wanneer kiezen |
| --- | --- | --- |
| Redistribute static | Statische default plus `redistribute static` met een metric | Je wilt alle statische routes verspreiden |
| Summary 0.0.0.0/0 | `ip summary-address eigrp` op de uitgaande interface | Je wilt alleen de default verspreiden naar één kant |
| ip default-network | Globaal commando met een classful netwerk dat EIGRP adverteert | Een bestaand netwerk werkt al met een kandidaatdefault |

## Topologie

R1 is de grensrouter met een uplink naar een provider-router op 203.0.113.1. R1 Gi0/1 verbindt met R2 op 10.0.12.0/30. R2 Gi0/1 verbindt met R3 op 10.0.23.0/30. AS 100.

## Configuratie

Methode 1 op R1: een statische default en redistributie in EIGRP. Zonder metric verspreidt EIGRP de route niet.

```cisco change
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.1
router eigrp 100
 redistribute static metric 10000 100 255 1 1500
 end
write memory
```

Methode 2 op R1: de default als samenvatting op de interface naar R2. Kies één methode per grensrouter, niet twee tegelijk. R1 onderdrukt nu alle specifiekere EIGRP-routes naar R2 en maakt zelf een default naar Null0 met administratieve afstand 5. De statische default (afstand 1) moet dus blijven staan; een default uit DHCP (afstand 254) verliest van die Null0-route.

```cisco change
configure terminal
interface GigabitEthernet0/1
 ip summary-address eigrp 100 0.0.0.0 0.0.0.0
 end
write memory
```

Methode 3 op R1: het globale commando `ip default-network`. Het opgegeven classful netwerk moet in de routingtabel staan en door EIGRP geadverteerd worden. In dit voorbeeld heeft R1 een loopback in 192.168.100.0/24. R2 en R3 krijgen geen `0.0.0.0/0`, maar zien 192.168.100.0/24 gemarkeerd als kandidaatdefault.

```cisco change
configure terminal
interface Loopback1
 ip address 192.168.100.1 255.255.255.0
 exit
router eigrp 100
 network 192.168.100.0
 exit
ip default-network 192.168.100.0
end
write memory
```

## Veelgemaakte fouten

- **Redistribute zonder metric:** EIGRP verspreidt de route dan niet. Gebruik de metric in het commando of een `default-metric` onder `router eigrp`.
- **Redistribute pakt te veel mee:** `redistribute static` verspreidt alle statische routes, niet alleen de default.
- **Summary zonder bron:** R1 adverteert de summary-default aan R2, ook als R1 zelf geen werkende uitgang heeft. R2 stuurt dan verkeer naar R1 dat daar wordt weggegooid. Controleer eerst de statische route op R1.
- **ip default-network zonder EIGRP-advertentie:** staat het netwerk niet in de tabel of adverteert EIGRP het niet, dan zien de andere routers geen kandidaatdefault.

## Controle achteraf

Controleer op R2 welke default hij ontvangt.

```cisco safe
show ip route eigrp
show ip route 0.0.0.0
ping 203.0.113.1
```

Verwacht resultaat bij methode 1: `show ip route 0.0.0.0` toont een regel met `D*EX 0.0.0.0/0` via 10.0.12.1. Bij methode 2 begint de regel met `D*` zonder `EX`. De code `D*EX` of `D*` zie je in `show ip route eigrp`. Bij methode 3 bestaat er geen `0.0.0.0/0`: kijk dan naar de regel `Gateway of last resort` in `show ip route`. De ping slaagt alleen als de provider ook een retourroute heeft of R1 NAT toepast.

---
id: cisco-eigrp-ipv6-named-mode
title: EIGRP voor IPv6 configureren in named mode met address-family ipv6
category: cisco
subcategory: EIGRP
description: Richt EIGRP voor IPv6 in named mode in en controleer buren en routes met link-local adressen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, EIGRP, IPv6, Routing]
tags: [eigrp, ipv6, named mode, address-family, link-local]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In named mode beheer je EIGRP voor IPv4 en IPv6 onder één naam, met een blok per address-family. Voor IPv6 bouw je de buurrelaties op met link-local adressen. Het globale IPv6-adres gebruikt EIGRP niet als next hop. Dit artikel richt EIGRP voor IPv6 in op twee routers en laat zien hoe je de buren en routes controleert.

## Topologie

| Router | Interface | IPv6 |
| --- | --- | --- |
| R1 | Gi0/0 | 2001:db8:12::1/64 |
| R1 | Loopback0 | 2001:db8:1::1/128 |
| R2 | Gi0/0 | 2001:db8:12::2/64 |
| R2 | Loopback0 | 2001:db8:2::1/128 |

Beide routers draaien EIGRP named mode met de naam `LAB-V6` en AS 100. Het IPv6-router-ID is verplicht als de router geen IPv4-adres heeft of als je een eigen ID wilt kiezen.

## Configuratie

Op R1. Op R2 gebruik je de IPv6-adressen van R2 uit de tabel en router-ID 2.2.2.2.

```cisco change
configure terminal
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:db8:12::1/64
 no shutdown
 exit
interface Loopback0
 ipv6 address 2001:db8:1::1/128
 exit
router eigrp LAB-V6
 address-family ipv6 unicast autonomous-system 100
  eigrp router-id 1.1.1.1
  af-interface GigabitEthernet0/0
   no shutdown
  exit-af-interface
 exit-address-family
 end
write memory
```

Vergeet `ipv6 unicast-routing` niet. Zonder dit commando stuurt de router geen IPv6-pakketten door.

## Veelgemaakte fouten

- **Geen `ipv6 unicast-routing`:** de interface heeft wel een IPv6-adres, maar de router routeert geen IPv6.
- **Dubbel router-ID:** twee routers met hetzelfde ID geven problemen bij externe routes. Kies een uniek ID per router.
- **Verkeerd AS-nummer in de address-family:** buren met een ander AS-nummer blijven weg.
- **Interface niet actief in de address-family:** in named mode doen alle interfaces met IPv6 automatisch mee. Controleer of er geen `shutdown` staat onder `af-interface default` of onder de `af-interface` van de link.
- **Global adres als next hop verwachten:** in `show ipv6 route` zie je een link-local adres (FE80::) als next hop. Dat is normaal.

## Controle achteraf

```cisco safe
show ipv6 eigrp neighbors
show ipv6 eigrp interfaces
show ipv6 route eigrp
show ipv6 protocols
```

Verwacht resultaat: `show ipv6 eigrp neighbors` op R1 toont R2 met een link-local adres (FE80::) op Gi0/0. `show ipv6 route eigrp` op R1 toont `2001:db8:2::1/128` als `D`-route met een FE80::-adres als next hop. `show ipv6 protocols` vermeldt EIGRP met AS 100 en de deelnemende interfaces.

---
id: cisco-eigrp-bandwidth-percent-wan
title: EIGRP-bandbreedtegebruik op trage WAN-links begrenzen met bandwidth-percent
category: cisco
subcategory: EIGRP
description: Stel in hoeveel bandbreedte EIGRP per interface mag gebruiken met het commando bandwidth en ip bandwidth-percent.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, EIGRP, WAN, Serial]
tags: [eigrp, bandwidth, bandwidth-percent, wan, serieel]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

EIGRP gebruikt standaard maximaal 50 procent van de bandbreedte van een interface voor zijn eigen routingpakketten. Op een trage WAN-link kan dat te veel zijn. Het kan ook te weinig zijn, bijvoorbeeld als `bandwidth` om een andere reden bewust laag is gezet. Met `ip bandwidth-percent eigrp` stel je dat percentage per interface in. Het commando werkt samen met de `bandwidth`-instelling van die interface. Die waarde gebruikt EIGRP ook voor zijn metric.

## Topologie

R1 Serial0/0/0 is een WAN-link naar R2 met 512 kbps. R1 en R2 draaien EIGRP AS 100 op het subnet 172.16.12.0/30.

## Configuratie

Stel op R1 de bandbreedte in op 512 kbps en laat EIGRP maximaal 75 procent gebruiken. Dat is 384 kbps.

```cisco change
configure terminal
interface Serial0/0/0
 bandwidth 512
 ip bandwidth-percent eigrp 100 75
 end
write memory
```

Stel op R2 hetzelfde in, zodat beide kanten van de link dezelfde bandbreedte gebruiken.

## Veelgemaakte fouten

- **`bandwidth` vergeten:** zonder juiste `bandwidth` rekent EIGRP met de standaardwaarde van de interface. De metric en het percentage kloppen dan niet.
- **Percentage te hoog zetten:** een hoog percentage op een link met veel ander verkeer kan de link overbelasten. Begin met de standaard en verhoog alleen als dat nodig is.
- **Verwarring met QoS:** `ip bandwidth-percent` begrenst alleen de EIGRP-pakketten. Het verdeelt geen bandbreedte over ander verkeer.
- **Verkeerd AS-nummer:** het commando vraagt om het AS-nummer van het EIGRP-proces. Een ander nummer heeft geen effect.

## Controle achteraf

```cisco safe
show running-config interface Serial0/0/0
show interfaces Serial0/0/0 | include BW
show ip eigrp interfaces detail Serial0/0/0
```

Verwacht resultaat: `show running-config interface Serial0/0/0` bevat de regels `bandwidth 512` en `ip bandwidth-percent eigrp 100 75`. In de interfaceregel van `show interfaces` staat `BW 512 Kbit/sec`. De buur van R1 blijft zichtbaar in `show ip eigrp neighbors`.

---
id: cisco-eigrp-split-horizon-hub-spoke
title: EIGRP split horizon en next-hop-self in hub-and-spoke-netwerken
category: cisco
subcategory: EIGRP
description: Verklaar waarom spokes elkaars routes niet leren en welke instellingen dat op de hub oplossen.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EIGRP, Tunnel, Routing]
tags: [eigrp, split horizon, next-hop-self, hub and spoke, multipoint]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een hub-and-spoke-netwerk verbinden meerdere spokes zich met één hub. Met EIGRP leert een spoke de routes van de hub, maar niet de routes van de andere spokes. Dat komt door **split horizon**: een router stuurt een route nooit terug naar de interface waarop hij die heeft geleerd. De hub ontvangt de route van spoke R2 op zijn multipoint-interface en verstuurt hem daarom niet naar spoke R3 op dezelfde interface.

**Next-hop-self** bepaalt welk adres de hub als next hop adverteert. Dat is het standaardgedrag voor EIGRP. Met de instelling uitgeschakeld gebruikt een spoke het echte adres van de andere spoke als next hop.

## Topologie

Een hub R1 met een multipoint-interface Tunnel0 op 10.0.0.1/24. Spoke R2 heeft Tunnel0 10.0.0.2/24 en LAN 10.2.0.0/24. Spoke R3 heeft Tunnel0 10.0.0.3/24 en LAN 10.3.0.0/24. AS 100.

## Configuratie

Schakel op de hub split horizon uit voor EIGRP op de multipoint-interface. Hierdoor verstuurt de hub de routes van de ene spoke naar de andere.

```cisco change
configure terminal
interface Tunnel0
 no ip split-horizon eigrp 100
 end
write memory
```

Schakel next-hop-self alleen uit als spokes elkaar rechtstreeks moeten bereiken zonder via de hub te gaan.

```cisco change
configure terminal
interface Tunnel0
 no ip next-hop-self eigrp 100
 end
write memory
```

Op de spokes verandert niets.

## Veelgemaakte fouten

- **Split horizon uitzetten op een fysieke point-to-point-interface:** dat is niet nodig en kan lussen veroorzaken. Doe het alleen op de multipoint-interface van de hub.
- **Next-hop-self uitzetten zonder bereikbaarheid:** spokes sturen verkeer dan naar het adres van de andere spoke. Controleer eerst dat die adressen bereikbaar zijn.
- **Vergeten op de hub:** als alleen de spokes zijn aangepast, leren ze nog steeds geen routes van andere spokes.

## Controle achteraf

Controleer op spoke R2 welke route naar het LAN van R3 wordt gebruikt.

```cisco safe
show ip route eigrp
show ip eigrp topology 10.3.0.0/24
```

Verwacht resultaat: na de wijziging staat `10.3.0.0/24` in `show ip route eigrp` op R2. Met next-hop-self ingeschakeld is de next hop `10.0.0.1`, het adres van de hub. Met next-hop-self uitgeschakeld is de next hop `10.0.0.3`, het adres van R3.

---
id: cisco-eigrp-offset-list
title: EIGRP offset-list: routes bewust minder aantrekkelijk maken
category: cisco
subcategory: EIGRP
description: Verhoog met een offset-list de metric van geleerde of geadverteerde routes om een pad te sturen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EIGRP, ACL, Routing]
tags: [eigrp, offset-list, metric, standaard ACL, padkeuze]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een **offset-list** tel je een vaste waarde op bij de metric van routes die je via een bepaalde interface leert of adverteert. De route wordt daardoor minder aantrekkelijk, zonder dat je de bandbreedte of vertraging van de interface verandert. Dat is handig als er een backuppad is dat nu te gunstig lijkt, of als je de voorkeur van het verkeer wilt sturen naar een andere uitgang.

## Topologie

R1 heeft twee paden naar het netwerk 10.5.0.0/16. Het snelle pad loopt via R2 op Gi0/1. Het backuppad loopt via R3 op Gi0/2. R1 moet het snelle pad verkiezen.

## Configuratie

Maak op R1 een standaard ACL die het netwerk 10.5.0.0/16 matcht. Pas daarna een offset-list toe op binnenkomende routes van Gi0/2 en tel 500 op bij de metric.

```cisco change
configure terminal
ip access-list standard ACL-BACKUP
 permit 10.5.0.0 0.0.255.255
 exit
router eigrp 100
 offset-list ACL-BACKUP in 500 GigabitEthernet0/2
 end
write memory
```

Gebruik `in` voor routes die binnenkomen op de interface, en `out` voor routes die je naar die interface adverteert. Kies de richting op basis van waar het verkeer straks heen moet.

## Veelgemaakte fouten

- **Verkeerde richting:** met `out` in plaats van `in` verandert de metric van de routes die je verstuurt, niet die je ontvangt.
- **Offset te klein:** is de metric van het backuppad nu meer dan de offset lager dan die van het snelle pad, dan blijft het backuppad de beste route.
- **ACL te breed:** een matchende ACL pakt ook andere routes mee. Controleer de ACL met `show ip access-lists`.
- **Verkeerde interface:** de offset geldt alleen voor de routes die via die interface binnenkomen of uitgaan.

## Controle achteraf

```cisco safe
show ip eigrp topology 10.5.0.0/16
show ip route 10.5.0.0
show ip access-lists ACL-BACKUP
```

Verwacht resultaat, uitgaande van twee paden die vooraf dezelfde metric hadden: `show ip eigrp topology 10.5.0.0/16` toont twee routes. De route via R3 heeft nu een metric die 500 hoger is dan voor de wijziging, en dus hoger dan die via R2. `show ip route 10.5.0.0` toont alleen de route via R2 als gekozen pad. `show ip access-lists ACL-BACKUP` toont de regel `permit 10.5.0.0 0.0.255.255`.

---
id: cisco-eigrp-show-interfaces-traffic
title: show ip eigrp interfaces en show ip eigrp traffic lezen
category: cisco
subcategory: EIGRP
description: Verklaar de kolommen van beide commando's en gebruik ze om ontbrekende buren of pakketverlies te vinden.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, EIGRP, Routing]
tags: [eigrp, show ip eigrp interfaces, show ip eigrp traffic, troubleshooting, buren]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een EIGRP-buur ontbreekt, geeft `show ip eigrp neighbors` alleen het eindresultaat. De commando's `show ip eigrp interfaces` en `show ip eigrp traffic` laten zien wat er op de interface gebeurt. Met deze twee zie je of een interface meedoet aan EIGRP, of hello's aankomen, en of pakketten blijven wachten.

## Uitvoer van show ip eigrp interfaces

| Kolom | Betekenis |
| --- | --- |
| Interface | De interface waarop EIGRP draait |
| Peers | Het aantal buren dat de router op die interface heeft gevonden |
| Xmit Queue Un/Reliable | Pakketten die wachten om verstuurd te worden: hello's (unreliable) en updates of queries (reliable) |
| Mean SRTT | De gemiddelde round-trip-tijd naar de buren, in milliseconden |
| Pacing Time Un/Reliable | De wachttijd die EIGRP aanhoudt tussen pakketten op die interface |
| Pending Routes | Routes die nog in de wachtrij staan om verwerkt te worden |

Een Xmit Queue die blijft oplopen wijst op een verbinding die de pakketten niet kwijt kan.

## Uitvoer van show ip eigrp traffic

Dit commando telt de verzonden en ontvangen EIGRP-pakketten per type: hello's, updates, queries, replies en acks. Vergelijk de tellers na enkele seconden. Lopen de verzonden hello's op terwijl de ontvangen hello's gelijk blijven, dan komen de pakketten niet bij de buur aan of worden ze genegeerd.

## Foutscenario

R1 Gi0/0 en R2 Gi0/0 zijn met elkaar verbonden. Op R2 staat EIGRP AS 200 in plaats van AS 100. De buren zijn niet zichtbaar.

```cisco safe
show ip eigrp interfaces
show ip eigrp traffic
show ip eigrp neighbors
```

Bij de fout staat op R1 bij Gi0/0 het aantal Peers op 0. De hello's die R1 verstuurt, nemen toe, terwijl de ontvangen hello's niet toenemen. Controleer met `show ip protocols` op R2 welk AS-nummer daar draait. Is dat 200, dan is dat de oorzaak.

Het AS-nummer van een bestaand proces kun je niet wijzigen. Je maakt een proces 100 aan met dezelfde instellingen en verwijdert daarna proces 200.

> Waarschuwing: `no router eigrp 200` wist de hele configuratie van dat proces en alle routes die erover geleerd zijn. Bewaar eerst de uitvoer van `show running-config`, controleer ook de interfacecommando's met `eigrp 200` en werk via de console, want een beheersessie over EIGRP valt weg.

## Veelgemaakte fouten

- **Alleen naar de buurlijst kijken:** een lege buurlijst betekent niet dat de interface niet meedoet. Controleer eerst of de interface onder EIGRP valt.
- **Timers vergeten:** de hello-interval en hold-time vind je met `show ip eigrp interfaces detail`, niet in de standaardweergave.

## Controle achteraf

```cisco safe
show ip eigrp interfaces
show ip eigrp neighbors
show ip eigrp traffic
```

Verwacht resultaat na het herstel: op R1 toont `show ip eigrp interfaces` één peer op Gi0/0. `show ip eigrp neighbors` toont R2 als buur. In `show ip eigrp traffic` nemen de ontvangen hello's en acks weer toe.

---
id: cisco-eigrp-auto-summary-discontiguous
title: EIGRP auto-summary en niet-aaneengesloten netwerken: waarom routes verdwijnen
category: cisco
subcategory: EIGRP
description: Laat met een voorbeeld zien hoe classful samenvatten op netwerkgrenzen routes onbereikbaar maakt en hoe no auto-summary helpt.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EIGRP, Routing, IPv4]
tags: [eigrp, auto-summary, discontiguous, classful, null0]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **auto-summary** vat EIGRP subnetten classful samen op de grens van het netwerk. Een router die subnetten van `10.0.0.0/8` heeft en naar een interface in `172.16.0.0` adverteert, stuurt dan één route `10.0.0.0/8` naar buiten. Staan subnetten van hetzelfde classful netwerk op verschillende plekken in het netwerk, dan ontstaat een probleem. Dat heet een niet-aaneengesloten (discontiguous) netwerk. Op oudere IOS-versies staat auto-summary standaard aan. Op nieuwere versies staat het meestal uit. Controleer dat altijd met `show running-config`.

## Topologie

| Router | Interface | Adres | Netwerk |
| --- | --- | --- | --- |
| R1 | Gi0/0 | 10.1.1.1/24 | LAN A |
| R1 | Gi0/1 | 172.16.12.1/30 | Verbinding naar R2 |
| R2 | Gi0/0 | 172.16.12.2/30 | Verbinding naar R1 |
| R2 | Gi0/1 | 172.16.23.1/30 | Verbinding naar R3 |
| R3 | Gi0/0 | 172.16.23.2/30 | Verbinding naar R2 |
| R3 | Gi0/1 | 10.2.2.1/24 | LAN B |

R1 en R3 hebben allebei een subnet van `10.0.0.0/8`. R2 zit ertussen met alleen `172.16.0.0`-adressen.

## Wat er misgaat

R1 stuurt naar R2 de samenvatting `10.0.0.0/8`, en R3 doet hetzelfde. R2 krijgt dus twee routes voor `10.0.0.0/8` en verdeelt het verkeer over beide, waardoor een deel bij de verkeerde router aankomt. R1 en R3 installeren bovendien elk een lokale route `10.0.0.0/8` naar **Null0**. Pakketten op R3 voor een subnet dat hij niet zelf heeft, zoals `10.1.1.0/24`, worden daardoor weggegooid.

## Configuratie

Schakel auto-summary op alle drie de routers uit. Doe dit in een onderhoudsvenster: het commando laat de buurrelaties opnieuw synchroniseren.

```cisco change
configure terminal
router eigrp 100
 no auto-summary
 end
write memory
```

Na deze wijziging adverteert elke router zijn echte subnetten, zoals `10.1.1.0/24` en `10.2.2.0/24`.

## Veelgemaakte fouten

- **Op één router vergeten:** ook één router met auto-summary zorgt voor een samenvatting die het probleem terugbrengt.
- **Het Null0-effect negeren:** een route naar Null0 voor een classful netwerk kan verkeer stilzetten. Controleer dat na het uitschakelen de Null0-route verdwenen is.
- **Auto-summary in de verkeerde proces-instantie:** het commando hoort onder hetzelfde `router eigrp`-proces dat de routes verspreidt.

## Controle achteraf

Controleer op R2 en R3 de routes. Voer de ping uit op R3, met het adres van LAN B als bron.

```cisco safe
show ip route eigrp
show ip route 10.1.1.0
show ip protocols
ping 10.1.1.1 source 10.2.2.1
```

Verwacht resultaat: `show ip route eigrp` op R2 toont `10.1.1.0/24` en `10.2.2.0/24` als afzonderlijke `D`-routes. `show ip protocols` vermeldt dat automatic summarization uit staat. De ping van R3 naar 10.1.1.1 slaagt.

---
id: cisco-eigrp-router-id-dubbel
title: EIGRP router-ID instellen en het probleem van dubbele router-ID's bij externe routes
category: cisco
subcategory: EIGRP
description: Beschrijft hoe de EIGRP router-ID wordt gekozen en waarom een dubbele ID externe routes laat negeren.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, EIGRP, Routing, Loopback]
tags: [eigrp, router-id, externe routes, loopback, redistributie]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

EIGRP gebruikt een router-ID om bij te houden welke router een externe route in het netwerk heeft gebracht. Externe routes zijn routes die via redistributie in EIGRP komen, zoals een statische default. Heeft een router dezelfde ID als de router die de externe route heeft geadverteerd, dan negeert hij die route. Dat is een loopbeveiliging. Het effect is dat externe routes verdwijnen, vaak zonder opvallende foutmelding. In `show ip eigrp events` kun je terugzien dat een route om een dubbel router-ID is genegeerd.

## Hoe de router-ID wordt gekozen

De router kiest zijn ID in deze volgorde:

| Prioriteit | Bron | Voorbeeld |
| --- | --- | --- |
| 1 | Handmatig ingesteld met `eigrp router-id` | `10.255.0.1` |
| 2 | Hoogste IP-adres van een loopback-interface | Loopback0 met `10.255.0.1` |
| 3 | Hoogste IP-adres van een actieve interface | Gi0/0 met `10.0.12.1` |

Stel de ID daarom bij voorkeur handmatig in. Dan verandert hij niet als een interface wegvalt.

## Configuratie

Stel op elke router een uniek router-ID in, bijvoorbeeld `10.255.0.1` op R1, `10.255.0.2` op R2 en `10.255.0.3` op R3. Hieronder de configuratie van R1.

```cisco change
configure terminal
router eigrp 100
 eigrp router-id 10.255.0.1
 end
write memory
```

Bij het wijzigen van het router-ID bouwt IOS de buurrelaties doorgaans zelf opnieuw op. Gebeurt dat niet, dan kun je ze handmatig resetten vanuit privileged EXEC.

> Waarschuwing: dit commando verbreekt alle EIGRP-buurrelaties van de router en onderbreekt het verkeer tot ze hersteld zijn. Gebruik het alleen in een onderhoudsvenster.

```cisco change
clear ip eigrp neighbors
```

## Veelgemaakte fouten

- **Dezelfde ID op twee routers:** een kopie van een configuratie neemt vaak het router-ID mee. Dan negeert de andere router de externe routes van die router.
- **Verwachten dat de ID gelijk is aan een interfaceadres:** de ID hoeft niet overeen te komen met een IP-adres op een interface. Het moet alleen uniek zijn.
- **Niet controleren na de wijziging:** kijk of de buren terug zijn en of de externe routes op de andere routers weer in de tabel staan.
- **Loopback vergeten:** zonder loopback kiest de router het hoogste interfaceadres, en dat kan na een storing veranderen.

## Controle achteraf

Controleer op R1 of de externe route van R3 aankomt en wat de originator is.

```cisco safe
show running-config | section router eigrp
show ip eigrp topology 0.0.0.0/0
show ip eigrp events
show ip route eigrp
```

Verwacht resultaat: `show running-config | section router eigrp` op elke router toont een eigen `eigrp router-id`. In `show ip eigrp topology 0.0.0.0/0` op R1 verschijnt de externe route met `Originating router is` gelijk aan de ID van de bronrouter. Omdat R1 nu een ander router-ID heeft dan R3, accepteert R1 de route en staat ze in `show ip route eigrp` als `D*EX`.
