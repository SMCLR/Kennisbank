---
id: linux-als-router-ip-forward-nat-nftables
title: Linux als router met ip_forward en nftables-masquerade
category: netwerken
subcategory: Linux als router
description: Een Linux-machine met twee netwerkkaarten omvormen tot router met NAT naar een uplink, inclusief persistente instellingen, firewall voor doorgestuurd verkeer en controle.
kind: procedure
platform: Linux (Debian/Ubuntu, nftables)
difficulty: gemiddeld
tech: [Linux, nftables, sysctl]
tags: [linux router, ip_forward, ip forwarding, masquerade, nat, nftables, sysctl, gateway, routing, linux als router, router op linux, doorsturen]
wp: [B1-K1-W1, B1-K2-W1]
related: [linux-nftables-iptables-basis, linux-ip-route-get-diagnose, nat-pat-poortuitputting-diagnose, subnetting-cidr]
status: practice
source: Linux kernel - IP sysctl | https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html | official | niet live gecontroleerd
source: nftables wiki | https://wiki.nftables.org/ | official | niet live gecontroleerd
---
## Doel

Een Linux-host met twee interfaces laten werken als router: verkeer van het LAN wordt doorgestuurd naar de uplink en het bronadres wordt vervangen door het uplink-adres (source NAT met masquerade). Dit is het basisrecept achter veel thuisrouters, lab-gateways en VM-gateways.

## Wanneer gebruiken

- Je bouwt een lab waarin VM's via een Linux-gateway naar buiten moeten.
- Je wilt een klein subnet achter een Linux-machine plaatsen zonder dat de upstream router een route naar dat subnet hoeft te kennen.
- Je wilt begrijpen wat een thuisrouter eigenlijk doet.

## Voorbeeldtopologie

| Interface | Rol | Adres |
|---|---|---|
| eth0 | uplink (WAN), DHCP van upstream | bijvoorbeeld 203.0.113.50/24 (voorbeeld) |
| eth1 | LAN | 192.168.50.1/24 |

LAN-clients krijgen een adres in 192.168.50.0/24 (bijvoorbeeld 192.168.50.20) met gateway 192.168.50.1.

## Stappen

Eerst kijken of forwarding al aan staat. `0` betekent uit.

```bash safe
sysctl net.ipv4.ip_forward
```

Forwarding direct aanzetten (verdwijnt na een herstart):

```bash change admin
sudo sysctl -w net.ipv4.ip_forward=1
```

Persistent maken via een eigen bestand in /etc/sysctl.d en opnieuw inlezen:

```bash change admin
echo 'net.ipv4.ip_forward = 1' | sudo tee /etc/sysctl.d/99-router.conf
sudo sysctl --system
```

Nu het ruleset. Zet in `/etc/nftables.conf`:

```text
#!/usr/sbin/nft -f
flush ruleset

table inet filter {
  chain input {
    type filter hook input priority 0; policy drop;
    ct state established,related accept
    iifname "lo" accept
    iifname "eth1" tcp dport 22 accept
    icmp type echo-request accept
  }
  chain forward {
    type filter hook forward priority 0; policy drop;
    ct state established,related accept
    iifname "eth1" oifname "eth0" accept
  }
}

table ip nat {
  chain postrouting {
    type nat hook postrouting priority 100; policy accept;
    oifname "eth0" masquerade
  }
}
```

Syntaxis controleren zonder te laden, daarna laden en de service bij boot aanzetten:

```bash safe admin
sudo nft -c -f /etc/nftables.conf
```

```bash change admin
sudo nft -f /etc/nftables.conf
sudo systemctl enable --now nftables
```

> [!WAARSCHUWING] `flush ruleset` wist alle bestaande nftables-regels, ook die van Docker, libvirt of fail2ban. Draai dit niet op een host waar die regels nodig zijn zonder ze eerst te inventariseren. Laad een nieuw ruleset ook nooit via een SSH-sessie op de interface waarvan je afhankelijk bent, zonder dat SSH is toegestaan in de input-chain.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `net.ipv4.ip_forward` | 1 = kernel mag pakketten tussen interfaces doorsturen |
| `hook forward` | chain voor verkeer dat de host doorstuurt (niet voor de host zelf) |
| `policy drop` | wat niet expliciet is toegestaan wordt geweigerd |
| `masquerade` | bronadres wordt het huidige adres van de uitgaande interface; handig bij DHCP-uplink |
| `ct state established,related` | antwoordverkeer van toegestane verbindingen |

Heeft de uplink een vast adres, dan is `snat to <adres>` een alternatief; masquerade is bedoeld voor wisselende adressen.

## Verwachte uitvoer

```text output
net.ipv4.ip_forward = 1
```

Op een LAN-client controleer je de weg naar buiten en het zichtbare adres:

```bash safe
ip route get 1.1.1.1
ping -c 3 1.1.1.1
```

Op de router laat `sudo conntrack -L` (pakket conntrack-tools) de vertaalde verbindingen zien en `sudo nft list ruleset` toont de actieve regels met tellers als je `counter` toevoegt.

## Veelvoorkomende fouten

- Clients bereiken de router wel, maar niets daarbuiten: `ip_forward` staat op 0 of de forward-chain laat verkeer niet toe.
- Ping op IP-adres werkt, namen niet: de client heeft geen DNS-server gekregen; geef bijvoorbeeld de router of een publieke resolver mee via DHCP.
- Na herstart werkt alles niet meer: het sysctl-bestand ontbreekt of de nftables-service staat niet `enabled`.
- De upstream router weigert verkeer: bij masquerade ziet hij alleen het uplink-adres; zonder masquerade kent hij het LAN-subnet niet.
- Regels staan dubbel in iptables en nftables: gebruik op een host een firewallsysteem tegelijk.

## Controle achteraf

- `sysctl net.ipv4.ip_forward` geeft 1, ook na een herstart.
- Een client op eth1 haalt een webpagina op; de bron zie je bij de uplink als het adres van eth0.
- `sudo nft list ruleset` bevat de masquerade-regel voor eth0.

> [!TIP] Wil je poorten van buiten naar een LAN-host sturen? Zie het artikel over port forwarding met DNAT in dezelfde serie.

***

## Volgende stap

IPv6 vraagt eigen instellingen (`net.ipv6.conf.all.forwarding`) en gebruikt geen NAT in de klassieke zin; zie het artikel over IPv6 in een kantoor.
---
id: linux-ifupdown-interfaces-bestand
title: Netwerkconfiguratie met ifupdown (/etc/network/interfaces)
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Statische en DHCP-interfaces instellen met ifupdown op Debian-achtige systemen, met ifup/ifdown/ifquery, statische routes en veelgemaakte fouten.
kind: reference
platform: Debian, Raspberry Pi OS (ifupdown)
difficulty: beginner
tech: [Linux, ifupdown, Debian]
tags: [ifupdown, interfaces, etc network interfaces, ifup, ifdown, ifquery, debian netwerk, statisch ip, dhcp, static ip, network configuration, auto, iface]
wp: [B1-K1-W1, B1-K2-W1]
related: [linux-netplan-voorbeelden, linux-nmcli-connection-inventaris, linux-network-interface-renew-dhcp, linux-systemd-networkd-status]
status: practice
source: Debian Wiki - NetworkConfiguration | https://wiki.debian.org/NetworkConfiguration | official | niet live gecontroleerd
---
## Doel

Op Debian (en afgeleiden die ifupdown gebruiken) staat de netwerkconfiguratie in `/etc/network/interfaces` en eventueel in `/etc/network/interfaces.d/`. Dit artikel laat de gangbare vormen zien: DHCP, statisch adres, extra route en uitschakelen van een interface.

## Wanneer gebruiken

- Je beheert een minimale Debian-server zonder NetworkManager of netplan.
- Je ziet `/etc/network/interfaces` en wilt weten wat de regels doen.
- Je moet een statisch adres of een permanente route instellen.

Welk systeem actief is controleer je eerst. Draait NetworkManager, dan negeert het vaak interfaces die in dit bestand staan en kunnen twee systemen elkaar tegenwerken.

```bash safe
systemctl is-active NetworkManager networking systemd-networkd
```

## Voorbeeldbestand

```text
# loopback
auto lo
iface lo inet loopback

# uplink via DHCP
auto eth0
iface eth0 inet dhcp

# LAN statisch
auto eth1
iface eth1 inet static
    address 192.168.50.1/24
    up ip route add 10.99.0.0/16 via 192.168.50.254
    down ip route del 10.99.0.0/16 via 192.168.50.254
```

Uitleg per regel:

| Regel | Betekenis |
|---|---|
| `auto eth1` | interface bij boot en bij `ifup -a` automatisch activeren |
| `iface eth1 inet static` | IPv4 statisch geconfigureerd |
| `address 192.168.50.1/24` | adres met prefixlengte (aparte `netmask`-regel kan ook) |
| `gateway` | default gateway; gebruik maximaal een per systeem |
| `up` / `down` | commando's die na het activeren en voor het deactiveren draaien |

Interfacenamen als `eth0` zijn voorbeelden; moderne systemen gebruiken vaak namen als `enp0s3`. Kijk met `ip -br link`.

## Commando's

Een interface activeren of deactiveren volgens het bestand. Bij deactiveren op afstand verlies je mogelijk je SSH-sessie.

```bash change admin
sudo ifup eth1
sudo ifdown eth1
```

Wat het bestand voor een interface zou toepassen, bekijken zonder iets te wijzigen:

```bash safe
ifquery eth1
ip -br addr show eth1
```

Alle `auto`-interfaces opnieuw toepassen (let op bij een remote sessie):

```bash change admin
sudo systemctl restart networking
```

## Veelvoorkomende fouten

- Interface staat niet in de `auto`-lijst: na reboot geen adres.
- `ifup: interface eth1 already configured`: de interface is volgens ifupdown al actief; eerst `ifdown`, of pas het adres tijdelijk aan met `ip addr`.
- Adres blijft na wijziging staan: `ifdown` en `ifup` werken met de laatst gebruikte state; controleer met `ip addr` en verwijder oude adressen met `ip addr del`.
- Dubbele default gateways of een gateway op een interface zonder uplink.
- Spaties versus tabs: inspringing is niet strikt, maar een typefout in een sleutelwoord geeft een foutmelding bij `ifup`.

> [!LET OP] Wijzig netwerkconfiguratie op afstand alleen met een terugvalplan (console, hypervisor-toegang of een geplande herstart-taak), zodat een typefout je niet buitensluit.

## Controle achteraf

```bash safe
ip -br addr
ip route
ping -c 2 192.168.50.254
```

Het adres, de route en de bereikbaarheid van de gateway horen te kloppen. Herstart je de host om zeker te zijn dat de configuratie persistent is.
---
id: linux-vlan-interface-ip-link
title: VLAN-interface op Linux aanmaken met ip link (802.1Q)
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Een getagd VLAN-subinterface op Linux maken met ip link add type vlan, adres toekennen, controleren en persistent maken, voor trunkpoorten naar een switch of hypervisor.
kind: procedure
platform: Linux (iproute2)
difficulty: gemiddeld
tech: [Linux, iproute2, VLAN]
tags: [vlan, 802.1q, ip link, vlan interface, type vlan, trunk, tagged, subinterface, eth0.20, linux vlan, vconfig, getagd]
wp: [B1-K1-W1, B1-K2-W1]
related: [vlan-trunking-cisco-ios, linux-netplan-voorbeelden, linux-ifupdown-interfaces-bestand, linux-ip-link-mtu-mismatch, vlan-uitleg-tagged-untagged-pvid]
status: practice
source: ip-link(8) man page (iproute2) | https://man7.org/linux/man-pages/man8/ip-link.8.html | official | niet live gecontroleerd
---
## Doel

Een Linux-host praat op een trunkpoort met meerdere VLAN's door per VLAN een subinterface te maken. Het kernelmodule `8021q` voegt de tag (VLAN-ID) toe aan uitgaande frames en haalt hem eraf bij binnenkomst.

## Wanneer gebruiken

- De switchpoort van de server is een trunk met meerdere VLAN's.
- Je maakt een Linux-router of firewall die meerdere VLAN's bedient (router-on-a-stick).
- Je wilt in een lab een host in een tweede VLAN zetten zonder extra netwerkkaart.

## Stappen

Voorbeeld: fysieke interface `eth1`, VLAN 20 (kantoor) met 192.168.20.1/24 en VLAN 30 (gast) met 192.168.30.1/24.

Eerst kijken of de module beschikbaar is:

```bash safe
lsmod | grep 8021q
```

Module laden en subinterfaces maken:

```bash change admin
sudo modprobe 8021q
sudo ip link add link eth1 name eth1.20 type vlan id 20
sudo ip link add link eth1 name eth1.30 type vlan id 30
sudo ip addr add 192.168.20.1/24 dev eth1.20
sudo ip addr add 192.168.30.1/24 dev eth1.30
sudo ip link set eth1 up
sudo ip link set eth1.20 up
sudo ip link set eth1.30 up
```

Details van een VLAN-interface bekijken (let op het veld `vlan protocol 802.1Q id 20`):

```bash safe
ip -d link show eth1.20
ip -br addr show
```

Subinterface weer verwijderen:

```bash change admin
sudo ip link del eth1.30
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `link eth1` | de onderliggende (parent) interface |
| `name eth1.20` | naam van de nieuwe interface; de naam `ouder.ID` is een conventie, geen eis |
| `type vlan id 20` | VLAN-ID, geldig 1 tot en met 4094 |

De parent zelf krijgt meestal geen IP-adres in dit scenario; ongetagd verkeer (native/untagged VLAN) valt op de parent.

## Persistent maken

De `ip`-commando's verdwijnen bij een herstart. Maak ze permanent in je netwerkbeheer:

- ifupdown: een `iface eth1.20 inet static`-blok met `address`; het pakket `vlan` regelt dat vaak automatisch.
- netplan: sectie `vlans:` met `id: 20` en `link: eth1`.
- NetworkManager: `nmcli connection add type vlan con-name vlan20 ifname eth1.20 dev eth1 id 20`.

## Veelvoorkomende fouten

- Geen verkeer: de switchpoort is geen trunk, of VLAN 20 staat niet in de allowed-lijst van de trunk.
- MTU: de tag voegt 4 bytes toe; sommige oude netwerkkaarten of virtuele switches knippen frames van 1518 bytes af. Zie het MTU-artikel.
- Subinterface staat `DOWN` omdat de parent nog `DOWN` is.
- Virtuele omgeving: een VM-netwerkkaart op een gewone poortgroep krijgt geen getagde frames door; zet de poortgroep in trunk/VLAN-4095-modus (hypervisor-afhankelijk).

## Controle achteraf

- `ip -d link show eth1.20` toont VLAN-ID 20 en status `UP`.
- Een ping naar een host in VLAN 20 werkt; `tcpdump -e -i eth1 vlan 20` toont frames met de tag.

> [!INFO] Het oude hulpprogramma `vconfig` is vervangen door `ip link ... type vlan`.
---
id: linux-bridge-aanmaken-vlan-filtering
title: Linux-bridge aanmaken met ip en bridge (inclusief VLAN-filtering)
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Een Linux-bridge opbouwen met ip link, poorten toevoegen, de bridge-tabel lezen en VLAN-filtering gebruiken met het bridge-commando.
kind: procedure
platform: Linux (iproute2)
difficulty: gemiddeld
tech: [Linux, bridge, iproute2]
tags: [linux bridge, bridge, ip link, brctl, vlan filtering, bridge vlan, br0, switch op linux, master, bridge fdb, virtualisatie netwerk]
wp: [B1-K1-W1, B1-K2-W1]
related: [linux-bridge-forwarding-state, linux-netplan-voorbeelden, vlan-uitleg-tagged-untagged-pvid, vmware-workstation-netwerkmodi]
status: practice
source: ip-link(8) en bridge(8) man pages | https://man7.org/linux/man-pages/man8/bridge.8.html | official | niet live gecontroleerd
---
## Doel

Een Linux-bridge werkt als software-switch op laag 2: interfaces worden poorten van de bridge en frames worden doorgestuurd op basis van MAC-adressen. Zo koppel je VM's, containers of fysieke poorten aan hetzelfde netwerk.

## Wanneer gebruiken

- Je wilt een host-NIC delen met VM's (bridged networking) zonder hypervisor-software.
- Je bouwt een kleine switch op een Linux-box met meerdere poorten.
- Je wilt op de bridge VLAN-filtering toepassen (access- en trunkgedrag per poort).

## Stappen

Voorbeeld: bridge `br0` met fysieke poort `eth1`. Het IP-adres van de host hoort op de bridge, niet op de poort.

```bash change admin
sudo ip link add name br0 type bridge
sudo ip link set eth1 master br0
sudo ip link set eth1 up
sudo ip link set br0 up
sudo ip addr add 192.168.60.2/24 dev br0
```

Bridge en poorten bekijken (alleen lezen):

```bash safe
ip -br link show type bridge
bridge link show
bridge fdb show br br0
```

Een poort uit de bridge halen en de bridge verwijderen:

```bash change admin
sudo ip link set eth1 nomaster
sudo ip link del br0
```

> [!WAARSCHUWING] Zet je de enige netwerkkaart van een host op afstand in een bridge, dan verhuist de IP-configuratie naar de bridge. Doe je dat verkeerd, dan val je uit de lucht. Werk met console-toegang of een terugdraaitimer.

## VLAN-filtering

Met `vlan_filtering` gedraagt de bridge zich als managed switch. Voorbeeld: `eth1` is trunk voor VLAN 20 en 30, `veth-a` is access op VLAN 20.

```bash change admin
sudo ip link set br0 type bridge vlan_filtering 1
sudo bridge vlan add dev eth1 vid 20
sudo bridge vlan add dev eth1 vid 30
sudo bridge vlan add dev veth-a vid 20 pvid untagged
```

Resultaat controleren:

```bash safe
bridge vlan show
```

| Optie | Betekenis |
|---|---|
| `vid 20` | het VLAN dat op deze poort is toegestaan |
| `pvid` | VLAN waarin ongetagd binnenkomend verkeer wordt geplaatst |
| `untagged` | frames in dit VLAN gaan zonder tag de poort uit (access-gedrag) |

Standaard krijgt elke poort VLAN 1 als pvid/untagged; verwijder dat met `bridge vlan del dev eth1 vid 1` als je VLAN 1 niet wilt gebruiken.

## Veelvoorkomende fouten

- Adres op de poort in plaats van op de bridge: de host is onbereikbaar of antwoordt via het verkeerde pad.
- WiFi-interfaces als bridgepoort in client-modus werken meestal niet (laag-2-beperking van 802.11).
- Verwarring tussen `brctl` (oud, pakket bridge-utils) en `ip`/`bridge` (iproute2); gebruik de laatste.
- Firewallregels in de forward-hook kunnen bridgeverkeer tegenhouden als de module `br_netfilter` is geladen.

## Controle achteraf

- `bridge link show` toont de poorten met status `forwarding`.
- `bridge fdb show br br0` bevat MAC-adressen van aangesloten apparaten.
- Een ping tussen twee apparaten op de bridge werkt zonder routering.
---
id: linux-bonding-lacp-nmcli-configuratie
title: Bonding met LACP (802.3ad) inrichten via nmcli
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Twee netwerkkaarten bundelen tot een LACP-bond met NetworkManager (nmcli), de bijbehorende switch-eisen, lastverdeling en verificatie via /proc/net/bonding.
kind: procedure
platform: Linux (NetworkManager)
difficulty: gevorderd
tech: [Linux, NetworkManager, nmcli, LACP]
tags: [bonding, bond, lacp, 802.3ad, nmcli, link aggregation, miimon, xmit_hash_policy, active-backup, bond0, port-channel, linkaggregatie]
wp: [B1-K1-W1, B1-K2-W1]
related: [linux-bonding-link-monitor, etherchannel-lacp-link-aggregation, lacp-portchannel-lid-storing, linux-nmcli-connection-inventaris]
status: practice
source: Red Hat - Configuring network bonding | https://docs.redhat.com/ | official | niet live gecontroleerd
source: Linux kernel - Bonding | https://www.kernel.org/doc/html/latest/networking/bonding.html | official | niet live gecontroleerd
---
## Doel

Bonding combineert meerdere fysieke interfaces tot een logische interface. Met modus `802.3ad` (LACP) onderhandelt de server met de switch; met `active-backup` is geen switchconfiguratie nodig. Dit artikel laat de nmcli-aanpak zien. Voor de concepten achter port-channels, zie het Cisco-artikel over EtherChannel.

## Kiezen tussen modi

| Modus | Switch nodig | Gedrag |
|---|---|---|
| `active-backup` | geen speciale config | een link actief, de ander stand-by; failover |
| `802.3ad` | LACP-port-channel | meerdere links tegelijk, per flow een link; ook failover |

Een enkele TCP-verbinding gebruikt bij LACP altijd een link, dus twee 1 Gbit/s-links geven een enkele stream nog steeds maximaal circa 1 Gbit/s. Het voordeel zit in meerdere gelijktijdige stromen.

## Stappen (voorbeeld)

Twee interfaces `enp3s0` en `enp4s0`, bond `bond0` met 192.168.10.10/24, gateway 192.168.10.1.

```bash change admin
sudo nmcli connection add type bond con-name bond0 ifname bond0 \
  bond.options "mode=802.3ad,miimon=100,lacp_rate=fast,xmit_hash_policy=layer3+4" \
  ipv4.method manual ipv4.addresses 192.168.10.10/24 ipv4.gateway 192.168.10.1
