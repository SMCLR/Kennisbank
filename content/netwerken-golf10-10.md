---
id: netwerk-secundaire-ip-adressen-interface
title: Meerdere IP-adressen op één interface (Windows, Linux en Cisco)
category: netwerken
subcategory: Adressering
description: Laat zien hoe je een extra IP-adres aan dezelfde netwerkkaart toevoegt op Windows, Linux en Cisco IOS, waarvoor dat handig is en welk adres het systeem als bronadres kiest.
kind: procedure
platform: Windows, Linux, Cisco IOS
difficulty: gemiddeld
tech: [Netwerken, IPv4, Windows, Linux, Cisco]
tags: [secundair-ip, meerdere-adressen, skipassource, ip-addr-add, secondary, migratie, bronadres, interface, renummeren]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server of router tijdelijk in twee subnetten laten bestaan, bijvoorbeeld tijdens het omnummeren van een netwerk of voor een extra website met een eigen adres.

## Windows

```powershell
New-NetIPAddress -InterfaceAlias "Ethernet" -IPAddress 192.0.2.11 -PrefixLength 24 -SkipAsSource $true
Get-NetIPAddress -InterfaceAlias "Ethernet" -AddressFamily IPv4 | Format-Table IPAddress, SkipAsSource
```

`-SkipAsSource $true` zorgt dat Windows dit extra adres niet gebruikt als bronadres voor uitgaand verkeer. Dat voorkomt dat verbindingen naar buiten onverwacht vanaf het nieuwe adres vertrekken.

## Linux

```bash
sudo ip addr add 192.0.2.11/24 dev eth0
ip -br addr show eth0
```

Een tweede adres in hetzelfde subnet wordt als `secondary` gemarkeerd. Leg het blijvend vast in Netplan of NetworkManager.

## Cisco IOS

```text
interface GigabitEthernet0/0
 ip address 10.1.1.1 255.255.255.0
 ip address 10.2.2.1 255.255.255.0 secondary
```

Zo kan een router tijdelijk gateway zijn voor het oude en het nieuwe subnet op hetzelfde VLAN.

## Let op

- Een secundair adres is geen vervanging voor VLAN's: alle apparaten blijven in hetzelfde broadcastdomein.
- Leg tijdelijke adressen vast met een einddatum, anders blijven ze jaren staan.

## Controle achteraf

- Ping beide adressen vanaf een ander apparaat.
- Controleer met `Find-NetRoute -RemoteIPAddress 8.8.8.8` (Windows) of `ip route get 8.8.8.8` (Linux) welk bronadres wordt gekozen.
---
id: mac-adres-randomisatie-telefoons-dhcp-nac
title: MAC-adresrandomisatie op telefoons en laptops: gevolgen voor DHCP, NAC en gastnetwerken
category: netwerken
subcategory: Wi-Fi en draadloos
description: Legt uit waarom moderne apparaten per wifi-netwerk een willekeurig MAC-adres gebruiken, welke problemen dat geeft bij DHCP-reserveringen, MAC-filters en captive portals, en hoe je daarmee omgaat.
kind: concept
platform: iOS, Android, Windows
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, MAC-adres, DHCP, NAC]
tags: [mac-randomisatie, prive-adres, willekeurig-mac, dhcp-reservering, captive-portal, nac, privacy, byod, wifi]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verklaren waarom een telefoon "ineens" een ander MAC-adres heeft, en het beleid van het netwerk daarop aanpassen.

## Wat er gebeurt

Voor privacy gebruiken iOS ("Privé Wi-Fi-adres"), Android en Windows ("Willekeurige hardwareadressen") per wifi-netwerk een willekeurig MAC-adres. Sommige systemen wisselen dat adres ook nog periodiek.

Je herkent zo'n adres aan het tweede hexadecimale teken: 2, 6, A of E (een lokaal beheerd adres), bijvoorbeeld `DA:12:...`.

## Gevolgen

| Functie | Probleem |
| --- | --- |
| DHCP-reservering op MAC | Apparaat krijgt een ander adres |
| MAC-filter of MAB | Apparaat wordt geweigerd |
| Captive portal die op MAC onthoudt | Gebruiker moet steeds opnieuw inloggen |
| DHCP-pool | Raakt sneller vol door 'nieuwe' apparaten |

## Aanpak

- **Bedrijfsapparaten:** zet randomisatie voor het bedrijfs-SSID uit via MDM, of beter: authenticeer met 802.1X op basis van gebruiker of certificaat in plaats van MAC.
- **Gastnetwerk:** gebruik een korte DHCP-leasetijd en een ruime pool.
- **Thuis of klein kantoor:** zet voor dat ene netwerk op het apparaat het vaste adres aan als een reservering echt nodig is.

