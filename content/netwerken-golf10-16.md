---
id: switch-firmware-veilig-updaten-procedure
title: Firmware van switches en routers veilig bijwerken: algemene procedure
category: netwerken
subcategory: Change en incident
description: Een leveranciersonafhankelijke procedure voor het bijwerken van netwerkapparatuur, van release notes en back-up via controle van de image en een onderhoudsvenster tot verificatie en terugvalplan.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Beheer, Firmware]
tags: [firmware, update, upgrade, release-notes, back-up, checksum, onderhoudsvenster, terugvalplan, netwerkapparatuur]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W2]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kwetsbaarheden en fouten in netwerkapparatuur verhelpen zonder onverwachte storing.

## Voorbereiding

1. **Release notes lezen:** welke fouten worden opgelost, welke bekende problemen zijn er, en is er een verplicht tussenstation (upgradepad)?
2. **Compatibiliteit:** past de versie bij de hardware, de licentie en de andere apparaten (stack, controller, beheersoftware)?
3. **Back-up:** sla de actuele configuratie op buiten het apparaat.
4. **Image controleren:** vergelijk de checksum van het gedownloade bestand met de waarde van de fabrikant.

```bash
sha256sum firmware.bin
```

5. **Toegang regelen:** console- of out-of-band-toegang voor als het apparaat niet terugkomt via het netwerk.
6. **Change aanvragen** met tijdstip, impact, communicatie en terugvalplan.

## Uitvoering

1. Begin met een minder kritiek apparaat of een testapparaat.
2. Zet de nieuwe image op het apparaat en controleer de vrije ruimte.
3. Start opnieuw in het afgesproken onderhoudsvenster.
4. Bij redundante paren: één apparaat tegelijk, en pas verder als het eerste weer volledig werkt.

## Verificatie

- Juiste versie actief.
- Alle interfaces, buren (CDP/LLDP, routeringsprotocollen) en port-channels weer zoals vooraf vastgelegd.
- Geen nieuwe foutmeldingen in de logboeken.

Leg vooraf een momentopname vast van de belangrijkste `show`-uitvoer, zodat je kunt vergelijken.

## Terugvalplan

Houd de oude image op het apparaat (als er ruimte is) en beschrijf hoe je ernaar terugkeert, inclusief de verwachte duur.

## Controle achteraf

- Werk de documentatie bij met de nieuwe versie en sluit de change af met de resultaten.
---
id: client-isolation-port-isolation-gastnetwerk
title: Client-isolatie en poortisolatie: apparaten in hetzelfde netwerk van elkaar scheiden
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe client-isolatie op wifi en beschermde poorten of private VLAN's op switches verkeer tussen apparaten in hetzelfde subnet blokkeren, waarvoor dat nuttig is en welke functies daardoor niet meer werken.
kind: concept
platform: Access points en switches
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Switching, Beveiliging]
tags: [client-isolatie, ap-isolatie, protected-port, private-vlan, gastnetwerk, laterale-beweging, airplay, printers, segmentatie]
wp: [B1-K2-W2, P2-K2-W1, B1-K3-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat apparaten in een gastnetwerk of hotelnetwerk elkaar kunnen benaderen, zonder voor elk apparaat een eigen VLAN te maken.

## Wifi: client-isolatie

Het access point stuurt geen verkeer door tussen draadloze clients op hetzelfde SSID. Alleen verkeer naar de gateway is toegestaan.

Let op: isolatie op één access point houdt verkeer tussen clients op **verschillende** access points niet altijd tegen. Daarvoor moet de controller of de gateway-firewall dat ook blokkeren.

## Switch: beschermde poorten

Op Cisco-switches kan een poort als *protected* worden ingesteld. Beschermde poorten kunnen niet rechtstreeks met elkaar communiceren, wel met niet-beschermde poorten (zoals de uplink).

```text
interface range GigabitEthernet1/0/1 - 24
 switchport protected
```

Voor ingewikkeldere situaties, ook over meerdere switches, zijn er **private VLAN's**.

## Wat niet meer werkt

- Draadloos afdrukken naar een printer in hetzelfde netwerk.
- Schermdelen en casting (AirPlay, Chromecast).
- Bestanden delen tussen laptops.

Gebruik isolatie dus voor gasten en IoT, niet zonder meer voor medewerkers.

## Controle achteraf

- Verbind twee testapparaten met het gastnetwerk. Een ping tussen beide moet mislukken, internet moet werken.
---
id: ethernet-kabelcategorieen-cat5e-cat6a-cat8
title: Ethernet-kabelcategorieën: Cat5e, Cat6, Cat6A, Cat7 en Cat8 vergeleken
category: netwerken
subcategory: Bekabeling en Ethernet
description: Vergelijkt de gangbare koperen kabelcategorieën op frequentie, ondersteunde snelheid en lengte, en geeft advies voor nieuwe installaties in kantoren en serverruimtes.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Bekabeling, Ethernet]
tags: [cat5e, cat6, cat6a, cat7, cat8, utp, ftp, kabelcategorie, 10gbase-t]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: IEEE 802.3 | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste kabel kiezen voor een nieuwe installatie of verklaren waarom een bestaande kabel geen hogere snelheid haalt.