sudo nmcli connection add type ethernet slave-type bond con-name bond0-port1 ifname enp3s0 master bond0
sudo nmcli connection add type ethernet slave-type bond con-name bond0-port2 ifname enp4s0 master bond0
sudo nmcli connection up bond0
```

> [!WAARSCHUWING] Het activeren van de bond verandert de netwerkconfiguratie van de host. Doe dit niet via SSH over een van de te bundelen interfaces zonder console-toegang.

Bij de switch moeten beide poorten in een LACP-groep (modus active of passive) zitten, met dezelfde snelheid, duplex en VLAN-instellingen.

## Parameters

| Optie | Betekenis |
|---|---|
| `mode=802.3ad` | LACP |
| `miimon=100` | linkstatus elke 100 ms controleren |
| `lacp_rate=fast` | LACPDU's elke seconde (slow = elke 30 seconden) |
| `xmit_hash_policy=layer3+4` | lastverdeling op IP en poort; `layer2` gebruikt alleen MAC |

## Verificatie

```bash safe
cat /proc/net/bonding/bond0
nmcli device status
ip -br addr show bond0
```

In `/proc/net/bonding/bond0` verwacht je `Bonding Mode: IEEE 802.3ad Dynamic link aggregation`, `MII Status: up` bij beide slaves en dezelfde `Aggregator ID` voor beide poorten. Een andere Aggregator ID wijst op een poort die niet in dezelfde LACP-groep zit.

## Veelvoorkomende fouten

- Slave blijft in een eigen aggregator: de switchpoort staat niet in een LACP-groep, of staat in `on` (statisch) in plaats van LACP.
- Verschillende snelheden op de poorten: LACP bundelt alleen gelijke links.
- Hashbeleid `layer2` bij verkeer naar een enkele gateway: al het verkeer krijgt dezelfde MAC-combinatie en gaat over een link.
- Het IP-adres staat nog op de losse NIC-profielen; verwijder oude profielen voordat je de bond activeert.

## Controle achteraf

Haal een kabel eruit: `cat /proc/net/bonding/bond0` toont een slave met `MII Status: down` en de verbinding blijft werken via de andere. Plaats de kabel terug en controleer of beide weer in dezelfde aggregator staan.
---
id: vlan-uitleg-tagged-untagged-pvid
title: VLAN's uitgelegd: access, trunk, tagged, untagged en PVID
category: netwerken
subcategory: VLAN en switching
description: Vendor-neutrale uitleg van VLAN's op een switch - waarom je ze gebruikt, hoe een 802.1Q-tag eruitziet, het verschil tussen access- en trunkpoorten en wat PVID en native VLAN doen.
kind: concept
platform: Vendor-neutraal (IEEE 802.1Q)
difficulty: beginner
tech: [VLAN, 802.1Q, Ethernet]
tags: [vlan, 802.1q, tagged, untagged, access poort, trunk poort, pvid, native vlan, vlan tag, broadcast domein, virtual lan, vlan id, access port, trunk port, vlan uitleg]
wp: [B1-K1-W1, B1-K2-W1]
related: [collision-domain-broadcast-domain-uitleg, vlan-private-vlan-q-in-q-concept, vlan-trunking-cisco-ios, linux-vlan-interface-ip-link, linux-bridge-aanmaken-vlan-filtering]
status: general
source: IEEE 802.1Q - Bridges and Bridged Networks | https://standards.ieee.org/ | official | niet live gecontroleerd
---
## Doel

Een VLAN (Virtual LAN) splitst een fysieke switch logisch op in meerdere gescheiden broadcastdomeinen. Dit artikel legt de vendor-neutrale begrippen uit zodat je ze op elke switch, op Linux en in een hypervisor herkent: tagged, untagged, access, trunk en PVID.

## Waarom VLAN's

- **Scheiding**: gasten, telefoons, servers en beheer delen geen broadcastdomein en kunnen elkaar alleen via een router of firewall bereiken.
- **Kleinere broadcastdomeinen**: minder ARP- en DHCP-verkeer per segment.
- **Flexibiliteit**: de netwerkindeling hangt niet meer af van welke kabel in welke switch zit.
- **Beleid**: een firewall kan per VLAN-subnet regels toepassen.

## De 802.1Q-tag

Een tagged frame is een Ethernet-frame met 4 extra bytes tussen bron-MAC en EtherType:

| Veld | Grootte | Betekenis |
|---|---|---|
| TPID | 16 bit | vaste waarde 0x8100: dit is een VLAN-tagged frame |
| PCP | 3 bit | prioriteit (QoS, 802.1p) |
| DEI | 1 bit | drop eligible |
| VID | 12 bit | VLAN-ID, 0 tot 4095; 0 en 4095 zijn gereserveerd, bruikbaar zijn 1 tot 4094 |

Omdat het frame 4 bytes groter wordt, is het maximale frame op een trunk 1522 bytes in plaats van 1518. De IP-MTU blijft normaal 1500.

## Begrippen

| Begrip | Uitleg |
|---|---|
| Untagged | Frame zonder VLAN-tag. Zo praat een gewone pc of printer. |
| Tagged | Frame met 802.1Q-tag. Zo praat een switch-naar-switch-link, een AP of een hypervisor. |
| Access-poort | Poort die tot precies een VLAN behoort. Frames naar het apparaat zijn untagged; binnenkomende untagged frames krijgen het VLAN van de poort. |
| Trunk-poort | Poort die frames van meerdere VLAN's tagged draagt. |
| PVID | Port VLAN ID: het VLAN waarin een binnenkomend untagged frame op die poort terechtkomt. |
| Native VLAN | Cisco-term voor het VLAN dat op een trunk untagged verstuurd wordt; in vendor-neutrale termen: het untagged VLAN of PVID van de trunkpoort. |

> [!INFO] Termen verschillen per fabrikant. Sommige switches kennen geen access of trunk, maar per poort per VLAN de keuze tagged of untagged (membership). Een access-poort is dan een poort die untagged lid is van een VLAN met dat VLAN als PVID.

## Voorbeeld

| Poort | Rol | Instelling |
|---|---|---|
| 1 | pc van boekhouding | untagged in VLAN 10, PVID 10 |
| 2 | printer | untagged in VLAN 20, PVID 20 |
| 24 | uplink naar router | tagged VLAN 10 en 20, geen untagged VLAN |

Een pc op poort 1 stuurt een gewoon frame. De switch markeert het intern als VLAN 10, verstuurt het alleen naar poorten die lid zijn van VLAN 10 en zet bij poort 24 een tag met VID 10 erop. De router ziet VID 10 en weet in welk subnet het frame thuishoort.

## Voorbeeld op Linux

De bridge-tool toont VLAN-lidmaatschap per poort. Het commando leest alleen:

```bash safe
bridge vlan show
```

```text output
port              vlan-id
swA               10 PVID Egress Untagged
swR               10
                  20
```

Hier is `swA` een access-poort voor VLAN 10 en `swR` een trunk met tagged VLAN 10 en 20. De uitvoer is een voorbeeld.

## Veelvoorkomende fouten

- **Native VLAN-mismatch**: beide kanten van een trunk gebruiken een ander untagged VLAN. Verkeer komt in het verkeerde VLAN terecht en veel switches loggen hiervoor een waarschuwing.
- **VLAN ontbreekt op de trunk**: een VLAN bestaat op beide switches maar is niet toegestaan op de trunk, dus clients ver weg zien niets.
- **Pc op een trunkpoort** of AP op een accesspoort: de apparaten verwachten het andere type.
- **Te veel untagged VLAN's**: een poort kan maar een PVID hebben, dus ook maar een untagged VLAN.
- **VLAN 1 als standaard**: laat ongebruikte poorten niet in het standaard-VLAN staan; zet ze uit of in een parkeer-VLAN.

## Controle achteraf

Controleer met een capture op de trunk of frames de verwachte tag hebben (Wireshark-filter `vlan.id == 10`) en of een client in VLAN 10 een IP-adres uit het subnet van VLAN 10 krijgt.

> [!LET OP] VLAN's zijn geen beveiligingsgrens zonder bijpassende firewallregels op de router of firewall die de VLAN's verbindt, en een verkeerd ingestelde trunk kan VLAN-grenzen doorbreken.
---
id: inter-vlan-routing-varianten-vendor-neutraal
title: Inter-VLAN-routing: router-on-a-stick, layer 3-switch of firewall
category: netwerken
subcategory: VLAN en switching
description: Drie manieren om verkeer tussen VLAN's te routeren, met voor- en nadelen, een rekenvoorbeeld van de adressering en een keuzehulp voor klein en middelgroot kantoor.
kind: concept
platform: Vendor-neutraal
difficulty: gemiddeld
tech: [VLAN, Routing, Firewall]
tags: [inter-vlan routing, router on a stick, layer 3 switch, svi, subinterface, gateway per vlan, firewall tussen vlans, vlan routing, intervlan, l3 switch, routed vlan, standaardgateway]
wp: [B1-K1-W1, B1-K2-W1]
related: [vlan-uitleg-tagged-untagged-pvid, cisco-router-subinterfaces-inter-vlan, cisco-layer3-switch-ip-routing-svi, cisco-inter-vlan-routing-troubleshooting, firewall-zones-dmz-stateful-nat]
status: general
source: IEEE 802.1Q en algemene routingpraktijk (vendor-neutraal) | https://standards.ieee.org/ | general | niet live gecontroleerd
---
## Doel

Computers in verschillende VLAN's zitten in verschillende subnetten en kunnen alleen via een layer 3-apparaat met elkaar praten. Dit artikel vergelijkt de drie gangbare ontwerpen en helpt kiezen. Cisco-specifieke configuratie staat in de artikelen van de categorie cisco; hier gaat het om het ontwerp.

## Het principe

Elk VLAN krijgt een eigen IP-subnet en een gateway-adres, meestal het eerste of laatste bruikbare adres. Een host stuurt verkeer voor een ander subnet naar zijn gateway; die routeert het naar het andere VLAN.

Rekenvoorbeeld met drie VLAN's:

| VLAN | Naam | Subnet | Gateway | Bruikbare hosts |
|---|---|---|---|---|
| 10 | Kantoor | 10.10.10.0/24 | 10.10.10.1 | 254 |
| 20 | Servers | 10.10.20.0/24 | 10.10.20.1 | 254 |
| 30 | Gasten | 10.10.30.0/24 | 10.10.30.1 | 254 |

Een /24 heeft 2^8 - 2 = 254 bruikbare adressen: netwerkadres (.0) en broadcast (.255) tellen niet mee.

## Variant 1: router-on-a-stick

Een router of firewall heeft een fysieke poort met een tagged trunk naar de switch. Op die poort staan subinterfaces, een per VLAN, elk met het gateway-adres.

- Voordeel: simpel, een kabel, goedkoop, firewallregels op dezelfde machine.
- Nadeel: alle inter-VLAN-verkeer gaat over een enkele link in beide richtingen (de stick). Bij een 1 Gbit/s-link deelt dus al het verkeer tussen VLAN's die 1 Gbit/s.
- Geschikt voor: kleine kantoren, thuislabs, weinig verkeer tussen VLAN's.

## Variant 2: layer 3-switch (SVI)

De switch heeft per VLAN een virtuele interface (SVI) met het gateway-adres en routeert in hardware tussen VLAN's.

- Voordeel: routering op lijnsnelheid, geen stick-bottleneck.
- Nadeel: een standaard L3-switch heeft vaak beperkte of geen stateful firewall; filtering gaat via ACL's.
- Geschikt voor: campusnetwerken en serverruimtes met veel intern verkeer.

## Variant 3: firewall als gateway voor alle VLAN's

Alle VLAN-gateways staan op de firewall, zodat elk pakket tussen VLAN's door stateful inspectie moet.

- Voordeel: een plek voor beleid, logging en IDS/IPS.
- Nadeel: de firewall wordt de capaciteitsgrens en een single point of failure zonder HA-paar.
- Geschikt voor: gast-, DMZ- en beheernetwerken die strikt gescheiden moeten blijven.

## Gemengd ontwerp in de praktijk

Veel kantoren combineren: de L3-switch routeert tussen vertrouwde VLAN's (kantoor en servers) en alleen de gast- en DMZ-VLAN's hebben hun gateway op de firewall. Het VLAN dat op de firewall eindigt, bereikt de rest alleen via firewallregels.

## Keuzehulp

| Situatie | Keuze |
|---|---|
| minder dan 50 gebruikers, een router/firewall, weinig intern verkeer | router-on-a-stick |
| veel verkeer tussen kantoor en servers | L3-switch voor die VLAN's |
| strikte scheiding en logging nodig | firewall als gateway |
| redundantie vereist | HA-paar (VRRP of CARP) of gestapelde L3-switches |

## Veelvoorkomende fouten

- Host heeft de verkeerde standaardgateway of subnetmasker, waardoor verkeer naar het andere VLAN nooit de gateway bereikt.
- De trunk staat niet alle VLAN's toe, dus de subinterface bestaat maar ontvangt niets.
- Routering staat aan maar de firewall blokkeert verkeer tussen zones (standaard meestal deny).
- Terugroute ontbreekt: een server in VLAN 20 heeft een andere standaardgateway en antwoordt via een ander pad (asymmetrische routering).

## Controle achteraf

Vanaf een host in VLAN 10: ping naar de eigen gateway (10.10.10.1), daarna naar de gateway van VLAN 20 (10.10.20.1) en daarna naar een host in VLAN 20. Faalt de laatste, dan zit het probleem aan de kant van VLAN 20 of in de firewallregels; faalt de tweede, dan is de routering zelf niet in orde.
---
id: windows-get-netroute-new-netroute-statische-routes
title: Windows-routetabel beheren met Get-NetRoute en New-NetRoute
category: netwerken
subcategory: Windows-netwerk
description: De routetabel van Windows lezen en statische routes toevoegen of verwijderen met de NetTCPIP-cmdlets en route.exe, inclusief persistente routes en de rol van de metric.
kind: command
platform: Windows 10/11, Windows Server 2016+
difficulty: gemiddeld
tech: [PowerShell, NetTCPIP, Windows]
tags: [get-netroute, new-netroute, remove-netroute, route print, route add, statische route, static route, routetabel, routing table, metric, persistent route, nexthop, policystore, windows routing]
wp: [B1-K1-W1, B1-K2-W2]
related: [arp-route-ip-neigh, ip-bereiken-rfc1918-apipa-loopback, test-netconnection, subnetting-cidr]
rights: Wijzigen van routes vraagt een verhoogde sessie
status: official
source: Microsoft Learn - NetTCPIP module | https://learn.microsoft.com/en-us/powershell/module/nettcpip/ | official | niet live gecontroleerd
source: Microsoft Learn - route command | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/route_ws2008 | official | niet live gecontroleerd
---
## Doel

Windows kiest voor elk uitgaand pakket de route met de langste prefix en daarbinnen de laagste totale metric. Met `Get-NetRoute` zie je de tabel, met `New-NetRoute` voeg je een route toe, bijvoorbeeld naar een achterliggend kantoornetwerk dat via een andere router bereikbaar is.

## Wanneer gebruiken

- Een tweede router in hetzelfde LAN verbindt een achterliggend subnet dat niet via de standaardgateway loopt.
- Een VPN of tweede NIC zorgt dat verkeer de verkeerde kant op gaat.
- Je wilt snel zien welke route Windows voor een doeladres kiest.

## De huidige tabel lezen

```powershell safe
Get-NetRoute -AddressFamily IPv4 | Sort-Object DestinationPrefix | Format-Table DestinationPrefix, NextHop, RouteMetric, InterfaceAlias -AutoSize
```

```powershell safe
Find-NetRoute -RemoteIPAddress 10.20.0.15
```

`Find-NetRoute` toont welke route en welk bronadres Windows voor dit doeladres gebruikt. De klassieke variant:

```cmd safe
route print -4
```

## Route toevoegen

Voorbeeld: netwerk 10.20.0.0/16 ligt achter router 192.168.1.254 in het LAN. De interface heet `Ethernet`.

```powershell change admin
New-NetRoute -DestinationPrefix "10.20.0.0/16" -InterfaceAlias "Ethernet" -NextHop 192.168.1.254 -RouteMetric 5
```

Standaard gaat `New-NetRoute` naar de persistente opslag van het systeem (route blijft na herstart). Wil je een tijdelijke route die verdwijnt bij herstart, geef dan het beleid mee:

```powershell change admin
New-NetRoute -DestinationPrefix "10.20.0.0/16" -InterfaceAlias "Ethernet" -NextHop 192.168.1.254 -PolicyStore ActiveStore
```

Het equivalent met route.exe (`-p` maakt de route persistent):

```cmd change admin
route -p add 10.20.0.0 mask 255.255.0.0 192.168.1.254 metric 5
```

## Route verwijderen

```powershell danger admin
Remove-NetRoute -DestinationPrefix "10.20.0.0/16" -InterfaceAlias "Ethernet" -NextHop 192.168.1.254
```

> [!WAARSCHUWING] Verwijder nooit per ongeluk de standaardroute 0.0.0.0/0 op een machine die je op afstand beheert; de verbinding valt weg. Controleer eerst met Get-NetRoute welke route je verwijdert.

## Parameters

| Parameter | Betekenis |
|---|---|
| `-DestinationPrefix` | doelnetwerk in CIDR-notatie, bijvoorbeeld 10.20.0.0/16 |
| `-NextHop` | adres van de volgende router; 0.0.0.0 voor on-link |
| `-InterfaceAlias` of `-InterfaceIndex` | op welke interface de route hoort |
| `-RouteMetric` | extra kosten van de route; lager wint bij gelijke prefix |
| `-PolicyStore` | ActiveStore (tijdelijk) of PersistentStore (blijvend) |

## Metric en interfacemetric

De effectieve metric is de som van de routemetric en de interfacemetric. Windows stelt de interfacemetric standaard automatisch in op basis van de linksnelheid. Wil je een NIC voorrang geven, stel dan de interfacemetric in:

```powershell change admin
Set-NetIPInterface -InterfaceAlias "Ethernet" -InterfaceMetric 10
```

## Veelvoorkomende fouten

- De `NextHop` ligt niet in het subnet van de interface: de route wordt geweigerd of werkt niet.
- Dezelfde route bestaat al: `New-NetRoute` meldt een fout dat het object bestaat.
- Een tijdelijke route in ActiveStore verdwijnt na een herstart en je denkt dat Windows hem "vergeet".
- De router die je opgeeft kent het terugpad niet: de pakketten komen aan maar de antwoorden niet.

## Controle achteraf

```powershell safe
Find-NetRoute -RemoteIPAddress 10.20.0.15
Test-NetConnection 10.20.0.15 -TraceRoute
```

De eerste hop in de trace moet 192.168.1.254 zijn.
---
id: windows-ip-dns-instellen-powershell-netipaddress
title: IP-adres, gateway en DNS instellen met PowerShell (NetTCPIP en DnsClient)
category: netwerken
subcategory: Windows-netwerk
description: Een statisch IPv4-adres, standaardgateway en DNS-servers instellen en weer terugzetten naar DHCP met Get-NetIPConfiguration, New-NetIPAddress en Set-DnsClientServerAddress.
kind: procedure
platform: Windows 10/11, Windows Server 2016+
difficulty: gemiddeld
tech: [PowerShell, NetTCPIP, DnsClient]
tags: [new-netipaddress, set-dnsclientserveraddress, get-netipconfiguration, set-netipinterface, statisch ip, static ip, dhcp terugzetten, remove-netipaddress, dns instellen, standaardgateway, powershell netwerk, netsh interface ip, ip configuratie]
wp: [B1-K1-W1, B1-K2-W2]
related: [windows-get-netroute-new-netroute-statische-routes, ipconfig-ip-configuratie, dns-cache-legen-windows, dhcp-dora]
rights: Verhoogde sessie vereist voor wijzigingen
status: official
source: Microsoft Learn - New-NetIPAddress | https://learn.microsoft.com/en-us/powershell/module/nettcpip/new-netipaddress | official | niet live gecontroleerd
source: Microsoft Learn - Set-DnsClientServerAddress | https://learn.microsoft.com/en-us/powershell/module/dnsclient/set-dnsclientserveraddress | official | niet live gecontroleerd
---
## Doel

Een Windows-computer of -server een vast IPv4-adres geven, of terugzetten naar DHCP, zonder grafische netwerkinstellingen. Handig in scripts, op Server Core en via een remote sessie.

## Eerst de situatie bekijken

```powershell safe
Get-NetIPConfiguration
Get-NetAdapter | Format-Table Name, InterfaceDescription, Status, LinkSpeed
```

Noteer de `InterfaceAlias` (bijvoorbeeld `Ethernet`). Die naam gebruik je in alle volgende commando's.

## Statisch adres instellen

Voorbeeld: 192.168.10.50/24, gateway 192.168.10.1, DNS 192.168.10.2 en 192.168.10.3.

Zet eerst DHCP op de interface uit. Bij een nog actief DHCP-adres weigert Windows soms een tweede adres of blijft DHCP op de achtergrond actief:

```powershell change admin
Set-NetIPInterface -InterfaceAlias "Ethernet" -Dhcp Disabled
```

```powershell change admin
New-NetIPAddress -InterfaceAlias "Ethernet" -IPAddress 192.168.10.50 -PrefixLength 24 -DefaultGateway 192.168.10.1
Set-DnsClientServerAddress -InterfaceAlias "Ethernet" -ServerAddresses ("192.168.10.2","192.168.10.3")
```

> [!WAARSCHUWING] Doe dit niet via een remote sessie die over deze interface loopt zonder te weten dat het nieuwe adres bereikbaar is; de sessie valt weg op het moment dat het oude adres verdwijnt.

## Terugzetten naar DHCP

Verwijder eerst een eventueel handmatige standaardgateway, zet daarna DHCP en DNS terug:

```powershell change admin
Remove-NetRoute -InterfaceAlias "Ethernet" -DestinationPrefix "0.0.0.0/0" -Confirm:$false
Set-NetIPInterface -InterfaceAlias "Ethernet" -Dhcp Enabled
Set-DnsClientServerAddress -InterfaceAlias "Ethernet" -ResetServerAddresses
```

Nodig bij een hardnekkig oud adres: het statische adres expliciet verwijderen.

```powershell danger admin
Remove-NetIPAddress -InterfaceAlias "Ethernet" -IPAddress 192.168.10.50 -Confirm:$false
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-IPAddress` | het adres |
| `-PrefixLength` | 24 is gelijk aan masker 255.255.255.0 |
| `-DefaultGateway` | maakt een route 0.0.0.0/0 aan via dit adres |
| `-ServerAddresses` | lijst DNS-servers in volgorde van voorkeur |
| `-ResetServerAddresses` | verwijdert de handmatige DNS-servers (terug naar DHCP) |

## Veelvoorkomende fouten

- **Twee standaardgateways**: een oude gateway van DHCP blijft aanwezig. Controleer met `Get-NetRoute -DestinationPrefix 0.0.0.0/0`.
- **Interface niet gevonden**: de alias klopt niet (spaties, hoofdletters); gebruik de exacte naam uit `Get-NetAdapter`.
- **Fout dat het object al bestaat**: het adres staat al op de interface; verwijder het eerst of gebruik `Set-NetIPAddress`.
- **Naamresolutie werkt niet na wijziging**: DNS-servers zijn niet ingesteld of de cache bevat oude antwoorden; leeg de cache met `Clear-DnsClientCache`.

## Controle achteraf

```powershell safe
Get-NetIPConfiguration -InterfaceAlias "Ethernet"
Test-NetConnection 192.168.10.1
Resolve-DnsName example.org
```

Je ziet het nieuwe adres, de gateway en de DNS-servers. De ping naar de gateway slaagt en `Resolve-DnsName` geeft een antwoord.
---
id: windows-netwerkprofiel-nla-get-netconnectionprofile
title: Windows-netwerkprofiel (Public, Private, Domain) en Network Location Awareness
category: netwerken
subcategory: Windows-netwerk
description: Hoe Windows via Network Location Awareness bepaalt of een netwerk Public, Private of DomainAuthenticated is, hoe je dat controleert en wijzigt en waarom dit de firewallprofielen bepaalt.
kind: reference
platform: Windows 10/11, Windows Server 2016+
difficulty: gemiddeld
tech: [PowerShell, NLA, Windows Firewall]
tags: [network location awareness, nla, nlasvc, netconnectionprofile, set-netconnectionprofile, publiek netwerk, privé netwerk, domeinnetwerk, domainauthenticated, firewall profiel, netwerkcategorie, network category, identifying network, onbekend netwerk]
wp: [B1-K1-W1, B1-K2-W2]
related: [windows-firewall-profiel-verbinding-controleren, windows-firewall-regels, windows-ip-dns-instellen-powershell-netipaddress, captive-portal-detectie-uitleg]
rights: Wijzigen van de categorie vraagt een verhoogde sessie
status: official
source: Microsoft Learn - Set-NetConnectionProfile | https://learn.microsoft.com/en-us/powershell/module/netconnection/set-netconnectionprofile | official | niet live gecontroleerd
---
## Doel

Windows geeft elke netwerkverbinding een profiel: Public, Private of DomainAuthenticated. De service Network Location Awareness (NlaSvc) bepaalt dit, en de Windows Firewall kiest op basis daarvan de regelset (publiek, privé, domein). Een verkeerd profiel verklaart veel "mijn pc is niet zichtbaar" en "bestandsdeling werkt niet"-klachten.

## Wanneer gebruiken

- Een laptop gedraagt zich thuis als publiek netwerk en deelt geen printer.
- Een server in het datacenter staat op Public in plaats van Domain, waardoor andere firewallregels gelden.
- Het netwerk heet "Identifying" of "Unidentified network".

## Betekenis van de profielen

| Profiel | Bedoeld voor | Standaardgedrag |
|---|---|---|
| Public | onbetrouwbare netwerken: hotel, café | meest restrictief, ontdekken van apparaten uit |
| Private | thuis of vertrouwd kantoor | netwerkdetectie en delen mogelijk |
| DomainAuthenticated | netwerk waarop de computer zich bij een domeincontroller kan authenticeren | domeinprofiel van de firewall; wordt automatisch gekozen |

## Profielen lezen

```powershell safe
Get-NetConnectionProfile
Get-NetFirewallProfile | Format-Table Name, Enabled, DefaultInboundAction, DefaultOutboundAction
```

`NetworkCategory` in de eerste uitvoer is Public, Private of DomainAuthenticated. `Get-NetFirewallProfile` toont de drie firewallprofielen met hun standaardacties.

## Profiel wijzigen

```powershell change admin
Set-NetConnectionProfile -InterfaceAlias "Ethernet" -NetworkCategory Private
```

Voor de waarde DomainAuthenticated kun je dit niet handmatig instellen; Windows kiest hem zelf wanneer de computer een domeincontroller kan bereiken.

## Wanneer het fout blijft gaan: domeinprofiel ontbreekt

Een domeinlid dat bij het opstarten het domein nog niet bereikt (netwerk is nog niet klaar), krijgt tijdelijk Public of Private. Controleer in volgorde:

1. Kan de computer de domeincontroller via DNS vinden? `nslookup` op de domeinnaam moet de DC's geven.
2. Is de DNS-server van de interface de interne DNS en niet een publieke?
3. Start de NLA-service of de interface opnieuw:

```powershell change admin
Restart-Service NlaSvc
```

> [!LET OP] Het herstarten van een netwerkservice kan lopende verbindingen onderbreken. Doe dit niet via een remote sessie op een productieserver zonder alternatieve toegang. NlaSvc heeft afhankelijke services; weigert de herstart, schakel dan de netwerkadapter uit en weer in.

## Gevolgen voor beheer

- Group Policy kan firewallregels aan een profiel koppelen; controleer met `Get-NetFirewallProfile` of de verwachte regels op het actieve profiel gelden.
- Een VPN-adapter heeft een eigen profiel naast de fysieke adapter.
- Een captive portal of een netwerk zonder internet kan als "geen internet" verschijnen terwijl het profiel prima is; zie het artikel over captive portals.

## Veelvoorkomende fouten

- De categorie wordt ingesteld op Private op een openbaar netwerk uit gemak; hierdoor gelden de ruimere regels.
- Na een kloon van een VM blijft het profiel op Public of Unidentified totdat de verbinding opnieuw wordt geïdentificeerd.
- Een andere naam of SSID dan verwacht: Windows onthoudt profielen per netwerk, en een nieuw SSID krijgt opnieuw een vraag.

## Controle achteraf

Voer `Get-NetConnectionProfile` opnieuw uit. De juiste categorie staat bij de juiste interface. Controleer daarna met `Get-NetFirewallProfile` dat het verwachte firewallprofiel actief is.
---
id: windows-hosts-bestand-beheren
title: Het Windows-hostsbestand beheren (notatie, rechten, cache en valkuilen)
category: netwerken
subcategory: Windows-netwerk
description: Namen handmatig aan IP-adressen koppelen in het hostsbestand van Windows, met de juiste notatie, het bewerken met verhoogde rechten, het legen van de DNS-cache en de oorzaken van een hostsbestand dat niet werkt.
kind: procedure
platform: Windows 10/11, Windows Server 2016+
difficulty: beginner
tech: [Windows, DNS, PowerShell]
tags: [hosts bestand, hosts file, drivers etc hosts, naamresolutie, lokale dns override, 127.0.0.1, hosts bewerken, hosts geblokkeerd, defender hosts, dns override, testen website voor dns omzetting]
wp: [B1-K1-W1, B1-K2-W2]
related: [dns-cache-legen-windows, dns-resolving-proces, linux-dns-hosts-file-duplicate, windows-ip-dns-instellen-powershell-netipaddress]
rights: Bewerken vraagt een verhoogde sessie
status: official
source: Microsoft Learn - Windows-netwerkcommando's en naamresolutie | https://learn.microsoft.com/en-us/windows-server/networking/ | official | niet live gecontroleerd
---
## Doel

Het hostsbestand is een tekstbestand waarmee Windows een hostnaam aan een IP-adres koppelt zonder DNS te vragen. Je gebruikt het om een website te testen voordat de DNS-wijziging doorgevoerd is, een naam tijdelijk om te leiden of een bekend probleemadres te blokkeren.

## Locatie en notatie

Het bestand staat op `C:\Windows\System32\drivers\etc\hosts`, zonder extensie. Elke regel is een IP-adres, een of meer spaties of tabs en daarna een of meer namen. Een `#` begint commentaar.