## Controle achteraf

- Vergelijk het MAC-adres in de DHCP-leases met het adres in de wifi-instellingen van het apparaat.
---
id: locally-administered-mac-adres-herkennen
title: Universeel, lokaal beheerd en multicast: een MAC-adres lezen aan de eerste byte
category: netwerken
subcategory: Laag 2
description: Legt uit hoe je aan de eerste byte van een MAC-adres ziet of het om een fabrieksadres, een lokaal beheerd (bijvoorbeeld willekeurig of virtueel) adres of een multicastadres gaat.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Ethernet, MAC-adres]
tags: [mac-adres, u-l-bit, i-g-bit, locally-administered, multicast-mac, oui, virtuele-machine, randomisatie, ethernet]
wp: [B1-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een MAC-adrestabel of DHCP-overzicht snel zien wat voor adres je voor je hebt.

## Twee bits in de eerste byte

| Bit | Waarde 0 | Waarde 1 |
| --- | --- | --- |
| I/G (laagste bit) | Unicast | Multicast of broadcast |
| U/L (een na laagste bit) | Universeel (fabrieksadres met OUI) | Lokaal beheerd |

## Aflezen aan het tweede hexteken

Kijk naar het **tweede teken** van het adres:

- **2, 6, A of E:** lokaal beheerd. Typisch voor willekeurige wifi-adressen, sommige virtuele machines en containers.
- **1, 3, 5, 7, 9, B, D of F:** multicast (bijvoorbeeld `01:00:5E:...` voor IPv4-multicast, `33:33:...` voor IPv6-multicast).
- **Overige (0, 4, 8, C):** normaal fabrieksadres. De eerste drie bytes (OUI) vertellen de fabrikant.

## Voorbeelden

| Adres | Soort |
| --- | --- |
| `00:1A:2B:3C:4D:5E` | Fabrieksadres, unicast |
| `DA:A1:19:0B:22:7F` | Lokaal beheerd (waarschijnlijk willekeurig adres) |
| `01:00:5E:00:00:FB` | IPv4-multicast (mDNS) |
| `FF:FF:FF:FF:FF:FF` | Broadcast |

## Waarom dit nuttig is

- Een fabrikant opzoeken op OUI heeft geen zin bij een lokaal beheerd adres.
- Een multicastadres hoort nooit als bronadres in een frame voor te komen; doet het dat wel, dan is er iets mis.

## Controle achteraf

- Bekijk `arp -a` of de DHCP-leases en markeer welke adressen lokaal beheerd zijn.
---
id: proxy-arp-werking-problemen
title: Proxy ARP: hoe het werkt en wanneer het fouten maskeert
category: netwerken
subcategory: Laag 2
description: Legt uit hoe een router met proxy ARP antwoordt namens hosts in een ander netwerk, waarom een verkeerd subnetmasker daardoor toch lijkt te werken en wanneer je proxy ARP uitzet.
kind: concept
platform: Cisco IOS, Linux
difficulty: gevorderd
tech: [Netwerken, ARP, Routing, Cisco]
tags: [proxy-arp, arp, subnetmasker, router, no-ip-proxy-arp, verkeerd-masker, laag-2, linux, cisco]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 1027 | https://datatracker.ietf.org/doc/html/rfc1027 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een pc met een te groot subnetmasker toch andere netwerken bereikt, en waarom de ARP-tabel dan veel IP-adressen met hetzelfde MAC-adres toont.

## Werking

Een host met een te ruim masker (bijvoorbeeld /16 in plaats van /24) denkt dat een adres in een ander subnet lokaal is en stuurt een ARP-verzoek. Normaal antwoordt niemand. Met **proxy ARP** antwoordt de router met zijn eigen MAC-adres, omdat hij een route naar dat adres heeft. Het verkeer gaat dan toch via de router.

## Herkennen

```bash
ip neigh show
```

```powershell
arp -a
```

Veel verschillende IP-adressen met hetzelfde MAC-adres (dat van de router) wijst op proxy ARP.

## Waarom het een probleem is

- Een verkeerd ingesteld masker blijft onopgemerkt tot de router wordt vervangen of proxy ARP uitgaat.
- Er ontstaat veel ARP-verkeer en de ARP-tabellen groeien.
- In combinatie met andere fouten kan verkeer een onverwacht pad nemen.

## Uitschakelen

Cisco (staat op veel IOS-versies standaard aan):

```text
interface GigabitEthernet0/1
 no ip proxy-arp
```

Linux (standaard uit):

```bash
sysctl net.ipv4.conf.eth0.proxy_arp
```

## Controle achteraf

- Corrigeer eerst de maskers van de hosts, zet dan proxy ARP uit en controleer dat alle hosts hun gateway nog gebruiken.
---
id: dhcp-reservering-versus-statisch-ip-keuze
title: DHCP-reservering of statisch IP-adres: wat kies je voor welk apparaat
category: netwerken
subcategory: DHCP
description: Vergelijkt DHCP-reserveringen met handmatig ingestelde adressen voor servers, printers, netwerkapparatuur en IoT, met de voor- en nadelen en een praktische vuistregel.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, DHCP, IPv4]
tags: [dhcp-reservering, statisch-ip, vast-adres, printer, server, iot, adresbeheer, dhcp, ip-plan]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: IETF RFC 2131 | https://datatracker.ietf.org/doc/html/rfc2131 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor elk soort apparaat bewust kiezen hoe het een vast adres krijgt.