## Overzicht

| Categorie | Bandbreedte | Snelheid | Afstand |
| --- | --- | --- | --- |
| Cat5e | 100 MHz | 1 Gbit/s (en vaak 2,5 Gbit/s) | 100 m |
| Cat6 | 250 MHz | 1 Gbit/s; 10 Gbit/s tot ongeveer 55 m | 100 m |
| Cat6A | 500 MHz | 10 Gbit/s | 100 m |
| Cat7 | 600 MHz | 10 Gbit/s | 100 m |
| Cat8 | 2000 MHz | 25 en 40 Gbit/s | 30 m |

De 100 meter is het totale kanaal: vaste kabel van maximaal 90 m plus patchkabels.

## Toelichting

- **Cat7** is een ISO-klasse die vaak met andere connectoren wordt gespecificeerd; met RJ45-connectoren haal je er in de praktijk niet meer uit dan Cat6A. Voor nieuwe installaties kiest men meestal Cat6A.
- **Cat8** is bedoeld voor korte verbindingen in datacenters, bijvoorbeeld server naar switch.
- **Afscherming** (F/UTP, S/FTP) helpt in omgevingen met veel elektrische storing, maar vraagt een goede aarding.

## Advies

- Nieuwe kantoorinstallatie: **Cat6A**, zodat ook toekomstige access points en 10 Gbit/s worden ondersteund.
- Een kabel haalt alleen de opgegeven waarden als ook de connectoren, wandcontactdozen en de montage van dezelfde categorie zijn.

## Controle achteraf

- Laat een nieuwe installatie certificeren met een kabeltester en bewaar het rapport.
---
id: linux-routetabel-lezen-ip-route
title: De routeringstabel op Linux lezen met ip route
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Legt uit hoe je de uitvoer van ip route en ip -6 route leest, wat proto, scope, metric en src betekenen, hoe je alle tabellen ziet en hoe je met ip route get controleert welke route wordt gekozen.
kind: command
platform: Linux
difficulty: beginner
tech: [Netwerken, Linux, Routing, iproute2]
tags: [ip-route, routetabel, metric, proto, scope-link, ip-route-get, table-all, ipv6, linux]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel zien hoe een Linux-machine verkeer routeert en waarom een bestemming via een bepaalde interface gaat.

## Basis

```bash
ip route
ip -6 route
ip route get 8.8.8.8
ip route show table all
```

## Voorbeeld lezen

```text
default via 192.0.2.1 dev eth0 proto dhcp src 192.0.2.10 metric 100
192.0.2.0/24 dev eth0 proto kernel scope link src 192.0.2.10 metric 100
10.20.0.0/16 via 192.0.2.254 dev eth0 proto static
```

| Deel | Betekenis |
| --- | --- |
| `default` | Standaardroute (0.0.0.0/0) |
| `via` | Next hop (gateway) |
| `dev` | Uitgaande interface |
| `proto kernel` | Automatisch aangemaakt door een adres op de interface |
| `proto dhcp` / `static` | Afkomstig van DHCP of handmatig ingesteld |
| `scope link` | Bestemming is direct bereikbaar op deze link |
| `src` | Bronadres dat standaard wordt gebruikt |
| `metric` | Voorkeur; lager wint bij gelijke prefixen |
| `linkdown` | De interface heeft geen link; route is niet bruikbaar |

## ip route get

```bash
ip route get 10.20.5.5
# 10.20.5.5 via 192.0.2.254 dev eth0 src 192.0.2.10
```

Dit is de snelste manier om te zien welke route en welk bronadres de kernel echt kiest, inclusief policy routing.

## Controle achteraf