```text
# test van de nieuwe webserver voor de DNS-omzetting
203.0.113.20   www.example.org  example.org
# blokkeren van een adres
0.0.0.0        ads.example.net
```

Een standaardinstallatie bevat alleen commentaar. De naam `localhost` wordt door Windows zelf afgehandeld.

## Bekijken zonder te wijzigen

```powershell safe
Get-Content C:\Windows\System32\drivers\etc\hosts
Get-Content C:\Windows\System32\drivers\etc\hosts | Where-Object { $_ -notmatch '^\s*#' -and $_.Trim() }
```

De tweede regel toont alleen de actieve regels.

## Regel toevoegen

Open een verhoogde PowerShell-sessie. Zonder verhoogde rechten krijg je "Access denied".

```powershell change admin
Copy-Item C:\Windows\System32\drivers\etc\hosts C:\Windows\System32\drivers\etc\hosts.bak
Add-Content -Path C:\Windows\System32\drivers\etc\hosts -Value "203.0.113.20   www.example.org"
```

Een kopie vooraf is een goede gewoonte. Leeg daarna de DNS-cache zodat de nieuwe regel direct telt:

```cmd change
ipconfig /flushdns
```

## Regel verwijderen

Verwijder alleen de eigen regel en laat de rest van het bestand staan:

```powershell change admin
(Get-Content C:\Windows\System32\drivers\etc\hosts) | Where-Object { $_ -notmatch 'www\.example\.org' } | Set-Content C:\Windows\System32\drivers\etc\hosts
```

> [!LET OP] Set-Content overschrijft het hele bestand. Controleer eerst met Where-Object zonder Set-Content wat er overblijft, en bewaar de back-up.

## Verificatie

```powershell safe
Resolve-DnsName www.example.org
Test-NetConnection www.example.org -Port 443
```

`Resolve-DnsName` volgt de DNS-keten en leest ook het hostsbestand; `nslookup` doet dat niet en toont alleen het DNS-antwoord. Zie je met `nslookup` een ander adres dan met `ping`, dan komt dat meestal door het hostsbestand.

## Veelvoorkomende fouten

- **Regel werkt niet**: typefout in de naam, spatie of komma verkeerd, of de regel staat achter een `#`.
- **Opgeslagen als hosts.txt**: Kladblok voegt de extensie toe; het bestand moet precies `hosts` heten.
- **Oude resolutie blijft**: de DNS-cache is niet geleegd, of de browser heeft een eigen cache of gebruikt DNS over HTTPS en negeert daarmee het hostsbestand.
- **Wijziging wordt teruggedraaid**: beveiligingssoftware beschermt het bestand of meldt wijzigingen. Windows Defender kan een hostsbestand met veel geblokkeerde domeinen markeren.
- **IPv6 wint**: de site heeft een AAAA-record en de client gebruikt IPv6, terwijl je alleen een IPv4-regel hebt. Voeg zo nodig ook een IPv6-regel toe.

## Controle achteraf

Verwijder tijdelijke testregels na afloop. Een vergeten regel van een jaar geleden is een klassieke oorzaak van "de site is alleen op deze pc stuk".
---
id: windows-ics-internet-connection-sharing-concept
title: Internet Connection Sharing (ICS) in Windows: werking, grenzen en alternatieven
category: netwerken
subcategory: Windows als router
description: Wat ICS in Windows doet (NAT en DHCP voor een tweede netwerkkaart of hotspot), welk adresbereik het gebruikt, wanneer het geschikt is voor een lab en waarom je het niet als echte router inzet.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, NAT, DHCP]
tags: [ics, internet connection sharing, internetverbinding delen, windows als router, 192.168.137.1, sharedaccess, nat windows, hotspot, mobile hotspot, windows nat, lab gateway, rras]
wp: [B1-K1-W1, B1-K2-W1]
related: [rras-vpn-server-concept-windows, linux-als-router-ip-forward-nat-nftables, nat-mappinggedrag-hairpin-alg, vmware-workstation-nat-poortdoorsturing]
status: unverified
source: Microsoft Learn - Windows Server networking | https://learn.microsoft.com/en-us/windows-server/networking/ | official | niet live gecontroleerd
---
## Doel

Internet Connection Sharing (ICS) laat een Windows-pc zijn internetverbinding delen met apparaten achter een tweede netwerkadapter. Windows voert dan NAT uit en geeft zelf adressen uit. Het is een snelle oplossing voor een lab of een tijdelijke opstelling, geen vervanging voor een router.

## Hoe het werkt

- Je kiest een adapter met internettoegang (bijvoorbeeld Wi-Fi) en zet het delen aan. Je wijst een adapter aan voor het privé-netwerk (bijvoorbeeld een bekabelde poort naar een switch of een laptop).
- De privé-adapter krijgt een vast adres, in de regel 192.168.137.1/24, en Windows deelt via een eigen DHCP-functie adressen uit in dat bereik.
- Verkeer van de privé-kant wordt via NAT naar buiten gestuurd met het adres van de internetadapter.
- De bijbehorende service heet Internet Connection Sharing (service `SharedAccess`).

> [!VERIFIEER] Het genoemde standaardbereik 192.168.137.0/24 en de servicenaam zijn uit de praktijk bekend; controleer ze op de eigen Windows-versie met ipconfig en Get-Service voordat je erop vertrouwt in een document.

## Wanneer geschikt

- Een lab-pc met een tweede netwerkkaart waarachter je een ander apparaat of een switch met testapparatuur hangt.
- Een tijdelijke verbinding van een apparaat zonder Wi-Fi via een laptop.
- Een VM-netwerk dat via de host naar buiten moet; voor virtualisatie is meestal de ingebouwde NAT van de hypervisor beter.

## Wanneer niet geschikt

| Situatie | Reden |
|---|---|
| Kantoor of productie | geen beheer, logging of beleid; hangt af van een gebruikersaccount-pc |
| Een eigen subnet vereist | het bereik is vast en past mogelijk niet in je IP-plan |
| Meerdere netwerken of VLAN's | ICS kent een privé-kant en een publieke kant, niet meer |
| Poorten openzetten voor servers | alleen eenvoudige poortdoorsturing, geen firewallbeleid |
| Een eigen DHCP-server of DNS | ICS-DHCP botst met een bestaande DHCP-server op hetzelfde segment |

## Instellen (in het kort)

1. Open `ncpa.cpl` (Netwerkverbindingen).
2. Open de eigenschappen van de adapter met internet, tabblad Delen.
3. Vink aan dat andere netwerkgebruikers de internetverbinding mogen gebruiken en kies de privé-adapter.
4. Controleer daarna de adres van de privé-adapter.

```powershell safe
Get-NetIPAddress -AddressFamily IPv4 | Format-Table InterfaceAlias, IPAddress, PrefixLength
Get-Service SharedAccess
```

## Veelvoorkomende fouten

- **Delen aanzetten lukt niet**: een adapter staat niet aan, de service `SharedAccess` of de Windows Firewall-service draait niet, of een VPN-adapter verstoort de keuze.
- **Clients krijgen geen adres**: een andere DHCP-server of een statisch adres op de privé-adapter; ICS verwacht dat de privé-adapter vrij is.
- **Adresconflict**: de uplink-kant gebruikt ook 192.168.137.0/24, bijvoorbeeld bij een telefoon-hotspot.
- **Werkt na een herstart niet**: een netwerkwijziging heeft de instelling gereset; zet delen uit en weer aan.

## Alternatieven

- Een kleine Linux-VM met nftables-masquerade (zie het artikel over Linux als router).
- RRAS met NAT op Windows Server (zie het RRAS-artikel).
- Een goedkope router of OPNsense/pfSense als aparte machine.

## Controle achteraf

Sluit een apparaat aan op de privé-kant. Het ontvangt een adres uit 192.168.137.0/24, de gateway is 192.168.137.1 en een ping naar een publiek adres slaagt.
---
id: dhcp-servers-vergelijking-dnsmasq-isc-windows
title: DHCP-servers vergeleken: dnsmasq, ISC DHCP/Kea en Windows Server DHCP
category: netwerken
subcategory: Netwerkdiensten
description: Vergelijking van drie veelgebruikte DHCP-servers met dezelfde instelling (scope, gateway, DNS, reservering) in elke configuratiestijl, en een keuzehulp.
kind: reference
platform: Linux (dnsmasq, ISC DHCP), Windows Server
difficulty: gemiddeld
tech: [DHCP, dnsmasq, ISC DHCP, Windows Server]
tags: [dhcp server vergelijking, dnsmasq dhcp, isc dhcp, dhcpd.conf, kea, windows dhcp, add-dhcpserverv4scope, dhcp reservering, dhcp range, dhcp-host, fixed-address, dhcp scope, dhcp pool]
wp: [B1-K1-W1, B1-K2-W1]
related: [dhcp-dora, dhcp-opties-lease-gedrag, dhcp-scope-uitputting-diagnose, linux-dnsmasq-dns-cache-server, dhcp-relay-pad-diagnose]
status: practice
source: dnsmasq man page | https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html | official | niet live gecontroleerd
source: Microsoft Learn - DhcpServer module | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/ | official | niet live gecontroleerd
source: ISC - Kea DHCP | https://www.isc.org/kea/ | official | niet live gecontroleerd
---
## Doel

Hetzelfde DHCP-scenario in drie servers, zodat je de verschillen in een oogopslag ziet en bewust kiest.

## Het scenario

| Instelling | Waarde |
|---|---|
| Subnet | 192.168.50.0/24 |
| Gateway | 192.168.50.1 |
| DNS-server | 192.168.50.1 |
| Pool | 192.168.50.100 tot en met 192.168.50.200 |
| Leasetijd | 12 uur |
| Reservering | NAS met MAC aa:bb:cc:dd:ee:ff krijgt 192.168.50.10 |

De pool bevat 200 - 100 + 1 = 101 adressen.

## dnsmasq

Eenregelige opties in `/etc/dnsmasq.d/lan.conf`:

```text
interface=eth1
bind-interfaces
dhcp-range=192.168.50.100,192.168.50.200,255.255.255.0,12h
dhcp-option=option:router,192.168.50.1
dhcp-option=option:dns-server,192.168.50.1
dhcp-host=aa:bb:cc:dd:ee:ff,192.168.50.10,nas
```

Syntaxis controleren en herladen:

```bash change admin
sudo dnsmasq --test
sudo systemctl restart dnsmasq
```

## ISC DHCP

Configuratie in `/etc/dhcp/dhcpd.conf`; de te gebruiken interface staat op Debian in `/etc/default/isc-dhcp-server`.

```text
default-lease-time 43200;
max-lease-time 86400;
authoritative;

subnet 192.168.50.0 netmask 255.255.255.0 {
  range 192.168.50.100 192.168.50.200;
  option routers 192.168.50.1;
  option domain-name-servers 192.168.50.1;
}

host nas {
  hardware ethernet aa:bb:cc:dd:ee:ff;
  fixed-address 192.168.50.10;
}
```

```bash change admin
sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf
sudo systemctl restart isc-dhcp-server
```

> [!INFO] ISC heeft het onderhoud van ISC DHCP beëindigd en Kea is de opvolger, met configuratie in JSON. Voor nieuwe installaties is Kea de aanbevolen keuze; bestaande ISC-installaties werken nog.

## Windows Server DHCP

Rol installeren en autoriseren in Active Directory, daarna scope, opties en reservering:

```powershell change admin
Install-WindowsFeature DHCP -IncludeManagementTools
Add-DhcpServerv4Scope -Name "LAN" -StartRange 192.168.50.100 -EndRange 192.168.50.200 -SubnetMask 255.255.255.0 -LeaseDuration 0.12:00:00
Set-DhcpServerv4OptionValue -ScopeId 192.168.50.0 -Router 192.168.50.1 -DnsServer 192.168.50.1
Add-DhcpServerv4Reservation -ScopeId 192.168.50.0 -IPAddress 192.168.50.10 -ClientId "aa-bb-cc-dd-ee-ff" -Name "nas"
```

Na installatie in een domein moet de server in AD geautoriseerd worden, anders deelt hij geen adressen uit:

```powershell change admin
Add-DhcpServerInDC -DnsName "dhcp01.lab.example" -IPAddress 192.168.50.5
```

## Vergelijking

| Eigenschap | dnsmasq | ISC DHCP / Kea | Windows Server DHCP |
|---|---|---|---|
| Configuratie | een tekstbestand | tekstbestand (ISC) of JSON (Kea) | GUI en PowerShell |
| Combineert DNS | ja, ingebouwd | nee | nee (DNS-rol apart) |
| Bijwerken AD/DNS | geen | via extra instellingen | geïntegreerd met Windows DNS |
| Failover | beperkt | ja, met failoverfuncties | ja, DHCP-failover tussen twee servers |
| Past bij | thuis, lab, klein kantoor | grotere Linux-omgevingen | Windows-domeinen |
| Beheer op schaal | handmatig | scripting | MMC en PowerShell |