## Vergelijking

| | DHCP-reservering | Statisch op het apparaat |
| --- | --- | --- |
| Beheer | Centraal op de DHCP-server | Per apparaat |
| Gateway of DNS wijzigen | Eén keer op de server | Op elk apparaat apart |
| Afhankelijk van DHCP-server | Ja | Nee |
| Risico op dubbel adres | Klein | Groter, als het adres ook in de pool zit |
| MAC-adres wisselt (nieuwe netwerkkaart, randomisatie) | Reservering werkt niet meer | Geen invloed |

## Vuistregel

- **Statisch:** DHCP-servers zelf, DNS-servers, domeincontrollers, routers, firewalls, switches en andere infrastructuur die moet werken als DHCP uitvalt.
- **Reservering:** printers, IP-camera's, NAS-apparaten en IoT-apparaten die een vast adres nodig hebben maar geen kritieke infrastructuur zijn.
- **Gewoon DHCP:** werkplekken, laptops en telefoons.

## Belangrijke afspraak

Houd statische adressen buiten de DHCP-pool. Een veelgebruikte indeling in een /24 is: .1 gateway, .2–.49 infrastructuur en statisch, .50–.99 reserveringen, .100–.250 pool.

## Controle achteraf

- Controleer dat elk statisch adres in de IPAM of documentatie staat en buiten de pool valt.
---
id: dns-cache-legen-windows-linux-macos-browser
title: DNS-cache legen op Windows, Linux, macOS en in de browser
category: netwerken
subcategory: DNS
description: Overzicht van de commando's om de DNS-cache te legen op de client, in de browser en op veelgebruikte DNS-servers, en wanneer dat zinvol is.
kind: command
platform: Windows, Linux, macOS
difficulty: beginner
tech: [Netwerken, DNS]
tags: [dns-cache, flushdns, resolvectl, dscacheutil, mdnsresponder, chrome-net-internals, clear-dnsservercache, unbound, browser]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een DNS-wijziging zorgen dat de client het nieuwe antwoord ophaalt in plaats van een oud antwoord uit een cache.

## Clients

| Systeem | Commando |
| --- | --- |
| Windows | `ipconfig /flushdns` of `Clear-DnsClientCache` |
| Linux met systemd-resolved | `sudo resolvectl flush-caches` |
| Linux met nscd | `sudo nscd -i hosts` |
| macOS | `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder` |

## Browsers

Browsers hebben een eigen cache:

- **Chrome en Edge:** ga naar `chrome://net-internals/#dns` (Edge: `edge://net-internals/#dns`) en kies *Clear host cache*.
- **Firefox:** ga naar `about:networking#dns` en kies *Clear DNS Cache*.

## DNS-servers

```powershell
Clear-DnsServerCache -ComputerName dns01 -Force
```

```bash
sudo unbound-control flush www.example.com
```

## Wanneer helpt het niet

- De TTL op een tussenliggende resolver (bijvoorbeeld van de provider) is nog niet verlopen. Daar heb je geen invloed op; wacht de TTL af.
- Het hosts-bestand bevat een vaste vermelding.
- De naam is negatief gecachet (NXDOMAIN): die blijft staan zolang de SOA-minimum-TTL aangeeft.

## Controle achteraf

- Controleer met `Resolve-DnsName` of `dig` dat het nieuwe adres terugkomt, en vergelijk met een vraag rechtstreeks aan de gezaghebbende server.