- Vergelijk `ip route get` met wat je verwacht; komt het niet overeen, zoek dan naar een specifiekere route of een `ip rule`.
---
id: linux-statische-routes-blijvend-maken
title: Statische routes op Linux blijvend instellen (Netplan, NetworkManager en systemd-networkd)
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Laat zien hoe je een statische route die je met ip route add hebt getest blijvend vastlegt in Netplan, NetworkManager (nmcli) of systemd-networkd, zodat hij na een herstart terugkomt.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, Linux, Routing]
tags: [statische-route, netplan, nmcli, systemd-networkd, ip-route-add, blijvend, herstart, routing, linux]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een extra route naar een intern netwerk (bijvoorbeeld 10.20.0.0/16 via 192.0.2.254) laten bestaan na een herstart.

## Eerst tijdelijk testen

```bash
sudo ip route add 10.20.0.0/16 via 192.0.2.254 dev eth0
ip route get 10.20.5.5
```

Werkt het? Leg de route dan vast met de netwerkbeheerder die de machine gebruikt.

## Netplan (Ubuntu)

```yaml
network:
  version: 2
  ethernets:
    eth0:
      routes:
        - to: 10.20.0.0/16
          via: 192.0.2.254
```

```bash
sudo netplan try
```

## NetworkManager

```bash
nmcli connection modify "Wired connection 1" +ipv4.routes "10.20.0.0/16 192.0.2.254"
nmcli connection up "Wired connection 1"
```

## systemd-networkd

Voeg toe aan het `.network`-bestand van de interface:

```ini
[Route]
Destination=10.20.0.0/16
Gateway=192.0.2.254
```

```bash
sudo networkctl reload
```

## Welke gebruikt de machine?

```bash
systemctl is-active NetworkManager systemd-networkd
ls /etc/netplan/
```

## Controle achteraf

- Herstart de machine en controleer met `ip route` dat de route er staat.
- Test met een ping of `ip route get` naar een adres in het doelnetwerk.
---
id: recursive-route-lookup-next-hop
title: Recursieve routeopzoeking: hoe een router de next hop zelf weer opzoekt
category: netwerken
subcategory: Routing
description: Legt uit hoe een router bij een route met een next hop die niet direct is aangesloten opnieuw in de routeringstabel zoekt, wat er misgaat als die next hop onbereikbaar wordt en waarom je op Ethernet beter interface en next hop samen opgeeft.
kind: concept
platform: Cisco IOS en andere routers
difficulty: gevorderd
tech: [Netwerken, Routing, Cisco]
tags: [recursieve-lookup, next-hop, statische-route, exit-interface, bgp-next-hop, routeringstabel, cisco, cef, routing]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 1812 | https://datatracker.ietf.org/doc/html/rfc1812 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een statische of BGP-route soms actief lijkt maar het verkeer niet aankomt, of juist onverwacht uit de tabel verdwijnt.

## Werking

```text
ip route 172.16.0.0 255.255.0.0 10.99.0.1
```

De router weet nu: 172.16.0.0/16 via 10.99.0.1. Om dat adres te bereiken, zoekt hij **10.99.0.1** opnieuw op in de tabel. Is het een direct aangesloten netwerk, dan stopt het daar. Anders volgt nog een opzoeking. Dat heet recursieve opzoeking.

## Wat er mis kan gaan

- **Next hop onbereikbaar:** verdwijnt de route naar 10.99.0.1, dan wordt ook de route naar 172.16.0.0/16 onbruikbaar. Dat is gewenst gedrag, maar soms onverwacht.
- **Verkeerde recursie:** als 10.99.0.1 alleen via de standaardroute bereikbaar is, lijkt de route geldig, maar gaat het verkeer een verkeerde kant op.
- **BGP:** een BGP-route is alleen bruikbaar als het next-hop-adres via de IGP of een statische route bereikbaar is.

## Op Ethernet: interface en next hop samen

```text
ip route 172.16.0.0 255.255.0.0 GigabitEthernet0/1 10.99.0.1
```

- Alleen een interface opgeven op Ethernet laat de router voor elke bestemming ARP doen (en vertrouwt op proxy ARP).
- Alleen een next hop vereist een extra opzoeking.
- Beide samen is duidelijk en voorkomt beide problemen.

## Controle achteraf

```text
show ip route 172.16.0.0
show ip cef 172.16.5.5
```

- Controleer welke uitgaande interface en next hop uiteindelijk worden gebruikt.