## Keuzehulp

- Klein netwerk met een Linux-router of lab: dnsmasq, want DHCP en DNS in een proces.
- Linux-omgeving met veel subnetten en relay's: Kea.
- Active Directory-omgeving: Windows DHCP, want het sluit aan op DNS en beheer.

## Veelvoorkomende fouten

- Twee DHCP-servers in hetzelfde VLAN geven tegenstrijdige adressen uit; zie het artikel over rogue DHCP.
- Reservering buiten de pool of een conflict met een statisch adres.
- Luisteren op de verkeerde interface (dnsmasq `interface`, ISC `INTERFACESv4`).
- Windows-DHCP niet geautoriseerd in AD.

## Controle achteraf

Laat een client zijn lease vernieuwen (`ipconfig /renew` op Windows, `sudo dhclient -r` en `dhclient` op sommige Linux-systemen) en controleer of het adres, de gateway en de DNS-server kloppen en of de NAS precies 192.168.50.10 krijgt.
---
id: dns-servers-vergelijking-bind-unbound-dnsmasq-windows
title: DNS-servers vergeleken: BIND, Unbound, dnsmasq en Windows DNS
category: netwerken
subcategory: Netwerkdiensten
description: Wanneer kies je welke DNS-software - autoritatief of recursief - met een minimale configuratie voor een eigen zone lab.example en een controle met dig of Resolve-DnsName.
kind: reference
platform: Linux (BIND, Unbound, dnsmasq), Windows Server
difficulty: gemiddeld
tech: [DNS, BIND, Unbound, dnsmasq, Windows Server]
tags: [dns server vergelijking, bind9, named, unbound, dnsmasq, windows dns, autoritatief, recursief, authoritative, recursive resolver, forwarder, local-data, add-dnsserverprimaryzone, named-checkconf, unbound-checkconf, eigen zone]
wp: [B1-K1-W1, B1-K2-W1]
related: [dns-resolving-proces, dns-recursive-versus-iterative-opzoeken, dns-recordtypen-uitleg, linux-dnsmasq-dns-cache-server, dns-server-logging-diagnostics, dns-zone-transfer-ixfr-axfr-beheer]
status: practice
source: BIND 9 documentatie | https://bind9.readthedocs.io/ | official | niet live gecontroleerd
source: Unbound documentatie | https://unbound.docs.nlnetlabs.nl/ | official | niet live gecontroleerd
source: Microsoft Learn - DnsServer module | https://learn.microsoft.com/en-us/powershell/module/dnsserver/ | official | niet live gecontroleerd
---
## Doel

Kiezen welke DNS-software bij welke taak past. Eerst het onderscheid: een **autoritatieve** server beantwoordt vragen over zones die hij zelf beheert; een **recursieve** resolver zoekt antwoorden voor clients op bij andere servers en cachet ze. Sommige pakketten doen beide, andere maar een van de twee.

## Overzicht

| Software | Autoritatief | Recursief/cache | Typisch gebruik |
|---|---|---|---|
| BIND 9 (`named`) | ja | ja | publieke en interne zones, primair en secundair |
| Unbound | nee (alleen lokale data) | ja, met validatie | snelle, veilige resolver voor een LAN |
| dnsmasq | beperkt (hosts en lokale records) | cache en forwarder | klein netwerk, lab, thuisrouter |
| Windows DNS | ja | ja (forwarders en root hints) | Active Directory-omgevingen |

## Scenario

Zone `lab.example`, host `nas.lab.example` = 192.168.50.10, DNS-server op 192.168.50.1 die voor andere namen doorvraagt.

## BIND: autoritatieve zone

In `named.conf.local`:

```text
zone "lab.example" {
  type primary;
  file "/etc/bind/db.lab.example";
};
```

Zonebestand `/etc/bind/db.lab.example`:

```text
$TTL 3600
@   IN SOA ns1.lab.example. hostmaster.lab.example. (
        2026120201 ; serienummer
        3600       ; refresh
        900        ; retry
        604800     ; expire
        300 )      ; negatieve cache
    IN NS  ns1.lab.example.
ns1 IN A   192.168.50.1
nas IN A   192.168.50.10
```

Controle en herladen:

```bash change admin
sudo named-checkconf
sudo named-checkzone lab.example /etc/bind/db.lab.example
sudo rndc reload
```

Verhoog het serienummer bij elke wijziging; anders nemen secundaire servers de wijziging niet over. Oudere BIND-versies schrijven `type master`.

## Unbound: resolver met lokale data

```text
server:
  interface: 192.168.50.1
  access-control: 192.168.50.0/24 allow
  local-zone: "lab.example." static
  local-data: "nas.lab.example. IN A 192.168.50.10"
```

```bash change admin
sudo unbound-checkconf
sudo systemctl restart unbound
```

Zonder `access-control` weigert Unbound vragen van het LAN; standaard luistert hij alleen op localhost.

## dnsmasq: cache en eenvoudige records

```text
no-resolv
server=9.9.9.9
local=/lab.example/
address=/nas.lab.example/192.168.50.10
```

Voor een dnsmasq-gids zie het artikel over een dnsmasq-DNS-cache.

## Windows DNS

```powershell change admin
Add-DnsServerPrimaryZone -Name "lab.example" -ZoneFile "lab.example.dns"
Add-DnsServerResourceRecordA -ZoneName "lab.example" -Name "nas" -IPv4Address 192.168.50.10
Add-DnsServerForwarder -IPAddress 9.9.9.9
```

In een domein gebruik je meestal een Active Directory-geïntegreerde zone (`-ReplicationScope Domain`) in plaats van een zonebestand.

## Controle

Vanaf een client wijst de resolver naar 192.168.50.1:

```bash safe
dig @192.168.50.1 nas.lab.example +short
```

```powershell safe
Resolve-DnsName nas.lab.example -Server 192.168.50.1
```

Verwacht antwoord: 192.168.50.10.

## Keuzehulp

- Eigen publieke zones of secundaire servers: BIND.
- Alleen snelle en gevalideerde resolver voor clients: Unbound.
- Router met DHCP en DNS in een: dnsmasq.
- Active Directory: Windows DNS, want AD vindt domeincontrollers via SRV-records in DNS.

## Veelvoorkomende fouten

- Een recursieve resolver die open op internet luistert: misbruik voor DDoS-versterking. Beperk met access-control, ACL's of firewall.
- Vergeten serienummer te verhogen bij BIND.
- Een punt aan het eind van namen in zonebestanden vergeten: `ns1.lab.example` zonder punt wordt `ns1.lab.example.lab.example.`.
- Een firewall die poort 53 UDP of TCP blokkeert.
---
id: kantoornetwerk-ontwerp-vlan-ip-plan-voorbeeld
title: Kantoornetwerk ontwerpen: VLAN's en IP-plan voor 60 medewerkers (nagerekend)
category: netwerken
subcategory: Netwerkontwerp
description: Uitgewerkt ontwerp van een klein kantoornetwerk met zes VLAN's, een nagerekend IP-plan in een /22, DHCP-bereiken, gateways en een bijbehorende checklist voor de uitrol.
kind: reference
platform: Vendor-neutraal
difficulty: gemiddeld
tech: [VLAN, Subnetting, DHCP, Firewall]
tags: [kantoornetwerk ontwerp, ip plan, vlan ontwerp, vlsm voorbeeld, subnetting voorbeeld, klein kantoor netwerk, adresplan, netwerkontwerp, ip-adresplan, vlan plan, gast vlan, beheer vlan, voip vlan, groeimarge]
wp: [B1-K1-W1, B1-K2-W1, P2-K1-W1]
related: [subnetting-cidr, vlan-uitleg-tagged-untagged-pvid, inter-vlan-routing-varianten-vendor-neutraal, cisco-vlsm-lab-uitwerking, vlan-subnetplan-vlsm, ipv6-adresplan-prefix-ontwerp, firewall-zones-dmz-stateful-nat]
status: practice
source: RFC 1918 - Address Allocation for Private Internets | https://www.rfc-editor.org/rfc/rfc1918 | official | niet live gecontroleerd
---
## Doel

Een compleet, nagerekend voorbeeld van het ontwerp van een kantoornetwerk: van aantallen apparaten naar subnetmaten, een IP-plan zonder overlap en de beleidsregels tussen de VLAN's. Gebruik het als sjabloon en pas de aantallen aan.

## Uitgangspunten

- Kantoor met 60 medewerkers, 12 servers, 45 IP-telefoons, 15 printers en IoT-apparaten, tot 40 gasten tegelijk.
- Beheerapparatuur: 3 switches, 4 access points, firewall, NAS-beheer, UPS (ongeveer 10 apparaten).
- Groeimarge van 30 procent (bij servers 50 procent), plus 1 adres voor de gateway.
- Privé-adressen uit 10.20.0.0/22 (RFC 1918), dat is 1024 adressen.

## Berekening per VLAN

Een prefix /p geeft 2^(32-p) adressen, waarvan 2 niet bruikbaar zijn (netwerk en broadcast).

| VLAN | Naam | Apparaten | Met groei en gateway | Prefix | Bruikbaar |
|---|---|---|---|---|---|
| 10 | Werkplekken | 60 pc's en 10 laptops, 70 | 70 x 1,3 = 91 + 1 = 92 | /25 | 126 |
| 20 | Servers | 12 | 12 x 1,5 = 18 + 1 = 19 | /27 | 30 |
| 30 | Telefonie | 45 | 45 x 1,3 = 58,5 dus 59 + 1 = 60 | /26 | 62 |
| 40 | Printers en IoT | 15 | 15 x 1,3 = 19,5 dus 20 + 1 = 21 | /27 | 30 |
| 50 | Gasten | 40 gelijktijdig | 40 x 1,5 = 60 + 1 = 61 | /26 | 62 |
| 99 | Beheer | 10 | 10 x 1,3 = 13 + 1 = 14 | /28 | 14 |

## Adrestoewijzing

Toewijzen van groot naar klein, elk subnet op een grens die bij zijn grootte past, zodat er geen overlap is:

| VLAN | Subnet | Gateway | Eerste/laatste host | Broadcast |
|---|---|---|---|---|
| 10 | 10.20.0.0/25 | 10.20.0.1 | .1 tot .126 | 10.20.0.127 |
| 30 | 10.20.0.128/26 | 10.20.0.129 | .129 tot .190 | 10.20.0.191 |
| 50 | 10.20.0.192/26 | 10.20.0.193 | .193 tot .254 | 10.20.0.255 |
| 20 | 10.20.1.0/27 | 10.20.1.1 | .1 tot .30 | 10.20.1.31 |
| 40 | 10.20.1.32/27 | 10.20.1.33 | .33 tot .62 | 10.20.1.63 |
| 99 | 10.20.1.64/28 | 10.20.1.65 | .65 tot .78 | 10.20.1.79 |

Controle van de som: 128 + 64 + 64 + 32 + 32 + 16 = 336 adressen in gebruik. Het eerste derde octet 0 is precies gevuld met 128 + 64 + 64 = 256. Vrij blijft 10.20.1.80 tot en met 10.20.3.255 voor uitbreiding. Een nieuw VLAN neemt het eerstvolgende vrije blok op een passende grens.

> [!TIP] Laat per VLAN het gateway-adres steeds het eerste bruikbare adres zijn. Dat maakt het plan voorspelbaar en makkelijk te documenteren.

## DHCP-bereiken en vaste adressen

| VLAN | Vast (handmatig) | DHCP-bereik |
|---|---|---|
| 10 | 10.20.0.2 tot 10.20.0.19 | 10.20.0.20 tot 10.20.0.120 (101 adressen) |
| 30 | 10.20.0.130 tot 10.20.0.139 | 10.20.0.140 tot 10.20.0.185 (46 adressen) |
| 40 | 10.20.1.34 tot 10.20.1.43 | 10.20.1.44 tot 10.20.1.60 |
| 50 | geen | 10.20.0.194 tot 10.20.0.250, korte lease (bijvoorbeeld 2 uur) |
| 20 en 99 | alles vast of via reserveringen | geen of klein bereik |

Servers en beheerapparaten staan op vaste adressen of DHCP-reserveringen en worden in de documentatie bijgehouden.

## Beleid tussen de VLAN's

| Van | Naar | Beleid |
|---|---|---|
| Werkplekken | Servers | toestaan voor de benodigde poorten (bestanden, directory, applicaties) |
| Werkplekken | Printers | toestaan voor afdrukpoorten |
| Telefonie | Server met telefooncentrale | alleen de benodigde poorten |
| Gasten | internet | toestaan, met DNS en HTTP/HTTPS |
| Gasten | alle interne VLAN's | blokkeren |
| Beheer | alle | alleen vanaf beheerwerkplekken; beheerprotocollen (SSH, HTTPS) |
| Alles | internet | naar behoefte, met NAT op de firewall |

## Uitrolchecklist

1. VLAN's aanmaken op alle switches en toestaan op de trunks.
2. Gateways instellen op de router, L3-switch of firewall.
3. DHCP-scopes en relay (indien de DHCP-server niet in elk VLAN staat).
4. Accesspoorten op de juiste PVID; AP's op trunkpoorten met beheer-VLAN als untagged.
5. Firewallregels volgens de tabel hierboven.
6. Documenteer IP-plan, VLAN-lijst en poortindeling.
7. Test per VLAN: adres krijgen, gateway pingen, DNS, internet, geblokkeerde verbindingen.

## Veelvoorkomende fouten

- Een subnet te krap berekend zonder groei: na een jaar raakt de pool vol.
- Overlappende subnetten door een handmatig plan zonder grenzen; controleer dat elk blok op een veelvoud van zijn grootte begint.
- DHCP-relay vergeten in VLAN's waar de DHCP-server niet staat.
- Het gastnetwerk kan interne VLAN's bereiken door een te ruime firewallregel.

## Controle achteraf

Controleer vanaf een gast-client dat 10.20.0.1 niet gepingd of benaderd kan worden voor beheer, dat internet werkt en dat een host in 10.20.1.0/27 niet bereikbaar is. Vanaf een werkplek moet een server bereikbaar zijn op de afgesproken poorten.
---
id: wifi-uitrol-ssid-per-vlan-gastnetwerk
title: Wi-Fi uitrollen: SSID's per VLAN, gastnetwerk en beheerverkeer van access points
category: netwerken
subcategory: Wi-Fi
description: Hoe je SSID's aan VLAN's koppelt, een veilig gastnetwerk inricht, access points op trunkpoorten aansluit en het aantal SSID's beperkt; met een uitgewerkte tabel.
kind: procedure
platform: Vendor-neutraal
difficulty: gemiddeld
tech: [Wi-Fi, VLAN, WPA3]
tags: [ssid vlan, gastnetwerk, guest wifi, client isolation, wifi uitrol, access point vlan, trunk ap, beheer vlan, wpa3, wpa2, enterprise ssid, ssid beperken, airtime, wifi ontwerp, captive portal, gast ssid]
wp: [B1-K1-W1, B1-K2-W1]
related: [vlan-uitleg-tagged-untagged-pvid, kantoornetwerk-ontwerp-vlan-ip-plan-voorbeeld, wifi-wpa2-wpa3-enterprise-8021x, wifi-rf-kanaalbezetting-interferentie, wifi-roaming-80211kvr-diagnose, captive-portal-detectie-uitleg]
status: practice
source: Wi-Fi Alliance | https://www.wi-fi.org/ | official | niet live gecontroleerd
---
## Doel

Een bedrijfs-Wi-Fi inrichten waarin elke doelgroep (medewerkers, gasten, apparaten) een eigen SSID en VLAN heeft, de access points zelf op een beheer-VLAN zitten en gasten niets van het interne netwerk zien.

## Het ontwerp

Voorbeeld met het IP-plan uit het kantoornetwerkartikel:

| SSID | Doelgroep | Beveiliging | VLAN | Subnet |
|---|---|---|---|---|
| Kantoor | medewerkers | WPA2- of WPA3-Enterprise (802.1X) | 10 | 10.20.0.0/25 |
| Gast | bezoekers | WPA2 of WPA3 met een gedeelde sleutel of captive portal | 50 | 10.20.0.192/26 |
| Apparaten | scanners, sensoren | WPA2-PSK met aparte sleutel of MAC-beperking | 40 | 10.20.1.32/27 |

De access points zelf krijgen hun adres in VLAN 99 (10.20.1.64/28).

## Beperk het aantal SSID's

Elke SSID zendt eigen beacons uit, en die kosten airtime. Een kantoor met drie tot vier SSID's is gebruikelijk; meer SSID's verlagen de beschikbare capaciteit merkbaar. Combineer waar het kan: bijvoorbeeld gebruik dynamische VLAN-toewijzing via RADIUS zodat een SSID met 802.1X gebruikers op basis van hun groep naar een VLAN stuurt.

## Aansluiting van een access point

Een AP met meerdere SSID's naar meerdere VLAN's moet op een trunk:

| Poortinstelling | Waarde |
|---|---|
| Untagged / PVID | 99 (beheer-VLAN van de AP) |
| Tagged | 10, 40, 50 |

Zo praat het AP zelf untagged in het beheernetwerk en draagt het de clientverkeer tagged in de juiste VLAN's. Een AP op een accesspoort in een enkel VLAN kan maar een SSID-VLAN gebruiken.

## Gastnetwerk veilig inrichten

- Eigen VLAN en subnet, geen route naar interne netwerken (firewallregel gast naar intern: blokkeren).
- Alleen DNS, HTTP en HTTPS naar buiten, of volledig internet naar keuze.
- Client-isolatie (ook wel AP-isolatie) aan, zodat gasten elkaar niet kunnen bereiken.
- Gebruik een eigen DNS-resolver voor gasten of een publieke, niet de interne DNS-server (die kent interne namen).
- Korte DHCP-lease (bijvoorbeeld 1 tot 2 uur) zodat de pool niet volloopt.
- Bandbreedtebeperking per client of per SSID om de zakelijke verbinding te beschermen.
- Captive portal voor acceptatie van gebruiksvoorwaarden indien gewenst.

> [!LET OP] Een gedeelde sleutel voor gasten betekent dat iedereen met de sleutel andere gasten op radioniveau kan afluisteren bij WPA2-Personal als de sleutel bekend is. Overweeg een captive portal of vaak wisselende sleutels, en vertrouw nooit op verkeersversleuteling van het gastnetwerk zelf.

## Controle op het ontwerp

1. Verbind met SSID Gast. Controleer het adres: het hoort in 10.20.0.192/26 te liggen.
2. Ping naar de gateway van een intern VLAN, bijvoorbeeld 10.20.0.1. Dit moet mislukken of geen beheer bieden.
3. Open een publieke website. Dit moet lukken.
4. Verbind een tweede gastapparaat en probeer het eerste te pingen. Met isolatie aan mislukt dit.
5. Controleer op de switch dat het AP-beheer in VLAN 99 en de clients in de juiste VLAN's verschijnen.

## Veelvoorkomende fouten

- Clients krijgen een adres uit het verkeerde VLAN: het VLAN staat niet op de trunk of de SSID-VLAN-koppeling klopt niet.
- Het AP komt niet online: beheer-VLAN niet untagged op de poort, of de AP krijgt geen DHCP-adres in VLAN 99.
- Gasten bereiken de interne printer: de firewallregel staat te ruim of de printer zit in een gedeeld VLAN.
- Te veel SSID's en slechte prestaties zonder dat een enkele AP overbelast lijkt.

## Documenteer

Leg de combinatie SSID, VLAN, subnet, beveiligingstype en firewallbeleid vast. Bij wijzigingen aan een SSID check je altijd de bijbehorende VLAN en regels.
---
id: wireguard-server-client-configuratie-voorbeeld
title: WireGuard-VPN inrichten voor medewerkers: server- en clientconfiguratie
category: netwerken
subcategory: VPN
description: Een compleet voorbeeld van een WireGuard-server op Linux met een medewerkersclient, IP-plan, sleutels genereren, forwarding en firewall, en controle met wg show.
kind: procedure
platform: Linux (server), Windows/Linux/macOS/mobiel (client)
difficulty: gemiddeld
tech: [WireGuard, Linux, nftables]
tags: [wireguard, wg0, wg-quick, wg genkey, wg pubkey, vpn server, road warrior, remote access vpn, allowedips, persistentkeepalive, vpn configuratie, wireguard server, wireguard client, peer, endpoint, 51820]
wp: [B1-K1-W1, B1-K2-W1]
related: [wireguard-openvpn-ipsec-vergelijking, linux-wireguard-peer-handshake, linux-wireguard-route-allowedips-conflict, linux-wireguard-key-rotation-checklist, linux-als-router-ip-forward-nat-nftables, vpn-split-versus-full-tunnel]
status: official
source: WireGuard - Quick Start | https://www.wireguard.com/quickstart/ | official | niet live gecontroleerd
source: wg-quick(8) man page | https://man7.org/linux/man-pages/man8/wg-quick.8.html | official | niet live gecontroleerd
---
## Doel

Medewerkers met een laptop veilig toegang geven tot het kantoornetwerk (10.20.0.0/22) via WireGuard. De server staat op een Linux-machine met publiek bereikbaar adres of een port forward voor UDP 51820.

## IP-plan

| Onderdeel | Waarde |
|---|---|
| VPN-subnet | 10.99.0.0/24 |
| Server (wg0) | 10.99.0.1/24 |
| Laptop medewerker | 10.99.0.2/32 |
| Kantoornetwerk | 10.20.0.0/22 |
| Publiek endpoint | vpn.example.org, UDP 51820 |

## Sleutels genereren

Maak op de server een sleutelpaar. De private key blijft geheim op de machine waar hij hoort.

```bash change admin
umask 077
wg genkey | tee /etc/wireguard/server.key | wg pubkey > /etc/wireguard/server.pub
```

Doe hetzelfde op de laptop (of laat de client-app dit doen) en wissel alleen de **publieke** sleutels uit.

> [!WAARSCHUWING] Deel een private key nooit via mail of chat, en zet hem niet in documentatie, een ticket of versiebeheer. In de voorbeelden hieronder staan placeholders.

## Serverconfiguratie /etc/wireguard/wg0.conf

```ini
[Interface]
Address = 10.99.0.1/24
ListenPort = 51820
PrivateKey = <SERVER_PRIVATE_KEY>

[Peer]
# laptop van Anna
PublicKey = <PUBLIC_KEY_LAPTOP_ANNA>
AllowedIPs = 10.99.0.2/32
```

`AllowedIPs` bij de server betekent: dit peer mag alleen verkeer met bronadres 10.99.0.2 sturen, en verkeer voor 10.99.0.2 gaat naar deze peer.

## Forwarding en firewall

Zonder forwarding bereikt de laptop alleen de server zelf.

```bash change admin
echo 'net.ipv4.ip_forward = 1' | sudo tee /etc/sysctl.d/99-vpn.conf
sudo sysctl --system
```

Laat in nftables verkeer van wg0 naar het LAN toe en het UDP-poort 51820 op de WAN-kant. Een eenvoudige aanvulling op een bestaand ruleset:

```text
table inet filter {
  chain input {
    udp dport 51820 accept
  }
  chain forward {
    iifname "wg0" ip daddr 10.20.0.0/22 accept
    ct state established,related accept
  }
}
```

Dit is een fragment. Plaats het in je bestaande tabellen in plaats van een nieuwe, anders ontstaan dubbele chains. Daarnaast hebben hosts in het kantoornetwerk een route nodig naar 10.99.0.0/24 via de VPN-server, of de server doet masquerade voor het VPN-verkeer (liever de route, dan zie je het echte bronadres in logs).

## Clientconfiguratie

```ini
[Interface]
Address = 10.99.0.2/32
PrivateKey = <PRIVATE_KEY_LAPTOP_ANNA>
DNS = 10.20.1.10

[Peer]
PublicKey = <PUBLIC_KEY_SERVER>
Endpoint = vpn.example.org:51820
AllowedIPs = 10.20.0.0/22, 10.99.0.0/24
PersistentKeepalive = 25
```

Hier is `AllowedIPs` aan de clientkant een routeringslijst: alleen verkeer voor die netwerken gaat de tunnel in (split tunnel). `PersistentKeepalive = 25` houdt de NAT-mapping open als de client achter een router zit.

## Starten

```bash change admin
sudo wg-quick up wg0
sudo systemctl enable --now wg-quick@wg0
```

## Verificatie

```bash safe
sudo wg show
ip -br addr show wg0
```

Na het verbinden toont `wg show` bij het peer een `latest handshake` van enkele seconden geleden en tellers voor `transfer`. Geen handshake betekent dat de pakketten elkaar niet bereiken (firewall, verkeerde endpoint of verkeerde sleutel).

Vanaf de laptop:

```bash safe
ping -c 3 10.99.0.1
ping -c 3 10.20.1.10
```

## Veelvoorkomende fouten

- Geen handshake: UDP 51820 geblokkeerd, de publieke sleutel staat verkeerd of de endpoint-naam wijst naar een verkeerd adres.
- Handshake wel, verkeer niet: `AllowedIPs` ontbreekt, forwarding staat uit of de kantoorhosts kennen geen terugroute naar 10.99.0.0/24.
- Twee peers met overlappende AllowedIPs: een adres kan maar bij een peer horen.
- DNS werkt niet: de DNS-server in de config is niet bereikbaar via de tunnel of de interne zone is niet bereikbaar.
- Configbestand leesbaar voor iedereen: houd de rechten op 600.

## Controle achteraf

De laptop haalt interne namen op, bereikt een interne server en een traceroute naar een kantoor-IP loopt via 10.99.0.1. Controleer dat verkeer naar het internet niet door de tunnel gaat, tenzij je een volledige tunnel hebt gekozen.
---
id: vpn-split-versus-full-tunnel
title: Split tunnel of full tunnel: kiezen, instellen en controleren
category: netwerken
subcategory: VPN
description: Het verschil tussen split en full tunneling, de gevolgen voor DNS, prestaties en beveiliging, en de instellingen bij WireGuard en een Windows-VPN-verbinding.
kind: concept
platform: Windows, Linux (WireGuard)
difficulty: gemiddeld
tech: [VPN, WireGuard, Windows, PowerShell]
tags: [split tunnel, full tunnel, split tunneling, vpn routing, allowedips 0.0.0.0/0, set-vpnconnection, add-vpnconnectionroute, dns leak, vpn dns, tunnelmodus, gateway on remote network, vpn verkeer, route voor vpn]
wp: [B1-K1-W1, B1-K2-W1]
related: [wireguard-server-client-configuratie-voorbeeld, wireguard-openvpn-ipsec-vergelijking, windows-get-netroute-new-netroute-statische-routes, vpn-typen]
status: practice
source: Microsoft Learn - Set-VpnConnection | https://learn.microsoft.com/en-us/powershell/module/vpnclient/set-vpnconnection | official | niet live gecontroleerd
source: WireGuard - Routing and network namespaces | https://www.wireguard.com/netns/ | official | niet live gecontroleerd
---
## Doel

Bij een VPN beslis je welk verkeer door de tunnel gaat. **Full tunnel** stuurt alles door de VPN, ook internetverkeer. **Split tunnel** stuurt alleen verkeer voor opgegeven bedrijfsnetwerken door de tunnel; de rest gaat direct naar internet.

## Vergelijking

| Aspect | Full tunnel | Split tunnel |
|---|---|---|
| Internetverkeer | via de bedrijfsfirewall | direct vanaf de client |
| Controle en logging | volledig | alleen bedrijfsverkeer |
| Prestaties thuis | hangt af van de bedrijfsverbinding; cloudverkeer maakt omweg | beter; alleen intern verkeer door de tunnel |
| Bandbreedte van het bedrijf | hoger | lager |
| Beveiliging van onbetrouwbare wifi | hoog, alles versleuteld naar kantoor | alleen bedrijfsverkeer beschermd |
| Complexiteit | eenvoudig | routes en DNS nauwkeurig |

Een compromis is split tunneling met uitzonderingen voor veel verkeer zoals videovergaderingen, of een full tunnel voor beheerdersaccounts.

## WireGuard

De instelling zit in `AllowedIPs` van het peer in de clientconfig.

Split tunnel:

```ini
AllowedIPs = 10.20.0.0/22, 10.99.0.0/24
```

Full tunnel:

```ini
AllowedIPs = 0.0.0.0/0, ::/0
```

Bij full tunnel zet `wg-quick` de routes zo dat het versleutelde verkeer zelf niet in de tunnel terechtkomt. Zorg dat de server de internetverkeer van clients kan doorsturen: forwarding aan en NAT (masquerade) op de uplink.

## Windows-VPN-verbinding

Bij een ingebouwde Windows-VPN-verbinding hangt het gedrag af van de instelling "gateway op extern netwerk gebruiken":

```powershell safe
Get-VpnConnection -Name "Kantoor" | Format-List Name, ServerAddress, SplitTunneling
```

```powershell change
Set-VpnConnection -Name "Kantoor" -SplitTunneling $true
Add-VpnConnectionRoute -ConnectionName "Kantoor" -DestinationPrefix "10.20.0.0/22"
```

Met `SplitTunneling` aan gaat verkeer alleen via de VPN als er een route voor bestaat; de aangeroepen route voegt het kantoornetwerk toe.

## DNS en lekken

- Bij split tunnel moet de client interne namen aan de interne DNS vragen en publieke namen aan de gewone DNS. Dat kan met een DNS-instelling per interface en een zoeksuffix, of met conditionele regels.
- Bij full tunnel moeten alle DNS-vragen door de tunnel. Een DNS-lek ontstaat als de client toch de DNS-server van de lokale router gebruikt.
- Een verkeerd gekozen DNS-server leidt tot "interne naam wordt niet gevonden" of tot het bekendmaken van opgevraagde namen aan de thuisprovider.

## Controle

Linux of macOS: welk pad kiest verkeer naar een publiek adres?

```bash safe
ip route get 8.8.8.8
```

Bij full tunnel toont de uitvoer de WireGuard-interface (bijvoorbeeld `dev wg0`), bij split tunnel de gewone netwerkkaart. Windows:

```powershell safe
Find-NetRoute -RemoteIPAddress 8.8.8.8
Find-NetRoute -RemoteIPAddress 10.20.1.10
```

## Veelvoorkomende fouten

- Alleen een deel van de interne netwerken staat in `AllowedIPs`; een vergeten VLAN is dan onbereikbaar.
- Het thuisnetwerk gebruikt hetzelfde subnet als het kantoor (bijvoorbeeld beide 192.168.1.0/24); de routes botsen. Kies in het bedrijf een minder gangbaar bereik, zoals in het IP-plan met 10.20.0.0/22.
- Full tunnel zonder NAT of forwarding op de server: internet werkt niet meer zodra de VPN verbindt.
- Bandbreedte van de VPN-gateway onderschat bij full tunnel.

## Besluit

Kies full tunnel als beleid, beveiliging en logging zwaarder wegen dan prestaties; kies split tunnel als de meeste applicaties in de cloud staan en alleen interne systemen via de VPN bereikt moeten worden.
---
id: port-forwarding-nftables-dnat-hairpin
title: Poortdoorsturing (port forwarding) inrichten met nftables en hairpin-NAT
category: netwerken
subcategory: NAT en poortdoorsturing
description: Een interne webserver bereikbaar maken van buiten met DNAT in nftables, de bijbehorende forward-regel en hoe je hem ook vanuit het eigen LAN via het publieke adres bereikt (hairpin).
kind: procedure
platform: Linux (nftables)
difficulty: gemiddeld
tech: [nftables, NAT, Linux]
tags: [port forwarding, poortdoorsturing, dnat, destination nat, nftables dnat, hairpin nat, nat loopback, nat reflection, prerouting, port forward linux, poort openzetten, 8080 naar 80, inkomende nat]
wp: [B1-K1-W1, B1-K2-W1]
related: [linux-als-router-ip-forward-nat-nftables, nat-mappinggedrag-hairpin-alg, vmware-workstation-nat-poortdoorsturing, firewall-zones-dmz-stateful-nat, nat-pat-poortuitputting-diagnose]
status: practice
source: nftables wiki - Performing Network Address Translation (NAT) | https://wiki.nftables.org/wiki-nftables/index.php/Performing_Network_Address_Translation_(NAT) | official | niet live gecontroleerd
---
## Doel

Verkeer dat van buiten op het publieke adres van de router op een bepaalde poort aankomt, doorsturen naar een server in het LAN. Dit is de klassieke "port forward" of DNAT. Daarnaast zorg je dat interne clients dezelfde publieke naam kunnen gebruiken (hairpin).

## Uitgangspunten

| Onderdeel | Waarde |
|---|---|
| Router WAN-interface | eth0, 203.0.113.1 (documentatieadres, voorbeeld) |
| Router LAN-interface | eth1, 192.168.50.1/24 |
| Interne webserver | 192.168.50.20, poort 80 |
| Publieke poort | TCP 8080 |

Forwarding (`net.ipv4.ip_forward = 1`) en masquerade voor uitgaand verkeer staan al aan; zie het artikel over Linux als router.

## De regels

Voeg dit toe aan de NAT-tabel en de forward-chain van het bestaande ruleset:

```text
table ip nat {
  chain prerouting {
    type nat hook prerouting priority dstnat; policy accept;
    iifname "eth0" tcp dport 8080 dnat to 192.168.50.20:80
  }
  chain postrouting {
    type nat hook postrouting priority srcnat; policy accept;
    oifname "eth0" masquerade
  }
}

table inet filter {
  chain forward {
    ct status dnat accept
  }
}
```

Uitleg:

- De prerouting-chain wijzigt het bestemmingsadres voordat de routering beslist (destination NAT).
- De forward-regel `ct status dnat` laat doorgestuurd verkeer toe dat een DNAT-mapping heeft. Zonder deze regel blokkeert een forward-chain met `policy drop` het verkeer.
- Antwoordverkeer wordt door de connection tracking automatisch teruggetranslateerd; je hoeft geen aparte regel voor het antwoord te schrijven.
- De serverskant moet de router als standaardgateway gebruiken, anders gaat het antwoord een andere weg.

Laden en controleren:

```bash change admin
sudo nft -c -f /etc/nftables.conf
sudo nft -f /etc/nftables.conf
```

```bash safe
sudo nft list ruleset
sudo conntrack -L -p tcp --dport 8080
```

`nft -c` controleert de syntaxis zonder te laden. `conntrack` is een aparte tool uit het pakket conntrack; zonder dat pakket werkt het commando niet.

## Hairpin: via het publieke adres vanuit het LAN

Een LAN-client die 203.0.113.1:8080 probeert te bereiken, wordt niet door de regel boven gevangen, omdat die alleen verkeer van eth0 pakt. Breid de regels uit zodat ook verkeer van het LAN gedeeld wordt, en masquerade het verkeer binnen het LAN:

```text
table ip nat {
  chain prerouting {
    type nat hook prerouting priority dstnat; policy accept;
    iifname "eth0" tcp dport 8080 dnat to 192.168.50.20:80
    iifname "eth1" ip daddr 203.0.113.1 tcp dport 8080 dnat to 192.168.50.20:80
  }
  chain postrouting {
    type nat hook postrouting priority srcnat; policy accept;
    oifname "eth0" masquerade
    ip saddr 192.168.50.0/24 ip daddr 192.168.50.20 tcp dport 80 masquerade
  }
}
```

De tweede masquerade herschrijft het bronadres naar de router, zodat de server zijn antwoord via de router stuurt in plaats van rechtstreeks naar de client. Zonder dat zou de client een antwoord van een onverwacht adres zien en weigeren.

> [!INFO] Een eenvoudiger alternatief voor hairpin is split DNS: laat de interne DNS-server de publieke naam naar 192.168.50.20 omzetten. Dan loopt het interne verkeer niet langs de router.

## Beveiliging

> [!WAARSCHUWING] Elke port forward maakt een interne server bereikbaar vanaf internet. Beperk bronadressen waar mogelijk (`ip saddr`), houd de server bijgewerkt en plaats hem in een DMZ-VLAN in plaats van in het gewone LAN.

## Veelvoorkomende fouten

- Forward-chain blokkeert het verkeer: `ct status dnat accept` ontbreekt.
- De server heeft een andere standaardgateway dan de router, waardoor het antwoord de router mist (asymmetrie).
- De ISP zit achter CGNAT; het publieke adres van de router is niet echt publiek en poortdoorsturing werkt niet van buiten.
- Hairpin-regel vergeten: binnen werkt de site niet via de publieke naam, buiten wel.
- De doelserver luistert alleen op localhost of heeft een eigen firewall die het verkeer weigert.

## Controle achteraf

Test van buiten het netwerk: `curl http://203.0.113.1:8080/` geeft de pagina van de interne server. Test van binnen: dezelfde opdracht vanaf een LAN-client, met hairpin of split DNS. Controleer op de router met `conntrack -L` dat er een mapping met de interne server bestaat.
---
id: haproxy-reverse-proxy-basisconfiguratie
title: HAProxy als reverse proxy en load balancer: basisconfiguratie
category: netwerken
subcategory: Reverse proxy en load balancing
description: Een werkende haproxy.cfg voor HTTP en HTTPS met twee backend-servers, health checks, redirect van HTTP naar HTTPS en een statistiekenpagina, plus het testen en herladen van de configuratie.
kind: procedure
platform: Linux (HAProxy 2.x)
difficulty: gemiddeld
tech: [HAProxy, Load balancing, TLS]
tags: [haproxy, reverse proxy, load balancer, frontend, backend, balance roundrobin, leastconn, option httpchk, health check, haproxy.cfg, haproxy -c, stats, forwardfor, ssl termination, tls offloading, lb configuratie]
wp: [B1-K1-W1, B1-K2-W1]
related: [load-balancer-algoritmen-health-checks, reverse-proxy-load-balancing-concept, linux-reverse-proxy-nginx-certbot, linux-nginx-upstream-health-failure]
status: practice
source: HAProxy Configuration Manual | https://docs.haproxy.org/ | official | niet live gecontroleerd
---
## Doel

HAProxy ontvangt verbindingen van clients, kiest een backend-server en stuurt verkeer door. Dit artikel geeft een basisopzet voor een webapplicatie op twee interne servers.

## Wanneer gebruiken

- Een webapplicatie draait op twee servers en moet bij uitval van een server blijven werken.
- Je wilt TLS op een plek afhandelen en intern HTTP gebruiken.
- Je wilt een health check die een kapotte server automatisch uit de rotatie haalt.

## Uitgangspunten

| Onderdeel | Waarde |
|---|---|
| HAProxy | 10.20.1.5 |
| App-server 1 | 10.20.1.11, poort 8080 |
| App-server 2 | 10.20.1.12, poort 8080 |
| Health check | GET /health moet een 2xx of 3xx-antwoord geven |
| Certificaat | /etc/haproxy/certs/site.pem (certificaat en private key in een PEM-bestand) |

## Configuratie /etc/haproxy/haproxy.cfg

```text
global
    log /dev/log local0
    maxconn 4000

defaults
    mode http
    log global
    option httplog
    timeout connect 5s
    timeout client  30s
    timeout server  30s

frontend fe_web
    bind *:80
    bind *:443 ssl crt /etc/haproxy/certs/site.pem
    http-request redirect scheme https unless { ssl_fc }
    default_backend be_app

backend be_app
    balance roundrobin
    option httpchk GET /health
    option forwardfor
    server app1 10.20.1.11:8080 check
    server app2 10.20.1.12:8080 check

listen stats
    bind 127.0.0.1:8404
    stats enable
    stats uri /stats
    stats refresh 10s
```

Betekenis:

| Regel | Functie |
|---|---|
| `bind *:443 ssl crt ...` | luistert op 443 met TLS-terminatie |
| `redirect scheme https unless { ssl_fc }` | stuurt HTTP door naar HTTPS |
| `balance roundrobin` | verdeelt om en om; alternatieven zijn `leastconn` en `source` |
| `option httpchk` | HTTP-health check in plaats van een eenvoudige TCP-verbinding |
| `check` | zet health checking aan voor die server |
| `option forwardfor` | voegt de header X-Forwarded-For met het client-IP toe |

## Testen en toepassen

Controleer de syntaxis eerst. Dit leest alleen:

```bash safe
sudo haproxy -c -f /etc/haproxy/haproxy.cfg
```

Een correcte configuratie meldt dat de configuratie geldig is. Herlaad daarna zonder de bestaande verbindingen te onderbreken:

```bash change admin
sudo systemctl reload haproxy
```

## Verificatie

```bash safe
curl -I http://10.20.1.5/
curl -kI https://10.20.1.5/
curl -s http://127.0.0.1:8404/stats | head -n 5
```

De eerste vraag moet een redirect naar https geven, de tweede een antwoord van de applicatie. Op de statistiekenpagina staat per server de status (UP of DOWN).

## Failovertest

Stop de applicatie op app1. Binnen enkele health-check-intervallen markeert HAProxy app1 als DOWN en gaan alle verzoeken naar app2. Start de applicatie weer, dan komt app1 terug.

## Sessies en persistentie

Heeft de applicatie sessiestatus in het geheugen van een server, dan komt een gebruiker bij de volgende vraag mogelijk bij de andere server terecht. Opties: sessies in een gedeelde opslag, `balance source` of een persistentie met een cookie (`cookie SRV insert indirect nocache` met `cookie app1` bij elke server). Kies bij voorkeur voor een stateless applicatie.

## Veelvoorkomende fouten

- Een health-check-pad dat een 404 of een omleiding geeft: alle servers staan DOWN.
- Het PEM-bestand bevat de private key niet of de keten is onvolledig.
- Statistiekenpagina openbaar zonder wachtwoord; bind hem alleen op localhost of een beheernetwerk.
- Timeouts te laag voor lange verzoeken, waardoor een 504 ontstaat.
- Op de backend ontbreekt de juiste header-afhandeling, waardoor de applicatie alleen het adres van HAProxy ziet in plaats van de client.

## Controle achteraf

Voer een load test met enkele verzoeken uit en kijk op de statistiekenpagina of beide servers verzoeken ontvangen. Bekijk `journalctl -u haproxy` op fouten bij het herladen.
---
id: linux-tc-tbf-netem-bandbreedte-vertraging
title: Bandbreedte beperken en vertraging simuleren op Linux met tc (tbf en netem)
category: netwerken
subcategory: QoS en verkeerbeheer
description: Uitgaand verkeer op een Linux-interface begrenzen met de token bucket filter en netwerkproblemen (latency, packet loss) simuleren met netem, met controle en opruimen.
kind: command
platform: Linux (iproute2, tc)
difficulty: gevorderd
tech: [Linux, tc, iproute2]
tags: [tc, traffic control, tbf, token bucket filter, netem, bandbreedte beperken, traffic shaping, vertraging simuleren, packet loss simuleren, qdisc, tc qdisc add, tc qdisc del, latency simuleren, wan simulatie, rate limit]
wp: [B1-K1-W1, B1-K2-W1]
related: [qos-concept, iperf3-doorvoersnelheid-meten, tcp-window-bandwidth-delay-product, trage-netwerkverbinding-diagnosepad, linux-als-router-ip-forward-nat-nftables]
rights: Alle tc-wijzigingen vragen root
status: practice
source: tc-tbf(8) man page | https://man7.org/linux/man-pages/man8/tc-tbf.8.html | official | niet live gecontroleerd
source: tc-netem(8) man page | https://man7.org/linux/man-pages/man8/tc-netem.8.html | official | niet live gecontroleerd
---
## Doel

Met `tc` (traffic control) beïnvloed je hoe het Linux-netwerk pakketten verstuurt. Twee veelgebruikte toepassingen: een bandbreedtegrens instellen met de token bucket filter (tbf) en een slechte verbinding nabootsen met netem. Dit artikel behandelt alleen eenvoudige, root-qdisc-situaties.

## Het principe

Een qdisc (queueing discipline) hangt aan een interface en bepaalt de volgorde en het tempo van vertrekkende pakketten. Shaping werkt op **uitgaand** verkeer. Binnenkomend verkeer begrenzen kan alleen indirect (met ingress policing of een ifb-apparaat) en valt buiten dit artikel.

## Huidige situatie bekijken

```bash safe
tc qdisc show dev eth1
tc -s qdisc show dev eth1
```

Op een standaardsysteem staat er een standaard-qdisc (bijvoorbeeld `fq_codel` of `mq`). `-s` toont tellers.

## Bandbreedte beperken met tbf

Beperk uitgaand verkeer op eth1 tot 50 Mbit/s:

```bash change admin
sudo tc qdisc add dev eth1 root tbf rate 50mbit burst 128kb latency 50ms
```

| Parameter | Betekenis |
|---|---|
| `rate` | doorvoersnelheid, hier 50 Mbit/s |
| `burst` | grootte van de emmer: hoeveel bytes achter elkaar op lijnsnelheid mogen; moet groot genoeg zijn voor de rate |
| `latency` | hoe lang een pakket maximaal in de wachtrij mag staan voor het wordt weggegooid |

Een te kleine `burst` verlaagt de bereikte doorvoer ver onder de ingestelde rate. Als vuistregel moet de burst minimaal rate gedeeld door de timerfrequentie van de kernel zijn; verhoog de burst als je minder haalt dan verwacht.

Wijzig de bestaande qdisc in plaats van opnieuw toevoegen:

```bash change admin
sudo tc qdisc change dev eth1 root tbf rate 20mbit burst 128kb latency 50ms
```

## Vertraging en pakketverlies nabootsen met netem

Simuleer een verbinding met 80 ms extra vertraging en 1 procent pakketverlies op de WAN-kant van een lab:

```bash change admin
sudo tc qdisc add dev eth1 root netem delay 80ms loss 1%
```

Variatie in de vertraging (jitter) kan met een tweede waarde: `delay 80ms 10ms`. Gebruik dit in labs om toepassingen te testen onder slechte omstandigheden, bijvoorbeeld voor TCP-gedrag.

## Verificatie

```bash safe
tc -s qdisc show dev eth1
ping -c 10 192.168.50.20
iperf3 -c 192.168.50.20 -t 10
```

Met netem zie je de ping-tijden met circa 80 ms erbij; bij tbf blijft de iperf3-doorvoer rond de ingestelde rate (iets eronder door protocoloverhead). De tellers van `tc -s` lopen op.

## Opruimen

Verwijder de qdisc zodra de test klaar is:

```bash danger admin
sudo tc qdisc del dev eth1 root
```

> [!WAARSCHUWING] Pas tc niet toe op de interface waarover je op afstand beheert zonder een terugvalmethode. Een te lage rate of te hoge vertraging maakt je SSH-sessie onbruikbaar. Een tc-instelling is tijdelijk en verdwijnt bij een herstart van het apparaat of de interface; wil je haar behouden, dan moet je haar opnieuw laden via een script of een networkd/NetworkManager-hook.

## Veelvoorkomende fouten

- "RTNETLINK answers: File exists": er hangt al een root-qdisc; gebruik `change` of verwijder eerst.
- Doorvoer veel lager dan de rate: `burst` te klein.
- Het effect zichtbaar op de verkeerde interface: shaping werkt op uitgaand verkeer, dus op de interface waar het verkeer het systeem verlaat.
- Gedrag op een VM met GRO/TSO: pakketten kunnen groter zijn dan de MTU en de meting wijkt af; meet met meerdere stromen en lange tijd.

## Controle achteraf

`tc qdisc show dev eth1` toont na het opruimen weer de standaard-qdisc en de normale doorvoer is terug.
---
id: bandbreedte-oversubscription-berekenen
title: Oversubscription berekenen: uplinks, access-poorten en realistische doorvoer
category: netwerken
subcategory: Netwerkontwerp
description: Hoe je de oversubscription-ratio van een switch of uplink uitrekent, wat LACP wel en niet oplost en hoe je met voorbeelden bepaalt of een uplink groot genoeg is.
kind: reference
platform: Vendor-neutraal
difficulty: gemiddeld
tech: [Switching, LACP, Capacity planning]
tags: [oversubscription, oversubscriptie, uplink capaciteit, bandbreedte planning, ratio, 2.4 op 1, link aggregation hash, capacity planning, access switch uplink, 10g uplink, doorvoer per poort, netwerkontwerp, bottleneck, blocking factor]
wp: [B1-K1-W1, B1-K2-W1, P2-K1-W1]
related: [etherchannel-lacp-link-aggregation, bandbreedte-berekeningen, tcp-window-bandwidth-delay-product, kantoornetwerk-ontwerp-vlan-ip-plan-voorbeeld, linux-bonding-lacp-nmcli-configuratie]
status: general
source: Algemene netwerkontwerppraktijk; geen enkele bron dekt alle voorbeelden | https://www.ietf.org/ | general | niet live gecontroleerd
---
## Doel

Een switch heeft vaak meer poortcapaciteit naar clients dan naar de rest van het netwerk. De verhouding is de oversubscription-ratio. Dit artikel laat zien hoe je hem berekent en wat hij betekent voor de praktijk.

## De formule

Oversubscription = totale capaciteit van de downlink-poorten gedeeld door de totale capaciteit van de uplinks.

Voorbeeld 1: een access-switch met 48 poorten van 1 Gbit/s en 2 uplinks van 10 Gbit/s.

- Downlinks: 48 x 1 = 48 Gbit/s
- Uplinks: 2 x 10 = 20 Gbit/s
- Ratio: 48 / 20 = 2,4 : 1

Als alle 48 clients tegelijk op lijnsnelheid naar buiten sturen, halen ze elk gemiddeld 20 / 48 = 0,42 Gbit/s, dus ongeveer 417 Mbit/s.

Voorbeeld 2: dezelfde switch maar met een enkele uplink van 10 Gbit/s: 48 / 10 = 4,8 : 1, en bij een storing van de uplink verliezen alle clients de verbinding.

Voorbeeld 3: serverswitch met 24 servers op 10 Gbit/s en 2 uplinks van 40 Gbit/s: 240 / 80 = 3 : 1.

## Wat is een acceptabele ratio?

Het hangt af van het verkeersprofiel:

| Situatie | Verkeerspatroon | Gangbare houding |
|---|---|---|
| Kantoorwerkplekken | pieken zijn zeldzaam en kort | ratio's van 10 : 1 of hoger komen voor en zijn vaak acceptabel |
| Wi-Fi-access-switch | AP-verkeer is gemiddeld laag | middel, afhankelijk van het aantal clients per AP |
| Server- of opslagnetwerk | langdurig en gelijktijdig verkeer | dicht bij 1 : 1 gewenst |
| Backup- of videoverkeer | continu hoge doorvoer | ratio laag houden of aparte uplinks |

> [!INFO] Oudere ontwerprichtlijnen noemen voor campusnetwerken gemiddelde ratio's van circa 20 : 1 voor access naar distributie en 4 : 1 voor distributie naar core. Gebruik dit alleen als oriëntatie en meet je eigen verkeer.

## Meten in plaats van gokken

De ratio is een worstcasegetal. Meet de werkelijke belasting van de uplink en vergelijk met de capaciteit:

- Bereken uit interfacetellers of flowdata de piek en het gemiddelde (zie het SNMP- en IPFIX-artikel).
- Een uplink die 's ochtends een piek van 70 procent haalt heeft weinig ruimte.
- Kijk naar verloren pakketten (drops) op de uplinkpoort: dat is het directe bewijs van een bottleneck.

## Link aggregation lost niet alles op

Twee uplinks van 10 Gbit/s in een LACP-bundel geven 20 Gbit/s in totaal, maar een **enkele** verbinding (flow) gebruikt altijd een link door de hashing: ze haalt maximaal 10 Gbit/s. Een backupjob tussen twee hosts gebruikt dus niet de volle 20.

| Hashmethode | Gevolg |
|---|---|
| Alleen MAC (layer 2) | veel verkeer naar een router-MAC valt in dezelfde link |
| IP (layer 3) | beter bij veel verschillende hosts |
| IP en poort (layer 3+4) | beste spreiding bij veel verbindingen |

## Rekenvoorbeeld WAN en Wi-Fi

Een kantoor met 60 medewerkers op een glasvezelverbinding van 500 Mbit/s symmetrisch. Als gemiddeld 10 procent gelijktijdig actief is met 20 Mbit/s per sessie: 6 x 20 = 120 Mbit/s, ruim binnen de capaciteit. Een videovergadering voor allen tegelijk (60 x 4 = 240 Mbit/s bij 4 Mbit/s per stroom) past nog, maar een grote clouddownload erbij maakt de lijn vol. Daarom zijn QoS en bandbreedtelimieten per gastclient nuttig.

## Veelvoorkomende fouten

- De ratio uitrekenen met poortsnelheden terwijl de switch een lagere interne backplane of doorsturingscapaciteit heeft; controleer de datasheet op "non-blocking" en forwarding rate.
- Aannemen dat een bundel van 2 x 10 G een enkele download 20 G geeft.
- Uplink dimensioneren op gemiddeld verkeer en de piek vergeten.
- Geen rekening houden met uitval van een uplink: bij een bundel van twee zakt de capaciteit na een storing tot de helft.

## Controle achteraf

Maak een tabel per switch: aantal poorten x snelheid, uplinks, ratio, piekgebruik en drops. Herzie hem bij elke uitbreiding.
---
id: patchkast-documentatie-sjabloon
title: Patchkast en bekabeling documenteren: labeling, poortlijst en sjabloon
category: netwerken
subcategory: Bekabeling en documentatie
description: Een praktisch sjabloon om patchpanelen, switchpoorten, kabels en wandcontactdozen te labelen en te documenteren, met naamgeving en een voorbeeld, zodat storingen snel te vinden zijn.
kind: template
platform: Vendor-neutraal
difficulty: beginner
tech: [Bekabeling, Documentatie]
tags: [patchkast, patchpaneel, patch panel, documentatie, labeling, kabelnummering, poortlijst, wandcontactdoos, rack, utp, kabellabel, patchlijst, serverkast, beheer documentatie, netwerkdocumentatie, tia-606]
wp: [B1-K1-W1, B1-K2-W1, P2-K1-W1]
related: [poe-bekabeling-utp-glasvezel, cable-testing-sfp-optics-ddm-diagnose, kantoornetwerk-ontwerp-vlan-ip-plan-voorbeeld, vlan-uitleg-tagged-untagged-pvid]
status: unverified
source: TIA - Telecommunications infrastructure administration (labeling); naam en nummering niet gecontroleerd | https://www.tiaonline.org/ | general | niet live gecontroleerd
---
## Doel

Een patchkast zonder documentatie is een raadsel: welke wandpoort hoort bij welke switchpoort, in welk VLAN, en wat staat erop aangesloten? Dit sjabloon zorgt dat elke verbinding in een minuut te herleiden is.

> [!VERIFIEER] Er bestaat een internationale standaard voor het labelen van bekabeling (TIA-606 voor de administratie in Noord-Amerika, met een Europees equivalent). Controleer de exacte naam en de eisen als je hieraan moet voldoen. Dit artikel geeft een eenvoudige praktische methode, geen normatief document.

## Naamgeving

Een vaste structuur per element voorkomt verwarring. Voorbeeld:

| Element | Opbouw | Voorbeeld |
|---|---|---|
| Rack | R + nummer | R01 |
| Patchpaneel | PP + nummer | PP02 |
| Patchpoort | paneel-poort | PP02-17 |
| Switch | SW + nummer | SW01 |
| Switchpoort | switch/poort | SW01/Gi0/17 of SW01-P17 |
| Wandcontactdoos | ruimte-nummer | K2.14-A (ruimte 2.14, aansluiting A) |
| Kabel | een uniek nummer aan beide kanten | K-0417 |

Gebruik hetzelfde label aan beide uiteinden van een kabel en op de aansluiting.

## Poortlijst

De belangrijkste tabel: een regel per verbinding.

| Wandpunt | Kabel | Patchpoort | Switchpoort | VLAN | Aangesloten apparaat | Opmerking |
|---|---|---|---|---|---|---|
| K2.14-A | K-0417 | PP02-17 | SW01-P17 | 10 | pc Boekhouding-03 | |
| K2.14-B | K-0418 | PP02-18 | SW01-P18 | 30 | telefoon 114 | doorgelust via telefoon |
| K0.02-A | K-0502 | PP01-02 | SW01-P02 | 99 | AP lobby | PoE, trunk |
| ruimte server | K-0900 | PP03-01 | SW02-P01 | 20 | NAS-01 | LACP lid 1 |

Houd een aparte tabel voor uplinks (switch naar switch en switch naar firewall) met snelheid, media (koper of glasvezel) en LACP-groep.

## Rackopstelling

Leg de volgorde van boven naar beneden vast, inclusief hoogte-eenheden (U):

| U | Apparaat | Opmerking |
|---|---|---|
| 42 tot 41 | patchpaneel PP01 | |
| 40 | kabelgeleider | |
| 39 | SW01 | access-switch |
| 38 | SW02 | access-switch |
| 20 tot 19 | firewall | |
| 10 tot 1 | UPS | zwaar apparaat onderin |

## Kleur- en kabelconventies

Een eenvoudig, vaak gebruikt systeem: een kleur per functie, bijvoorbeeld blauw voor werkplekken, geel voor telefonie, rood voor uplinks en groen voor beheer. De kleuren zelf zijn niet gestandaardiseerd; leg ze vast in je eigen documentatie.

## Onderhoud

- Wijzig altijd eerst de documentatie of tegelijk met de patch.
- Bij een controle: loop de kast eens per jaar na en vergelijk met de lijst.
- Gebruik de poortbeschrijving op de switch (description) met het wandpunt en het apparaat; dan zie je in `show`-uitvoer direct wat waar zit.
- Bewaar de documentatie op een plek die ook bereikbaar is als het netwerk uitvalt.

## Veelvoorkomende fouten

- Labels met alleen een kleur of een plek, die verdwijnen bij een verhuizing.
- Een kabel verplaatst zonder de lijst bij te werken.
- Documentatie in een bestand dat alleen op de server in de kast staat.
- Geen onderscheid tussen kabelnummer en poortnummer.

## Controle achteraf

Kies willekeurig vijf wandpunten, volg ze via de lijst naar de switchpoort en controleer op de switch dat de poort omhoog is en in het juiste VLAN staat. Wijkt een regel af, werk dan de lijst bij.
---
id: netwerklab-omgevingen-packet-tracer-gns3-eveng-containerlab
title: Netwerklabs opzetten: Packet Tracer, GNS3, EVE-NG, Containerlab en Linux namespaces
category: netwerken
subcategory: Labs
description: Vergelijking van vijf manieren om een netwerk na te bouwen, met voor- en nadelen, hardwarevoorwaarden, een minimale Containerlab-topologie en een keuzehulp bij opleiding en praktijk.
kind: reference
platform: Windows, Linux
difficulty: beginner
tech: [Packet Tracer, GNS3, EVE-NG, Containerlab, Linux]
tags: [netwerklab, packet tracer, gns3, eve-ng, containerlab, linux network namespaces, netwerk simulator, netwerk emulator, lab opzetten, virtueel lab, clab, topologie, oefenomgeving, netwerk oefenen, home lab]
wp: [B1-K1-W1, B1-K2-W1]
related: [cisco-packet-tracer-werken-met, cisco-packet-tracer-oefenopdrachten, vmware-workstation-lab-ip-plan-subnetten-berekenen, lab-linux-router-twee-subnetten-namespaces]
status: practice
source: Containerlab | https://containerlab.dev/ | official | niet live gecontroleerd
source: GNS3 | https://www.gns3.com/ | official | niet live gecontroleerd
---
## Doel

Netwerken leer je door te bouwen en te breken. Hieronder staan de gangbare omgevingen met hun sterke en zwakke kanten, zodat je een passende kiest.

## Overzicht

| Omgeving | Soort | Wat draait er | Sterk | Beperking |
|---|---|---|---|---|
| Packet Tracer | simulator van Cisco | gesimuleerde Cisco-apparaten | licht, goed voor beginners en cursussen | geen echte besturingssystemen; beperkte commandoset |
| GNS3 | emulator | echte images (Cisco IOS-images, Linux-VM's, containers) | echt gedrag, flexibel | images moet je zelf verkrijgen en licentie in de gaten houden; zwaarder |
| EVE-NG | emulator, via browser | echte images in een server-VM | grote labs, veel leveranciers | VM nodig, images zelf verzorgen, community- en betaalde versie |
| Containerlab | containers op Linux | containerimages van netwerkbesturingssystemen en Linux | topologie als YAML, snel starten en weggooien | Linux-host en Docker nodig; sommige images vragen registratie |
| Linux network namespaces | kernelfunctie | volledig gescheiden netwerkstacks | geen extra software, snelle laboefeningen | geen grafische interface, alleen Linux |

> [!INFO] Voorwaarden voor gebruik en licenties verschillen per product en verandert. Controleer bij elk product de actuele eisen voor registratie, licenties en images.

## Containerlab in een voorbeeld

Een topologie is een YAML-bestand `lab1.clab.yml` met twee Linux-containers die zijn verbonden:

```yaml
name: lab1
topology:
  nodes:
    pc1:
      kind: linux
      image: alpine:latest
    pc2:
      kind: linux
      image: alpine:latest
  links:
    - endpoints: ["pc1:eth1", "pc2:eth1"]
```

Starten, controleren en afbreken (vereist Docker en rootrechten):

```bash change admin
sudo containerlab deploy -t lab1.clab.yml
sudo containerlab inspect -t lab1.clab.yml
sudo containerlab destroy -t lab1.clab.yml
```

Daarna stel je binnen de containers adressen in met de gebruikelijke `ip`-commando's, bijvoorbeeld via `docker exec`.

## Keuzehulp

| Doel | Keuze |
|---|---|
| Cisco-opleiding, beginnende commando's leren | Packet Tracer |
| Echt Cisco IOS-gedrag, complexe topologieën | GNS3 of EVE-NG, met rechtmatig verkregen images |
| Vendor-neutraal, routering en NAT, scripting | Linux namespaces of Containerlab |
| Reproduceerbare labs in versiebeheer | Containerlab |
| Snelle test van een firewallregel of route | namespaces |

## Praktische tips

- Documenteer elk lab: topologie, IP-plan, doel en verificatiestappen. Zie de labopdrachten in dit naslagwerk voor een vast formaat.
- Gebruik documentatie-adresbereiken (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24) voor "internet" in labs, zodat je nooit per ongeluk echte adressen raakt.
- Maak een snapshot van een VM-lab voor je een grote wijziging doet.
- Reken op voldoende geheugen: emulators met echte images vragen veel RAM per apparaat.
- Zorg dat lab-netwerken niet gebridged zijn met het productienetwerk: een lab met een eigen DHCP-server kan het kantoor verstoren.

## Veelvoorkomende fouten

- Virtualisatie (VT-x of AMD-V) staat niet aan in het BIOS, waardoor emulators niet starten.
- Een lab-VM in bridge-modus naast het productienetwerk met een eigen DHCP-server.
- Images van onduidelijke herkomst gebruiken; controleer de licentie en herkomst.
- Een topologie zonder vooraf uitgeschreven IP-plan: het wordt onoverzichtelijk bij meer dan drie apparaten.

## Controle achteraf

Elk lab moet reproduceerbaar zijn: een collega kan met je documentatie hetzelfde bouwen en dezelfde verificatie draaien.
---
id: linux-nmcli-statisch-ip-dns-routes-instellen
title: Statisch IP, DNS en routes instellen met nmcli (NetworkManager)
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Een NetworkManager-verbindingsprofiel aanmaken of aanpassen met nmcli voor een vast IPv4-adres, DNS-servers, zoekdomein en een extra statische route, en terugzetten naar DHCP.
kind: procedure
platform: Linux met NetworkManager (RHEL, Fedora, Ubuntu desktop, Debian met NM)
difficulty: gemiddeld
tech: [Linux, NetworkManager, nmcli]
tags: [nmcli, networkmanager, statisch ip, static ip, nmcli connection modify, ipv4.addresses, ipv4.method manual, ipv4.dns, ipv4.routes, ipv4.gateway, connection up, dns-search, ignore-auto-dns, nmcli dhcp terug, nm profiel]
wp: [B1-K1-W1, B1-K2-W1]
related: [linux-nmcli-connection-inventaris, linux-bonding-lacp-nmcli-configuratie, linux-netplan-voorbeelden, linux-ifupdown-interfaces-bestand]
status: official
source: nmcli(1) man page | https://networkmanager.dev/docs/api/latest/nmcli.html | official | niet live gecontroleerd
source: Red Hat - Configuring and managing networking | https://docs.redhat.com/ | official | niet live gecontroleerd
---
## Doel

Met `nmcli` stel je het netwerk op een NetworkManager-systeem in vanaf de opdrachtregel: een statisch adres, DNS-servers en routes, en terugkeer naar DHCP.

## Eerst bekijken

```bash safe
nmcli device status
nmcli connection show
nmcli -p connection show "Wired connection 1"
```

De uitvoer toont de apparaten (bijvoorbeeld `enp3s0`) en de profielen met hun naam. Noteer de naam van het profiel dat je wilt wijzigen, of maak een nieuw profiel.

## Nieuw profiel met statisch adres

Voorbeeld: interface `enp3s0`, adres 192.168.10.50/24, gateway 192.168.10.1, DNS 192.168.10.2 en 192.168.10.3.

```bash change admin
sudo nmcli connection add type ethernet ifname enp3s0 con-name lan-static \
  ipv4.method manual ipv4.addresses 192.168.10.50/24 ipv4.gateway 192.168.10.1 \
  ipv4.dns "192.168.10.2 192.168.10.3" ipv4.dns-search lab.example
sudo nmcli connection up lan-static
```

> [!WAARSCHUWING] Het activeren van een ander profiel kan een SSH-sessie die over dezelfde interface loopt verbreken. Doe dit met console-toegang of heb een terugval.

## Bestaand profiel aanpassen

```bash change admin
sudo nmcli connection modify lan-static ipv4.dns "192.168.10.2 192.168.10.3"
sudo nmcli connection modify lan-static +ipv4.routes "10.20.0.0/16 192.168.10.254"
sudo nmcli connection up lan-static
```

Met `+ipv4.routes` voeg je een route toe zonder bestaande routes te vervangen; `-ipv4.routes` verwijdert hem. Het formaat is `doelnetwerk volgende-hop`. De wijzigingen worden pas actief nadat het profiel opnieuw wordt gestart met `up`.

## DNS van DHCP negeren

Wil je bij DHCP wel het adres, maar je eigen DNS-servers:

```bash change admin
sudo nmcli connection modify "Wired connection 1" ipv4.ignore-auto-dns yes ipv4.dns "192.168.10.2"
sudo nmcli connection up "Wired connection 1"
```

## Terugzetten naar DHCP

```bash change admin
sudo nmcli connection modify lan-static ipv4.method auto ipv4.addresses "" ipv4.gateway "" ipv4.dns ""
sudo nmcli connection up lan-static
```

## Parameters

| Eigenschap | Betekenis |
|---|---|
| `ipv4.method` | `auto` (DHCP), `manual` (statisch), `disabled`, `link-local`, `shared` |
| `ipv4.addresses` | adres met prefix, meerdere gescheiden door komma |
| `ipv4.gateway` | standaardgateway |
| `ipv4.dns` | DNS-servers, tussen aanhalingstekens gescheiden door spatie |
| `ipv4.dns-search` | zoekdomein |
| `ipv4.routes` | statische routes |
| `ipv4.ignore-auto-dns` | negeert DNS van DHCP |

## Verificatie

```bash safe
ip -br addr show enp3s0
ip route
nmcli device show enp3s0
resolvectl status
```

`resolvectl` bestaat op systemen met systemd-resolved; op andere systemen kijk je in `/etc/resolv.conf`.

## Veelvoorkomende fouten

- Een ander profiel is nog actief op dezelfde interface met een hogere prioriteit; kijk met `nmcli connection show --active`.
- DNS-servers staan in een lijst met komma's in plaats van spaties: NetworkManager weigert de waarde.
- Twee standaardgateways door een profiel met DHCP en een met statisch; controleer `ip route`.
- Het adres is zonder prefix opgegeven: `192.168.10.50` in plaats van `192.168.10.50/24`.

## Controle achteraf

Het nieuwe adres staat op de interface, `ip route` toont de gateway en de extra route, en een naam wordt opgelost via de ingestelde DNS-server.
---
id: soho-router-firewall-platformen-pfsense-opnsense-mikrotik-unifi
title: Router- en firewallplatformen voor kantoor en thuis: pfSense, OPNsense, MikroTik en UniFi
category: netwerken
subcategory: Router en firewall platformen
description: Conceptuele vergelijking van vier veelgebruikte routerplatformen voor klein kantoor en lab, met typische inrichting (WAN, LAN, VLAN's, DHCP, NAT, firewall) en een keuzehulp.
kind: concept
platform: pfSense, OPNsense, MikroTik RouterOS, Ubiquiti UniFi
difficulty: gemiddeld
tech: [pfSense, OPNsense, MikroTik, UniFi]
tags: [pfsense, opnsense, mikrotik, routeros, ubiquiti, unifi, soho router, firewall platform, open source firewall, winbox, router keuze, lan wan, vlan router, vergelijking firewall, kantoor firewall]
wp: [B1-K1-W1, B1-K2-W1]
related: [opnsense-pfsense-basisconfiguratie, firewall-zones-dmz-stateful-nat, inter-vlan-routing-varianten-vendor-neutraal, kantoornetwerk-ontwerp-vlan-ip-plan-voorbeeld]
status: unverified
source: pfSense documentatie | https://docs.netgate.com/pfsense/en/latest/ | official | niet live gecontroleerd
source: OPNsense documentatie | https://docs.opnsense.org/ | official | niet live gecontroleerd
source: MikroTik documentatie | https://help.mikrotik.com/docs/ | official | niet live gecontroleerd
---
## Doel

Overzicht van de gangbare platformen voor de router en firewall van een klein kantoor, zodat je het verschil tussen een firewall-distributie, een router-besturingssysteem en een beheerd ecosysteem begrijpt. Voor een stap-voor-stapconfiguratie van pfSense en OPNsense zie het bestaande artikel over de basisconfiguratie.

## Vier platformen

| Platform | Aard | Beheer | Sterk | Aandachtspunten |
|---|---|---|---|---|
| pfSense | firewall-distributie op FreeBSD | webinterface | uitgebreide firewall, VPN, pakketten, HA | licentie en edities controleren; community en betaalde varianten |
| OPNsense | firewall-distributie op FreeBSD (afsplitsing van pfSense) | webinterface, API | modern, regelmatige updates, plugins | andere menu-indeling dan pfSense |
| MikroTik RouterOS | router-besturingssysteem op eigen hardware | Winbox, webinterface, CLI | veel routeerfuncties voor lage prijs | steile leercurve, firewallregels in eigen volgorde en chains |
| Ubiquiti UniFi | beheerd ecosysteem (gateway, switches, AP's) | UniFi Network-applicatie | uniform beheer van alles op een plek | afhankelijk van de controller; minder diepe firewallinstellingen |

> [!VERIFIEER] Eigenschappen, edities en licentievoorwaarden van producten veranderen. Controleer de actuele documentatie van elk platform voordat je kiest of een ontwerp afhankelijk maakt van een functie.

## Typische inrichting op elk platform

Het patroon is overal gelijk:

1. **WAN**: een interface naar de internetprovider (DHCP, PPPoE of statisch).
2. **LAN en VLAN's**: een interface of VLAN-subinterfaces met de gateway per VLAN, volgens het IP-plan.
3. **DHCP en DNS**: een DHCP-server per VLAN en een resolver.
4. **NAT**: uitgaande NAT op de WAN-interface; poortdoorsturing naar interne servers indien nodig.
5. **Firewall**: standaard weigeren van WAN naar binnen en regels per VLAN. Gasten mogen alleen naar internet.
6. **VPN**: bijvoorbeeld WireGuard voor medewerkers.
7. **Beheer**: beheer alleen vanaf het beheer-VLAN, sterke beheerdersaccounts en back-up van de configuratie.

## Voorbeeld op MikroTik

RouterOS gebruikt een eigen opdrachtstructuur. Twee regels uit een typische opzet (ether2 is het LAN, ether1 het internet):

```text change
/ip address add address=192.168.50.1/24 interface=ether2
/ip firewall nat add chain=srcnat out-interface=ether1 action=masquerade
```

> [!VERIFIEER] Controleer de syntaxis tegen de documentatie van de RouterOS-versie die je gebruikt en test eerst in een lab. Een firewall op RouterOS vraagt daarnaast eigen regels in de input- en forward-chains; kopieer geen voorbeeld zonder die te begrijpen.

## Keuzehulp

| Behoefte | Neiging |
|---|---|
| Uitgebreide firewall en VPN met webgui, eigen hardware of VM | pfSense of OPNsense |
| Routing en veel poorten voor weinig geld, comfortabel met CLI | MikroTik |
| Een compleet beheerd netwerk (router, switch, AP) met een dashboard | UniFi |
| Lab en leren, vendor-neutraal | Linux met nftables of OPNsense in een VM |

## Veelvoorkomende fouten

- Hardware kiezen op de poortsnelheid terwijl routering, VPN of IDS de processor de bottleneck maakt.
- Standaardwachtwoord of beheer open op de WAN-kant laten staan.
- Geen back-up van de configuratie voor een upgrade.
- Een firewallregel op de verkeerde interface of in de verkeerde volgorde.

## Controle achteraf

Controleer vanaf elk VLAN: adres via DHCP, gateway bereikbaar, internet, en een geblokkeerde verbinding naar een ander VLAN. Exporteer de configuratie en bewaar deze op een veilige plek.
---
id: lab-linux-router-twee-subnetten-namespaces
title: Lab 1: Linux als router tussen twee subnetten met network namespaces
category: netwerken
subcategory: Labs
description: Complete labopdracht met topologie, nagerekend IP-plan, commando's, verificatie en twee foutinjecties om een Linux-router tussen twee subnetten te bouwen zonder extra hardware, met alleen network namespaces.
kind: procedure
platform: Linux (iproute2, root-rechten)
difficulty: gemiddeld
tech: [Linux, ip netns, veth, routing]
tags: [lab, labopdracht, network namespace, ip netns, veth, linux router, statische route, default gateway, ip_forward, routering oefening, tcpdump, traceroute, netwerk lab, oefenopdracht met uitwerking]
wp: [B1-K1-W1, B1-K2-W1]
related: [linux-als-router-ip-forward-nat-nftables, netwerklab-omgevingen-packet-tracer-gns3-eveng-containerlab, subnetting-cidr, linux-ip-route-get-diagnose, lab-nat-portforward-namespaces]
status: practice
source: ip-netns(8) man page | https://man7.org/linux/man-pages/man8/ip-netns.8.html | official | niet live gecontroleerd
source: veth(4) man page | https://man7.org/linux/man-pages/man4/veth.4.html | official | niet live gecontroleerd
---
## Leerdoel

Je bouwt een router tussen twee subnetten en leert waarom twee dingen nodig zijn: een standaardgateway op de hosts en doorsturen aan op de router. Een network namespace is een eigen netwerkstack (interfaces, routes, firewall) binnen een Linux-systeem; een veth-paar is een virtuele kabel tussen twee namespaces.

## Topologie

```text
 c1 (10.0.1.10/24)  <-- c1-r ====== r-c1 -->  r  <-- r-c2 ====== c2-r -->  c2 (10.0.2.10/24)
                                         10.0.1.1/24   10.0.2.1/24
```

## IP-plan (nagerekend)

| Netwerk | Adres | Masker | Hostadressen | Broadcast |
|---|---|---|---|---|
| Netwerk 1 | 10.0.1.0/24 | 255.255.255.0 | 10.0.1.1 tot 10.0.1.254 (254) | 10.0.1.255 |
| Netwerk 2 | 10.0.2.0/24 | 255.255.255.0 | 10.0.2.1 tot 10.0.2.254 (254) | 10.0.2.255 |

| Apparaat | Interface | Adres |
|---|---|---|
| c1 | c1-r | 10.0.1.10/24, gateway 10.0.1.1 |
| r | r-c1 | 10.0.1.1/24 |
| r | r-c2 | 10.0.2.1/24 |
| c2 | c2-r | 10.0.2.10/24, gateway 10.0.2.1 |

## Voorbereiding

Je hebt een Linux-machine met rootrechten en iproute2 nodig. Zorg dat er geen namespaces met dezelfde namen bestaan (`ip netns list`). Alle commando's hieronder zijn met `sudo` of als root.

## Stap 1: namespaces en kabels

```bash change admin
sudo ip netns add c1
sudo ip netns add r
sudo ip netns add c2
sudo ip link add c1-r type veth peer name r-c1
sudo ip link add c2-r type veth peer name r-c2
sudo ip link set c1-r netns c1
sudo ip link set r-c1 netns r
sudo ip link set c2-r netns c2
sudo ip link set r-c2 netns r
```

## Stap 2: adressen en interfaces omhoog

```bash change admin
sudo ip -n c1 addr add 10.0.1.10/24 dev c1-r
sudo ip -n c1 link set lo up
sudo ip -n c1 link set c1-r up
sudo ip -n r addr add 10.0.1.1/24 dev r-c1
sudo ip -n r addr add 10.0.2.1/24 dev r-c2
sudo ip -n r link set lo up
sudo ip -n r link set r-c1 up
sudo ip -n r link set r-c2 up
sudo ip -n c2 addr add 10.0.2.10/24 dev c2-r
sudo ip -n c2 link set lo up
sudo ip -n c2 link set c2-r up
```

## Stap 3: gateways en doorsturen

```bash change admin
sudo ip -n c1 route add default via 10.0.1.1
sudo ip -n c2 route add default via 10.0.2.1
sudo ip netns exec r sysctl -w net.ipv4.ip_forward=1
```

## Verificatie

```bash safe
sudo ip netns exec c1 ping -c 2 10.0.1.1
sudo ip netns exec c1 ping -c 2 10.0.2.10
sudo ip -n c1 route get 10.0.2.10
sudo ip netns exec c1 traceroute -n 10.0.2.10
```

Verwacht: de ping naar 10.0.2.10 slaagt (0 procent verlies), `ip route get` toont `via 10.0.1.1`, en traceroute (indien geinstalleerd) toont twee hops: 10.0.1.1 en 10.0.2.10.

## Foutinjectie 1: forwarding uit

```bash change admin
sudo ip netns exec r sysctl -w net.ipv4.ip_forward=0
```

Start in een tweede terminal een capture en ping opnieuw vanaf c1:

```bash safe
sudo ip netns exec r tcpdump -ni r-c1 icmp
sudo ip netns exec r tcpdump -ni r-c2 icmp
```

Je ziet de echo-request op `r-c1` binnenkomen, maar niets op `r-c2`: de router stuurt niet door. Conclusie: de router ontvangt het pakket maar mag het niet routeren. Zet forwarding weer aan met `=1`.

## Foutinjectie 2: gateway ontbreekt

```bash danger admin
sudo ip -n c2 route del default
```

Ping van c1 naar c2: het request komt via de router bij c2 aan (zichtbaar op `r-c2`), maar er komt geen antwoord, omdat c2 geen route naar 10.0.1.0/24 heeft. Herstel met `ip -n c2 route add default via 10.0.2.1`. Conclusie: routering werkt in beide richtingen of helemaal niet.

## Uitbreidingsopdracht

Voeg een derde subnet 10.0.3.0/24 toe met namespace c3 en een tweede router, en stuur het verkeer met een statische route. Reken eerst uit welke routes nodig zijn op welke apparaten.

## Opruimen

Het verwijderen van een namespace ruimt ook de veth-uiteinden daarin op, en daarmee de paren.

```bash danger admin
sudo ip netns del c1
sudo ip netns del r
sudo ip netns del c2
```

## Veelvoorkomende fouten

- "Cannot open network namespace": de naam bestaat niet of je mist rechten.
- Interface staat niet omhoog (`link set ... up`), vooral `lo` en de veth-uiteinden.
- Gateway buiten het subnet opgegeven: de route wordt geweigerd.
- Ping naar de eigen kant slaagt, naar de andere niet: controleer forwarding en gateways aan beide kanten.
---
id: lab-vlan-router-on-a-stick-bridge-namespaces
title: Lab 2: VLAN's en router-on-a-stick met een Linux-bridge en namespaces
category: netwerken
subcategory: Labs
description: Labopdracht waarin een Linux-bridge met VLAN-filtering als switch dient, twee hosts in verschillende VLAN's zitten en een router met subinterfaces het verkeer routeert, met capture van de 802.1Q-tags.
kind: procedure
platform: Linux (iproute2, bridge, root-rechten)
difficulty: gevorderd
tech: [Linux, VLAN, bridge, 802.1Q]
tags: [lab, labopdracht, vlan lab, router on a stick, bridge vlan, vlan_filtering, subinterface, trunk, access poort, pvid, tcpdump vlan, namespaces, inter-vlan routing lab, oefenopdracht met uitwerking]
wp: [B1-K1-W1, B1-K2-W1]
related: [vlan-uitleg-tagged-untagged-pvid, inter-vlan-routing-varianten-vendor-neutraal, linux-bridge-aanmaken-vlan-filtering, linux-vlan-interface-ip-link, lab-linux-router-twee-subnetten-namespaces]
status: practice
source: bridge(8) man page | https://man7.org/linux/man-pages/man8/bridge.8.html | official | niet live gecontroleerd
source: ip-link(8) man page | https://man7.org/linux/man-pages/man8/ip-link.8.html | official | niet live gecontroleerd
---
## Leerdoel

Je bouwt een mini-kantoornetwerk: een switch met twee accesspoorten (VLAN 10 en 20) en een trunk naar een router die met subinterfaces tussen de VLAN's routeert. Je ziet de VLAN-tags in een capture.

## Topologie

| Namespace | Rol | Aansluiting |
|---|---|---|
| a | host in VLAN 10 | veth a0, tegenpool swa op de switch |
| b | host in VLAN 20 | veth b0, tegenpool swb op de switch |
| sw | switch (bridge br0) | poorten swa (access 10), swb (access 20), swr (trunk 10 en 20) |
| r | router | veth r0, tegenpool swr; subinterfaces r0.10 en r0.20 |

## IP-plan (nagerekend)

| VLAN | Subnet | Gateway (router) | Host | Hosts per subnet |
|---|---|---|---|---|
| 10 | 10.10.10.0/24 | 10.10.10.1 | a: 10.10.10.10 | 254 |
| 20 | 10.10.20.0/24 | 10.10.20.1 | b: 10.10.20.10 | 254 |

## Stap 1: namespaces en kabels

```bash change admin
for n in a b sw r; do sudo ip netns add $n; done
sudo ip link add a0 type veth peer name swa
sudo ip link add b0 type veth peer name swb
sudo ip link add r0 type veth peer name swr
sudo ip link set a0 netns a
sudo ip link set b0 netns b
sudo ip link set r0 netns r
sudo ip link set swa netns sw
sudo ip link set swb netns sw
sudo ip link set swr netns sw
```

## Stap 2: de switch

```bash change admin
sudo ip -n sw link add br0 type bridge vlan_filtering 1
sudo ip -n sw link set swa master br0
sudo ip -n sw link set swb master br0
sudo ip -n sw link set swr master br0
sudo ip -n sw link set br0 up
sudo ip -n sw link set swa up
sudo ip -n sw link set swb up
sudo ip -n sw link set swr up
```

VLAN-lidmaatschap instellen. Eerst het standaard-VLAN 1 van de poorten halen, daarna het gewenste VLAN toevoegen:

```bash change admin
sudo ip netns exec sw bridge vlan del dev swa vid 1
sudo ip netns exec sw bridge vlan add dev swa vid 10 pvid untagged
sudo ip netns exec sw bridge vlan del dev swb vid 1
sudo ip netns exec sw bridge vlan add dev swb vid 20 pvid untagged
sudo ip netns exec sw bridge vlan del dev swr vid 1
sudo ip netns exec sw bridge vlan add dev swr vid 10
sudo ip netns exec sw bridge vlan add dev swr vid 20
```

Poort swa en swb zijn access-poorten (`pvid untagged`); swr is een trunk met tagged VLAN 10 en 20.

## Stap 3: de router

```bash change admin
sudo ip -n r link set r0 up
sudo ip -n r link add link r0 name r0.10 type vlan id 10
sudo ip -n r link add link r0 name r0.20 type vlan id 20
sudo ip -n r addr add 10.10.10.1/24 dev r0.10
sudo ip -n r addr add 10.10.20.1/24 dev r0.20
sudo ip -n r link set r0.10 up
sudo ip -n r link set r0.20 up
sudo ip netns exec r sysctl -w net.ipv4.ip_forward=1
```

## Stap 4: de hosts

```bash change admin
sudo ip -n a link set lo up
sudo ip -n a link set a0 up
sudo ip -n a addr add 10.10.10.10/24 dev a0
sudo ip -n a route add default via 10.10.10.1
sudo ip -n b link set lo up
sudo ip -n b link set b0 up
sudo ip -n b addr add 10.10.20.10/24 dev b0
sudo ip -n b route add default via 10.10.20.1
```

## Verificatie

```bash safe
sudo ip netns exec sw bridge vlan show
sudo ip netns exec a ping -c 2 10.10.10.1
sudo ip netns exec a ping -c 2 10.10.20.10
sudo ip netns exec sw tcpdump -eni swr icmp -c 6
```

Verwacht: `bridge vlan show` toont swa met PVID 10 untagged, swb met PVID 20 untagged en swr met 10 en 20. De ping van a naar b slaagt. De capture op de trunk toont frames met `vlan 10` voor het verkeer van a en `vlan 20` voor het verkeer naar b: dezelfde ping verschijnt twee keer, eerst in VLAN 10 naar de router en dan in VLAN 20 van de router naar b. Op de poorten naar de hosts (swa, swb) zijn de frames untagged.

## Foutinjectie

Haal VLAN 20 van de trunk:

```bash danger admin
sudo ip netns exec sw bridge vlan del dev swr vid 20
```

Host b kan zijn gateway 10.10.20.1 niet meer bereiken, host a kan zijn eigen gateway nog wel. Conclusie: een VLAN dat niet op de trunk is toegestaan, is onbereikbaar achter de trunk. Herstel met `bridge vlan add dev swr vid 20`.

## Uitbreidingsopdracht

Voeg VLAN 30 toe met een host c (10.10.30.0/24) en bepaal welke commando's op de switch en de router nodig zijn. Laat zien met een capture dat het verkeer van c getagd met vid 30 over de trunk gaat.

## Opruimen

```bash danger admin
for n in a b sw r; do sudo ip netns del $n; done
```

## Veelvoorkomende fouten

- `vlan_filtering` staat uit: de bridge kent geen VLAN's en laat alles door.
- Een poort heeft nog VLAN 1 als PVID: untagged verkeer komt in het verkeerde VLAN.
- Het hoofd-interface r0 niet omhoog gezet; subinterfaces blijven dan down.
- Op sommige systemen worden tags in een capture verborgen door offloading; zie je geen tag, vergelijk met de poortinstelling met `bridge vlan show`.
---
id: lab-nat-portforward-namespaces
title: Lab 3: NAT en poortdoorsturing met nftables tussen LAN en internet (namespaces)
category: netwerken
subcategory: Labs
description: Labopdracht met een LAN, een router met masquerade en DNAT en een gesimuleerd internet in network namespaces, inclusief verificatie van het bronadres en een foutinjectie met een forward-chain die verkeer blokkeert.
kind: procedure
platform: Linux (nftables, iproute2, python3)
difficulty: gevorderd
tech: [Linux, nftables, NAT, ip netns]
tags: [lab, labopdracht, nat lab, masquerade, dnat, port forward lab, nftables, namespaces, conntrack, http.server, curl, poortdoorsturing oefening, oefenopdracht met uitwerking, documentatieadressen]
wp: [B1-K1-W1, B1-K2-W1]
related: [port-forwarding-nftables-dnat-hairpin, linux-als-router-ip-forward-nat-nftables, lab-linux-router-twee-subnetten-namespaces, nat-pat-poortuitputting-diagnose]
status: practice
source: nftables wiki - NAT | https://wiki.nftables.org/wiki-nftables/index.php/Performing_Network_Address_Translation_(NAT) | official | niet live gecontroleerd
---
## Leerdoel

Je ziet met eigen ogen dat een bron-NAT het bronadres vervangt, dat een interne server zonder poortdoorsturing onbereikbaar is vanaf buiten en hoe een DNAT-regel dat verandert.

## Topologie

| Namespace | Rol | Interface en adres |
|---|---|---|
| lan | interne webserver | lan0, 192.168.50.20/24, gateway 192.168.50.1 |
| r | router met NAT | r-lan 192.168.50.1/24 (LAN-kant), r-isp 203.0.113.1/24 (WAN-kant), standaardroute via 203.0.113.2 |
| isp | gesimuleerd internet | isp0, 203.0.113.2/24; extra adres 198.51.100.10/32 op lo (publieke server) |

De documentatieadressen 203.0.113.0/24 en 198.51.100.0/24 zijn bedoeld voor voorbeelden en komen niet op het echte internet voor.

## IP-plan (nagerekend)

LAN 192.168.50.0/24: 254 hosts, broadcast 192.168.50.255. WAN-segment 203.0.113.0/24: router .1 en isp .2. De isp heeft bewust geen route naar 192.168.50.0/24, net als het echte internet geen route naar een privé-LAN heeft.

## Stap 1: namespaces en verbindingen

```bash change admin
for n in lan r isp; do sudo ip netns add $n; done
sudo ip link add lan0 type veth peer name r-lan
sudo ip link add isp0 type veth peer name r-isp
sudo ip link set lan0 netns lan
sudo ip link set r-lan netns r
sudo ip link set isp0 netns isp
sudo ip link set r-isp netns r
```

## Stap 2: adressen en routes

```bash change admin
sudo ip -n lan link set lo up
sudo ip -n lan link set lan0 up
sudo ip -n lan addr add 192.168.50.20/24 dev lan0
sudo ip -n lan route add default via 192.168.50.1
sudo ip -n r link set r-lan up
sudo ip -n r link set r-isp up
sudo ip -n r addr add 192.168.50.1/24 dev r-lan
sudo ip -n r addr add 203.0.113.1/24 dev r-isp
sudo ip -n r route add default via 203.0.113.2
sudo ip netns exec r sysctl -w net.ipv4.ip_forward=1
sudo ip -n isp link set lo up
sudo ip -n isp link set isp0 up
sudo ip -n isp addr add 203.0.113.2/24 dev isp0
sudo ip -n isp addr add 198.51.100.10/32 dev lo
```

## Stap 3: twee eenvoudige webservers

Start in aparte terminals (of met `&`). De ene staat in het LAN, de andere op het gesimuleerde internet.

```bash change admin
sudo ip netns exec lan python3 -m http.server 80 --bind 192.168.50.20
sudo ip netns exec isp python3 -m http.server 80 --bind 198.51.100.10
```

## Stap 4: vooraf testen zonder NAT

```bash safe
sudo ip netns exec lan curl -s -m 3 -o /dev/null -w "%{http_code}\n" http://198.51.100.10/
sudo ip netns exec isp curl -s -m 3 -o /dev/null -w "%{http_code}\n" http://203.0.113.1:8080/
```

Verwacht: beide mislukken. De eerste omdat de isp geen route heeft naar het antwoordadres 192.168.50.20, de tweede omdat er nog niets op 8080 luistert (curl meldt 000).

## Stap 5: NAT-regels

Bewaar dit als `lab3.nft`:

```text
table ip nat {
  chain prerouting {
    type nat hook prerouting priority dstnat; policy accept;
    iifname "r-isp" tcp dport 8080 dnat to 192.168.50.20:80
  }
  chain postrouting {
    type nat hook postrouting priority srcnat; policy accept;
    oifname "r-isp" masquerade
  }
}
```

```bash change admin
sudo ip netns exec r nft -f lab3.nft
```

## Verificatie

```bash safe
sudo ip netns exec lan curl -s -m 3 -o /dev/null -w "%{http_code}\n" http://198.51.100.10/
sudo ip netns exec isp curl -s -m 3 -o /dev/null -w "%{http_code}\n" http://203.0.113.1:8080/
sudo ip netns exec r nft list table ip nat
```

Verwacht: beide geven `200`. In het consolelog van de webserver op de isp staat als client het adres 203.0.113.1 (masquerade) en niet 192.168.50.20. In het log van de LAN-server staat voor de aanvraag van buiten het adres 203.0.113.2.

## Foutinjectie: forward-chain met policy drop

```bash change admin
sudo ip netns exec r nft add table inet filter
sudo ip netns exec r nft add chain inet filter forward '{ type filter hook forward priority 0 ; policy drop ; }'
```

Beide verbindingen mislukken nu. Voeg de toelatingsregels toe:

```bash change admin
sudo ip netns exec r nft add rule inet filter forward ct state established,related accept
sudo ip netns exec r nft add rule inet filter forward iifname "r-lan" oifname "r-isp" accept
sudo ip netns exec r nft add rule inet filter forward ct status dnat accept
```

Nu werken de verbindingen weer. Conclusie: NAT vertaalt adressen maar beslist niet over toestemming; dat doet de forward-chain.

## Opruimen

Stop de webservers (Ctrl-C) en verwijder de namespaces. Dit verwijdert ook de regels en adressen daarin.

```bash danger admin
for n in lan r isp; do sudo ip netns del $n; done
```

## Veelvoorkomende fouten

- `nft` meldt dat de tabel niet bestaat: de regels worden in de verkeerde namespace geladen; gebruik `ip netns exec r`.
- Poort 8080 vanuit de isp werkt niet: de DNAT-regel kijkt naar de interface `r-isp`; controleer de naam.
- `curl` ontbreekt: gebruik `python3 -c` met urllib of installeer curl.
---
id: lab-dhcp-dns-dnsmasq-namespaces
title: Lab 4: DHCP en DNS met dnsmasq voor een client in een namespace
category: netwerken
subcategory: Labs
description: Labopdracht met dnsmasq als DHCP- en DNS-server voor een client in een eigen namespace, inclusief reservering op MAC, lokale DNS-naam en verificatie van lease, route en naamresolutie.
kind: procedure
platform: Linux (dnsmasq, iproute2, dhclient, dig)
difficulty: gemiddeld
tech: [Linux, dnsmasq, DHCP, DNS, ip netns]
tags: [lab, labopdracht, dnsmasq lab, dhcp lab, dns lab, dhcp reservering, dhclient, dig, namespaces, lease, dhcp-host, local dns, oefenopdracht met uitwerking, dhcp range]
wp: [B1-K1-W1, B1-K2-W1]
related: [dhcp-servers-vergelijking-dnsmasq-isc-windows, dns-servers-vergelijking-bind-unbound-dnsmasq-windows, dhcp-dora, linux-dnsmasq-dns-cache-server, lab-linux-router-twee-subnetten-namespaces]
status: practice
source: dnsmasq man page | https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html | official | niet live gecontroleerd
---
## Leerdoel

Je ziet het DORA-proces in een eigen netwerk, geeft een client via een MAC-reservering een vast adres en laat dnsmasq een lokale naam beantwoorden.

## Topologie

| Namespace | Rol | Interface en adres |
|---|---|---|
| srv | dnsmasq DHCP- en DNS-server | s0, 10.0.0.1/24 |
| cl | DHCP-client | c0, MAC 02:00:00:00:00:10, krijgt adres via DHCP |

## IP-plan (nagerekend)

| Onderdeel | Waarde |
|---|---|
| Netwerk | 10.0.0.0/24, 254 bruikbare adressen |
| Server en gateway | 10.0.0.1 |
| Pool | 10.0.0.100 tot en met 10.0.0.150 (150 - 100 + 1 = 51 adressen) |
| Reservering | MAC 02:00:00:00:00:10 krijgt 10.0.0.50, naam nas |
| Zone | lab.example |

Het reserveringsadres 10.0.0.50 ligt buiten de pool, wat prima is voor dnsmasq: een host mag een vast adres buiten de range krijgen.

## Stap 1: namespaces en kabel

```bash change admin
sudo ip netns add srv
sudo ip netns add cl
sudo ip link add s0 type veth peer name c0
sudo ip link set s0 netns srv
sudo ip link set c0 netns cl
sudo ip -n cl link set c0 address 02:00:00:00:00:10
sudo ip -n srv addr add 10.0.0.1/24 dev s0
sudo ip -n srv link set lo up
sudo ip -n srv link set s0 up
sudo ip -n cl link set lo up
sudo ip -n cl link set c0 up
```

## Stap 2: configuratiebestand

Maak `lab4-dnsmasq.conf`:

```text
interface=s0
bind-interfaces
no-resolv
dhcp-range=10.0.0.100,10.0.0.150,255.255.255.0,1h
dhcp-option=option:router,10.0.0.1
dhcp-option=option:dns-server,10.0.0.1
dhcp-host=02:00:00:00:00:10,10.0.0.50,nas
domain=lab.example
local=/lab.example/
address=/nas.lab.example/10.0.0.50
dhcp-leasefile=/tmp/lab4.leases
log-dhcp
```

Controleer de syntaxis voordat je start:

```bash safe
dnsmasq --test --conf-file=lab4-dnsmasq.conf
```

## Stap 3: server starten

Start dnsmasq in de voorgrond binnen de namespace, zodat je de DHCP-logregels direct ziet:

```bash change admin
sudo ip netns exec srv dnsmasq -k --conf-file=lab4-dnsmasq.conf
```

> [!LET OP] Een andere dnsmasq of systemd-resolved op de host stoort niet, want de namespace heeft een eigen netwerkstack. Draait er al een dnsmasq met dezelfde pid- of leasebestanden, kies dan andere bestandsnamen.

## Stap 4: client een adres laten halen

In een tweede terminal:

```bash change admin
sudo ip netns exec cl dhclient -v c0
```

In de serverterminal verschijnen de DHCPDISCOVER, DHCPOFFER, DHCPREQUEST en DHCPACK-regels.

## Verificatie

```bash safe
sudo ip -n cl -br addr show c0
sudo ip -n cl route
cat /tmp/lab4.leases
sudo ip netns exec cl dig @10.0.0.1 nas.lab.example +short
```

Verwacht: c0 heeft 10.0.0.50/24 (de reservering, niet uit de pool), de route toont `default via 10.0.0.1`, de leasefile bevat de MAC en het adres en `dig` geeft 10.0.0.50.

## Foutinjectie en uitleg

1. Verander het MAC-adres van de client (`ip -n cl link set c0 address 02:00:00:00:00:11`), laat `dhclient -r c0` en `dhclient -v c0` opnieuw lopen. De client krijgt nu een adres uit de pool tussen .100 en .150 omdat de reservering niet meer past.
2. Stop dnsmasq en probeer opnieuw: `dhclient` blijft DHCPDISCOVER sturen zonder antwoord. Dat is het beeld bij een uitgevallen DHCP-server.

## Opruimen

Stop dnsmasq met Ctrl-C, geef de lease vrij en verwijder de namespaces:

```bash danger admin
sudo ip netns exec cl dhclient -r c0
sudo ip netns del srv
sudo ip netns del cl
rm -f /tmp/lab4.leases
```

## Veelvoorkomende fouten

- dnsmasq start niet: syntaxfout in de config; `--test` toont de regel.
- De client krijgt niets: de interface staat niet omhoog of `interface=` noemt een andere naam.
- `dhclient` ontbreekt: gebruik een andere DHCP-client van je distributie.
- `dig` ontbreekt: installeer het pakket met DNS-hulpmiddelen (bind-utils of dnsutils).
---
id: lab-wireguard-site-to-site-namespaces
title: Lab 5: WireGuard site-to-site tunnel tussen twee locaties (namespaces)
category: netwerken
subcategory: Labs
description: Labopdracht met twee gateways die twee kantoornetwerken via een WireGuard-tunnel verbinden over een gesimuleerd internet, inclusief IP-plan, sleutels, AllowedIPs, verificatie met een capture en een foutinjectie.
kind: procedure
platform: Linux (WireGuard in de kernel, wireguard-tools, iproute2)
difficulty: gevorderd
tech: [WireGuard, Linux, ip netns, VPN]
tags: [lab, labopdracht, wireguard lab, site-to-site vpn, wg set, allowedips, endpoint, namespaces, tunnel, vpn lab, handshake, tcpdump udp 51820, dummy interface, oefenopdracht met uitwerking]
wp: [B1-K1-W1, B1-K2-W1]
related: [wireguard-server-client-configuratie-voorbeeld, vpn-split-versus-full-tunnel, linux-wireguard-peer-handshake, linux-wireguard-route-allowedips-conflict, lab-linux-router-twee-subnetten-namespaces]
status: practice
source: WireGuard - Quick Start | https://www.wireguard.com/quickstart/ | official | niet live gecontroleerd
source: WireGuard - Routing and network namespaces | https://www.wireguard.com/netns/ | official | niet live gecontroleerd
---
## Leerdoel

Je verbindt twee privé-netwerken (10.1.0.0/24 en 10.2.0.0/24) met een tunnel over een "internet" waarin alleen de gateways elkaar zien. Je leert dat AllowedIPs zowel routering als toegangsfilter is en dat het internet alleen versleutelde UDP ziet.

## Topologie

| Namespace | Rol | Adressen |
|---|---|---|
| gwa | gateway locatie A | internet 198.51.100.1/30 op gwa-gwb; LAN 10.1.0.1/24 op dummy lana; tunnel 10.99.0.1/30 op wg0 |
| gwb | gateway locatie B | internet 198.51.100.2/30 op gwb-gwa; LAN 10.2.0.1/24 op dummy lanb; tunnel 10.99.0.2/30 op wg0 |

Het LAN is voor het gemak een dummy-interface met het gateway-adres; je pingt vanuit dat adres.

## IP-plan (nagerekend)

| Segment | Netwerk | Bruikbare adressen |
|---|---|---|
| Internet | 198.51.100.0/30 | 4 - 2 = 2 (.1 en .2) |
| Tunnel | 10.99.0.0/30 | 2 (.1 en .2) |
| LAN A | 10.1.0.0/24 | 254 |
| LAN B | 10.2.0.0/24 | 254 |

Een /30 heeft 2^2 = 4 adressen, waarvan twee bruikbaar; dat past bij een punt-naar-puntverbinding.

## Stap 1: namespaces, internetlink en LAN's

```bash change admin
sudo ip netns add gwa
sudo ip netns add gwb
sudo ip link add gwa-gwb type veth peer name gwb-gwa
sudo ip link set gwa-gwb netns gwa
sudo ip link set gwb-gwa netns gwb
sudo ip -n gwa addr add 198.51.100.1/30 dev gwa-gwb
sudo ip -n gwb addr add 198.51.100.2/30 dev gwb-gwa
sudo ip -n gwa link set lo up
sudo ip -n gwa link set gwa-gwb up
sudo ip -n gwb link set lo up
sudo ip -n gwb link set gwb-gwa up
sudo ip -n gwa link add lana type dummy
sudo ip -n gwa addr add 10.1.0.1/24 dev lana
sudo ip -n gwa link set lana up
sudo ip -n gwb link add lanb type dummy
sudo ip -n gwb addr add 10.2.0.1/24 dev lanb
sudo ip -n gwb link set lanb up
```

## Stap 2: sleutels

Maak per gateway een sleutelpaar in bestanden met strikte rechten. Deze sleutels zijn alleen voor het lab.

```bash change admin
umask 077
wg genkey | tee lab5-a.key | wg pubkey > lab5-a.pub
wg genkey | tee lab5-b.key | wg pubkey > lab5-b.pub
```

## Stap 3: tunnelinterfaces

```bash change admin
sudo ip -n gwa link add wg0 type wireguard
sudo ip netns exec gwa wg set wg0 private-key lab5-a.key listen-port 51820 \
  peer "$(cat lab5-b.pub)" endpoint 198.51.100.2:51820 allowed-ips 10.99.0.2/32,10.2.0.0/24
sudo ip -n gwa addr add 10.99.0.1/30 dev wg0
sudo ip -n gwa link set wg0 up
sudo ip -n gwa route add 10.2.0.0/24 dev wg0

sudo ip -n gwb link add wg0 type wireguard
sudo ip netns exec gwb wg set wg0 private-key lab5-b.key listen-port 51820 \
  peer "$(cat lab5-a.pub)" endpoint 198.51.100.1:51820 allowed-ips 10.99.0.1/32,10.1.0.0/24
sudo ip -n gwb addr add 10.99.0.2/30 dev wg0
sudo ip -n gwb link set wg0 up
sudo ip -n gwb route add 10.1.0.0/24 dev wg0
```

Elke gateway kent de publieke sleutel van de ander, en `allowed-ips` bepaalt welke bestemmingen naar dat peer gaan en welke bronadressen van dat peer geaccepteerd worden.

## Verificatie

```bash safe
sudo ip netns exec gwa ping -c 3 -I 10.1.0.1 10.2.0.1
sudo ip netns exec gwa wg show
sudo ip netns exec gwa tcpdump -ni gwa-gwb -c 4
```

Verwacht: de ping van 10.1.0.1 naar 10.2.0.1 slaagt. `wg show` toont `latest handshake` van enkele seconden terug en tellers voor `transfer` die oplopen. De capture op de internetlink toont alleen UDP-pakketten tussen 198.51.100.1 en 198.51.100.2 op poort 51820 en geen ICMP: de inhoud is versleuteld.

## Foutinjectie

Verander op gwb de toegestane adressen zodat het LAN van A niet meer geaccepteerd wordt:

```bash change admin
sudo ip netns exec gwb wg set wg0 peer "$(cat lab5-a.pub)" allowed-ips 10.99.0.1/32
```

Ping opnieuw met het LAN-adres. Het request bereikt gwb, maar gwb laat pakketten met bron 10.1.0.1 niet toe; het antwoord komt dus niet terug en de ping faalt. Een mislukking zonder duidelijke foutmelding hoort bij dit probleem; controleer de AllowedIPs aan beide kanten. Herstel met de oorspronkelijke waarde.

## Uitbreidingsopdracht

Voeg een derde locatie toe en bepaal welke AllowedIPs elke gateway nodig heeft in een hub-en-spoke-opzet waarbij locatie A de hub is.

## Opruimen

```bash danger admin
sudo ip netns del gwa
sudo ip netns del gwb
rm -f lab5-a.key lab5-a.pub lab5-b.key lab5-b.pub
```

## Veelvoorkomende fouten

- `Operation not supported` bij `ip link add ... type wireguard`: de kernel mist WireGuard-ondersteuning of de module niet geladen.
- Geen handshake: endpoint of poort verkeerd, of de publieke sleutel is verwisseld.
- Handshake wel, ping niet: de route naar het remote LAN ontbreekt of AllowedIPs klopt niet.
- Private keys in een map met te ruime rechten of in versiebeheer.
